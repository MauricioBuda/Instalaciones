import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { logger } from "firebase-functions";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { onMessagePublished } from "firebase-functions/v2/pubsub";

initializeApp();

const REGION = "southamerica-east1";
const PROJECT_ID = process.env.GCLOUD_PROJECT || process.env.GCP_PROJECT || "instalaciones-fef33";
const CORREO_AUTORIZADO = "mauricio.ariel.buda@gmail.com";
const TEMA_FACTURACION = "alertas-facturacion-firebase";
const CUENTA_EJECUCION = `mis-instalaciones-consumo@${PROJECT_ID}.iam.gserviceaccount.com`;
const db = getFirestore();

const UMBRALES_PREDETERMINADOS = Object.freeze({
  advertencia: 70,
  alta: 85,
  critica: 95
});

const CUOTAS_REFERENCIA = Object.freeze({
  firestoreLecturasDiarias: 50000,
  firestoreEscriturasDiarias: 20000,
  firestoreEliminacionesDiarias: 20000,
  firestoreAlmacenamientoBytes: 1024 ** 3,
  storageAlmacenamientoBytesMes: 5 * 1024 ** 3
});

function comprobarCuentaAutorizada(request) {
  const correo = String(request.auth?.token?.email || "").trim().toLowerCase();
  const verificado = request.auth?.token?.email_verified === true;

  if (!request.auth || correo !== CORREO_AUTORIZADO || !verificado) {
    throw new HttpsError(
      "permission-denied",
      "Solo la cuenta autorizada y con correo verificado puede consultar estos datos."
    );
  }
}

function partesFechaZona(fecha, zona) {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: zona,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(fecha);
  return Object.fromEntries(partes.map((parte) => [parte.type, parte.value]));
}

/** Devuelve el instante UTC correspondiente a la medianoche del día del Pacífico.
 * La conversión iterativa evita errores de una hora en los días de cambio horario.
 */
function obtenerInicioDiaPacifico(fechaActual) {
  const zonaHoraria = "America/Los_Angeles";
  const fechaLocal = partesFechaZona(fechaActual, zonaHoraria);
  const medianocheLocalComoUTC = Date.UTC(
    Number(fechaLocal.year),
    Number(fechaLocal.month) - 1,
    Number(fechaLocal.day),
    0, 0, 0
  );

  let candidatoUTC = medianocheLocalComoUTC;
  const formatoCompleto = new Intl.DateTimeFormat("en-US", {
    timeZone: zonaHoraria,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  });

  for (let intento = 0; intento < 4; intento += 1) {
    const valores = Object.fromEntries(
      formatoCompleto.formatToParts(new Date(candidatoUTC))
        .map((parte) => [parte.type, parte.value])
    );
    const horaLocalRepresentadaComoUTC = Date.UTC(
      Number(valores.year),
      Number(valores.month) - 1,
      Number(valores.day),
      Number(valores.hour),
      Number(valores.minute),
      Number(valores.second)
    );
    const diferencia = medianocheLocalComoUTC - horaLocalRepresentadaComoUTC;
    candidatoUTC += diferencia;
    if (diferencia === 0) break;
  }

  return new Date(candidatoUTC);
}

function obtenerInicioMesUTC(fechaActual) {
  return new Date(Date.UTC(fechaActual.getUTCFullYear(), fechaActual.getUTCMonth(), 1));
}

function valorPunto(punto) {
  const valor = punto?.value || {};
  const candidato = valor.int64Value ?? valor.doubleValue ?? valor.boolValue;
  if (typeof candidato === "boolean") return candidato ? 1 : 0;
  const numero = Number(candidato);
  return Number.isFinite(numero) ? numero : 0;
}

function sumarTodosLosPuntos(series) {
  return series.reduce((total, serie) => {
    return total + (serie.points || []).reduce((subtotal, punto) => subtotal + valorPunto(punto), 0);
  }, 0);
}

