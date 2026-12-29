// ============================================
// SERVICIO DE CLIENTES, GESTIONES Y ARCHIVOS
// ============================================

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  updateDoc,
  writeBatch
} from "firebase/firestore";

import {
  deleteObject,
  getBlob,
  ref,
  uploadBytesResumable
} from "firebase/storage";

import {
  autenticacion,
  baseDatos,
  almacenamiento
} from "../configuracion/firebase.js";


// ============================================
// LÍMITES Y TIPOS DE ARCHIVOS ADMITIDOS
// ============================================

export const TAMANO_MAXIMO_ARCHIVO = 100 * 1024 * 1024;

export const TIPOS_ARCHIVO_PERMITIDOS = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/heic",
  "application/pdf",
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain"
];

const COLECCION_CLIENTES = "clientes";


// ============================================
// FUNCIONES AUXILIARES
// ============================================

function normalizarTexto(valor = "") {
  return String(valor).trim();
}

function obtenerFechaOrdenable(valor) {
  if (!valor) return 0;
  if (typeof valor.toDate === "function") return valor.toDate().getTime();

  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? 0 : fecha.getTime();
}

function ordenarPorFechaDescendente(registros, campo = "creadoEn") {
  return registros.sort((a, b) =>
    obtenerFechaOrdenable(b[campo]) - obtenerFechaOrdenable(a[campo])
  );
}

function rutaCliente(clienteId) {
  return `${COLECCION_CLIENTES}/${clienteId}`;
}

function rutaGestion(clienteId, gestionId) {
  return `${rutaCliente(clienteId)}/gestiones/${gestionId}`;
}

function obtenerCorreoUsuario() {
  return autenticacion.currentUser?.email || "";
}

function obtenerNombreEstado(estado) {
  const nombres = {
    realizado: "Realizado",
    pendiente: "Pendiente",
    cancelado: "Cancelado"
  };
  return nombres[estado] || "Sin estado";
}

function sanitizarNombreArchivo(nombre) {
  return String(nombre)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .slice(-120);
}

async function registrarHistorialCliente(clienteId, tipo, mensaje, gestionId = null) {
  const referenciaHistorial = gestionId
    ? collection(baseDatos, `${rutaGestion(clienteId, gestionId)}/historial`)
    : collection(baseDatos, `${rutaCliente(clienteId)}/historial`);

  await addDoc(referenciaHistorial, {
    tipo,
    mensaje: normalizarTexto(mensaje),
    creadoEn: serverTimestamp(),
    creadoPor: obtenerCorreoUsuario()
  });
}


// ============================================
// LISTAR CLIENTES Y SUS GESTIONES
// ============================================

export async function obtenerClientes() {
  const referenciaClientes = collection(baseDatos, COLECCION_CLIENTES);
  const resultadoClientes = await getDocs(referenciaClientes);

  const clientes = await Promise.all(
    resultadoClientes.docs.map(async (documentoCliente) => {
      const datosCliente = documentoCliente.data();
      const referenciaGestiones = collection(
        baseDatos,
        `${COLECCION_CLIENTES}/${documentoCliente.id}/gestiones`
      );
      const resultadoGestiones = await getDocs(referenciaGestiones);

      const gestiones = resultadoGestiones.docs.map((documentoGestion) => ({
        id: documentoGestion.id,
        ...documentoGestion.data()
      }));

      return {
        id: documentoCliente.id,
        ...datosCliente,
        gestiones: ordenarPorFechaDescendente(gestiones, "actualizadoEn")
      };
    })
  );

  return ordenarPorFechaDescendente(clientes, "actualizadoEn");
}


// ============================================
// OBTENER FICHA COMPLETA DE UN CLIENTE
// ============================================

