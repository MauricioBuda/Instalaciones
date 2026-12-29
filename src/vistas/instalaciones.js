import { renderizarCabeceraNavegacion } from "../componentes/cabecera.js";
import {
  obtenerGestionesGlobales,
  ordenarGestionesPorFecha
} from "../servicios/instalaciones.js";

function escaparHTML(valor) {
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

function formatearFecha(fecha) {
  if (!fecha) return "Sin fecha";
  const [anio, mes, dia] = String(fecha).split("-").map(Number);
  if (!anio || !mes || !dia) return "Sin fecha";
  const fechaLocal = new Date(anio, mes - 1, dia);
  if (Number.isNaN(fechaLocal.getTime())) return "Sin fecha";
  return new Intl.DateTimeFormat("es-AR", { dateStyle: "medium" }).format(fechaLocal);
}

function formatearImporte(valor) {
  if (valor === null || valor === undefined || valor === "") return "Sin presupuesto";
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 2
  }).format(Number(valor));
}

function renderizarInsigniaEstado(estado) {
  const estados = {
    realizado: { texto: "✓ Realizado", clase: "estado-realizado" },
    pendiente: { texto: "◷ Pendiente", clase: "estado-pendiente" },
    cancelado: { texto: "× Cancelado", clase: "estado-cancelado" }
  };
  const seleccionado = estados[estado] || { texto: "Sin estado", clase: "estado-sin-definir" };
  return `<span class="insignia-estado ${seleccionado.clase}">${seleccionado.texto}</span>`;
}


function obtenerInstalacionesVisibles(clientes, filtros) {
  const gestiones = obtenerGestionesGlobales(clientes, filtros.incluirArchivados);
  const todasLasInstalaciones = gestiones.filter((gestion) => gestion.categoriaGestion === "instalacion");
  const gestionesSinClasificar = gestiones.filter((gestion) => !gestion.categoriaGestion);
  const busqueda = String(filtros.busqueda || "").trim().toLocaleLowerCase("es-AR");

  const coincideConFiltros = (gestion) => {
    if (filtros.estado !== "todos" && gestion.estado !== filtros.estado) return false;
    if (!busqueda) return true;

    const texto = [
      gestion.titulo,
      gestion.tipoServicio,
      gestion.descripcion,
      gestion.clienteNombre,
      gestion.clienteTelefono,
      gestion.clienteCorreo,
      gestion.clienteDireccion
    ].join(" ").toLocaleLowerCase("es-AR");

    return texto.includes(busqueda);
  };

  const instalacionesFiltradas = ordenarGestionesPorFecha(todasLasInstalaciones)
    .filter(coincideConFiltros);
  const gestionesSinClasificarFiltradas = ordenarGestionesPorFecha(gestionesSinClasificar)
    .filter(coincideConFiltros);

  return {
    gestiones,
    todasLasInstalaciones,
    instalacionesFiltradas,
    gestionesSinClasificar: gestionesSinClasificarFiltradas
  };
}

function renderizarTarjetaInstalacion(instalacion) {
  const estado = ["realizado", "pendiente", "cancelado"].includes(instalacion.estado)
    ? instalacion.estado
    : "sin-definir";

  return `
    <article class="tarjeta-instalacion-global tarjeta-instalacion-global--${estado}">
      <div class="encabezado-instalacion-global">
        <div class="datos-titulo-instalacion">
          <p class="etiqueta-seccion">${escaparHTML(instalacion.tipoServicio || "INSTALACIÓN")}</p>
          <h3>${escaparHTML(instalacion.titulo || "Instalación sin título")}</h3>
          <p class="cliente-instalacion-global">${escaparHTML(instalacion.clienteNombre)}</p>
        </div>
        ${renderizarInsigniaEstado(instalacion.estado)}
      </div>

      ${instalacion.descripcion ? `<p class="descripcion-instalacion-global">${escaparHTML(instalacion.descripcion)}</p>` : ""}

      <div class="datos-instalacion-global">
        <div><span>Presupuesto</span><strong>${formatearImporte(instalacion.presupuestoMonto)}</strong></div>
        <div><span>Contacto</span><strong>${formatearFecha(instalacion.fechaContacto)}</strong></div>
        <div><span>Fecha prevista</span><strong>${formatearFecha(instalacion.fechaProgramada)}</strong></div>
        <div><span>Teléfono</span><strong>${escaparHTML(instalacion.clienteTelefono || "Sin teléfono")}</strong></div>
        <div class="dato-instalacion-global--completo"><span>Ubicación</span><strong>${escaparHTML(instalacion.clienteDireccion || "Sin ubicación cargada")}</strong></div>
      </div>

      <div class="pie-instalacion-global">
        ${instalacion.clienteArchivado ? '<span class="insignia-archivo">Cliente archivado</span>' : "<span></span>"}
        <div class="acciones-instalacion-global">
          <button class="boton-secundario boton-secundario--compacto" type="button" data-accion="ver-cliente-desde-instalaciones" data-cliente-id="${escaparHTML(instalacion.clienteId)}">Ver cliente</button>
          <button class="boton-enlace" type="button" data-accion="editar-gestion-desde-instalaciones" data-cliente-id="${escaparHTML(instalacion.clienteId)}" data-gestion-id="${escaparHTML(instalacion.id)}">Editar instalación</button>
        </div>
      </div>
    </article>
  `;
}

