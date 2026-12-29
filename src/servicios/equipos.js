// ============================================
// EQUIPOS ASOCIADOS A UNA INSTALACIÓN
// ============================================

import {
  collection,
  doc,
  getDocs,
  serverTimestamp,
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

import {
  validarArchivo
} from "./clientes.js";

const CATEGORIAS_EQUIPO_PERMITIDAS = [
  "camara",
  "grabador_dvr",
  "grabador_nvr",
  "central_alarma",
  "sensor",
  "router",
  "switch",
  "fuente_alimentacion",
  "disco_rigido",
  "videoportero",
  "otro"
];

function rutaGestion(clienteId, gestionId) {
  return `clientes/${clienteId}/gestiones/${gestionId}`;
}

function rutaEquipo(clienteId, gestionId, equipoId) {
  return `${rutaGestion(clienteId, gestionId)}/equipos/${equipoId}`;
}

function obtenerCorreoUsuario() {
  return autenticacion.currentUser?.email || "";
}

function normalizarTexto(valor = "") {
  return String(valor ?? "").trim();
}

function sanitizarNombreArchivo(nombre) {
  return String(nombre)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .slice(-120);
}

function validarDatosEquipo(datos) {
  const tipoEquipo = normalizarTexto(datos.tipoEquipo);
  const nombre = normalizarTexto(datos.nombre);

  if (!CATEGORIAS_EQUIPO_PERMITIDAS.includes(tipoEquipo)) {
    throw new Error("Seleccioná una categoría válida para el equipo.");
  }

  if (!nombre) {
    throw new Error("Ingresá un nombre o identificación para el equipo.");
  }

  return {
    tipoEquipo,
    nombre,
    marca: normalizarTexto(datos.marca),
    modelo: normalizarTexto(datos.modelo),
    numeroSerie: normalizarTexto(datos.numeroSerie),
    resolucion: normalizarTexto(datos.resolucion),
    lente: normalizarTexto(datos.lente),
    tecnologia: normalizarTexto(datos.tecnologia),
    canales: normalizarTexto(datos.canales),
    capacidadDisco: normalizarTexto(datos.capacidadDisco),
    direccionIp: normalizarTexto(datos.direccionIp),
    direccionMac: normalizarTexto(datos.direccionMac),
    ubicacionFisica: normalizarTexto(datos.ubicacionFisica),
    fechaInstalacion: normalizarTexto(datos.fechaInstalacion),
    caracteristicasTecnicas: normalizarTexto(datos.caracteristicasTecnicas),
    observaciones: normalizarTexto(datos.observaciones)
  };
}

function obtenerSiguienteOrden(equipos = []) {
  const mayor = equipos.reduce((valorMayor, equipo, indice) => {
    const orden = Number.isFinite(equipo.orden) ? equipo.orden : (indice + 1) * 10;
    return Math.max(valorMayor, orden);
  }, 0);
  return mayor + 10;
}

function ordenarPorFecha(registros = []) {
  return [...registros].sort((a, b) => {
    const tiempoA = a.actualizadoEn?.toMillis?.() || a.creadoEn?.toMillis?.() || 0;
    const tiempoB = b.actualizadoEn?.toMillis?.() || b.creadoEn?.toMillis?.() || 0;
    return tiempoB - tiempoA;
  });
}

// ============================================
// OBTENER EQUIPOS DE UNA INSTALACIÓN
// ============================================

export async function obtenerEquiposInstalacion(clienteId, gestionId) {
  const referenciaEquipos = collection(
    baseDatos,
    `${rutaGestion(clienteId, gestionId)}/equipos`
  );
  const resultadoEquipos = await getDocs(referenciaEquipos);

  const equipos = await Promise.all(resultadoEquipos.docs.map(async (documentoEquipo) => {
    const rutaBaseEquipo = rutaEquipo(clienteId, gestionId, documentoEquipo.id);
    const [resultadoArchivos, resultadoHistorial] = await Promise.all([
      getDocs(collection(baseDatos, `${rutaBaseEquipo}/archivos`)),
      getDocs(collection(baseDatos, `${rutaBaseEquipo}/historial`))
    ]);

    const archivos = resultadoArchivos.docs.map((documento) => ({
      id: documento.id,
      ...documento.data()
    }));
    const historial = resultadoHistorial.docs.map((documento) => ({
      id: documento.id,
      ...documento.data()
    }));

    return {
      id: documentoEquipo.id,
      ...documentoEquipo.data(),
      archivos: ordenarPorFecha(archivos),
      historial: ordenarPorFecha(historial)
    };
  }));

  const todosTienenOrden = equipos.every((equipo) => Number.isFinite(equipo.orden));
  if (todosTienenOrden) {
    return equipos.sort((a, b) => a.orden - b.orden);
  }

  const ordenEstado = { activo: 0, reemplazado: 1, retirado: 2 };
  return equipos.sort((a, b) => {
    const diferenciaEstado = (ordenEstado[a.estadoEquipo] ?? 3) - (ordenEstado[b.estadoEquipo] ?? 3);
    if (diferenciaEstado !== 0) return diferenciaEstado;
    const fechaA = a.creadoEn?.toMillis?.() || 0;
    const fechaB = b.creadoEn?.toMillis?.() || 0;
    if (fechaA && fechaB && fechaA !== fechaB) return fechaA - fechaB;
    return (a.nombre || "").localeCompare(b.nombre || "", "es-AR");
  }).map((equipo, indice) => ({
    ...equipo,
    orden: (indice + 1) * 10
  }));
}

// ============================================
// CREAR O ACTUALIZAR EQUIPO
// ============================================

export async function guardarEquipo(clienteId, gestionId, datos, equipoId = null) {
  const datosEquipo = validarDatosEquipo(datos);
  const referenciaCliente = doc(baseDatos, `clientes/${clienteId}`);
  const lote = writeBatch(baseDatos);
  let referenciaEquipo;
  let identificadorEquipo = equipoId;
  let siguienteOrden = 10;

  if (!equipoId) {
    const equiposExistentes = await getDocs(collection(baseDatos, `${rutaGestion(clienteId, gestionId)}/equipos`));
    siguienteOrden = obtenerSiguienteOrden(equiposExistentes.docs.map((documento) => documento.data()));
  }

  if (equipoId) {
    referenciaEquipo = doc(baseDatos, rutaEquipo(clienteId, gestionId, equipoId));
    lote.update(referenciaEquipo, {
      ...datosEquipo,
      actualizadoEn: serverTimestamp()
    });
  } else {
    referenciaEquipo = doc(collection(baseDatos, `${rutaGestion(clienteId, gestionId)}/equipos`));
    identificadorEquipo = referenciaEquipo.id;
    lote.set(referenciaEquipo, {
      ...datosEquipo,
      estadoEquipo: "activo",
      orden: siguienteOrden,
      creadoEn: serverTimestamp(),
      actualizadoEn: serverTimestamp(),
      creadoPor: obtenerCorreoUsuario()
    });
  }

  const referenciaHistorial = doc(
    collection(baseDatos, `${rutaEquipo(clienteId, gestionId, identificadorEquipo)}/historial`)
  );
  lote.set(referenciaHistorial, {
    tipo: equipoId ? "equipo_actualizado" : "equipo_registrado",
    mensaje: equipoId
      ? `Se actualizaron los datos del equipo «${datosEquipo.nombre}».`
      : `Se registró el equipo «${datosEquipo.nombre}».`,
    creadoEn: serverTimestamp(),
    creadoPor: obtenerCorreoUsuario()
  });
  lote.update(referenciaCliente, { actualizadoEn: serverTimestamp() });

  await lote.commit();
  return identificadorEquipo;
}

// ============================================
// REGISTRAR VARIOS EQUIPOS IGUALES EN UN SOLO LOTE
// ============================================

export async function guardarVariosEquipos(clienteId, gestionId, datos, cantidadSolicitada) {
  const cantidad = Number(cantidadSolicitada);
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 100) {
    throw new Error("La cantidad debe ser un número entero entre 1 y 100.");
  }

  const datosBase = validarDatosEquipo(datos);
  const referenciaCliente = doc(baseDatos, `clientes/${clienteId}`);
  const referenciaColeccion = collection(baseDatos, `${rutaGestion(clienteId, gestionId)}/equipos`);
  const resultadoExistentes = await getDocs(referenciaColeccion);
  const siguienteOrden = obtenerSiguienteOrden(resultadoExistentes.docs.map((documento) => documento.data()));
  const lote = writeBatch(baseDatos);
  const identificadores = [];
  const nombreBase = datosBase.nombre.trim();
  const limpiarIdentificadoresUnicos = cantidad > 1;

  for (let indice = 0; indice < cantidad; indice += 1) {
    const referenciaEquipo = doc(referenciaColeccion);
    const equipoId = referenciaEquipo.id;
    const sufijo = String(indice + 1).padStart(2, "0");
    const datosEquipo = {
      ...datosBase,
      nombre: cantidad > 1 ? `${nombreBase.slice(0, 115)} ${sufijo}`.slice(0, 120) : nombreBase,
      numeroSerie: limpiarIdentificadoresUnicos ? "" : datosBase.numeroSerie,
      direccionIp: limpiarIdentificadoresUnicos ? "" : datosBase.direccionIp,
      direccionMac: limpiarIdentificadoresUnicos ? "" : datosBase.direccionMac
    };

    lote.set(referenciaEquipo, {
      ...datosEquipo,
      estadoEquipo: "activo",
      orden: siguienteOrden + (indice * 10),
      creadoEn: serverTimestamp(),
      actualizadoEn: serverTimestamp(),
      creadoPor: obtenerCorreoUsuario()
    });

    const referenciaHistorial = doc(
      collection(baseDatos, `${rutaEquipo(clienteId, gestionId, equipoId)}/historial`)
    );
    lote.set(referenciaHistorial, {
      tipo: "equipo_registrado",
      mensaje: `Se registró el equipo «${datosEquipo.nombre}».`,
      creadoEn: serverTimestamp(),
      creadoPor: obtenerCorreoUsuario()
    });

    identificadores.push(equipoId);
  }

  lote.update(referenciaCliente, { actualizadoEn: serverTimestamp() });
  await lote.commit();

  return { identificadores, cantidad };
}

