import { renderizarCabeceraNavegacion } from "../componentes/cabecera.js";

function escaparHTML(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, (caracter) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[caracter]);
}

function formatoNumero(valor, decimales = 0) {
  if (valor === null || valor === undefined || valor === "" || !Number.isFinite(Number(valor))) return "Sin datos";
  return new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: decimales
  }).format(Number(valor));
}

function formatoBytes(bytes) {
  if (bytes === null || bytes === undefined || bytes === "" || !Number.isFinite(Number(bytes))) return "Sin datos";
  const valor = Math.max(0, Number(bytes));
  if (valor < 1024) return `${formatoNumero(valor)} B`;
  const unidades = ["KB", "MB", "GB", "TB"];
  let indice = -1;
  let resultado = valor;
  do {
    resultado /= 1024;
    indice += 1;
  } while (resultado >= 1024 && indice < unidades.length - 1);
  return `${formatoNumero(resultado, 2)} ${unidades[indice]}`;
}

function formatoImporte(valor, moneda = "USD") {
  if (valor === null || valor === undefined || valor === "" || !Number.isFinite(Number(valor))) return "Sin datos";
  try {
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: moneda,
      maximumFractionDigits: 2
    }).format(Number(valor));
  } catch {
    return `${formatoNumero(valor, 2)} ${moneda}`;
  }
}

function formatoFechaHora(fecha) {
  if (!fecha) return "Fecha no informada";
  const valor = new Date(fecha);
  if (Number.isNaN(valor.getTime())) return "Fecha no disponible";
  const fechaYHora = new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "America/Argentina/Buenos_Aires"
  }).format(valor);
  return `${fechaYHora} hs.`;
}

/** Calcula la próxima medianoche del Pacífico y muestra su equivalente
 * en Buenos Aires. La diferencia cambia automáticamente con el horario
 * de verano de Estados Unidos (04:00 o 05:00 en Argentina).
 */
function obtenerHoraReinicioBuenosAires(fechaActual = new Date()) {
  const zonaPacifico = "America/Los_Angeles";
  const zonaBuenosAires = "America/Argentina/Buenos_Aires";
  const partesHoyPacifico = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: zonaPacifico,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(fechaActual).map((parte) => [parte.type, parte.value])
  );

  const fechaSiguientePacifico = new Date(Date.UTC(
    Number(partesHoyPacifico.year),
    Number(partesHoyPacifico.month) - 1,
    Number(partesHoyPacifico.day) + 1
  ));
  const medianochePacificoComoUTC = Date.UTC(
    fechaSiguientePacifico.getUTCFullYear(),
    fechaSiguientePacifico.getUTCMonth(),
    fechaSiguientePacifico.getUTCDate(),
    0, 0, 0
  );

  let instanteUTC = medianochePacificoComoUTC;
  const formatoPacifico = new Intl.DateTimeFormat("en-US", {
    timeZone: zonaPacifico,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  });

  for (let intento = 0; intento < 5; intento += 1) {
    const partesLocales = Object.fromEntries(
      formatoPacifico.formatToParts(new Date(instanteUTC))
        .map((parte) => [parte.type, parte.value])
    );
    const horaLocalRepresentadaComoUTC = Date.UTC(
      Number(partesLocales.year),
      Number(partesLocales.month) - 1,
      Number(partesLocales.day),
      Number(partesLocales.hour),
      Number(partesLocales.minute),
      Number(partesLocales.second)
    );
    const diferencia = medianochePacificoComoUTC - horaLocalRepresentadaComoUTC;
    instanteUTC += diferencia;
    if (diferencia === 0) break;
  }

  return new Intl.DateTimeFormat("es-AR", {
    timeZone: zonaBuenosAires,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).format(new Date(instanteUTC));
}