export async function obtenerClienteCompleto(clienteId) {
  const referenciaCliente = doc(baseDatos, rutaCliente(clienteId));
  const resultadoCliente = await getDoc(referenciaCliente);

  if (!resultadoCliente.exists()) {
    throw new Error("El cliente solicitado no existe o fue eliminado.");
  }

  const referenciaGestiones = collection(
    baseDatos,
    `${rutaCliente(clienteId)}/gestiones`
  );
  const resultadoGestiones = await getDocs(referenciaGestiones);

  const gestiones = await Promise.all(
    resultadoGestiones.docs.map(async (documentoGestion) => {
      const datosGestion = documentoGestion.data();
      const rutaBaseGestion = rutaGestion(clienteId, documentoGestion.id);

      const [resultadoHistorial, resultadoArchivos] = await Promise.all([
        getDocs(collection(baseDatos, `${rutaBaseGestion}/historial`)),
        getDocs(collection(baseDatos, `${rutaBaseGestion}/archivos`))
      ]);

      const archivos = resultadoArchivos.docs.map((documentoArchivo) => ({
        id: documentoArchivo.id,
        ...documentoArchivo.data()
      }));

      const historial = resultadoHistorial.docs.map((documentoHistorial) => ({
        id: documentoHistorial.id,
        ...documentoHistorial.data()
      }));

      // Los equipos existen únicamente dentro de gestiones clasificadas
      // como instalaciones. No se crea un listado ni una colección global.
      let equipos = [];
      if (datosGestion.categoriaGestion === "instalacion") {
        const resultadoEquipos = await getDocs(
          collection(baseDatos, `${rutaBaseGestion}/equipos`)
        );

        equipos = await Promise.all(resultadoEquipos.docs.map(async (documentoEquipo) => {
          const rutaBaseEquipo = `${rutaBaseGestion}/equipos/${documentoEquipo.id}`;
          const [resultadoArchivosEquipo, resultadoHistorialEquipo] = await Promise.all([
            getDocs(collection(baseDatos, `${rutaBaseEquipo}/archivos`)),
            getDocs(collection(baseDatos, `${rutaBaseEquipo}/historial`))
          ]);

          return {
            id: documentoEquipo.id,
            ...documentoEquipo.data(),
            archivos: ordenarPorFechaDescendente(resultadoArchivosEquipo.docs.map((documento) => ({
              id: documento.id,
              ...documento.data()
            }))),
            historial: ordenarPorFechaDescendente(resultadoHistorialEquipo.docs.map((documento) => ({
              id: documento.id,
              ...documento.data()
            })))
          };
        }));

        const todosTienenOrden = equipos.every((equipo) => Number.isFinite(equipo.orden));
        if (todosTienenOrden) {
          equipos.sort((a, b) => a.orden - b.orden);
        } else {
          const estadoEquipoOrden = { activo: 0, reemplazado: 1, retirado: 2 };
          equipos.sort((a, b) => {
            const diferenciaEstado = (estadoEquipoOrden[a.estadoEquipo] ?? 3) - (estadoEquipoOrden[b.estadoEquipo] ?? 3);
            if (diferenciaEstado !== 0) return diferenciaEstado;
            const fechaA = a.creadoEn?.toMillis?.() || 0;
            const fechaB = b.creadoEn?.toMillis?.() || 0;
            if (fechaA && fechaB && fechaA !== fechaB) return fechaA - fechaB;
            return String(a.nombre || "").localeCompare(String(b.nombre || ""), "es-AR");
          });
          equipos = equipos.map((equipo, indice) => ({ ...equipo, orden: (indice + 1) * 10 }));
        }
      }

      return {
        id: documentoGestion.id,
        ...datosGestion,
        historial: ordenarPorFechaDescendente(historial),
        archivos: ordenarPorFechaDescendente(archivos),
        equipos
      };
    })
  );

  const resultadoHistorialCliente = await getDocs(
    collection(baseDatos, `${rutaCliente(clienteId)}/historial`)
  );

  const historialCliente = resultadoHistorialCliente.docs.map((documentoHistorial) => ({
    id: documentoHistorial.id,
    ...documentoHistorial.data()
  }));

  return {
    id: resultadoCliente.id,
    ...resultadoCliente.data(),
    gestiones: ordenarPorFechaDescendente(gestiones, "actualizadoEn"),
    historial: ordenarPorFechaDescendente(historialCliente)
  };
}


// ============================================
// CREAR CLIENTE
// ============================================