// ============================================
// GUARDAR EL ORDEN PERSONALIZADO DE LOS EQUIPOS
// ============================================

export async function guardarOrdenEquipos(clienteId, gestionId, identificadoresOrdenados) {
  if (!Array.isArray(identificadoresOrdenados) || identificadoresOrdenados.length > 450) {
    throw new Error("No se pudo guardar el orden de los equipos.");
  }

  const lote = writeBatch(baseDatos);
  identificadoresOrdenados.forEach((equipoId, indice) => {
    lote.update(doc(baseDatos, rutaEquipo(clienteId, gestionId, equipoId)), {
      orden: (indice + 1) * 10,
      actualizadoEn: serverTimestamp()
    });
  });

  lote.update(doc(baseDatos, `clientes/${clienteId}`), { actualizadoEn: serverTimestamp() });
  await lote.commit();
}

// ============================================
// REGISTRAR REEMPLAZO SIN PERDER EL EQUIPO ANTERIOR
// ============================================

export async function reemplazarEquipo(
  clienteId,
  gestionId,
  equipoAnterior,
  datosNuevoEquipo,
  fechaReemplazo,
  motivoReemplazo
) {
  if (!equipoAnterior?.id || equipoAnterior.estadoEquipo !== "activo") {
    throw new Error("Solo se puede reemplazar un equipo que esté activo.");
  }

  const fecha = normalizarTexto(fechaReemplazo);
  const motivo = normalizarTexto(motivoReemplazo);
  if (!fecha) throw new Error("Indicá la fecha del reemplazo.");
  if (!motivo) throw new Error("Indicá el motivo del reemplazo.");

  const datosEquipo = validarDatosEquipo(datosNuevoEquipo);
  const referenciaAnterior = doc(baseDatos, rutaEquipo(clienteId, gestionId, equipoAnterior.id));
  const referenciaNuevo = doc(collection(baseDatos, `${rutaGestion(clienteId, gestionId)}/equipos`));
  const lote = writeBatch(baseDatos);

  lote.update(referenciaAnterior, {
    estadoEquipo: "reemplazado",
    fechaReemplazo: fecha,
    motivoReemplazo: motivo,
    reemplazadoPor: referenciaNuevo.id,
    reemplazadoPorNombre: datosEquipo.nombre,
    actualizadoEn: serverTimestamp()
  });

  const equiposExistentes = await getDocs(collection(baseDatos, `${rutaGestion(clienteId, gestionId)}/equipos`));
  const siguienteOrden = obtenerSiguienteOrden(equiposExistentes.docs.map((documento) => documento.data()));

  lote.set(referenciaNuevo, {
    ...datosEquipo,
    estadoEquipo: "activo",
    orden: siguienteOrden,
    fechaInstalacion: fecha,
    reemplazaA: equipoAnterior.id,
    nombreEquipoAnterior: normalizarTexto(equipoAnterior.nombre || equipoAnterior.modelo || "Equipo anterior"),
    motivoReemplazo: motivo,
    creadoEn: serverTimestamp(),
    actualizadoEn: serverTimestamp(),
    creadoPor: obtenerCorreoUsuario()
  });

  const referenciaHistorialAnterior = doc(
    collection(baseDatos, `${rutaEquipo(clienteId, gestionId, equipoAnterior.id)}/historial`)
  );
  lote.set(referenciaHistorialAnterior, {
    tipo: "equipo_reemplazado",
    mensaje: `El equipo «${equipoAnterior.nombre || equipoAnterior.modelo || "sin nombre"}» fue reemplazado el ${fecha}. Motivo: ${motivo}.`,
    creadoEn: serverTimestamp(),
    creadoPor: obtenerCorreoUsuario(),
    reemplazadoPor: referenciaNuevo.id
  });

  const referenciaHistorialNuevo = doc(
    collection(baseDatos, `${rutaEquipo(clienteId, gestionId, referenciaNuevo.id)}/historial`)
  );
  lote.set(referenciaHistorialNuevo, {
    tipo: "equipo_instalado_por_reemplazo",
    mensaje: `Se instaló «${datosEquipo.nombre}» el ${fecha} en reemplazo del equipo anterior. Motivo: ${motivo}.`,
    creadoEn: serverTimestamp(),
    creadoPor: obtenerCorreoUsuario(),
    reemplazaA: equipoAnterior.id
  });

  lote.update(doc(baseDatos, `clientes/${clienteId}`), {
    actualizadoEn: serverTimestamp()
  });

  await lote.commit();
  return referenciaNuevo.id;
}