const RECOMENDACIONES_CONSUMO = {
  "firestore-lecturas": [
    "Identificá en Cloud Monitoring qué pantalla o proceso concentra las lecturas.",
    "Reducí consultas repetidas, aplicá filtros y paginación, y evitá mantener listeners sobre colecciones completas cuando no sean necesarios."
  ],
  "firestore-escrituras": [
    "Revisá formularios y automatizaciones que guardan datos varias veces sin cambios.",
    "Guardá solamente cuando haya modificaciones reales y agrupá escrituras relacionadas cuando corresponda."
  ],
  "firestore-eliminaciones": [
    "Revisá procesos de limpieza, importaciones y tareas que eliminan documentos en bloque.",
    "Pausá los procesos repetitivos hasta identificar su origen. No borres registros de clientes sin una copia de seguridad."
  ],
  "firestore-almacenamiento": [
    "Revisá documentos y datos históricos que ocupan espacio innecesario.",
    "Exportá o respaldá la información antes de eliminar datos; evitá borrar historiales comerciales o técnicos necesarios."
  ],
  "storage-gb-mes": [
    "Comprimí las fotografías antes de subirlas y reducí resolución o duración de videos cuando no afecte su utilidad técnica.",
    "Buscá duplicados y archivos que ya estén respaldados. Eliminá únicamente los que confirmes que no necesitás conservar."
  ],
  "presupuesto-real": [
    "Abrí Facturación de Google Cloud → Informes y agrupá los costos por servicio y SKU para identificar qué recurso está generando el gasto.",
    "Reducí o detené los recursos que no uses y revisá almacenamiento, transferencias y ejecuciones de Functions. El presupuesto avisa, pero no corta los cargos automáticamente."
  ],
  "presupuesto-prevision": [
    "Revisá en Facturación → Informes qué servicio está impulsando la previsión y compará los últimos días con el consumo habitual.",
    "Reducí el recurso responsable antes de que se materialice el gasto. El presupuesto no detiene automáticamente los cargos."
  ]
};

function obtenerRecomendacionesConsumo(clave) {
  return RECOMENDACIONES_CONSUMO[clave] || [
    "Abrí los informes de Facturación y Cloud Monitoring para identificar el servicio y el recurso que generan el aumento.",
    "Reducí o pausá únicamente el recurso responsable, después de verificar que no afecte datos o servicios necesarios."
  ];
}

function renderizarRecomendacionesConsumo(clave, compacta = false) {
  const recomendaciones = obtenerRecomendacionesConsumo(clave);
  return `
    <div class="recomendaciones-consumo ${compacta ? "recomendaciones-consumo--compactas" : ""}">
      <strong>Qué hacer para reducir este consumo</strong>
      <ol>${recomendaciones.map((recomendacion) => `<li>${escaparHTML(recomendacion)}</li>`).join("")}</ol>
    </div>
  `;
}

function obtenerClaseNivel(nivel) {
  return ({
    advertencia: "advertencia",
    alta: "alto",
    critica: "critico"
  })[nivel] || "normal";
}

function renderizarBarra(porcentaje, nivel = "normal") {
  const valido = porcentaje !== null && porcentaje !== undefined && porcentaje !== "" && Number.isFinite(Number(porcentaje));
  const valor = valido ? Math.max(0, Math.min(100, Number(porcentaje))) : 0;
  return `
    <div class="barra-consumo" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${valido ? Math.round(valor) : 0}" aria-label="Porcentaje de referencia utilizado">
      <span class="barra-consumo__relleno barra-consumo__relleno--${obtenerClaseNivel(nivel)}" style="width:${valor}%"></span>
    </div>
  `;
}