function obtenerUltimoValor(series) {
  let suma = 0;
  let encontroValor = false;

  for (const serie of series) {
    const puntos = serie.points || [];
    if (!puntos.length) continue;
    const ultimo = puntos.reduce((masNuevo, punto) => {
      const tiempoActual = Date.parse(punto.interval?.endTime || punto.interval?.startTime || 0);
      const tiempoNuevo = Date.parse(masNuevo.interval?.endTime || masNuevo.interval?.startTime || 0);
      return tiempoActual > tiempoNuevo ? punto : masNuevo;
    });
    suma += valorPunto(ultimo);
    encontroValor = true;
  }

  return encontroValor ? suma : null;
}

async function obtenerTokenMonitoreo() {
  const respuesta = await fetch(
    "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token",
    { headers: { "Metadata-Flavor": "Google" } }
  );

  if (!respuesta.ok) {
    throw new Error(`No se pudo obtener el token de la cuenta de ejecución (${respuesta.status}).`);
  }

  const datos = await respuesta.json();
  if (!datos.access_token) throw new Error("La cuenta de ejecución no devolvió un token de acceso.");
  return datos.access_token;
}

async function consultarSerieTemporal({
  token,
  tipoMetrica,
  tipoRecurso,
  filtroRecurso = "",
  inicio,
  fin,
  periodoAlineacion = "3600s",
  alineador = "ALIGN_SUM"
}) {
  const partesFiltro = [
    `metric.type = "${tipoMetrica}"`,
    `resource.type = "${tipoRecurso}"`
  ];
  if (filtroRecurso) partesFiltro.push(filtroRecurso);

  const url = new URL(`https://monitoring.googleapis.com/v3/projects/${encodeURIComponent(PROJECT_ID)}/timeSeries`);
  url.searchParams.set("filter", partesFiltro.join(" AND "));
  url.searchParams.set("interval.startTime", inicio.toISOString());
  url.searchParams.set("interval.endTime", fin.toISOString());
  url.searchParams.set("view", "FULL");
  url.searchParams.set("pageSize", "10000");
  url.searchParams.set("aggregation.alignmentPeriod", periodoAlineacion);
  url.searchParams.set("aggregation.perSeriesAligner", alineador);
  url.searchParams.set("aggregation.crossSeriesReducer", "REDUCE_SUM");

  const respuesta = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!respuesta.ok) {
    const detalle = await respuesta.text();
    const error = new Error(`Cloud Monitoring ${respuesta.status}: ${detalle.slice(0, 600)}`);
    error.status = respuesta.status;
    throw error;
  }

  const datos = await respuesta.json();
  return datos.timeSeries || [];
}

function obtenerUmbrales(datos) {
  const candidatos = datos?.umbrales || {};
  const umbrales = {
    advertencia: Number(candidatos.advertencia ?? UMBRALES_PREDETERMINADOS.advertencia),
    alta: Number(candidatos.alta ?? UMBRALES_PREDETERMINADOS.alta),
    critica: Number(candidatos.critica ?? UMBRALES_PREDETERMINADOS.critica)
  };

  const valores = Object.values(umbrales);
  const validos = valores.every((valor) => Number.isFinite(valor) && valor >= 1 && valor <= 100)
    && umbrales.advertencia < umbrales.alta
    && umbrales.alta < umbrales.critica;

  return validos ? umbrales : { ...UMBRALES_PREDETERMINADOS };
}

function obtenerNivelAlerta(porcentaje, umbrales) {
  if (!Number.isFinite(porcentaje) || porcentaje < umbrales.advertencia) return null;
  if (porcentaje >= umbrales.critica) return "critica";
  if (porcentaje >= umbrales.alta) return "alta";
  return "advertencia";
}

function formatearPeriodoDiaPacifico(fecha) {
  const partes = partesFechaZona(fecha, "America/Los_Angeles");
  return `${partes.year}-${partes.month}-${partes.day}`;
}