// ============================================
// RETIRAR EQUIPO SIN BORRAR SU HISTORIAL
// ============================================

export async function retirarEquipo(clienteId, gestionId, equipo, fechaRetiro, motivoRetiro) {
  if (!equipo?.id || equipo.estadoEquipo !== "activo") {
    throw new Error("El equipo seleccionado no está activo.");
  }

  const fecha = normalizarTexto(fechaRetiro);
  const motivo = normalizarTexto(motivoRetiro);
  if (!fecha) throw new Error("Indicá la fecha de retiro.");
  if (!motivo) throw new Error("Indicá el motivo del retiro.");

  const lote = writeBatch(baseDatos);
  lote.update(doc(baseDatos, rutaEquipo(clienteId, gestionId, equipo.id)), {
    estadoEquipo: "retirado",
    fechaRetiro: fecha,
    motivoRetiro: motivo,
    actualizadoEn: serverTimestamp()
  });

  const referenciaHistorial = doc(
    collection(baseDatos, `${rutaEquipo(clienteId, gestionId, equipo.id)}/historial`)
  );
  lote.set(referenciaHistorial, {
    tipo: "equipo_retirado",
    mensaje: `Se retiró «${equipo.nombre || equipo.modelo || "el equipo"}» el ${fecha}. Motivo: ${motivo}.`,
    creadoEn: serverTimestamp(),
    creadoPor: obtenerCorreoUsuario()
  });
  lote.update(doc(baseDatos, `clientes/${clienteId}`), {
    actualizadoEn: serverTimestamp()
  });

  await lote.commit();
}

