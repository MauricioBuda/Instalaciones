import { renderizarCabeceraNavegacion } from "../componentes/cabecera.js";
import {
  TIPOS_INTERVENCION,
  filtrarServiciosTecnicos,
  obtenerServiciosTecnicos
} from "../servicios/servicios-tecnicos.js";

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

function obtenerNombreIntervencion(valor) {
  return TIPOS_INTERVENCION.find((tipo) => tipo.valor === valor)?.texto || "Sin especificar";
}

function obtenerInsigniaEstado(estado) {
  const estados = {
    realizado: { texto: "✓ Realizado", clase: "estado-realizado" },
    pendiente: { texto: "○ Pendiente", clase: "estado-pendiente" },
    cancelado: { texto: "× Cancelado", clase: "estado-cancelado" }
  };
  const seleccionado = estados[estado] || { texto: "Sin estado", clase: "estado-sin-definir" };
  return `<span class="insignia-estado ${seleccionado.clase}">${seleccionado.texto}</span>`;
}


function renderizarTarjetaServicio(servicio) {
  const estado = ["realizado", "pendiente", "cancelado"].includes(servicio.estado)
    ? servicio.estado
    : "sin-definir";
  const datosTipo = obtenerNombreIntervencion(servicio.tipoIntervencion);

  return `
    <article class="tarjeta-servicio-global tarjeta-servicio-global--${estado}">
      <div class="encabezado-servicio-global">
        <div class="datos-titulo-servicio">
          <p class="etiqueta-seccion">${escaparHTML(datosTipo.toLocaleUpperCase("es-AR"))}${servicio.tipoServicio ? ` · ${escaparHTML(servicio.tipoServicio)}` : ""}</p>
          <h3>${escaparHTML(servicio.titulo || "Servicio técnico sin título")}</h3>
          <p class="cliente-servicio-global">${escaparHTML(servicio.clienteNombre)}</p>
        </div>
        ${obtenerInsigniaEstado(servicio.estado)}
      </div>

      ${servicio.descripcion ? `<p class="descripcion-servicio-global">${escaparHTML(servicio.descripcion)}</p>` : ""}

      <div class="datos-servicio-global">
        <div><span>Fecha del servicio</span><strong>${formatearFecha(servicio.fechaServicio || servicio.fechaProgramada)}</strong></div>
        <div><span>Contacto</span><strong>${formatearFecha(servicio.fechaContacto)}</strong></div>
        <div><span>Teléfono</span><strong>${escaparHTML(servicio.clienteTelefono || "Sin teléfono")}</strong></div>
        <div><span>Ubicación</span><strong>${escaparHTML(servicio.clienteDireccion || "Sin ubicación cargada")}</strong></div>
        ${servicio.diagnostico ? `<div class="dato-servicio-global--completo"><span>Diagnóstico</span><strong>${escaparHTML(servicio.diagnostico)}</strong></div>` : ""}
        ${servicio.solucion ? `<div class="dato-servicio-global--completo"><span>Trabajo realizado / solución</span><strong>${escaparHTML(servicio.solucion)}</strong></div>` : ""}
      </div>

      <div class="pie-servicio-global">
        ${servicio.clienteArchivado ? '<span class="insignia-archivo">Cliente archivado</span>' : "<span></span>"}
        <div class="acciones-servicio-global">
          <button class="boton-secundario boton-secundario--compacto" type="button" data-accion="ver-cliente-desde-servicios" data-cliente-id="${escaparHTML(servicio.clienteId)}">Ver cliente</button>
          <button class="boton-enlace" type="button" data-accion="editar-gestion-desde-servicios" data-cliente-id="${escaparHTML(servicio.clienteId)}" data-gestion-id="${escaparHTML(servicio.id)}">Editar servicio</button>
        </div>
      </div>
    </article>
  `;
}

export function renderizarModalSeleccionClienteServicio(clientes = []) {
  const clientesActivos = clientes.filter((cliente) => !cliente.archivado);
  const opciones = clientesActivos.map((cliente) => `
    <option value="${escaparHTML(cliente.id)}">${escaparHTML(cliente.nombre)}${cliente.telefono ? ` · ${escaparHTML(cliente.telefono)}` : ""}</option>
  `).join("");

  return `
    <div class="fondo-modal" data-accion="cerrar-modal-fondo">
      <section class="ventana-modal" role="dialog" aria-modal="true" aria-labelledby="tituloSeleccionClienteServicio">
        <div class="encabezado-modal">
          <h2 id="tituloSeleccionClienteServicio">Registrar servicio técnico</h2>
          <button class="boton-cerrar-modal" type="button" aria-label="Cerrar" data-accion="cerrar-modal">×</button>
        </div>
        ${clientesActivos.length ? `
          <form class="formulario-modulo" data-formulario="seleccionar-cliente-servicio">
            <label class="campo-formulario">
              <span>Cliente <strong>*</strong></span>
              <select name="clienteId" required>
                <option value="">Seleccioná un cliente</option>
                ${opciones}
              </select>
            </label>
            <p class="ayuda-campo">El servicio se guardará dentro de la ficha del cliente seleccionado. No se creará un registro duplicado.</p>
            <div class="acciones-formulario">
              <button class="boton-secundario" type="button" data-accion="cerrar-modal">Cancelar</button>
              <button class="boton-principal boton-formulario" type="submit">Continuar</button>
            </div>
          </form>
        ` : `
          <div class="estado-vacio-clientes">
            <h3>No hay clientes activos</h3>
            <p>Primero necesitás crear o restaurar un cliente para registrar un servicio técnico.</p>
            <div class="acciones-formulario">
              <button class="boton-secundario" type="button" data-accion="cerrar-modal">Cerrar</button>
              <button class="boton-principal" type="button" data-accion="abrir-clientes">Ir a clientes</button>
            </div>
          </div>
        `}
      </section>
    </div>
  `;
}

