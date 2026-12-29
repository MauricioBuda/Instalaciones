// ============================================
// BIBLIOTECA PRIVADA DE MANUALES
// ============================================

import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc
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

export const TAMANO_MAXIMO_MANUAL_BYTES = 100 * 1024 * 1024;
const COLECCION_MANUALES = "manuales";

function sanitizarNombreArchivo(nombre) {
  return String(nombre || "archivo")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .slice(-120);
}

function obtenerUsuarioActual() {
  const usuario = autenticacion.currentUser;
  if (!usuario?.uid || !usuario?.emailVerified) {
    throw new Error("La sesión no está verificada. Volvé a ingresar con tu cuenta autorizada.");
  }
  return usuario;
}

function obtenerMilisegundos(fecha) {
  if (!fecha) return 0;
  if (typeof fecha.toMillis === "function") return fecha.toMillis();
  if (typeof fecha.toDate === "function") return fecha.toDate().getTime();
  const valor = new Date(fecha).getTime();
  return Number.isFinite(valor) ? valor : 0;
}

function validarManual(nombre, archivo) {
  const nombreNormalizado = String(nombre ?? "").trim();
  if (!nombreNormalizado) throw new Error("Ingresá un nombre para el manual.");
  if (nombreNormalizado.length > 140) throw new Error("El nombre no puede superar los 140 caracteres.");
  if (!(archivo instanceof File) || archivo.size <= 0) throw new Error("Seleccioná un archivo válido.");
  if (archivo.size > TAMANO_MAXIMO_MANUAL_BYTES) {
    throw new Error("El archivo supera el máximo permitido de 100 MiB.");
  }
  return nombreNormalizado;
}

async function eliminarObjetoSiExiste(ruta) {
  try {
    await deleteObject(ref(almacenamiento, ruta));
  } catch (error) {
    if (error?.code !== "storage/object-not-found") throw error;
  }
}

export async function obtenerManuales() {
  const resultado = await getDocs(collection(baseDatos, COLECCION_MANUALES));
  return resultado.docs
    .map((documento) => ({ id: documento.id, ...documento.data() }))
    .sort((a, b) => obtenerMilisegundos(b.subidoEn) - obtenerMilisegundos(a.subidoEn));
}

export async function guardarManual(nombre, archivo, alProgresar = () => {}) {
  const usuario = obtenerUsuarioActual();
  const nombreNormalizado = validarManual(nombre, archivo);
  const referenciaManual = doc(collection(baseDatos, COLECCION_MANUALES));
  const nombreSeguro = sanitizarNombreArchivo(archivo.name);
  const rutaAlmacenamiento = `${COLECCION_MANUALES}/${usuario.uid}/${referenciaManual.id}/${nombreSeguro}`;
  const referenciaArchivo = ref(almacenamiento, rutaAlmacenamiento);
  const tareaCarga = uploadBytesResumable(referenciaArchivo, archivo, {
    contentType: archivo.type || "application/octet-stream",
    customMetadata: {
      usuarioId: usuario.uid,
      manualId: referenciaManual.id,
      nombreOriginal: archivo.name,
      subidoPor: usuario.email || ""
    }
  });

  await new Promise((resolver, rechazar) => {
    tareaCarga.on(
      "state_changed",
      (instantanea) => {
        const progreso = instantanea.totalBytes > 0
          ? instantanea.bytesTransferred / instantanea.totalBytes * 100
          : 0;
        alProgresar(progreso);
      },
      rechazar,
      resolver
    );
  });

  try {
    await setDoc(referenciaManual, {
      nombre: nombreNormalizado,
      nombreOriginal: archivo.name,
      tipoContenido: archivo.type || "application/octet-stream",
      tamanoBytes: archivo.size,
      rutaAlmacenamiento,
      usuarioId: usuario.uid,
      subidoPor: usuario.email || "",
      subidoEn: serverTimestamp()
    });
  } catch (error) {
    await eliminarObjetoSiExiste(rutaAlmacenamiento).catch((errorLimpieza) => {
      console.error("No se pudo limpiar el archivo tras fallar el registro del manual:", errorLimpieza);
    });
    throw error;
  }

  return referenciaManual.id;
}

export async function eliminarManual(manual) {
  const usuario = obtenerUsuarioActual();
  if (!manual?.id || !manual?.rutaAlmacenamiento || manual.usuarioId !== usuario.uid) {
    throw new Error("No se pudo identificar el manual que querés eliminar.");
  }

  await eliminarObjetoSiExiste(manual.rutaAlmacenamiento);
  await deleteDoc(doc(baseDatos, `${COLECCION_MANUALES}/${manual.id}`));
}
