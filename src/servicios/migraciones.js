// Migraciones puntuales de datos existentes en Firestore.
// Cada migración cambia únicamente los campos expresamente indicados.

import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  writeBatch
} from "firebase/firestore";

import { baseDatos } from "../configuracion/firebase.js";

const CAMPO_MIGRACION_ESTADOS = "estadoEnElAireConvertidoAPendiente";
const TAMANO_MAXIMO_LOTE = 450;

function esEstadoEnElAire(estado) {
  const estadoNormalizado = String(estado ?? "")
    .trim()
    .toLocaleLowerCase("es-AR");

  return estadoNormalizado === "en_el_aire" || estadoNormalizado === "en el aire";
}

/**
 * Convierte una sola vez los estados históricos «En el aire» a «Pendiente».
 * Solo actualiza el campo `estado`; conserva fechas, importes, categoría,
 * observaciones, historial y archivos sin modificaciones.
 *
 * La migración es reanudable: si falla a mitad de camino, en el siguiente
 * inicio vuelve a buscar únicamente los registros que todavía tengan ese estado.
 */
export async function migrarEstadosEnElAireAPendiente() {
  const referenciaControlMigraciones = doc(baseDatos, "configuracion", "migraciones");
  const resultadoControl = await getDoc(referenciaControlMigraciones);
  const migracionAnterior = resultadoControl.exists()
    ? resultadoControl.data()?.[CAMPO_MIGRACION_ESTADOS]
    : null;

  if (migracionAnterior?.completada === true) {
    return {
      ejecutada: false,
      cantidadActualizada: 0
    };
  }

  const resultadoClientes = await getDocs(collection(baseDatos, "clientes"));
  let loteActual = writeBatch(baseDatos);
  let operacionesEnLote = 0;
  let cantidadActualizada = 0;

  for (const documentoCliente of resultadoClientes.docs) {
    const referenciaGestiones = collection(
      baseDatos,
      `clientes/${documentoCliente.id}/gestiones`
    );
    const resultadoGestiones = await getDocs(referenciaGestiones);

    for (const documentoGestion of resultadoGestiones.docs) {
      const datosGestion = documentoGestion.data();
      if (!esEstadoEnElAire(datosGestion.estado)) continue;

      // Deliberadamente no se actualizan actualizadoEn ni ningún otro campo.
      loteActual.update(documentoGestion.ref, { estado: "pendiente" });
      operacionesEnLote += 1;
      cantidadActualizada += 1;

      if (operacionesEnLote >= TAMANO_MAXIMO_LOTE) {
        await loteActual.commit();
        loteActual = writeBatch(baseDatos);
        operacionesEnLote = 0;
      }
    }
  }

  if (operacionesEnLote > 0) {
    await loteActual.commit();
  }

  // El marcador se escribe únicamente después de confirmar todos los lotes.
  // Si hubo un error antes, la migración podrá continuar en el próximo inicio.
  await setDoc(referenciaControlMigraciones, {
    [CAMPO_MIGRACION_ESTADOS]: {
      completada: true,
      cantidadActualizada,
      finalizadaEn: serverTimestamp()
    }
  }, { merge: true });

  return {
    ejecutada: true,
    cantidadActualizada
  };
}
