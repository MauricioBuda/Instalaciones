import { renderizarCabeceraNavegacion } from "../componentes/cabecera.js";
import { TAMANO_MAXIMO_MANUAL_BYTES } from "../servicios/manuales.js";

function escaparHTML(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, (caracter) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[caracter]);
}

function obtenerFechaManual(fecha) {
  if (!fecha) return "Fecha no disponible";
  const valor = typeof fecha.toDate === "function" ? fecha.toDate() : new Date(fecha);
  if (Number.isNaN(valor.getTime())) return "Fecha no disponible";
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "America/Argentina/Buenos_Aires"
  }).format(valor) + " hs.";
}

function filtrarManuales(manuales, busqueda) {
  const texto = String(busqueda || "").trim().toLocaleLowerCase("es-AR");
  if (!texto) return manuales;
  return manuales.filter((manual) => String(manual.nombre || "")
    .toLocaleLowerCase("es-AR").includes(texto));
}

function renderizarTarjetaHerramienta({ numero, icono, titulo, descripcion, accion, textoAccion, clase = "" }) {
  return `
    <article class="tarjeta-herramienta ${clase}">
      <div class="icono-tarjeta-herramienta" aria-hidden="true">${icono}</div>
      <span class="numero-herramienta">${numero}</span>
      <h2>${titulo}</h2>
      <p>${descripcion}</p>
      <button class="boton-enlace" type="button" data-accion="${accion}">${textoAccion} <span aria-hidden="true">→</span></button>
    </article>
  `;
}

function renderizarInicioHerramientas() {
  return `
    <section class="encabezado-modulo encabezado-modulo--herramientas">
      <div><p class="etiqueta-seccion">RECURSOS DE TRABAJO</p><h1>Herramientas</h1><p>Manuales, comprobación de puertos y cálculo de almacenamiento para videovigilancia.</p></div>
    </section>
    <main class="contenido-modulo contenido-herramientas">
      <div class="rejilla-herramientas">
        ${renderizarTarjetaHerramienta({
          numero: "01", icono: "▤", titulo: "Manuales",
          descripcion: "Guardá manuales y documentación técnica en un solo lugar, con búsqueda por nombre.",
          accion: "abrir-manuales", textoAccion: "Abrir manuales", clase: "tarjeta-herramienta--manuales"
        })}
        <article class="tarjeta-herramienta tarjeta-herramienta--puertos">
          <div class="icono-tarjeta-herramienta" aria-hidden="true">⇄</div>
          <span class="numero-herramienta">02</span>
          <h2>Chequeo de puertos</h2>
          <p>Comprobá si un puerto está accesible desde Internet usando una herramienta externa.</p>
          <a class="boton-enlace" href="https://ping.eu/port-chk/" target="_blank" rel="noopener noreferrer">Abrir Ping.eu <span aria-hidden="true">↗</span></a>
        </article>
        ${renderizarTarjetaHerramienta({
          numero: "03", icono: "▦", titulo: "Calculadora de almacenamiento",
          descripcion: "Estimá la capacidad de tarjeta o disco según cámaras, resolución, compresión y días de grabación.",
          accion: "abrir-calculadora-almacenamiento", textoAccion: "Abrir calculadora", clase: "tarjeta-herramienta--calculadora"
        })}
      </div>
    </main>
  `;
}

function renderizarTarjetaManual(manual) {
  return `
    <article class="tarjeta-manual">
      <div class="icono-manual" aria-hidden="true">▤</div>
      <div class="datos-manual">
        <h3>${escaparHTML(manual.nombre || "Manual sin nombre")}</h3>
        <p>Subido: ${escaparHTML(obtenerFechaManual(manual.subidoEn))}</p>
      </div>
      <div class="acciones-manual">
        <button class="boton-secundario boton-secundario--compacto" type="button" data-accion="abrir-manual" data-manual-id="${escaparHTML(manual.id)}">Abrir</button>
        <button class="boton-peligro boton-peligro--compacto" type="button" data-accion="eliminar-manual" data-manual-id="${escaparHTML(manual.id)}" aria-label="Eliminar ${escaparHTML(manual.nombre || "manual")}">Eliminar</button>
      </div>
    </article>
  `;
}