export function renderizarVistaServiciosTecnicos(contenedor, clientes, filtros = {}, usuario = null) {
  const incluirArchivados = Boolean(filtros.incluirArchivados);
  const servicios = obtenerServiciosTecnicos(clientes, incluirArchivados);
  const serviciosFiltrados = filtrarServiciosTecnicos(servicios, filtros);

  const cantidades = {
    total: servicios.length,
    realizado: servicios.filter((item) => item.estado === "realizado").length,
    pendiente: servicios.filter((item) => item.estado === "pendiente").length,
    cancelado: servicios.filter((item) => item.estado === "cancelado").length
  };

  const tarjetas = serviciosFiltrados.length
    ? serviciosFiltrados.map(renderizarTarjetaServicio).join("")
    : `
      <div class="estado-vacio-clientes estado-vacio-servicios">
        <span class="icono-vacio" aria-hidden="true">⌕</span>
        <h2>${servicios.length ? "No hay servicios que coincidan" : "Todavía no hay servicios técnicos"}</h2>
        <p>${servicios.length ? "Probá modificar la búsqueda o los filtros." : "Podés registrar una visita, reclamo, mantenimiento o reparación desde este módulo."}</p>
        <button class="boton-principal" type="button" data-accion="crear-servicio-tecnico">＋ Registrar servicio técnico</button>
      </div>
    `;

  const opcionesTipo = TIPOS_INTERVENCION.map((tipo) => `
    <option value="${tipo.valor}" ${filtros.tipoIntervencion === tipo.valor ? "selected" : ""}>${tipo.texto}</option>
  `).join("");

  contenedor.innerHTML = `
    <div class="pagina-panel">
      ${renderizarCabeceraNavegacion(usuario, "servicios-tecnicos")}

      <section class="encabezado-modulo encabezado-modulo--servicios">
        <div>
          <p class="etiqueta-seccion">SEGUIMIENTO TÉCNICO</p>
          <h1>Servicios técnicos</h1>
          <p>Consultá visitas, reclamos, mantenimientos y reparaciones de todos tus clientes.</p>
        </div>
        <button class="boton-principal boton-agregar" type="button" data-accion="crear-servicio-tecnico">＋ Registrar servicio</button>
      </section>

      <main class="contenido-modulo contenido-servicios-tecnicos">
        <section class="resumen-servicios" aria-label="Resumen de servicios técnicos">
          <article class="indicador-servicios indicador-servicios--total"><span>Total</span><strong>${cantidades.total}</strong></article>
          <article class="indicador-servicios indicador-servicios--realizado"><span>Realizados</span><strong>${cantidades.realizado}</strong></article>
          <article class="indicador-servicios indicador-servicios--pendiente"><span>Pendientes</span><strong>${cantidades.pendiente}</strong></article>
          <article class="indicador-servicios indicador-servicios--cancelado"><span>Cancelados</span><strong>${cantidades.cancelado}</strong></article>
        </section>

        <section class="panel-filtros panel-filtros--servicios" aria-label="Búsqueda y filtros de servicios técnicos">
          <label class="campo-busqueda">
            <span aria-hidden="true">⌕</span>
            <input id="busquedaServiciosTecnicos" type="search" value="${escaparHTML(filtros.busqueda || "")}" placeholder="Buscar cliente, servicio, diagnóstico o ubicación" autocomplete="off">
          </label>
          <label class="campo-filtro-estado">
            <span>Estado</span>
            <select id="filtroEstadoServiciosTecnicos">
              <option value="todos" ${(filtros.estado || "todos") === "todos" ? "selected" : ""}>Todos</option>
              <option value="pendiente" ${filtros.estado === "pendiente" ? "selected" : ""}>Pendiente</option>
              <option value="realizado" ${filtros.estado === "realizado" ? "selected" : ""}>Realizado</option>
              <option value="cancelado" ${filtros.estado === "cancelado" ? "selected" : ""}>Cancelado</option>
            </select>
          </label>
          <label class="campo-filtro-estado">
            <span>Tipo de intervención</span>
            <select id="filtroTipoServiciosTecnicos">
              <option value="todos" ${(filtros.tipoIntervencion || "todos") === "todos" ? "selected" : ""}>Todos</option>
              ${opcionesTipo}
            </select>
          </label>
          <label class="opcion-incluir-archivados">
            <input id="incluirArchivadosServiciosTecnicos" type="checkbox" ${incluirArchivados ? "checked" : ""}>
            <span>Incluir clientes archivados</span>
          </label>
        </section>

        <div class="barra-resultado-instalaciones">
          <strong>${serviciosFiltrados.length}</strong>
          <span>${serviciosFiltrados.length === 1 ? "servicio encontrado" : "servicios encontrados"}</span>
        </div>

        <section class="rejilla-servicios-globales" aria-label="Listado global de servicios técnicos">
          ${tarjetas}
        </section>
      </main>

      <div id="contenedorModal"></div>
    </div>
  `;
}
