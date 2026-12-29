import { renderizarCabeceraNavegacion } from "../componentes/cabecera.js";
import { filtrarArchivosGlobales } from "../servicios/archivos.js";

function escaparHTML(valor = "") {
  return String(valor ?? "").replace(/[&<>"']/g, (caracter) => {
    const entidades = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };
    return entidades[caracter];
  });
}

function obtenerTipoArchivo(tipoContenido = "") {
  if (tipoContenido.startsWith("image/")) return { clave: "imagen", nombre: "Imagen", etiqueta: "IMG" };
  if (tipoContenido.startsWith("video/")) return { clave: "video", nombre: "Video", etiqueta: "VID" };
  if (tipoContenido === "application/pdf") return { clave: "pdf", nombre: "PDF", etiqueta: "PDF" };
  if (tipoContenido.includes("word")) return { clave: "documento", nombre: "Documento Word", etiqueta: "DOC" };
  if (tipoContenido.includes("sheet") || tipoContenido.includes("excel")) return { clave: "documento", nombre: "Planilla", etiqueta: "XLS" };
  return { clave: "documento", nombre: "Documento", etiqueta: "DOC" };
}

function formatearTamano(bytes = 0) {
  const valor = Number(bytes) || 0;
  if (valor < 1024) return `${valor} B`;
  if (valor < 1024 * 1024) return `${(valor / 1024).toFixed(1)} KB`;
  return `${(valor / (1024 * 1024)).toFixed(1)} MB`;
}

function formatearFecha(valor) {
  if (!valor) return "Sin fecha";
  let fecha;
  if (typeof valor.toDate === "function") fecha = valor.toDate();
  else if (typeof valor === "string" && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    const [anio, mes, dia] = valor.split("-").map(Number);
    fecha = new Date(anio, mes - 1, dia);
  } else fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return "Sin fecha";
  return new Intl.DateTimeFormat("es-AR", { dateStyle: "medium" }).format(fecha);
}

function obtenerNombreEstado(estado) {
  const nombres = {
    realizado: "Realizado",
    pendiente: "Pendiente",
    cancelado: "Cancelado"
  };
  return nombres[estado] || "Sin estado";
}

function obtenerNombreCategoria(categoria) {
  const nombres = {
    instalacion: "Instalación",
    servicio_tecnico: "Servicio técnico",
    presupuesto: "Presupuesto / consulta",
    otro: "Otro"
  };
  return nombres[categoria] || "Gestión sin clasificar";
}

function renderizarTarjetaArchivo(archivo) {
  const tipo = obtenerTipoArchivo(archivo.tipoContenido);
  const nombre = escaparHTML(archivo.nombreOriginal || "Archivo sin nombre");
  const descripcion = archivo.descripcion
    ? `<p class="descripcion-archivo-global">${escaparHTML(archivo.descripcion)}</p>`
    : "";

  return `
    <article class="tarjeta-archivo-global">
      <div class="identidad-archivo-global">
        <span class="icono-tipo-archivo icono-tipo-archivo--${tipo.clave}" aria-label="${tipo.nombre}">${tipo.etiqueta}</span>
        <div class="datos-archivo-global">
          <h3>${nombre}</h3>
          <p>${tipo.nombre} · ${formatearTamano(archivo.tamanoBytes)} · ${formatearFecha(archivo.creadoEn)}</p>
          ${descripcion}
        </div>
      </div>

      <div class="contexto-archivo-global">
        <div><span>Cliente</span><strong>${escaparHTML(archivo.clienteNombre)}</strong></div>
        <div><span>Gestión</span><strong>${escaparHTML(archivo.gestionTitulo)}</strong></div>
        ${archivo.equipoId ? `<div><span>Equipo</span><strong>${escaparHTML(archivo.equipoNombre || "Equipo asociado")}</strong></div>` : ""}
        <div><span>Categoría</span><strong>${escaparHTML(obtenerNombreCategoria(archivo.categoriaGestion))}</strong></div>
        <div><span>Estado de la gestión</span><strong>${escaparHTML(obtenerNombreEstado(archivo.estadoGestion))}</strong></div>
      </div>

      <div class="pie-archivo-global">
        ${archivo.clienteArchivado ? '<span class="insignia-archivo">Cliente archivado</span>' : "<span></span>"}
        <div class="acciones-archivo-global">
          <button class="boton-secundario boton-secundario--compacto" type="button" data-accion="abrir-archivo-desde-archivos" data-cliente-id="${escaparHTML(archivo.clienteId)}" data-gestion-id="${escaparHTML(archivo.gestionId)}" data-equipo-id="${escaparHTML(archivo.equipoId || "")}" data-archivo-id="${escaparHTML(archivo.id)}">Abrir archivo</button>
          <button class="boton-enlace" type="button" data-accion="editar-gestion-desde-archivos" data-cliente-id="${escaparHTML(archivo.clienteId)}" data-gestion-id="${escaparHTML(archivo.gestionId)}">Ver gestión</button>
          <button class="boton-peligro boton-peligro--compacto" type="button" data-accion="eliminar-archivo-desde-archivos" data-cliente-id="${escaparHTML(archivo.clienteId)}" data-gestion-id="${escaparHTML(archivo.gestionId)}" data-equipo-id="${escaparHTML(archivo.equipoId || "")}" data-archivo-id="${escaparHTML(archivo.id)}">Eliminar</button>
        </div>
      </div>
    </article>
  `;
}