function renderizarVistaManuales(manuales, busqueda) {
  const manualesFiltrados = filtrarManuales(manuales, busqueda);
  const listado = manualesFiltrados.length
    ? manualesFiltrados.map(renderizarTarjetaManual).join("")
    : `<div class="estado-vacio-clientes estado-vacio-herramientas"><span class="icono-vacio" aria-hidden="true">▤</span><h2>${manuales.length ? "No hay manuales que coincidan" : "Todavía no cargaste manuales"}</h2><p>${manuales.length ? "Probá con otro nombre." : "Usá el botón + para agregar tu primer manual."}</p></div>`;

  return `
    <section class="encabezado-modulo encabezado-modulo--subherramienta">
      <div><p class="etiqueta-seccion">HERRAMIENTAS</p><h1>Manuales</h1><p>Documentación técnica guardada de forma privada.</p></div>
      <button class="boton-principal" type="button" data-accion="nuevo-manual">＋ Agregar manual</button>
    </section>
    <main class="contenido-modulo contenido-manuales">
      <button class="enlace-volver-herramientas" type="button" data-accion="volver-herramientas">← Volver a Herramientas</button>
      <section class="panel-filtros panel-filtros--manuales" aria-label="Buscar manuales">
        <label class="campo-busqueda"><span aria-hidden="true">⌕</span><input id="busquedaManuales" type="search" value="${escaparHTML(busqueda)}" placeholder="Buscar por nombre del manual" autocomplete="off"></label>
      </section>
      <div class="barra-resultado-instalaciones"><strong>${manualesFiltrados.length}</strong><span>${manualesFiltrados.length === 1 ? "manual encontrado" : "manuales encontrados"}</span></div>
      <section class="lista-manuales" aria-label="Manuales guardados">${listado}</section>
    </main>
  `;
}

function renderizarCampoGrabadora(datos) {
  const tecnologia = datos.tecnologia || "ip";
  return `
    <label class="campo-formulario" id="grupoGrabadoraCalculadora" ${tecnologia === "ip" ? "" : "hidden"}>
      <span>Grabación IP <strong>*</strong></span>
      <select name="grabadora" id="grabadoraCalculadora">
        <option value="con" ${datos.grabadora !== "sin" ? "selected" : ""}>Con grabadora (NVR)</option>
        <option value="sin" ${datos.grabadora === "sin" ? "selected" : ""}>Con memoria SD (en la cámara)</option>
      </select>
      <small id="ayudaMemoriaSDCalculadora" ${datos.grabadora === "sin" ? "" : "hidden"}>Con memoria SD, la calculadora admite una sola cámara.</small>
    </label>
  `;
}