export async function crearCliente(datos) {
  const nombre = normalizarTexto(datos.nombre);

  if (!nombre) {
    throw new Error("El nombre del cliente es obligatorio.");
  }

  const referenciaNueva = doc(collection(baseDatos, COLECCION_CLIENTES));
  const referenciaHistorial = doc(
    collection(baseDatos, `${rutaCliente(referenciaNueva.id)}/historial`)
  );
  const lote = writeBatch(baseDatos);

  lote.set(referenciaNueva, {
    nombre,
    telefono: normalizarTexto(datos.telefono),
    correo: normalizarTexto(datos.correo).toLowerCase(),
    direccion: normalizarTexto(datos.direccion),
    localidad: normalizarTexto(datos.localidad),
    provincia: normalizarTexto(datos.provincia),
    observacionesGenerales: normalizarTexto(datos.observacionesGenerales),
    archivado: false,
    creadoEn: serverTimestamp(),
    actualizadoEn: serverTimestamp(),
    creadoPor: obtenerCorreoUsuario()
  });

  lote.set(referenciaHistorial, {
    tipo: "cliente_creado",
    mensaje: "Se creó la ficha del cliente.",
    creadoEn: serverTimestamp(),
    creadoPor: obtenerCorreoUsuario()
  });

  await lote.commit();
  return referenciaNueva.id;
}


// ============================================
// ACTUALIZAR CLIENTE
// ============================================

export async function actualizarCliente(clienteId, datos) {
  const nombre = normalizarTexto(datos.nombre);

  if (!nombre) {
    throw new Error("El nombre del cliente es obligatorio.");
  }

  const lote = writeBatch(baseDatos);
  const referenciaCliente = doc(baseDatos, rutaCliente(clienteId));
  const referenciaHistorial = doc(
    collection(baseDatos, `${rutaCliente(clienteId)}/historial`)
  );

  lote.update(referenciaCliente, {
    nombre,
    telefono: normalizarTexto(datos.telefono),
    correo: normalizarTexto(datos.correo).toLowerCase(),
    direccion: normalizarTexto(datos.direccion),
    localidad: normalizarTexto(datos.localidad),
    provincia: normalizarTexto(datos.provincia),
    observacionesGenerales: normalizarTexto(datos.observacionesGenerales),
    actualizadoEn: serverTimestamp()
  });

  lote.set(referenciaHistorial, {
    tipo: "cliente_actualizado",
    mensaje: "Se actualizaron los datos generales del cliente.",
    creadoEn: serverTimestamp(),
    creadoPor: obtenerCorreoUsuario()
  });

  await lote.commit();
}


// ============================================
// ARCHIVAR O RESTAURAR CLIENTE
// ============================================

export async function cambiarEstadoArchivoCliente(clienteId, archivado) {
  const lote = writeBatch(baseDatos);
  const referenciaCliente = doc(baseDatos, rutaCliente(clienteId));
  const referenciaHistorial = doc(
    collection(baseDatos, `${rutaCliente(clienteId)}/historial`)
  );

  lote.update(referenciaCliente, {
    archivado: Boolean(archivado),
    actualizadoEn: serverTimestamp()
  });

  lote.set(referenciaHistorial, {
    tipo: archivado ? "cliente_archivado" : "cliente_restaurado",
    mensaje: archivado
      ? "Se archivó la ficha del cliente. Sus gestiones y archivos se conservaron."
      : "Se restauró la ficha del cliente.",
    creadoEn: serverTimestamp(),
    creadoPor: obtenerCorreoUsuario()
  });

  await lote.commit();
}


// ============================================
// ELIMINAR CLIENTE Y TODOS SUS DATOS RELACIONADOS
// ============================================