function renderizarIndicador(titulo, valor, porcentaje, detalle, nivel = "normal", claveRecomendacion = "") {
  const porcentajeValido = porcentaje !== null && porcentaje !== undefined && porcentaje !== "" && Number.isFinite(Number(porcentaje));
  const porcentajeTexto = porcentajeValido
    ? `${formatoNumero(porcentaje, 1)}%`
    : "Sin datos";
  const claseNivel = obtenerClaseNivel(nivel);
  const etiquetaNivel = ({ advertencia: "Advertencia", alto: "Alerta alta", critico: "Crítico" })[claseNivel] || "";
  return `
    <article class="tarjeta-indicador-consumo tarjeta-indicador-consumo--${claseNivel}" data-nivel-consumo="${claseNivel}">
      <div class="encabezado-indicador-consumo">
        <h3>${escaparHTML(titulo)}</h3>
        <div class="datos-nivel-indicador">
          ${etiquetaNivel ? `<span class="insignia-nivel-consumo insignia-nivel-consumo--${claseNivel}">${etiquetaNivel}</span>` : ""}
          <strong>${porcentajeTexto}</strong>
        </div>
      </div>
      <p class="valor-indicador-consumo">${escaparHTML(valor)}</p>
      ${renderizarBarra(porcentaje, nivel)}
      <p class="detalle-indicador-consumo">${escaparHTML(detalle)}</p>
      ${claseNivel !== "normal" && claveRecomendacion ? renderizarRecomendacionesConsumo(claveRecomendacion, true) : ""}
    </article>
  `;
}

function obtenerNivelPorcentaje(porcentaje, umbrales) {
  if (porcentaje === null || porcentaje === undefined || porcentaje === "" || !Number.isFinite(Number(porcentaje))) return "normal";
  if (porcentaje >= umbrales.critica) return "critica";
  if (porcentaje >= umbrales.alta) return "alta";
  if (porcentaje >= umbrales.advertencia) return "advertencia";
  return "normal";
}

function renderizarAlerta(alerta, reconocida) {
  const nivel = obtenerClaseNivel(alerta.severidad);
  return `
    <article class="tarjeta-alerta-consumo tarjeta-alerta-consumo--${nivel}">
      <div class="icono-alerta-consumo" aria-hidden="true">${alerta.severidad === "critica" ? "!" : alerta.severidad === "alta" ? "▲" : "i"}</div>
      <div class="contenido-alerta-consumo">
        <div class="encabezado-alerta-consumo">
          <h3>${escaparHTML(alerta.titulo)}</h3>
          <span class="insignia-alerta-consumo">${formatoNumero(alerta.porcentaje, 1)}% · ${escaparHTML(alerta.severidad)}</span>
        </div>
        <p>${escaparHTML(alerta.detalle)}</p>
        ${renderizarRecomendacionesConsumo(alerta.clave)}
        ${reconocida ? '<span class="estado-alerta-reconocida">Revisada</span>' : '<span class="estado-alerta-pendiente">Requiere revisión</span>'}
      </div>
    </article>
  `;
}

function renderizarErrorConfiguracion(error) {
  const mensaje = String(error?.message || "No se pudo consultar el consumo.");
  const esFuncionSinDesplegar = /not found|does not exist|not-found|functions\/not-found/i.test(`${error?.code || ""} ${mensaje}`);
  return `
    <section class="panel-estado-consumo panel-estado-consumo--error" role="alert">
      <h2>${esFuncionSinDesplegar ? "Falta desplegar el monitoreo" : "No se pudo consultar el consumo"}</h2>
      <p>${escaparHTML(esFuncionSinDesplegar
        ? "La función de monitoreo todavía no está desplegada. Revisá la guía de configuración incluida en documentacion/configuracion-consumo-y-alertas.md."
        : mensaje)}</p>
      <p class="texto-secundario-consumo">Los datos no se completan con estimaciones inventadas. Cuando se habiliten las APIs y los permisos, aparecerán aquí las métricas reales.</p>
    </section>
  `;
}

