// ============================================
// CALCULADORA APROXIMADA DE ALMACENAMIENTO CCTV
// ============================================

const BITRATE_BASE_MEGABITS = Object.freeze({
  1: 1.2,
  2: 2.0,
  3: 3.0,
  4: 4.0,
  5: 5.0,
  8: 7.5,
  12: 11.0
});

const FACTOR_COMPRESION = Object.freeze({
  h264: 1,
  h265: 0.65,
  h265plus: 0.5
});

const FACTOR_ESCENA = Object.freeze({
  baja: 0.8,
  normal: 1,
  alta: 1.25
});

const CAPACIDADES_DISCO_TB = [1, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32];
const CAPACIDADES_TARJETA_GB = [32, 64, 128, 256, 512, 1024];

function numeroValido(valor, nombre, minimo, maximo) {
  const texto = String(valor ?? "").trim().replace(",", ".");
  const numero = Number(texto);
  if (!texto || !Number.isFinite(numero) || numero < minimo || numero > maximo) {
    throw new Error(`Revisá el campo «${nombre}». Debe estar entre ${minimo} y ${maximo}.`);
  }
  return numero;
}

function enteroValido(valor, nombre, minimo, maximo) {
  const numero = numeroValido(valor, nombre, minimo, maximo);
  if (!Number.isInteger(numero)) {
    throw new Error(`El campo «${nombre}» debe ser un número entero.`);
  }
  return numero;
}

function formatearRango(valorMinimo, valorMaximo, unidad) {
  const minimo = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 }).format(valorMinimo);
  const maximo = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 }).format(valorMaximo);
  return `entre ${minimo} y ${maximo} ${unidad}`;
}

function buscarCapacidadComercial(capacidades, minimoConMargen) {
  return capacidades.find((capacidad) => capacidad >= minimoConMargen) || null;
}

/**
 * Estima el almacenamiento a partir del bitrate cuando se conoce.
 * Si no se informa, usa una referencia orientativa por resolución,
 * códec, FPS y complejidad de escena. Siempre devuelve un rango.
 */
