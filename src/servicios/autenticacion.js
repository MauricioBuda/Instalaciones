// ============================================
// IMPORTACIONES
// ============================================

import {
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from "firebase/auth";

import {
  autenticacion,
  proveedorGoogle
} from "../configuracion/firebase.js";


// ============================================
// CUENTA AUTORIZADA
// ============================================

const CORREO_AUTORIZADO = "mauricio.ariel.buda@gmail.com";


// ============================================
// COMPROBAR SI EL USUARIO ESTÁ AUTORIZADO
// ============================================

export function esCuentaAutorizada(usuario) {

  return Boolean(

    usuario &&

    typeof usuario.email === "string" &&

    usuario.email.trim().toLowerCase() === CORREO_AUTORIZADO &&

    usuario.emailVerified === true

  );

}


// ============================================
// INICIAR SESIÓN CON GOOGLE
// ============================================

export async function iniciarSesionConGoogle() {

  const resultado = await signInWithPopup(
    autenticacion,
    proveedorGoogle
  );

  if (!esCuentaAutorizada(resultado.user)) {

    const error = new Error(
      "La cuenta de Google no está autorizada."
    );

    error.code = "app/cuenta-no-autorizada";

    throw error;

  }

  return resultado.user;

}


// ============================================
// CERRAR SESIÓN
// ============================================

export function cerrarSesion() {

  return signOut(autenticacion);

}


// ============================================
// OBSERVAR CAMBIOS EN LA AUTENTICACIÓN
// ============================================

export function observarEstadoAutenticacion(
  alCambiar,
  alFallar
) {

  return onAuthStateChanged(
    autenticacion,
    alCambiar,
    alFallar
  );

}


// ============================================
// TRADUCIR ERRORES DE FIREBASE
// ============================================

export function obtenerMensajeErrorAutenticacion(error) {

  const mensajes = {

    "app/cuenta-no-autorizada":
      "La cuenta seleccionada no está autorizada para utilizar Mis instalaciones.",

    "auth/popup-closed-by-user":
      "Se cerró la ventana de Google antes de completar el inicio de sesión.",

    "auth/popup-blocked":
      "El navegador bloqueó la ventana de Google. Permití las ventanas emergentes para este sitio e intentá nuevamente.",

    "auth/cancelled-popup-request":
      "Ya hay una solicitud de inicio de sesión abierta. Completala o cerrala antes de volver a intentar.",

    "auth/unauthorized-domain":
      "Este dominio no está autorizado en Firebase Authentication.",

    "auth/operation-not-allowed":
      "El acceso con Google no está habilitado en el proyecto de Firebase.",

    "auth/network-request-failed":
      "No se pudo conectar con Firebase. Revisá la conexión a internet e intentá nuevamente."

  };

  return mensajes[error?.code] ||

    "No se pudo iniciar sesión. Revisá la conexión e intentá nuevamente.";

}