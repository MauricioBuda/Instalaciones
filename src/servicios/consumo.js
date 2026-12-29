import {
  arrayUnion,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc
} from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { baseDatos, funcionesFirebase } from "../configuracion/firebase.js";

const RUTA_CONFIGURACION = "configuracion/consumoFirebase";
const RUTA_FACTURACION = "sistema/consumoFirebaseFacturacion";

export const UMBRALES_CONSUMO_PREDETERMINADOS = Object.freeze({
  advertencia: 70,
  alta: 85,
  critica: 95
});

function validarUmbrales(umbrales) {
  const valores = {
    advertencia: Number(umbrales?.advertencia),
    alta: Number(umbrales?.alta),
    critica: Number(umbrales?.critica)
  };

  const validos = Object.values(valores).every((valor) =>
    Number.isFinite(valor) && valor >= 1 && valor <= 100
  ) && valores.advertencia < valores.alta && valores.alta < valores.critica;

  if (!validos) {
    throw new Error("Los umbrales deben estar entre 1 y 100 y ordenados de menor a mayor.");
  }

  return valores;
}

export async function obtenerConfiguracionConsumo() {
  const referencia = doc(baseDatos, RUTA_CONFIGURACION);
  const resultado = await getDoc(referencia);

  if (!resultado.exists()) {
    return {
      umbrales: { ...UMBRALES_CONSUMO_PREDETERMINADOS },
      alertasReconocidas: []
    };
  }

  const datos = resultado.data();
  return {
    umbrales: validarUmbrales({
      ...UMBRALES_CONSUMO_PREDETERMINADOS,
      ...(datos.umbrales || {})
    }),
    alertasReconocidas: Array.isArray(datos.alertasReconocidas)
      ? datos.alertasReconocidas.filter((identificador) => typeof identificador === "string")
      : []
  };
}

export async function guardarConfiguracionConsumo(umbrales) {
  const valoresValidados = validarUmbrales(umbrales);
  await setDoc(doc(baseDatos, RUTA_CONFIGURACION), {
    umbrales: valoresValidados,
    actualizadoEn: serverTimestamp()
  }, { merge: true });
  return valoresValidados;
}

export async function reconocerAlertasConsumo(identificadores) {
  const identificadoresValidos = [...new Set(
    (Array.isArray(identificadores) ? identificadores : [])
      .filter((identificador) => typeof identificador === "string" && identificador.length > 0)
  )];

  if (!identificadoresValidos.length) return;

  await setDoc(doc(baseDatos, RUTA_CONFIGURACION), {
    alertasReconocidas: arrayUnion(...identificadoresValidos),
    alertasReconocidasEn: serverTimestamp()
  }, { merge: true });
}

export async function consultarConsumoFirebase() {
  const funcion = httpsCallable(funcionesFirebase, "obtenerConsumoFirebase");
  const resultado = await funcion({});
  return resultado.data;
}

export function observarFacturacionConsumo(alCambiar, alFallar) {
  return onSnapshot(
    doc(baseDatos, RUTA_FACTURACION),
    (resultado) => alCambiar(resultado.exists() ? resultado.data() : null),
    (error) => {
      if (typeof alFallar === "function") alFallar(error);
    }
  );
}
