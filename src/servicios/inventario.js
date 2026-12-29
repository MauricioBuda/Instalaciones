// ============================================
// SERVICIO DEL INVENTARIO GENERAL
// ============================================

import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch
} from "firebase/firestore";

import {
  deleteObject,
  ref,
  uploadBytesResumable
} from "firebase/storage";

import {
  autenticacion,
  baseDatos,
  almacenamiento
} from "../configuracion/firebase.js";

export const TAMANO_MAXIMO_FOTO_INVENTARIO = 20 * 1024 * 1024;

const COLECCION_INVENTARIO = "inventario";
const TIPOS_FOTO_PERMITIDOS = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif"
];

function normalizarCampoOpcional(valor = "") {
  const texto = String(valor ?? "").trim();
  if (!texto || ["-", "–", "—"].includes(texto)) return "";
  return texto;
}

function obtenerCorreoUsuario() {
  return autenticacion.currentUser?.email || "";
}

function sanitizarNombreArchivo(nombre) {
  return String(nombre || "foto")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .slice(-120);
}

function obtenerTiempo(registro) {
  return registro?.creadoEn?.toMillis?.()
    || registro?.actualizadoEn?.toMillis?.()
    || 0;
}

function validarDatosArticulo(datos = {}) {
  const nombre = normalizarCampoOpcional(datos.nombre);
  const marca = normalizarCampoOpcional(datos.marca);
  const observaciones = normalizarCampoOpcional(datos.observaciones);
  const cantidadTexto = String(datos.cantidad ?? "").trim().replace(",", ".");
  const cantidad = Number(cantidadTexto);

  if (!nombre) {
    throw new Error("Ingresá el nombre del artículo.");
  }

  if (!cantidadTexto || !Number.isFinite(cantidad) || cantidad < 0) {
    throw new Error("Ingresá una cantidad válida igual o mayor que cero.");
  }

  if (nombre.length > 140 || marca.length > 100 || observaciones.length > 3000) {
    throw new Error("Uno de los campos supera la longitud permitida.");
  }

  return { nombre, marca, cantidad, observaciones };
}

function validarFotoInventario(archivo) {
  if (!archivo || !(archivo instanceof File)) {
    throw new Error("Seleccioná una fotografía.");
  }

  if (!TIPOS_FOTO_PERMITIDOS.includes(archivo.type)) {
    throw new Error("El formato no está permitido. Usá JPG, PNG, WEBP o GIF.");
  }

  if (archivo.size <= 0 || archivo.size > TAMANO_MAXIMO_FOTO_INVENTARIO) {
    throw new Error("La fotografía debe ocupar menos de 20 MiB.");
  }
}

async function eliminarObjetoSiExiste(rutaAlmacenamiento) {
  try {
    await deleteObject(ref(almacenamiento, rutaAlmacenamiento));
  } catch (error) {
    if (error?.code !== "storage/object-not-found") throw error;
  }
}

// ============================================
// CONSULTAR ARTÍCULOS Y SUS FOTOGRAFÍAS
// ============================================

export async function obtenerArticulosInventario() {
  const resultado = await getDocs(collection(baseDatos, COLECCION_INVENTARIO));

  const articulos = await Promise.all(resultado.docs.map(async (documentoArticulo) => {
    const referenciaFotos = collection(
      baseDatos,
      `${COLECCION_INVENTARIO}/${documentoArticulo.id}/fotos`
    );
    const referenciaMovimientos = collection(
      baseDatos,
      `${COLECCION_INVENTARIO}/${documentoArticulo.id}/movimientos`
    );
    const [resultadoFotos, resultadoMovimientos] = await Promise.all([
      getDocs(referenciaFotos),
      getDocs(referenciaMovimientos)
    ]);
    const fotos = resultadoFotos.docs.map((documentoFoto) => ({
      id: documentoFoto.id,
      ...documentoFoto.data()
    })).sort((a, b) => obtenerTiempo(b) - obtenerTiempo(a));
    const movimientos = resultadoMovimientos.docs.map((documentoMovimiento) => ({
      id: documentoMovimiento.id,
      ...documentoMovimiento.data()
    })).sort((a, b) => obtenerTiempo(b) - obtenerTiempo(a));

    return {
      id: documentoArticulo.id,
      ...documentoArticulo.data(),
      fotos,
      movimientos
    };
  }));

  return articulos.sort((a, b) =>
    String(a.nombre || "").localeCompare(String(b.nombre || ""), "es-AR", {
      sensitivity: "base",
      numeric: true
    })
  );
}

// ============================================
// CREAR O ACTUALIZAR ARTÍCULO
// ============================================