export async function eliminarClienteDefinitivamente(clienteId) {
  if (!clienteId || typeof clienteId !== "string") {
    throw new Error("No se recibió un identificador válido del cliente.");
  }

  const rutaBaseCliente = rutaCliente(clienteId);
  const referenciaCliente = doc(baseDatos, rutaBaseCliente);
  const [resultadoGestiones, resultadoHistorialCliente] = await Promise.all([
    getDocs(collection(baseDatos, `${rutaBaseCliente}/gestiones`)),
    getDocs(collection(baseDatos, `${rutaBaseCliente}/historial`))
  ]);

  const referenciasFirestore = [
    ...resultadoHistorialCliente.docs.map((documento) => documento.ref)
  ];
  const archivosAlmacenamiento = [];

  for (const documentoGestion of resultadoGestiones.docs) {
    const rutaBaseGestion = `${rutaBaseCliente}/gestiones/${documentoGestion.id}`;
    const [resultadoHistorialGestion, resultadoArchivosGestion, resultadoEquiposGestion] = await Promise.all([
      getDocs(collection(baseDatos, `${rutaBaseGestion}/historial`)),
      getDocs(collection(baseDatos, `${rutaBaseGestion}/archivos`)),
      getDocs(collection(baseDatos, `${rutaBaseGestion}/equipos`))
    ]);

    referenciasFirestore.push(
      ...resultadoHistorialGestion.docs.map((documento) => documento.ref),
      ...resultadoArchivosGestion.docs.map((documento) => documento.ref),
      documentoGestion.ref
    );

    for (const documentoArchivo of resultadoArchivosGestion.docs) {
      const datosArchivo = documentoArchivo.data();
      const rutaArchivo = datosArchivo.rutaAlmacenamiento;
      const prefijoEsperado = `${rutaBaseGestion}/archivos/`;

      if (rutaArchivo) {
        if (!rutaArchivo.startsWith(prefijoEsperado)) {
          throw new Error(
            `Se encontró una ruta de archivo inesperada en «${datosArchivo.nombreOriginal || "un adjunto"}». No se eliminó el cliente para evitar borrar un archivo ajeno.`
          );
        }

        archivosAlmacenamiento.push(rutaArchivo);
      }
    }

    // Eliminar también equipos, su historial y sus adjuntos asociados.
    // Los objetos físicos permanecen dentro de la ruta /archivos ya protegida.
    for (const documentoEquipo of resultadoEquiposGestion.docs) {
      const rutaBaseEquipo = `${rutaBaseGestion}/equipos/${documentoEquipo.id}`;
      const [resultadoArchivosEquipo, resultadoHistorialEquipo] = await Promise.all([
        getDocs(collection(baseDatos, `${rutaBaseEquipo}/archivos`)),
        getDocs(collection(baseDatos, `${rutaBaseEquipo}/historial`))
      ]);

      referenciasFirestore.push(
        ...resultadoArchivosEquipo.docs.map((documento) => documento.ref),
        ...resultadoHistorialEquipo.docs.map((documento) => documento.ref),
        documentoEquipo.ref
      );

      for (const documentoArchivoEquipo of resultadoArchivosEquipo.docs) {
        const datosArchivoEquipo = documentoArchivoEquipo.data();
        const rutaArchivoEquipo = datosArchivoEquipo.rutaAlmacenamiento;
        const prefijoEquipoEsperado = `${rutaBaseGestion}/archivos/equipo_${documentoEquipo.id}_`;

        if (rutaArchivoEquipo) {
          if (!rutaArchivoEquipo.startsWith(prefijoEquipoEsperado)) {
            throw new Error(
              `Se encontró una ruta inesperada en la documentación del equipo «${datosArchivoEquipo.nombreOriginal || "sin nombre"}». No se eliminó el cliente para evitar borrar un archivo ajeno.`
            );
          }
          archivosAlmacenamiento.push(rutaArchivoEquipo);
        }
      }
    }
  }

  // Primero se eliminan los objetos físicos. Si alguno falla por permisos,
  // se detiene el proceso y se conservan los registros de Firestore.
  for (const rutaArchivo of archivosAlmacenamiento) {
    try {
      await deleteObject(ref(almacenamiento, rutaArchivo));
    } catch (error) {
      // Un archivo ya inexistente no impide completar la limpieza.
      if (error?.code !== "storage/object-not-found") {
        throw error;
      }
    }
  }

  // Firestore limita cada lote a 500 operaciones. Usamos 450 para dejar margen.
  referenciasFirestore.push(referenciaCliente);

  for (let inicio = 0; inicio < referenciasFirestore.length; inicio += 450) {
    const lote = writeBatch(baseDatos);
    const grupo = referenciasFirestore.slice(inicio, inicio + 450);

    for (const referencia of grupo) {
      lote.delete(referencia);
    }

    await lote.commit();
  }
}


// ============================================
// CREAR O ACTUALIZAR GESTIÓN
// ============================================