export function renderizarVistaConsumoFirebase(contenedor, usuario, datos, configuracion, error = null, cargando = false, editandoUmbrales = false) {
  const umbrales = configuracion?.umbrales || { advertencia: 70, alta: 85, critica: 95 };
  const alertas = Array.isArray(datos?.alertas) ? datos.alertas : [];
  const reconocidas = new Set(configuracion?.alertasReconocidas || []);
  const pendientes = alertas.filter((alerta) => !reconocidas.has(alerta.id));
  const firestore = datos?.firestore || {};
  const storage = datos?.storage || {};
  const facturacion = datos?.facturacion || null;
  const erroresMetricas = datos?.erroresMetricas || [];

  const lecturaPct = firestore.lecturasHoy == null ? null : firestore.lecturasHoy / (firestore.limitesReferencia?.lecturasDiarias || 50000) * 100;
  const escrituraPct = firestore.escriturasHoy == null ? null : firestore.escriturasHoy / (firestore.limitesReferencia?.escriturasDiarias || 20000) * 100;
  const eliminacionPct = firestore.eliminacionesHoy == null ? null : firestore.eliminacionesHoy / (firestore.limitesReferencia?.eliminacionesDiarias || 20000) * 100;
  const firestoreStoragePct = firestore.almacenamientoBytes == null ? null : firestore.almacenamientoBytes / (firestore.limitesReferencia?.almacenamientoBytes || 1024 ** 3) * 100;
  const presupuestoPct = facturacion?.importePresupuesto > 0
    ? facturacion.costoAcumulado / facturacion.importePresupuesto * 100
    : null;
  const horaReinicioBuenosAires = obtenerHoraReinicioBuenosAires();
  const prioridadNivel = { critica: 3, alta: 2, advertencia: 1 };
  const nivelMaximoActivo = alertas.reduce((maximo, alerta) =>
    (prioridadNivel[alerta.severidad] || 0) > (prioridadNivel[maximo] || 0) ? alerta.severidad : maximo,
    ""
  );
  const alertasFacturacion = alertas.filter((alerta) =>
    alerta.clave === "presupuesto-real" || alerta.clave === "presupuesto-prevision"
  );
  const nivelFacturacionActivo = alertasFacturacion.reduce((maximo, alerta) =>
    (prioridadNivel[alerta.severidad] || 0) > (prioridadNivel[maximo] || 0) ? alerta.severidad : maximo,
    ""
  );
  const claseNivelFacturacion = obtenerClaseNivel(
    nivelFacturacionActivo || obtenerNivelPorcentaje(presupuestoPct, umbrales)
  );

  const bloqueAlertas = alertas.length
    ? alertas.map((alerta) => renderizarAlerta(alerta, reconocidas.has(alerta.id))).join("")
    : '<div class="estado-vacio-consumo">No hay alertas activas en este momento.</div>';

  const errorMetricasHTML = erroresMetricas.length
    ? `<div class="aviso-metricas-parciales"><strong>Algunas métricas no pudieron consultarse.</strong><p>${erroresMetricas.map((item) => escaparHTML(item.clave)).join(" · ")}. Revisá los permisos Monitoring Viewer y la disponibilidad de cada métrica.</p></div>`
    : "";

  const datosHTML = datos ? `
    <section class="grupo-consumo">
      <div class="titulo-grupo-consumo"><div><p class="etiqueta-seccion">USO OPERATIVO</p><h2>Cloud Firestore</h2><p>Actividad del día y espacio ocupado por la base.</p></div></div>
      <div class="rejilla-indicadores-consumo">
        ${renderizarIndicador("Lecturas de documentos", `${formatoNumero(firestore.lecturasHoy)} / 50.000`, lecturaPct, `Cuota diaria. Se reinicia a las ${horaReinicioBuenosAires} hs (hora de Buenos Aires).`, obtenerNivelPorcentaje(lecturaPct, umbrales), "firestore-lecturas")}
        ${renderizarIndicador("Escrituras de documentos", `${formatoNumero(firestore.escriturasHoy)} / 20.000`, escrituraPct, `Cuota diaria. Se reinicia a las ${horaReinicioBuenosAires} hs (hora de Buenos Aires).`, obtenerNivelPorcentaje(escrituraPct, umbrales), "firestore-escrituras")}
        ${renderizarIndicador("Eliminaciones de documentos", `${formatoNumero(firestore.eliminacionesHoy)} / 20.000`, eliminacionPct, `Cuota diaria. Se reinicia a las ${horaReinicioBuenosAires} hs (hora de Buenos Aires).`, obtenerNivelPorcentaje(eliminacionPct, umbrales), "firestore-eliminaciones")}
        ${renderizarIndicador("Datos e índices almacenados", `${formatoBytes(firestore.almacenamientoBytes)} / 1 GiB`, firestoreStoragePct, "Tamaño medido por Cloud Monitoring.", obtenerNivelPorcentaje(firestoreStoragePct, umbrales), "firestore-almacenamiento")}
      </div>
      <p class="nota-consumo">${escaparHTML(firestore.nota || "Las métricas operativas pueden diferir de los datos de facturación.")}</p>
    </section>

    <section class="grupo-consumo">
      <div class="titulo-grupo-consumo"><div><p class="etiqueta-seccion">ALMACENAMIENTO DE ARCHIVOS</p><h2>Cloud Storage</h2><p>Bucket: ${escaparHTML(storage.bucket || "No identificado")}</p></div></div>
      <div class="rejilla-indicadores-consumo">
        ${renderizarIndicador("Espacio ocupado ahora", `${formatoBytes(storage.bytesAlmacenados)} · ${formatoNumero(storage.objetos)} objetos`, null, "Medición diaria del bucket; puede publicarse con demora.")}
        ${renderizarIndicador("Promedio estimado del mes", `${formatoBytes(storage.almacenamientoPromedioMesBytes)} / 5 GB-mes`, storage.porcentajeGbMes, "Estimación derivada de byte-segundos publicados diariamente.", obtenerNivelPorcentaje(storage.porcentajeGbMes, umbrales), "storage-gb-mes")}
        ${renderizarIndicador("Bytes enviados este mes", formatoBytes(storage.bytesEnviadosMes), null, "Dato informativo: no equivale por sí solo a egreso facturable.")}
        ${renderizarIndicador("Solicitudes este mes", formatoNumero(storage.solicitudesMes), null, "Recuento general; no separa operaciones de clase A y B.")}
      </div>
      <p class="nota-consumo">${escaparHTML(storage.nota || "Las métricas de Cloud Storage se miden por períodos diarios y pueden demorar.")}</p>
    </section>

    <section class="grupo-consumo">
      <div class="titulo-grupo-consumo"><div><p class="etiqueta-seccion">COSTOS DEL PROYECTO</p><h2>Facturación de Google Cloud</h2><p>Información recibida desde el presupuesto vinculado a Pub/Sub.</p></div></div>
      ${facturacion ? `
        <div class="tarjeta-facturacion-consumo tarjeta-facturacion-consumo--${claseNivelFacturacion}">
          <div><span>Presupuesto</span><strong>${formatoImporte(facturacion.importePresupuesto, facturacion.moneda)}</strong></div>
          <div><span>Costo acumulado informado</span><strong>${formatoImporte(facturacion.costoAcumulado, facturacion.moneda)}</strong></div>
          <div><span>Porcentaje utilizado</span><strong>${presupuestoPct == null ? "Sin datos" : `${formatoNumero(presupuestoPct, 1)}%`}</strong></div>
          ${renderizarBarra(presupuestoPct, obtenerNivelPorcentaje(presupuestoPct, umbrales))}
          <p>Último mensaje recibido: ${formatoFechaHora(facturacion.recibidaEn)}</p>
          <p class="nota-consumo">Los importes de Cloud Billing son estimaciones y pueden cambiar hasta que se finalice la factura.</p>
          ${presupuestoPct != null && obtenerNivelPorcentaje(presupuestoPct, umbrales) !== "normal" ? renderizarRecomendacionesConsumo("presupuesto-real") : ""}
        </div>
      ` : `
        <div class="panel-estado-consumo">
          <h3>A la espera del primer aviso de facturación</h3>
          <p>Cloud Billing todavía no envió una notificación al tema de Pub/Sub. Cuando llegue el primer mensaje, aparecerán el presupuesto, el costo acumulado y la previsión.</p>
          <p class="texto-secundario-consumo">Si ya vinculaste el tema al presupuesto, no necesitás repetir la configuración. Google puede demorar varias horas en emitir el primer aviso.</p>
        </div>
      `}
    </section>
  ` : "";

  const mensajeCargando = cargando ? '<div class="estado-cargando-consumo"><span class="indicador-carga" aria-hidden="true"></span><span>Consultando métricas de Firebase…</span></div>' : "";

  contenedor.innerHTML = `
    <div class="pagina-consumo-firebase">
      ${renderizarCabeceraNavegacion(usuario, "consumo-firebase", pendientes.length > 0)}
      <main class="contenido-consumo-firebase">
        <section class="encabezado-consumo-firebase">
          <div><p class="etiqueta-seccion">CONFIGURACIÓN</p><h1>Consumo y alertas</h1><p>Supervisá el uso de Firebase y los costos informados por Google Cloud.</p></div>
          <div class="acciones-consumo-firebase"><span class="actualizacion-consumo">${datos?.actualizadoEn ? `Actualizado: ${formatoFechaHora(datos.actualizadoEn)}` : "Sin actualización"}</span><button class="boton-secundario" type="button" data-accion="actualizar-consumo-firebase">Actualizar ahora</button></div>
        </section>

        ${mensajeCargando}
        ${error ? renderizarErrorConfiguracion(error) : ""}
        ${datos ? `${errorMetricasHTML}${nivelMaximoActivo ? `<section class="resumen-alerta-consumo resumen-alerta-consumo--${obtenerClaseNivel(nivelMaximoActivo)}" role="status"><strong>${alertas.length} alerta(s) activa(s): nivel ${nivelMaximoActivo === "critica" ? "crítico" : nivelMaximoActivo === "alta" ? "alto" : "de advertencia"}.</strong><span>Las tarjetas afectadas están resaltadas en rojo. Consultá las recomendaciones de cada alerta para reducir el consumo.</span></section>` : ""}${datosHTML}` : ""}

        <section class="grupo-consumo grupo-configuracion-alertas">
          <div class="titulo-grupo-consumo"><div><p class="etiqueta-seccion">PERSONALIZACIÓN</p><h2>Umbrales de alerta</h2><p>Estos porcentajes se aplican a las referencias de uso y al presupuesto conectado.</p></div></div>
          ${editandoUmbrales ? `
            <form class="formulario-umbrales-consumo" data-formulario="configuracion-consumo">
              <label class="campo-formulario"><span>Advertencia (%)</span><input name="advertencia" type="number" min="1" max="98" step="1" required value="${umbrales.advertencia}"></label>
              <label class="campo-formulario"><span>Alerta alta (%)</span><input name="alta" type="number" min="2" max="99" step="1" required value="${umbrales.alta}"></label>
              <label class="campo-formulario"><span>Crítica (%)</span><input name="critica" type="number" min="3" max="100" step="1" required value="${umbrales.critica}"></label>
              <div class="acciones-umbrales-consumo">
                <button class="boton-principal" type="submit">Guardar umbrales</button>
                <button class="boton-secundario" type="button" data-accion="cancelar-edicion-umbrales-consumo">Cancelar</button>
              </div>
            </form>
          ` : `
            <div class="resumen-umbrales-consumo">
              <div class="valor-umbral-consumo"><span>Advertencia</span><strong>${umbrales.advertencia}%</strong></div>
              <div class="valor-umbral-consumo"><span>Alerta alta</span><strong>${umbrales.alta}%</strong></div>
              <div class="valor-umbral-consumo"><span>Crítica</span><strong>${umbrales.critica}%</strong></div>
              <button class="boton-secundario" type="button" data-accion="editar-umbrales-consumo">Modificar umbrales</button>
            </div>
          `}
          <p class="nota-consumo">Los tres porcentajes deben mantenerse ordenados de menor a mayor. Los cambios se aplican a las próximas consultas de consumo.</p>
        </section>

        <section class="grupo-consumo">
          <div class="titulo-grupo-consumo titulo-grupo-alertas"><div><p class="etiqueta-seccion">SEGUIMIENTO</p><h2>Alertas registradas</h2><p>${pendientes.length ? `${pendientes.length} alerta(s) requieren revisión.` : "No hay alertas pendientes de revisar."}</p></div>${pendientes.length ? '<button class="boton-secundario" type="button" data-accion="reconocer-alertas-consumo">Marcar alertas como revisadas</button>' : ""}</div>
          <div class="lista-alertas-consumo">${bloqueAlertas}</div>
        </section>

        <section class="nota-importante-consumo">
          <strong>Importante sobre los avisos y la facturación</strong>
          <p>Cuando abrís Mis instalaciones, si hay alertas nuevas o pendientes aparece un aviso local durante 10 segundos. Podés cerrarlo antes con la X o entrar directamente al panel. No se utilizan notificaciones push.</p>
          <p>Las métricas de Firestore y Storage pueden tener demoras y no sustituyen el informe de facturación. Los presupuestos no detienen automáticamente los cargos.</p>
        </section>
      </main>
    </div>
  `;
}