function renderizarVistaCalculadora(datos, resultado) {
  return `
    <section class="encabezado-modulo encabezado-modulo--subherramienta">
      <div><p class="etiqueta-seccion">HERRAMIENTAS</p><h1>Calculadora de almacenamiento</h1><p>Estimá el espacio necesario para conservar las grabaciones de tus cámaras.</p></div>
    </section>
    <main class="contenido-modulo contenido-calculadora">
      <button class="enlace-volver-herramientas" type="button" data-accion="volver-herramientas">← Volver a Herramientas</button>
      <form class="formulario-calculadora" data-formulario="calculadora-almacenamiento">
        <section class="bloque-calculadora">
          <h2>1. Sistema de cámaras</h2>
          <div class="rejilla-formulario">
            <label class="campo-formulario"><span>Cantidad de cámaras <strong>*</strong></span><input name="cantidadCamaras" id="cantidadCamarasCalculadora" type="number" min="1" max="${datos.tecnologia !== "analogica" && datos.grabadora === "sin" ? "1" : "128"}" step="1" required value="${escaparHTML(datos.tecnologia !== "analogica" && datos.grabadora === "sin" ? 1 : (datos.cantidadCamaras ?? 1))}"></label>
            <label class="campo-formulario"><span>Tecnología <strong>*</strong></span><select name="tecnologia" id="tecnologiaCalculadora"><option value="ip" ${datos.tecnologia !== "analogica" ? "selected" : ""}>IP</option><option value="analogica" ${datos.tecnologia === "analogica" ? "selected" : ""}>Analógica</option></select></label>
            ${renderizarCampoGrabadora(datos)}
            <label class="campo-formulario"><span>Resolución por cámara <strong>*</strong></span><select name="resolucion">${[[1,"1 MP"],[2,"2 MP"],[3,"3 MP"],[4,"4 MP"],[5,"5 MP"],[8,"8 MP / 4K"],[12,"12 MP"]].map(([valor, texto]) => `<option value="${valor}" ${String(datos.resolucion ?? 4) === String(valor) ? "selected" : ""}>${texto}</option>`).join("")}</select></label>
          </div>
        </section>

        <section class="bloque-calculadora">
          <h2>2. Configuración de grabación</h2>
          <div class="rejilla-formulario">
            <label class="campo-formulario"><span>Tipo de grabación <strong>*</strong></span><select name="modoGrabacion" id="modoGrabacionCalculadora"><option value="continua" ${datos.modoGrabacion !== "movimiento" ? "selected" : ""}>Continua (24 horas)</option><option value="movimiento" ${datos.modoGrabacion === "movimiento" ? "selected" : ""}>Por movimiento</option></select></label>
            <label class="campo-formulario" id="grupoMovimientoCalculadora" ${datos.modoGrabacion === "movimiento" ? "" : "hidden"}><span>Tiempo estimado grabando por movimiento (%)</span><input name="porcentajeMovimiento" type="number" min="1" max="100" step="1" value="${escaparHTML(datos.porcentajeMovimiento ?? 30)}"><small>Por ejemplo, 30 % equivale a unas 7,2 horas de grabación efectiva por día.</small></label>
            <label class="campo-formulario"><span>Compresión <strong>*</strong></span><select name="compresion"><option value="h264" ${datos.compresion === "h264" ? "selected" : ""}>H.264</option><option value="h265" ${datos.compresion !== "h264" && datos.compresion !== "h265plus" ? "selected" : ""}>H.265</option><option value="h265plus" ${datos.compresion === "h265plus" ? "selected" : ""}>H.265+</option></select></label>
            <label class="campo-formulario"><span>Imágenes por segundo (FPS)</span><input name="fps" type="number" min="5" max="30" step="1" value="${escaparHTML(datos.fps ?? 15)}"></label>
            <label class="campo-formulario"><span>Complejidad de la escena</span><select name="complejidadEscena"><option value="baja" ${datos.complejidadEscena === "baja" ? "selected" : ""}>Baja (poco movimiento)</option><option value="normal" ${datos.complejidadEscena !== "baja" && datos.complejidadEscena !== "alta" ? "selected" : ""}>Normal</option><option value="alta" ${datos.complejidadEscena === "alta" ? "selected" : ""}>Alta (mucho movimiento/detalle)</option></select></label>
            <label class="campo-formulario"><span>Bitrate por cámara en Mbps (opcional)</span><input name="bitrateMbps" type="number" min="0.1" max="100" step="0.1" value="${escaparHTML(datos.bitrateMbps ?? "")}" placeholder="Dejar vacío para estimar"><small>Si conocés el bitrate configurado, ingresalo para afinar el cálculo.</small></label>
          </div>
        </section>

        <section class="bloque-calculadora">
          <h2>3. Días que querés conservar</h2>
          <label class="campo-formulario campo-dias-calculadora"><span>Días de grabación <strong>*</strong></span><input name="diasGrabacion" type="number" min="1" max="365" step="1" required value="${escaparHTML(datos.diasGrabacion ?? 7)}"></label>
          <p class="ayuda-campo">La calculadora siempre devuelve un rango aproximado. El bitrate real puede variar por escena, iluminación, movimiento, firmware y configuración de cada cámara.</p>
        </section>
        <div class="acciones-calculadora"><button class="boton-principal" type="submit">Calcular almacenamiento</button></div>
      </form>
      ${resultado ? renderizarResultadoCalculadora(resultado) : ""}
    </main>
  `;
}