export async function guardarGestion(clienteId, datos, gestionId = null, estadoAnterior = null) {
  const titulo = normalizarTexto(datos.titulo);

  if (!titulo) {
    throw new Error("El título de la gestión es obligatorio.");
  }

  const estadosPermitidos = ["realizado", "pendiente", "cancelado"];
  if (!estadosPermitidos.includes(datos.estado)) {
    throw new Error("Seleccioná un estado válido para la gestión.");
  }

  const categoriasPermitidas = ["instalacion", "servicio_tecnico", "presupuesto", "otro"];
  if (!categoriasPermitidas.includes(datos.categoriaGestion)) {
    throw new Error("Seleccioná una categoría válida para la gestión.");
  }

  const datosGestion = {
    titulo,
    categoriaGestion: datos.categoriaGestion,
    tipoServicio: normalizarTexto(datos.tipoServicio),
    estado: datos.estado,
    descripcion: normalizarTexto(datos.descripcion),
    presupuestoMonto: datos.presupuestoMonto === "" || datos.presupuestoMonto == null
      ? null
      : Number(datos.presupuestoMonto),
    moneda: "ARS",
    fechaContacto: normalizarTexto(datos.fechaContacto),
    fechaProgramada: normalizarTexto(datos.fechaProgramada),
    tipoIntervencion: normalizarTexto(datos.tipoIntervencion),
    fechaServicio: normalizarTexto(datos.fechaServicio),
    diagnostico: normalizarTexto(datos.diagnostico),
    solucion: normalizarTexto(datos.solucion),
    actualizadoEn: serverTimestamp()
  };

  if (datosGestion.presupuestoMonto !== null &&
      (!Number.isFinite(datosGestion.presupuestoMonto) || datosGestion.presupuestoMonto < 0)) {
    throw new Error("El importe del presupuesto debe ser un número válido y no negativo.");
  }

  const lote = writeBatch(baseDatos);
  let referenciaGestion;
  let identificadorGestion = gestionId;
  let mensajeHistorial;

  if (gestionId) {
    referenciaGestion = doc(baseDatos, rutaGestion(clienteId, gestionId));
    mensajeHistorial = estadoAnterior && estadoAnterior !== datos.estado
      ? `Se cambió el estado de la gestión de «${obtenerNombreEstado(estadoAnterior)}» a «${obtenerNombreEstado(datos.estado)}».`
      : "Se actualizaron los datos de la gestión.";
    lote.update(referenciaGestion, datosGestion);
  } else {
    referenciaGestion = doc(
      collection(baseDatos, `${rutaCliente(clienteId)}/gestiones`)
    );
    identificadorGestion = referenciaGestion.id;
    mensajeHistorial = `Se creó la gestión «${titulo}» con estado «${obtenerNombreEstado(datos.estado)}».`;
    lote.set(referenciaGestion, {
      ...datosGestion,
      creadoEn: serverTimestamp(),
      creadoPor: obtenerCorreoUsuario()
    });
  }

  const referenciaHistorial = doc(
    collection(baseDatos, `${rutaGestion(clienteId, identificadorGestion)}/historial`)
  );
  lote.set(referenciaHistorial, {
    tipo: gestionId ? "gestion_actualizada" : "gestion_creada",
    mensaje: mensajeHistorial,
    creadoEn: serverTimestamp(),
    creadoPor: obtenerCorreoUsuario()
  });
  lote.update(doc(baseDatos, rutaCliente(clienteId)), {
    actualizadoEn: serverTimestamp()
  });

  await lote.commit();
  return identificadorGestion;
}


// ============================================
// REGISTRAR OBSERVACIÓN
// ============================================

export async function registrarObservacion(clienteId, texto, gestionId = null) {
  const observacion = normalizarTexto(texto);

  if (!observacion) {
    throw new Error("Escribí una observación antes de guardarla.");
  }

  const rutaHistorial = gestionId
    ? `${rutaGestion(clienteId, gestionId)}/historial`
    : `${rutaCliente(clienteId)}/historial`;
  const lote = writeBatch(baseDatos);
  const referenciaHistorial = doc(collection(baseDatos, rutaHistorial));

  lote.set(referenciaHistorial, {
    tipo: "observacion",
    mensaje: observacion,
    creadoEn: serverTimestamp(),
    creadoPor: obtenerCorreoUsuario()
  });
  lote.update(doc(baseDatos, rutaCliente(clienteId)), {
    actualizadoEn: serverTimestamp()
  });

  await lote.commit();
}


// ============================================
// SUBIR ARCHIVO A CLOUD STORAGE
// ============================================