function renderizarGestionSinClasificar(gestion) {
  return `
    <article class="fila-gestion-sin-clasificar">
      <div>
        <strong>${escaparHTML(gestion.titulo || "Gestión sin título")}</strong>
        <span>${escaparHTML(gestion.clienteNombre)} · ${escaparHTML(gestion.tipoServicio || "Sin tipo de servicio")}</span>
      </div>
      <button class="boton-secundario boton-secundario--compacto" type="button" data-accion="editar-gestion-desde-instalaciones" data-cliente-id="${escaparHTML(gestion.clienteId)}" data-gestion-id="${escaparHTML(gestion.id)}">Clasificar gestión</button>
    </article>
  `;
}

export function renderizarVistaInstalaciones(contenedor, clientes, filtros = {}, usuario = null) {
  const estadoFiltro = filtros.estado || "todos";
  const incluirArchivados = Boolean(filtros.incluirArchivados);
  const {
    todasLasInstalaciones,
    instalacionesFiltradas,
    gestionesSinClasificar
  } = obtenerInstalacionesVisibles(clientes, { ...filtros, incluirArchivados });

  const cantidades = {
    total: todasLasInstalaciones.length,
    realizado: todasLasInstalaciones.filter((item) => item.estado === "realizado").length,
    pendiente: todasLasInstalaciones.filter((item) => item.estado === "pendiente").length,
    cancelado: todasLasInstalaciones.filter((item) => item.estado === "cancelado").length
  };

  const tarjetas = instalacionesFiltradas.length
    ? instalacionesFiltradas.map(renderizarTarjetaInstalacion).join("")
    : `
      <div class="estado-vacio-clientes estado-vacio-instalaciones">
        <span class="icono-vacio" aria-hidden="true">⌕</span>
        <h2>${todasLasInstalaciones.length ? "No hay instalaciones que coincidan" : "Todavía no hay instalaciones clasificadas"}</h2>
        <p>${todasLasInstalaciones.length ? "Probá modificar la búsqueda o el filtro de estado." : "Las gestiones que clasifiques como Instalación desde la ficha de un cliente aparecerán acá automáticamente."}</p>
        <button class="boton-principal" type="button" data-accion="abrir-clientes">Ir a clientes</button>
      </div>
    `;

  const bloqueSinClasificar = gestionesSinClasificar.length
    ? `
      <section class="seccion-sin-clasificar" aria-labelledby="tituloSinClasificar">
        <div class="encabezado-sin-clasificar">
          <div>
            <h2 id="tituloSinClasificar">Gestiones anteriores sin categoría</h2>
            <p>Son registros creados antes de incorporar la clasificación. Elegí su categoría para que aparezcan en el módulo correspondiente.</p>
          </div>
          <span class="contador-sin-clasificar">${gestionesSinClasificar.length}</span>
        </div>
        <div class="lista-sin-clasificar">
          ${gestionesSinClasificar.map(renderizarGestionSinClasificar).join("")}
        </div>
      </section>
    `
    : "";

  contenedor.innerHTML = `
    <div class="pagina-panel">
      ${renderizarCabeceraNavegacion(usuario, "instalaciones")}

      <section class="encabezado-modulo">
        <div>
          <p class="etiqueta-seccion">GESTIÓN GLOBAL</p>
          <h1>Instalaciones</h1>
          <p>Consultá todas las instalaciones registradas en las fichas de tus clientes.</p>
        </div>
      </section>

      <main class="contenido-modulo contenido-instalaciones">
        <section class="resumen-instalaciones" aria-label="Resumen de instalaciones">
          <article class="indicador-instalaciones indicador-instalaciones--total"><span>Total</span><strong>${cantidades.total}</strong></article>
          <article class="indicador-instalaciones indicador-instalaciones--realizado"><span>Realizadas</span><strong>${cantidades.realizado}</strong></article>
          <article class="indicador-instalaciones indicador-instalaciones--pendiente"><span>Pendientes</span><strong>${cantidades.pendiente}</strong></article>
          <article class="indicador-instalaciones indicador-instalaciones--cancelado"><span>Canceladas</span><strong>${cantidades.cancelado}</strong></article>
        </section>

        <section class="panel-filtros panel-filtros--instalaciones" aria-label="Búsqueda y filtros de instalaciones">
          <label class="campo-busqueda">
            <span aria-hidden="true">⌕</span>
            <input id="busquedaInstalaciones" type="search" value="${escaparHTML(filtros.busqueda || "")}" placeholder="Buscar por cliente, título, equipo o ubicación" autocomplete="off">
          </label>

          <label class="campo-filtro-estado">
            <span>Estado</span>
            <select id="filtroEstadoInstalaciones">
              <option value="todos" ${estadoFiltro === "todos" ? "selected" : ""}>Todos</option>
              <option value="realizado" ${estadoFiltro === "realizado" ? "selected" : ""}>Realizado</option>
              <option value="pendiente" ${estadoFiltro === "pendiente" ? "selected" : ""}>Pendiente</option>
              <option value="cancelado" ${estadoFiltro === "cancelado" ? "selected" : ""}>Cancelado</option>
            </select>
          </label>

          <label class="opcion-incluir-archivados">
            <input id="incluirArchivadosInstalaciones" type="checkbox" ${incluirArchivados ? "checked" : ""}>
            <span>Incluir clientes archivados</span>
          </label>
        </section>

        <div class="barra-resultado-instalaciones">
          <strong>${instalacionesFiltradas.length}</strong>
          <span>${instalacionesFiltradas.length === 1 ? "instalación encontrada" : "instalaciones encontradas"}</span>
        </div>

        <section class="rejilla-instalaciones-globales" aria-label="Listado global de instalaciones">
          ${tarjetas}
        </section>

        ${bloqueSinClasificar}
      </main>

      <div id="contenedorModal"></div>
    </div>
  `;
}