export function renderizarModalAlertaConsumo(alertas) {
  const prioridadSeveridad = { critica: 3, alta: 2, advertencia: 1 };
  const alertasOrdenadas = [...alertas].sort((a, b) =>
    (prioridadSeveridad[b.severidad] || 0) - (prioridadSeveridad[a.severidad] || 0)
  );
  const cantidad = alertasOrdenadas.length;
  const severidadMaxima = alertasOrdenadas[0]?.severidad || "advertencia";
  const maximo = severidadMaxima === "critica"
    ? "crítico"
    : severidadMaxima === "alta" ? "alto" : "de advertencia";
  const clase = severidadMaxima === "critica" ? "critico" : severidadMaxima === "alta" ? "alto" : "advertencia";

  return `
    <aside class="aviso-alerta-consumo-local aviso-alerta-consumo-local--${clase}" role="alert" aria-live="assertive">
      <div class="aviso-alerta-consumo-local__encabezado">
        <span class="aviso-alerta-consumo-local__icono" aria-hidden="true">!</span>
        <div><strong>${cantidad === 1 ? "Alerta de consumo" : `${cantidad} alertas de consumo`}</strong><span>Nivel ${maximo}</span></div>
        <button class="aviso-alerta-consumo-local__cerrar" type="button" data-accion="cerrar-alerta-consumo-local" aria-label="Cerrar aviso" title="Cerrar">×</button>
      </div>
      <div class="aviso-alerta-consumo-local__lista">
        ${alertasOrdenadas.slice(0, 3).map((alerta) => `
          <div class="aviso-alerta-consumo-local__item">
            <strong>${escaparHTML(alerta.titulo)}</strong>
            <span>${formatoNumero(alerta.porcentaje, 1)}%</span>
          </div>
        `).join("")}
      </div>
      <p>Revisá el consumo para identificar qué recurso está aumentando y cómo reducirlo.</p>
      <button class="boton-principal aviso-alerta-consumo-local__accion" type="button" data-accion="abrir-consumo-desde-alerta">Ver consumo y alertas</button>
      <span class="aviso-alerta-consumo-local__tiempo" aria-hidden="true"></span>
    </aside>
  `;
}