function generarAlertas(metricas, facturacion, umbrales, ahora, periodoMes) {
  const alertas = [];
  const periodoDia = formatearPeriodoDiaPacifico(ahora);

  const referencias = [
    { clave: "firestore-lecturas", nombre: "Lecturas de Firestore", valor: metricas.firestore.lecturasHoy, limite: CUOTAS_REFERENCIA.firestoreLecturasDiarias, periodo: periodoDia, unidad: "lecturas" },
    { clave: "firestore-escrituras", nombre: "Escrituras de Firestore", valor: metricas.firestore.escriturasHoy, limite: CUOTAS_REFERENCIA.firestoreEscriturasDiarias, periodo: periodoDia, unidad: "escrituras" },
    { clave: "firestore-eliminaciones", nombre: "Eliminaciones de Firestore", valor: metricas.firestore.eliminacionesHoy, limite: CUOTAS_REFERENCIA.firestoreEliminacionesDiarias, periodo: periodoDia, unidad: "eliminaciones" },
    { clave: "firestore-almacenamiento", nombre: "Almacenamiento de Firestore", valor: metricas.firestore.almacenamientoBytes, limite: CUOTAS_REFERENCIA.firestoreAlmacenamientoBytes, periodo: periodoMes, unidad: "bytes" },
    { clave: "storage-gb-mes", nombre: "Consumo de almacenamiento de Cloud Storage", valor: metricas.storage.porcentajeGbMes, limite: 100, periodo: periodoMes, unidad: "porcentaje de 5 GB-mes" }
  ];

  for (const referencia of referencias) {
    if (referencia.valor === null || referencia.valor === undefined) continue;
    const porcentaje = referencia.unidad === "porcentaje de 5 GB-mes"
      ? referencia.valor
      : (referencia.valor / referencia.limite) * 100;
    const severidad = obtenerNivelAlerta(porcentaje, umbrales);
    if (!severidad) continue;

    alertas.push({
      id: `${referencia.periodo}:${referencia.clave}:${severidad}`,
      clave: referencia.clave,
      titulo: referencia.nombre,
      severidad,
      porcentaje: Math.round(porcentaje * 10) / 10,
      detalle: `El uso estimado alcanzó ${Math.round(porcentaje * 10) / 10}% de la referencia gratuita o configurada.`,
      valor: referencia.valor,
      limite: referencia.limite,
      periodo: referencia.periodo
    });
  }

  const presupuesto = facturacion?.budgetAmount > 0 ? Number(facturacion.budgetAmount) : null;
  const costo = Number(facturacion?.costAmount);
  const inicioPeriodoPresupuesto = facturacion?.costIntervalStart
    ? String(facturacion.costIntervalStart).slice(0, 10)
    : periodoMes;

  if (presupuesto && Number.isFinite(costo)) {
    const porcentaje = costo / presupuesto * 100;
    const severidad = obtenerNivelAlerta(porcentaje, umbrales);
    if (severidad) {
      alertas.push({
        id: `${inicioPeriodoPresupuesto}:presupuesto-real:${severidad}`,
        clave: "presupuesto-real",
        titulo: "Presupuesto de Google Cloud",
        severidad,
        porcentaje: Math.round(porcentaje * 10) / 10,
        detalle: `El costo informado equivale al ${Math.round(porcentaje * 10) / 10}% del presupuesto.`,
        valor: costo,
        limite: presupuesto,
        moneda: facturacion.currencyCode || "USD",
        periodo: inicioPeriodoPresupuesto
      });
    }
  }

  // Cloud Billing entrega el umbral de previsión superado como fracción
  // (por ejemplo, 0.85 representa el 85%). Se compara con los umbrales
  // definidos en Mis instalaciones; no se fuerza una alerta si aún no
  // se alcanzó el umbral de advertencia configurado.
  const umbralPrevision = Number(facturacion?.forecastThresholdExceeded);
  if (Number.isFinite(umbralPrevision) && umbralPrevision > 0) {
    const porcentaje = umbralPrevision <= 1 ? umbralPrevision * 100 : umbralPrevision;
    const severidad = obtenerNivelAlerta(porcentaje, umbrales);
    if (severidad) {
      alertas.push({
        id: `${inicioPeriodoPresupuesto}:presupuesto-prevision:${Math.round(porcentaje)}:${severidad}`,
        clave: "presupuesto-prevision",
        titulo: "Previsión del presupuesto",
        severidad,
        porcentaje: Math.round(porcentaje * 10) / 10,
        detalle: `Cloud Billing informó que la previsión superó el umbral configurado de ${Math.round(porcentaje * 10) / 10}%.`,
        periodo: inicioPeriodoPresupuesto
      });
    }
  }

  return alertas;
}