export async function guardarArticuloInventario(datos, articuloId = null) {
  const articulo = validarDatosArticulo(datos);
  const correo = obtenerCorreoUsuario();

  if (articuloId) {
    const referenciaArticulo = doc(baseDatos, `${COLECCION_INVENTARIO}/${articuloId}`);
    const referenciaMovimiento = doc(collection(
      baseDatos,
      `${COLECCION_INVENTARIO}/${articuloId}/movimientos`
    ));

    await runTransaction(baseDatos, async (transaccion) => {
      const resultadoArticulo = await transaccion.get(referenciaArticulo);
      if (!resultadoArticulo.exists()) {
        throw new Error("El artículo ya no existe en el inventario.");
      }

      const cantidadAnterior = Number(resultadoArticulo.data().cantidad) || 0;
      transaccion.update(referenciaArticulo, {
        ...articulo,
        actualizadoEn: serverTimestamp(),
        actualizadoPor: correo
      });

      if (cantidadAnterior !== articulo.cantidad) {
        transaccion.set(referenciaMovimiento, {
          tipo: "ajuste",
          cantidad: Math.abs(articulo.cantidad - cantidadAnterior),
          cantidadAnterior,
          cantidadNueva: articulo.cantidad,
          observaciones: "Cantidad modificada desde la edición del artículo.",
          creadoEn: serverTimestamp(),
          creadoPor: correo
        });
      }
    });

    return articuloId;
  }

  const referenciaArticulo = doc(collection(baseDatos, COLECCION_INVENTARIO));
  const lote = writeBatch(baseDatos);
  lote.set(referenciaArticulo, {
    ...articulo,
    creadoEn: serverTimestamp(),
    actualizadoEn: serverTimestamp(),
    creadoPor: correo
  });

  if (articulo.cantidad > 0) {
    const referenciaMovimiento = doc(collection(
      baseDatos,
      `${COLECCION_INVENTARIO}/${referenciaArticulo.id}/movimientos`
    ));
    lote.set(referenciaMovimiento, {
      tipo: "stock_inicial",
      cantidad: articulo.cantidad,
      cantidadAnterior: 0,
      cantidadNueva: articulo.cantidad,
      observaciones: "Cantidad inicial registrada al crear el artículo.",
      creadoEn: serverTimestamp(),
      creadoPor: correo
    });
  }

  await lote.commit();
  return referenciaArticulo.id;
}

// ============================================
// REGISTRAR ENTRADA O SALIDA DE STOCK
// ============================================

export async function registrarMovimientoInventario(articuloId, tipo, cantidadSolicitada, observaciones = "") {
  if (!["entrada", "salida"].includes(tipo)) {
    throw new Error("Seleccioná si el movimiento es una entrada o una salida.");
  }

  const cantidadTexto = String(cantidadSolicitada ?? "").trim().replace(",", ".");
  const cantidadMovimiento = Number(cantidadTexto);
  if (!cantidadTexto || !Number.isFinite(cantidadMovimiento) || cantidadMovimiento <= 0) {
    throw new Error("Ingresá una cantidad mayor que cero.");
  }

  const referenciaArticulo = doc(baseDatos, `${COLECCION_INVENTARIO}/${articuloId}`);
  const referenciaMovimiento = doc(collection(
    baseDatos,
    `${COLECCION_INVENTARIO}/${articuloId}/movimientos`
  ));

  return runTransaction(baseDatos, async (transaccion) => {
    const resultadoArticulo = await transaccion.get(referenciaArticulo);
    if (!resultadoArticulo.exists()) {
      throw new Error("El artículo ya no existe en el inventario.");
    }

    const cantidadAnterior = Number(resultadoArticulo.data().cantidad) || 0;
    const cantidadNueva = tipo === "entrada"
      ? cantidadAnterior + cantidadMovimiento
      : cantidadAnterior - cantidadMovimiento;

    if (cantidadNueva < 0) {
      throw new Error(`No hay stock suficiente. Cantidad disponible: ${cantidadAnterior}.`);
    }

    transaccion.update(referenciaArticulo, {
      cantidad: cantidadNueva,
      actualizadoEn: serverTimestamp(),
      actualizadoPor: obtenerCorreoUsuario()
    });
    transaccion.set(referenciaMovimiento, {
      tipo,
      cantidad: cantidadMovimiento,
      cantidadAnterior,
      cantidadNueva,
      observaciones: normalizarCampoOpcional(observaciones),
      creadoEn: serverTimestamp(),
      creadoPor: obtenerCorreoUsuario()
    });

    return cantidadNueva;
  });
}

// ============================================
// SUBIR FOTOGRAFÍA PRIVADA A UN ARTÍCULO
// ============================================