export function calcularAlmacenamientoCCTV(datos = {}) {
  const cantidadCamaras = enteroValido(datos.cantidadCamaras, "cantidad de cámaras", 1, 128);
  const diasGrabacion = enteroValido(datos.diasGrabacion, "días de grabación", 1, 365);
  const tecnologia = String(datos.tecnologia || "ip");
  const grabadora = String(datos.grabadora || "con");
  const resolucion = String(datos.resolucion || "4");
  const modoGrabacion = String(datos.modoGrabacion || "continua");
  const compresion = String(datos.compresion || "h265");
  const complejidadEscena = String(datos.complejidadEscena || "normal");
  const fps = enteroValido(datos.fps ?? 15, "FPS", 5, 30);

  if (!Object.hasOwn(BITRATE_BASE_MEGABITS, resolucion)) {
    throw new Error("Seleccioná una resolución válida.");
  }
  if (!Object.hasOwn(FACTOR_COMPRESION, compresion)) {
    throw new Error("Seleccioná un método de compresión válido.");
  }
  if (!Object.hasOwn(FACTOR_ESCENA, complejidadEscena)) {
    throw new Error("Seleccioná una complejidad de escena válida.");
  }
  if (!['ip', 'analogica'].includes(tecnologia)) {
    throw new Error("Seleccioná tecnología IP o analógica.");
  }
  if (!['continua', 'movimiento'].includes(modoGrabacion)) {
    throw new Error("Seleccioná grabación continua o por movimiento.");
  }

  const bitratePersonalizadoTexto = String(datos.bitrateMbps ?? "").trim().replace(",", ".");
  const tieneBitratePersonalizado = bitratePersonalizadoTexto !== "";
  let bitratePorCamaraMbps;

  if (tieneBitratePersonalizado) {
    bitratePorCamaraMbps = numeroValido(bitratePersonalizadoTexto, "bitrate por cámara (Mbps)", 0.1, 100);
  } else {
    bitratePorCamaraMbps = BITRATE_BASE_MEGABITS[resolucion]
      * FACTOR_COMPRESION[compresion]
      * (fps / 15)
      * FACTOR_ESCENA[complejidadEscena];
  }

  const porcentajeActividad = modoGrabacion === "movimiento"
    ? enteroValido(datos.porcentajeMovimiento ?? 30, "actividad de movimiento", 1, 100)
    : 100;

  // Mbps -> bytes por segundo; se agrega 12 % de margen operativo.
  const bytesBase = bitratePorCamaraMbps * 1_000_000 / 8
    * 86_400
    * diasGrabacion
    * cantidadCamaras
    * (porcentajeActividad / 100)
    * 1.12;

  // El resultado siempre es un rango porque escenas, ruido, movimiento,
  // firmware y configuración real pueden cambiar el bitrate efectivo.
  const factorMinimo = tieneBitratePersonalizado ? 0.85 : 0.8;
  const factorMaximo = tieneBitratePersonalizado ? 1.15 : 1.25;
  const bytesMinimos = bytesBase * factorMinimo;
  const bytesMaximos = bytesBase * factorMaximo;

  const esIpSinGrabadora = tecnologia === "ip" && grabadora === "sin";

  if (esIpSinGrabadora && cantidadCamaras !== 1) {
    throw new Error("Con memoria SD, la calculadora admite una sola cámara. Cambiá la cantidad a 1 o elegí Con grabadora.");
  }

  if (esIpSinGrabadora) {
    const gbMinimosPorCamara = bytesMinimos / cantidadCamaras / 1_000_000_000;
    const gbMaximosPorCamara = bytesMaximos / cantidadCamaras / 1_000_000_000;
    const capacidadSugerida = buscarCapacidadComercial(
      CAPACIDADES_TARJETA_GB,
      gbMaximosPorCamara * 1.1
    );

    return {
      destino: "tarjeta",
      cantidadCamaras,
      diasGrabacion,
      bitratePorCamaraMbps,
      bitrateEstimado: !tieneBitratePersonalizado,
      porcentajeActividad,
      rangoTexto: formatearRango(gbMinimosPorCamara, gbMaximosPorCamara, "GB por cámara"),
      capacidadSugerida,
      unidadesNecesarias: cantidadCamaras,
      resumenCapacidad: capacidadSugerida
        ? `Una tarjeta de ${capacidadSugerida} GB por cámara (${cantidadCamaras} tarjeta(s) en total).`
        : "La capacidad estimada supera 1 TB por cámara. Conviene evaluar una grabadora de red en lugar de tarjetas microSD.",
      advertencia: "Este resultado supone que cada cámara IP admite tarjeta microSD y que la tarjeta puede soportar el uso continuo. Verificá la capacidad máxima admitida por el modelo."
    };
  }

  const tbMinimos = bytesMinimos / 1_000_000_000_000;
  const tbMaximos = bytesMaximos / 1_000_000_000_000;
  const capacidadSugerida = buscarCapacidadComercial(
    CAPACIDADES_DISCO_TB,
    tbMaximos * 1.1
  );

  return {
    destino: "disco",
    cantidadCamaras,
    diasGrabacion,
    bitratePorCamaraMbps,
    bitrateEstimado: !tieneBitratePersonalizado,
    porcentajeActividad,
    rangoTexto: tbMaximos < 1
      ? formatearRango(bytesMinimos / 1_000_000_000, bytesMaximos / 1_000_000_000, "GB en total")
      : formatearRango(tbMinimos, tbMaximos, "TB en total"),
    capacidadSugerida,
    resumenCapacidad: capacidadSugerida
      ? `Un disco de ${capacidadSugerida} TB o superior.`
      : "La capacidad estimada supera 32 TB. Conviene dividir la carga entre varias grabadoras o volúmenes.",
    advertencia: tecnologia === "analogica"
      ? "El cálculo supone que las cámaras analógicas graban en un DVR/XVR. Confirmá que la grabadora admita la resolución y el códec seleccionados."
      : "El cálculo supone que las cámaras IP graban en una grabadora NVR. Confirmá que la grabadora admita la resolución y el códec seleccionados."
  };
}