// ============================================
// ADJUNTAR FOTOGRAFÍAS Y DOCUMENTACIÓN AL EQUIPO
// ============================================

export async function subirArchivoEquipo(
  clienteId,
  gestionId,
  equipoId,
  archivo,
  descripcion,
  alProgresar = () => {},
  nombreEquipo = ""
) {
  validarArchivo(archivo);

  const nombreSeguro = sanitizarNombreArchivo(archivo.name);
  const identificadorUnico = globalThis.crypto?.randomUUID?.()
    || `${Date.now()}_${Math.random().toString(16).slice(2)}`;

  // Se reutiliza la ruta /archivos ya protegida por las reglas actuales de Storage.
  // Los metadatos quedan asociados específicamente al equipo en Firestore.
  const rutaAlmacenamiento = `${rutaGestion(clienteId, gestionId)}/archivos/equipo_${equipoId}_${identificadorUnico}_${nombreSeguro}`;
  const referenciaAlmacenamiento = ref(almacenamiento, rutaAlmacenamiento);
  const tareaCarga = uploadBytesResumable(referenciaAlmacenamiento, archivo, {
    contentType: archivo.type,
    customMetadata: {
      nombreOriginal: archivo.name,
      subidoPor: obtenerCorreoUsuario(),
      equipoId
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
    const rutaBaseEquipo = rutaEquipo(clienteId, gestionId, equipoId);
    const lote = writeBatch(baseDatos);
    const referenciaArchivo = doc(collection(baseDatos, `${rutaBaseEquipo}/archivos`));
    const referenciaHistorial = doc(collection(baseDatos, `${rutaBaseEquipo}/historial`));

    lote.set(referenciaArchivo, {
      nombreOriginal: archivo.name,
      tipoContenido: archivo.type,
      tamanoBytes: archivo.size,
      descripcion: normalizarTexto(descripcion),
      rutaAlmacenamiento,
      equipoId,
      equipoNombre: normalizarTexto(nombreEquipo),
      creadoEn: serverTimestamp(),
      creadoPor: obtenerCorreoUsuario()
    });
    lote.set(referenciaHistorial, {
      tipo: "documentacion_agregada",
      mensaje: `Se adjuntó «${archivo.name}» al equipo.`,
      creadoEn: serverTimestamp(),
      creadoPor: obtenerCorreoUsuario()
    });
    lote.update(doc(baseDatos, `clientes/${clienteId}`), {
      actualizadoEn: serverTimestamp()
    });

    await lote.commit();
    return referenciaArchivo.id;
  } catch (error) {
    try {
      await deleteObject(referenciaAlmacenamiento);
    } catch (errorLimpieza) {
      console.error("No se pudo limpiar un adjunto de equipo sin metadatos:", errorLimpieza);
    }
    throw error;
  }
}

// ============================================
// ELIMINAR UN ADJUNTO DEL EQUIPO
// ============================================

export async function eliminarArchivoEquipo(clienteId, gestionId, equipoId, archivo) {
  if (!archivo?.id || !archivo?.rutaAlmacenamiento) {
    throw new Error("No se pudo identificar el archivo del equipo.");
  }

  const prefijoEsperado = `${rutaGestion(clienteId, gestionId)}/archivos/equipo_${equipoId}_`;
  if (!archivo.rutaAlmacenamiento.startsWith(prefijoEsperado)) {
    throw new Error("La ruta del archivo no corresponde al equipo seleccionado.");
  }

  await deleteObject(ref(almacenamiento, archivo.rutaAlmacenamiento));

  const lote = writeBatch(baseDatos);
  lote.delete(doc(baseDatos, `${rutaEquipo(clienteId, gestionId, equipoId)}/archivos/${archivo.id}`));
  const referenciaHistorial = doc(
    collection(baseDatos, `${rutaEquipo(clienteId, gestionId, equipoId)}/historial`)
  );
  lote.set(referenciaHistorial, {
    tipo: "documentacion_eliminada",
    mensaje: `Se eliminó «${archivo.nombreOriginal || "un archivo"}» del equipo.`,
    creadoEn: serverTimestamp(),
    creadoPor: obtenerCorreoUsuario()
  });
  lote.update(doc(baseDatos, `clientes/${clienteId}`), { actualizadoEn: serverTimestamp() });
  await lote.commit();
}