function renderizarResultadoCalculadora(resultado) {
  const esTarjeta = resultado.destino === "tarjeta";
  return `
    <section class="resultado-calculadora" aria-live="polite">
      <p class="etiqueta-seccion">RESULTADO APROXIMADO</p>
      <h2>${esTarjeta ? "Tarjeta microSD por cámara" : "Disco rígido para la grabadora"}</h2>
      <p class="rango-almacenamiento">${escaparHTML(resultado.rangoTexto)}</p>
      <div class="resumen-calculadora"><strong>Capacidad comercial sugerida</strong><p>${escaparHTML(resultado.resumenCapacidad)}</p></div>
      <dl class="detalle-calculadora">
        <div><dt>Cámaras</dt><dd>${resultado.cantidadCamaras}</dd></div>
        <div><dt>Días</dt><dd>${resultado.diasGrabacion}</dd></div>
        <div><dt>Bitrate usado por cámara</dt><dd>${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 }).format(resultado.bitratePorCamaraMbps)} Mbps</dd></div>
        <div><dt>Tiempo grabando</dt><dd>${resultado.porcentajeActividad}% del día</dd></div>
      </dl>
      <p class="aviso-aproximacion-calculadora">${resultado.bitrateEstimado ? "No ingresaste un bitrate específico: se utilizó una referencia orientativa según resolución, compresión, FPS y complejidad de escena." : "Se utilizó el bitrate que ingresaste, pero el resultado sigue siendo un rango aproximado por las variaciones reales de codificación."}</p>
      <p class="ayuda-campo">${escaparHTML(resultado.advertencia)}</p>
    </section>
  `;
}

export function renderizarVistaHerramientas(contenedor, usuario, subseccion = "inicio", manuales = [], busqueda = "", datosCalculadora = {}, resultadoCalculadora = null) {
  let contenido = renderizarInicioHerramientas();
  if (subseccion === "manuales") contenido = renderizarVistaManuales(manuales, busqueda);
  if (subseccion === "calculadora") contenido = renderizarVistaCalculadora(datosCalculadora, resultadoCalculadora);

  contenedor.innerHTML = `
    <div class="pagina-panel pagina-herramientas">
      ${renderizarCabeceraNavegacion(usuario, "herramientas")}
      ${contenido}
      <div id="contenedorModal"></div>
    </div>
  `;
}

function renderizarModal(contenido, titulo) {
  return `
    <div class="fondo-modal" data-accion="cerrar-modal-fondo">
      <section class="ventana-modal" role="dialog" aria-modal="true" aria-label="${escaparHTML(titulo)}" data-contenedor-modal>
        <div class="encabezado-modal"><h2>${escaparHTML(titulo)}</h2><button class="boton-cerrar-modal" type="button" aria-label="Cerrar" data-accion="cerrar-modal">×</button></div>
        ${contenido}
      </section>
    </div>
  `;
}

export function renderizarModalManual() {
  return renderizarModal(`
    <form class="formulario-modulo" data-formulario="manual">
      <label class="campo-formulario"><span>Nombre del manual <strong>*</strong></span><input name="nombre" type="text" maxlength="140" required placeholder="Ej.: Hikvision DS-2CD2043G2"></label>
      <label class="campo-formulario"><span>Archivo <strong>*</strong></span><input name="archivo" type="file" required><small>Podés subir PDF, fotografías y otros formatos. Tamaño máximo: ${Math.round(TAMANO_MAXIMO_MANUAL_BYTES / (1024 * 1024))} MiB.</small></label>
      <div id="progresoCargaManual" class="progreso-carga" hidden><div class="progreso-carga__texto"><span id="textoProgresoManual">Subiendo manual…</span><strong id="porcentajeProgresoManual">0%</strong></div><div class="progreso-carga__pista"><span id="barraProgresoManual"></span></div></div>
      <div class="acciones-formulario"><button class="boton-secundario" type="button" data-accion="cerrar-modal">Cancelar</button><button class="boton-principal boton-formulario" type="submit">Guardar manual</button></div>
    </form>
  `, "Agregar manual");
}