export async function subirFotoArticuloInventario(
  articuloId,
  archivo,
  descripcion = "",
  alProgresar = () => {}
) {
  validarFotoInventario(archivo);

  const referenciaFoto = doc(collection(
    baseDatos,
    `${COLECCION_INVENTARIO}/${articuloId}/fotos`
  ));
  const rutaAlmacenamiento = `${COLECCION_INVENTARIO}/${articuloId}/fotos/${referenciaFoto.id}_${sanitizarNombreArchivo(archivo.name)}`;
  const referenciaAlmacenamiento = ref(almacenamiento, rutaAlmacenamiento);
  const tareaCarga = uploadBytesResumable(referenciaAlmacenamiento, archivo, {
    contentType: archivo.type,
    customMetadata: {
      nombreOriginal: archivo.name,
      articuloId,
      subidoPor: obtenerCorreoUsuario()
    }
  });

  await new Promise((resolve, reject) => {
    tareaCarga.on(
      "state_changed",
      (snapshot) => {
        const progreso = snapshot.totalBytes > 0
          ? snapshot.bytesTransferred / snapshot.totalBytes * 100
          : 0;
        alProgresar(progreso);
      },
      reject,
      resolve
    );
  });

  let metadatosGuardados = false;
  try {
    await setDoc(referenciaFoto, {
      nombreOriginal: archivo.name,
      tipoContenido: archivo.type,
      tamanoBytes: archivo.size,
      descripcion: normalizarCampoOpcional(descripcion),
      rutaAlmacenamiento,
      creadoEn: serverTimestamp(),
      creadoPor: obtenerCorreoUsuario()
    });
    metadatosGuardados = true;

    await updateDoc(doc(baseDatos, `${COLECCION_INVENTARIO}/${articuloId}`), {
      actualizadoEn: serverTimestamp()
    });

    return referenciaFoto.id;
  } catch (error) {
    if (metadatosGuardados) {
      try {
        await deleteDoc(referenciaFoto);
      } catch (errorLimpieza) {
        console.error("No se pudieron limpiar los metadatos de una fotografía incompleta:", errorLimpieza);
      }
    }
    try {
      await eliminarObjetoSiExiste(rutaAlmacenamiento);
    } catch (errorLimpieza) {
      console.error("No se pudo limpiar una fotografía sin metadatos:", errorLimpieza);
    }
    throw error;
  }
}

// ============================================
// ELIMINAR FOTOGRAFÍA DE UN ARTÍCULO
// ============================================

export async function eliminarFotoArticuloInventario(articuloId, foto) {
  if (!foto?.id || !foto?.rutaAlmacenamiento) {
    throw new Error("No se pudo identificar la fotografía.");
  }

  const prefijoEsperado = `${COLECCION_INVENTARIO}/${articuloId}/fotos/`;
  if (!foto.rutaAlmacenamiento.startsWith(prefijoEsperado)) {
    throw new Error("La fotografía no pertenece al artículo seleccionado.");
  }

  await eliminarObjetoSiExiste(foto.rutaAlmacenamiento);
  await deleteDoc(doc(baseDatos, `${COLECCION_INVENTARIO}/${articuloId}/fotos/${foto.id}`));
  await updateDoc(doc(baseDatos, `${COLECCION_INVENTARIO}/${articuloId}`), {
    actualizadoEn: serverTimestamp()
  });
}

// ============================================
// ELIMINAR ARTÍCULO Y TODAS SUS FOTOGRAFÍAS
// ============================================

export async function eliminarArticuloInventario(articuloId) {
  if (!articuloId) throw new Error("No se pudo identificar el artículo.");

  const referenciaArticulo = doc(baseDatos, `${COLECCION_INVENTARIO}/${articuloId}`);
  const [resultadoFotos, resultadoMovimientos] = await Promise.all([
    getDocs(collection(baseDatos, `${COLECCION_INVENTARIO}/${articuloId}/fotos`)),
    getDocs(collection(baseDatos, `${COLECCION_INVENTARIO}/${articuloId}/movimientos`))
  ]);

  for (const documentoFoto of resultadoFotos.docs) {
    const foto = documentoFoto.data();
    if (foto.rutaAlmacenamiento) {
      await eliminarObjetoSiExiste(foto.rutaAlmacenamiento);
    }
  }

  // Eliminar documentos de ambas subcolecciones para no dejar registros huérfanos.
  const documentosRelacionados = [
    ...resultadoFotos.docs,
    ...resultadoMovimientos.docs
  ];

  for (let indice = 0; indice < documentosRelacionados.length; indice += 400) {
    const lote = writeBatch(baseDatos);
    documentosRelacionados.slice(indice, indice + 400).forEach((documentoRelacionado) => {
      lote.delete(documentoRelacionado.ref);
    });
    await lote.commit();
  }

  await deleteDoc(referenciaArticulo);
}

// ============================================
// FILTRAR ARTÍCULOS
// ============================================

export function filtrarArticulosInventario(articulos = [], busqueda = "") {
  const termino = String(busqueda || "").trim().toLocaleLowerCase("es-AR");
  if (!termino) return articulos;

  return articulos.filter((articulo) => [
    articulo.nombre,
    articulo.marca,
    articulo.observaciones
  ].join(" ").toLocaleLowerCase("es-AR").includes(termino));
}
