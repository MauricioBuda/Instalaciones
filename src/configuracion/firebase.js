// ============================================
// IMPORTACIONES DE FIREBASE
// ============================================

import {
  initializeApp,
  getApps,
  getApp
} from "firebase/app";

import {
  getAuth,
  GoogleAuthProvider
} from "firebase/auth";

import {
  getFirestore
} from "firebase/firestore";

import {
  getStorage
} from "firebase/storage";

import {
  getFunctions
} from "firebase/functions";


// ============================================
// CONFIGURACIÓN DEL PROYECTO
// ============================================

const configuracionFirebase = {

  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,

  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,

  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,

  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,

  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,

  appId: import.meta.env.VITE_FIREBASE_APP_ID

};


// ============================================
// VALIDACIÓN DE VARIABLES DE ENTORNO
// ============================================

const variablesFirebaseFaltantes = Object.entries(configuracionFirebase)

  .filter(([, valor]) =>
    typeof valor !== "string" || valor.trim() === ""
  )

  .map(([nombre]) => nombre);


if (variablesFirebaseFaltantes.length > 0) {

  throw new Error(
    `Faltan variables de configuración de Firebase: ${variablesFirebaseFaltantes.join(", ")}`
  );

}


// ============================================
// INICIALIZACIÓN DE FIREBASE
// ============================================

const aplicacionFirebase = getApps().length > 0
  ? getApp()
  : initializeApp(configuracionFirebase);


// ============================================
// FIREBASE AUTHENTICATION
// ============================================

export const autenticacion = getAuth(aplicacionFirebase);


// Proveedor de inicio de sesión con Google

export const proveedorGoogle = new GoogleAuthProvider();

proveedorGoogle.setCustomParameters({
  prompt: "select_account"
});


// ============================================
// CLOUD FIRESTORE
// ============================================

export const baseDatos = getFirestore(aplicacionFirebase);


// ============================================
// CLOUD STORAGE
// ============================================

export const almacenamiento = getStorage(aplicacionFirebase);

// ============================================
// CLOUD FUNCTIONS
// ============================================

export const funcionesFirebase = getFunctions(
  aplicacionFirebase,
  "southamerica-east1"
);