async function leerMetricaSegura(token, opciones, modo) {
  try {
    const series = await consultarSerieTemporal({ token, ...opciones });
    return {
      valor: modo === "ultimo" ? obtenerUltimoValor(series) : sumarTodosLosPuntos(series),
      error: null
    };
  } catch (error) {
    logger.warn("No se pudo leer una métrica de Cloud Monitoring", {
      tipoMetrica: opciones.tipoMetrica,
      mensaje: error.message
    });
    return { valor: null, error: error.message, estado: error.status || null };
  }
}

export const obtenerConsumoFirebase = onCall(
  {
    region: REGION,
    memory: "256MiB",
    timeoutSeconds: 120,
    maxInstances: 1,
    serviceAccount: CUENTA_EJECUCION
  },
  async (request) => {
    comprobarCuentaAutorizada(request);

    const ahora = new Date();
    const inicioDia = obtenerInicioDiaPacifico(ahora);
    const inicioMes = obtenerInicioMesUTC(ahora);
    const bucket = getStorage().bucket();
    const bucketNombre = bucket.name;
    const token = await obtenerTokenMonitoreo();

    const documentoConfiguracion = await db.doc("configuracion/consumoFirebase").get();
    const umbrales = obtenerUmbrales(documentoConfiguracion.exists ? documentoConfiguracion.data() : null);
    const filtroBucket = `resource.labels.bucket_name = "${bucketNombre.replace(/\\/g, "\\\\").replace(/"/g, "\\\"")}"`;

    const filtroFirestore = "";
    const filtroStorage = filtroBucket;
    const haceSieteDias = new Date(ahora.getTime() - 7 * 24 * 60 * 60 * 1000);

    const definicionesMetricas = [
      {
        clave: "firestoreLecturas",
        opciones: { tipoMetrica: "firestore.googleapis.com/document/read_ops_count", tipoRecurso: "firestore.googleapis.com/Database", filtroRecurso: filtroFirestore, inicio: inicioDia, fin: ahora, periodoAlineacion: "3600s", alineador: "ALIGN_SUM" },
        modo: "suma"
      },
      {
        clave: "firestoreEscrituras",
        opciones: { tipoMetrica: "firestore.googleapis.com/document/write_ops_count", tipoRecurso: "firestore.googleapis.com/Database", filtroRecurso: filtroFirestore, inicio: inicioDia, fin: ahora, periodoAlineacion: "3600s", alineador: "ALIGN_SUM" },
        modo: "suma"
      },
      {
        clave: "firestoreEliminaciones",
        opciones: { tipoMetrica: "firestore.googleapis.com/document/delete_ops_count", tipoRecurso: "firestore.googleapis.com/Database", filtroRecurso: filtroFirestore, inicio: inicioDia, fin: ahora, periodoAlineacion: "3600s", alineador: "ALIGN_SUM" },
        modo: "suma"
      },
      {
        clave: "firestoreAlmacenamiento",
        opciones: { tipoMetrica: "firestore.googleapis.com/storage/data_and_index_storage_bytes", tipoRecurso: "firestore.googleapis.com/Database", filtroRecurso: filtroFirestore, inicio: haceSieteDias, fin: ahora, periodoAlineacion: "3600s", alineador: "ALIGN_MAX" },
        modo: "ultimo"
      },
      {
        clave: "storageBytes",
        opciones: { tipoMetrica: "storage.googleapis.com/storage/v2/total_bytes", tipoRecurso: "gcs_bucket", filtroRecurso: filtroStorage, inicio: haceSieteDias, fin: ahora, periodoAlineacion: "86400s", alineador: "ALIGN_MAX" },
        modo: "ultimo"
      },
      {
        clave: "storageObjetos",
        opciones: { tipoMetrica: "storage.googleapis.com/storage/v2/total_count", tipoRecurso: "gcs_bucket", filtroRecurso: filtroStorage, inicio: haceSieteDias, fin: ahora, periodoAlineacion: "86400s", alineador: "ALIGN_MAX" },
        modo: "ultimo"
      },
      {
        clave: "storageByteSeconds",
        opciones: { tipoMetrica: "storage.googleapis.com/storage/v2/total_byte_seconds", tipoRecurso: "gcs_bucket", filtroRecurso: filtroStorage, inicio: inicioMes, fin: ahora, periodoAlineacion: "86400s", alineador: "ALIGN_MAX" },
        modo: "suma"
      },
      {
        clave: "storageBytesEnviados",
        opciones: { tipoMetrica: "storage.googleapis.com/network/sent_bytes_count", tipoRecurso: "gcs_bucket", filtroRecurso: filtroStorage, inicio: inicioMes, fin: ahora, periodoAlineacion: "3600s", alineador: "ALIGN_SUM" },
        modo: "suma"
      },
      {
        clave: "storageSolicitudes",
        opciones: { tipoMetrica: "storage.googleapis.com/api/request_count", tipoRecurso: "gcs_bucket", filtroRecurso: filtroStorage, inicio: inicioMes, fin: ahora, periodoAlineacion: "3600s", alineador: "ALIGN_SUM" },
        modo: "suma"
      }
    ];

    const resultados = await Promise.all(definicionesMetricas.map((definicion) =>
      leerMetricaSegura(token, definicion.opciones, definicion.modo)
    ));

    const mediciones = Object.fromEntries(definicionesMetricas.map((definicion, indice) => [
      definicion.clave,
      resultados[indice]
    ]));
    const erroresMetricas = Object.entries(mediciones)
      .filter(([, resultado]) => resultado.error)
      .map(([clave, resultado]) => ({ clave, estado: resultado.estado, mensaje: resultado.error }));

    if (erroresMetricas.length === definicionesMetricas.length) {
      const hayPermisos = erroresMetricas.some((error) => error.estado === 403);
      throw new HttpsError(
        "failed-precondition",
        hayPermisos
          ? "Cloud Monitoring está activo, pero la cuenta de ejecución necesita el rol Monitoring Viewer (roles/monitoring.viewer)."
          : "No se pudieron leer métricas de Cloud Monitoring. Verificá que la API Cloud Monitoring esté habilitada y que la cuenta de ejecución tenga permisos de lectura."
      );
    }

    const leerValor = (clave) => mediciones[clave]?.valor ?? null;
    const bytesStorage = leerValor("storageBytes");
    const byteSeconds = leerValor("storageByteSeconds");
    const segundosTranscurridosMes = Math.max(1, (ahora.getTime() - inicioMes.getTime()) / 1000);
    const almacenamientoPromedioMes = byteSeconds === null ? null : byteSeconds / segundosTranscurridosMes;
    const porcentajeGbMes = almacenamientoPromedioMes === null
      ? null
      : almacenamientoPromedioMes / CUOTAS_REFERENCIA.storageAlmacenamientoBytesMes * 100;

    const resumenFirestore = {
      lecturasHoy: leerValor("firestoreLecturas"),
      escriturasHoy: leerValor("firestoreEscrituras"),
      eliminacionesHoy: leerValor("firestoreEliminaciones"),
      almacenamientoBytes: leerValor("firestoreAlmacenamiento"),
      limitesReferencia: {
        lecturasDiarias: CUOTAS_REFERENCIA.firestoreLecturasDiarias,
        escriturasDiarias: CUOTAS_REFERENCIA.firestoreEscriturasDiarias,
        eliminacionesDiarias: CUOTAS_REFERENCIA.firestoreEliminacionesDiarias,
        almacenamientoBytes: CUOTAS_REFERENCIA.firestoreAlmacenamientoBytes
      },
      periodoDesde: inicioDia.toISOString(),
      nota: "Las métricas de actividad de Firestore son estimaciones operativas; no equivalen exactamente a las operaciones facturadas."
    };

    const resumenStorage = {
      bytesAlmacenados: bytesStorage,
      objetos: leerValor("storageObjetos"),
      byteSecondsMes: byteSeconds,
      almacenamientoPromedioMesBytes: almacenamientoPromedioMes,
      porcentajeGbMes,
      bytesEnviadosMes: leerValor("storageBytesEnviados"),
      solicitudesMes: leerValor("storageSolicitudes"),
      limitesReferencia: {
        almacenamientoGbMesBytes: CUOTAS_REFERENCIA.storageAlmacenamientoBytesMes
      },
      bucket: bucketNombre,
      regionElegibleNivelGratuito: true,
      nota: "Los bytes almacenados son una medición diaria. El porcentaje GB-mes se estima a partir de byte-segundos; Cloud Storage puede demorar en publicar estas métricas. Los bytes enviados no representan por sí solos el tráfico facturable ni la elegibilidad de destino del nivel gratuito."
    };

    const documentoFacturacion = await db.doc("sistema/consumoFirebaseFacturacion").get();
    const facturacion = documentoFacturacion.exists ? documentoFacturacion.data() : null;
    const periodoMes = `${ahora.getUTCFullYear()}-${String(ahora.getUTCMonth() + 1).padStart(2, "0")}`;
    const metricas = { firestore: resumenFirestore, storage: resumenStorage };
    const alertas = generarAlertas(metricas, facturacion, umbrales, ahora, periodoMes);

    return {
      proyecto: PROJECT_ID,
      actualizadoEn: ahora.toISOString(),
      periodoMes,
      firestore: resumenFirestore,
      storage: resumenStorage,
      facturacion: facturacion ? {
        presupuestoNombre: facturacion.budgetDisplayName || "Presupuesto de Google Cloud",
        costoAcumulado: Number(facturacion.costAmount) || 0,
        importePresupuesto: Number(facturacion.budgetAmount) || 0,
        moneda: facturacion.currencyCode || "USD",
        fechaInicioPeriodo: facturacion.costIntervalStart || null,
        umbralRealInformado: facturacion.alertThresholdExceeded ?? null,
        umbralPrevisionInformado: facturacion.forecastThresholdExceeded ?? null,
        recibidaEn: facturacion.recibidoEn?.toDate?.()?.toISOString?.() || null,
        fuente: "Cloud Billing / Pub/Sub"
      } : null,
      umbrales,
      alertas,
      erroresMetricas
    };
  }
);