export function renderizarVistaArchivos(contenedor, archivos = [], filtros = {}, usuario = null) {
  const archivosFiltrados = filtrarArchivosGlobales(archivos, filtros);
  const cantidades = {
    total: archivos.length,
    imagenes: archivos.filter((archivo) => String(archivo.tipoContenido || "").startsWith("image/")).length,
    videos: archivos.filter((archivo) => String(archivo.tipoContenido || "").startsWith("video/")).length,
    pdf: archivos.filter((archivo) => archivo.tipoContenido === "application/pdf").length
  };

  const tarjetas = archivosFiltrados.length
    ? archivosFiltrados.map(renderizarTarjetaArchivo).join("")
    : `
      <div class="estado-vacio-clientes estado-vacio-archivos">
        <span class="icono-vacio" aria-hidden="true">▧</span>
        <h2>${archivos.length ? "No hay archivos que coincidan" : "Todavía no hay archivos adjuntos"}</h2>
        <p>${archivos.length ? "Probá con otra búsqueda o cambiá el filtro de tipo." : "Cuando adjuntes fotografías, videos o documentos a las gestiones de tus clientes, aparecerán automáticamente en esta biblioteca."}</p>
      </div>
    `;

  contenedor.innerHTML = `
    <div class="pagina-panel">
      ${renderizarCabeceraNavegacion(usuario, "archivos")}

      <section class="encabezado-modulo encabezado-modulo--archivos">
        <div>
          <p class="etiqueta-seccion">BIBLIOTECA GENERAL</p>
          <h1>Archivos</h1>
          <p>Buscá fotografías, videos, presupuestos y documentos de todos tus clientes.</p>
        </div>
      </section>

      <main class="contenido-modulo contenido-archivos">
        <section class="resumen-archivos" aria-label="Resumen de archivos">
          <article class="indicador-archivos indicador-archivos--total"><span>Total</span><strong>${cantidades.total}</strong></article>
          <article class="indicador-archivos indicador-archivos--imagenes"><span>Imágenes</span><strong>${cantidades.imagenes}</strong></article>
          <article class="indicador-archivos indicador-archivos--videos"><span>Videos</span><strong>${cantidades.videos}</strong></article>
          <article class="indicador-archivos indicador-archivos--pdf"><span>PDF</span><strong>${cantidades.pdf}</strong></article>
        </section>

        <section class="panel-filtros panel-filtros--archivos" aria-label="Búsqueda y filtros de archivos">
          <label class="campo-busqueda">
            <span aria-hidden="true">⌕</span>
            <input id="busquedaArchivos" type="search" value="${escaparHTML(filtros.busqueda || "")}" placeholder="Buscar archivo, cliente, gestión o descripción" autocomplete="off">
          </label>
          <label class="campo-filtro-estado">
            <span>Tipo de archivo</span>
            <select id="filtroTipoArchivos">
              <option value="todos" ${(filtros.tipo || "todos") === "todos" ? "selected" : ""}>Todos</option>
              <option value="imagenes" ${filtros.tipo === "imagenes" ? "selected" : ""}>Imágenes</option>
              <option value="videos" ${filtros.tipo === "videos" ? "selected" : ""}>Videos</option>
              <option value="pdf" ${filtros.tipo === "pdf" ? "selected" : ""}>PDF</option>
              <option value="documentos" ${filtros.tipo === "documentos" ? "selected" : ""}>Otros documentos</option>
            </select>
          </label>
          <label class="opcion-incluir-archivados">
            <input id="incluirArchivadosArchivos" type="checkbox" ${filtros.incluirArchivados ? "checked" : ""}>
            <span>Incluir archivos de clientes archivados</span>
          </label>
        </section>

        <div class="barra-resultado-instalaciones">
          <strong>${archivosFiltrados.length}</strong>
          <span>${archivosFiltrados.length === 1 ? "archivo encontrado" : "archivos encontrados"}</span>
        </div>

        <section class="lista-archivos-globales" aria-label="Biblioteca global de archivos">
          ${tarjetas}
        </section>
      </main>

      <div id="contenedorModal"></div>
    </div>
  `;
}