export function validarArchivo(file) {
  if (!file) {
    throw new Error("Seleccioná un archivo.");
  }

  if (!TIPOS_ARCHIVO_PERMITIDOS.includes(file.type)) {
    throw new Error(
      "Formato no admitido. Podés adjuntar imágenes, PDF, videos MP4/WebM, documentos Word, Excel o texto."
    );
  }

  if (file.size > TAMANO_MAXIMO_ARCHIVO) {
    throw new Error("El archivo supera el límite de 100 MB.");
  }

  if (file.size === 0) {
    throw new Error("El archivo está vacío.");
  }
}

export async function subirArchivoGestion(
  clienteId,
  gestionId,
  file,
  descripcion,
  alProgresar = () => {}
) {
  validarArchivo(file);

  const nombreSeguro = sanitizarNombreArchivo(file.name);
  const identificadorArchivo = globalThis.crypto?.randomUUID?.()
    || `${Date.now()}_${Math.random().toString(16).slice(2)}`;
  const rutaAlmacenamiento =
    `${rutaCliente(clienteId)}/gestiones/${gestionId}/archivos/${identificadorArchivo}_${nombreSeguro}`;

  const referenciaArchivo = ref(almacenamiento, rutaAlmacenamiento);
  const tareaCarga = uploadBytesResumable(referenciaArchivo, file, {
    contentType: file.type,
    customMetadata: {
      nombreOriginal: file.name,
      subidoPor: obtenerCorreoUsuario()
    }
  });

  await new Promise((resolve, reject) => {
    tareaCarga.on(
      "state_changed",
      (snapshot) => {
        const progreso = snapshot.totalBytes > 0
          ? (snapshot.bytesTransferred / snapshot.totalBytes) * 100
          : 0;
        alProgresar(progreso);
      },
      reject,
      resolve
    );
  });

  try {
    const referenciaRegistro = doc(
      collection(baseDatos, `${rutaGestion(clienteId, gestionId)}/archivos`)
    );
    const referenciaHistorial = doc(
      collection(baseDatos, `${rutaGestion(clienteId, gestionId)}/historial`)
    );
    const lote = writeBatch(baseDatos);

    lote.set(referenciaRegistro, {
      nombreOriginal: file.name,
      tipoContenido: file.type,
      tamanoBytes: file.size,
      descripcion: normalizarTexto(descripcion),
      rutaAlmacenamiento,
      creadoEn: serverTimestamp(),
      creadoPor: obtenerCorreoUsuario()
    });
    lote.set(referenciaHistorial, {
      tipo: "archivo_agregado",
      mensaje: `Se adjuntó el archivo «${file.name}».`,
      creadoEn: serverTimestamp(),
      creadoPor: obtenerCorreoUsuario()
    });
    lote.update(doc(baseDatos, rutaCliente(clienteId)), {
      actualizadoEn: serverTimestamp()
    });

    await lote.commit();
    return referenciaRegistro.id;
  } catch (error) {
    try {
      await deleteObject(referenciaArchivo);
    } catch (errorLimpieza) {
      console.error("No se pudo limpiar un archivo sin registro:", errorLimpieza);
    }
    throw error;
  }
}


// ============================================
// DESCARGAR ARCHIVO CON REGLAS DE SEGURIDAD
// ============================================

export async function obtenerArchivoPrivado(rutaAlmacenamiento) {
  if (!rutaAlmacenamiento) {
    throw new Error("No se encontró la ubicación del archivo.");
  }

  return getBlob(ref(almacenamiento, rutaAlmacenamiento));
}


// ============================================
// ELIMINAR ARCHIVO ADJUNTO
// ============================================

export async function eliminarArchivoGestion(clienteId, gestionId, archivo) {
  if (!archivo?.rutaAlmacenamiento || !archivo?.id) {
    throw new Error("No se pudo identificar el archivo que querés eliminar.");
  }

  await deleteObject(ref(almacenamiento, archivo.rutaAlmacenamiento));

  const referenciaRegistro = doc(
    baseDatos,
    `${rutaGestion(clienteId, gestionId)}/archivos/${archivo.id}`
  );

  await deleteDoc(referenciaRegistro);

  await registrarHistorialCliente(
    clienteId,
    "archivo_eliminado",
    `Se eliminó el archivo «${archivo.nombreOriginal}».`,
    gestionId
  );
}