export const registrarNotificacionFacturacionFirebase = onMessagePublished(
  {
    topic: TEMA_FACTURACION,
    region: REGION,
    retry: true,
    maxInstances: 1,
    serviceAccount: CUENTA_EJECUCION
  },
  async (evento) => {
    const mensaje = evento.data?.message || {};
    let datos = mensaje.json;

    if (!datos && mensaje.data) {
      try {
        datos = JSON.parse(Buffer.from(mensaje.data, "base64").toString("utf8"));
      } catch (error) {
        logger.error("La notificación de Cloud Billing no contiene JSON válido.", error);
        return;
      }
    }

    if (!datos || typeof datos !== "object") {
      logger.warn("Se recibió una notificación de presupuesto sin contenido JSON.");
      return;
    }

    const tiempoPublicacion = Date.parse(evento.time || mensaje.publishTime || new Date().toISOString());
    const referencia = db.doc("sistema/consumoFirebaseFacturacion");
    const atributos = mensaje.attributes || {};

    await db.runTransaction(async (transaccion) => {
      const documentoActual = await transaccion.get(referencia);
      const tiempoAnterior = Number(documentoActual.data()?.publicadaEnEpochMs || 0);
      if (tiempoPublicacion < tiempoAnterior) {
        logger.info("Se ignoró una notificación de presupuesto más antigua que la ya almacenada.");
        return;
      }

      transaccion.set(referencia, {
        budgetDisplayName: String(datos.budgetDisplayName || "Presupuesto de Google Cloud"),
        costAmount: Number(datos.costAmount) || 0,
        budgetAmount: Number(datos.budgetAmount) || 0,
        currencyCode: String(datos.currencyCode || "USD"),
        costIntervalStart: datos.costIntervalStart || null,
        budgetAmountType: datos.budgetAmountType || null,
        alertThresholdExceeded: datos.alertThresholdExceeded ?? null,
        forecastThresholdExceeded: datos.forecastThresholdExceeded ?? null,
        billingAccountId: atributos.billingAccountId || null,
        budgetId: atributos.budgetId || null,
        schemaVersion: atributos.schemaVersion || null,
        sourceEventId: evento.id || null,
        publicadaEnEpochMs: Number.isFinite(tiempoPublicacion) ? tiempoPublicacion : Date.now(),
        recibidoEn: FieldValue.serverTimestamp()
      }, { merge: false });
    });
  }
);
