import { renderizarCabeceraNavegacion } from "../componentes/cabecera.js";
import { obtenerFechaActualBuenosAires } from "../utilidades/fechas.js";
// ============================================
// VISTAS DEL MÓDULO CLIENTES
// ============================================

import {
  TAMANO_MAXIMO_ARCHIVO,
  TIPOS_ARCHIVO_PERMITIDOS
} from "../servicios/clientes.js";


// ============================================
// FUNCIONES AUXILIARES DE PRESENTACIÓN
// ============================================

export function escaparHTML(valor = "") {
  return String(valor).replace(/[&<>"']/g, (caracter) => {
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

function fechaAFechaJavaScript(valor) {
  if (!valor) return null;
  if (typeof valor.toDate === "function") return valor.toDate();

  // Los campos type=date representan una fecha civil local, no una hora UTC.
  if (typeof valor === "string" && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    const [anio, mes, dia] = valor.split("-").map(Number);
    const fechaLocal = new Date(anio, mes - 1, dia);
    return Number.isNaN(fechaLocal.getTime()) ? null : fechaLocal;
  }

  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

export function formatearFecha(valor, incluirHora = false) {
  const fecha = fechaAFechaJavaScript(valor);
  if (!fecha) return "Sin fecha";

  return new Intl.DateTimeFormat(
    "es-AR",
    incluirHora
      ? { dateStyle: "short", timeStyle: "short" }
      : { dateStyle: "long" }
  ).format(fecha);
}

function formatearImporte(valor) {
  if (valor === null || valor === undefined || valor === "") return "Sin presupuesto";

  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 2
  }).format(Number(valor));
}

function etiquetaEstado(estado) {
  const estados = {
    realizado: { texto: "✓ Realizado", clase: "estado-realizado" },
    pendiente: { texto: "◷ Pendiente", clase: "estado-pendiente" },
    cancelado: { texto: "× Cancelado", clase: "estado-cancelado" },
  };

  return estados[estado] || { texto: "Sin estado", clase: "estado-sin-definir" };
}

function renderizarEtiquetaEstado(estado) {
  const etiqueta = etiquetaEstado(estado);
  return `<span class="insignia-estado ${etiqueta.clase}">${etiqueta.texto}</span>`;
}

function obtenerNombreCategoriaGestion(categoria) {
  const categorias = {
    instalacion: "INSTALACIÓN",
    servicio_tecnico: "SERVICIO TÉCNICO",
    presupuesto: "PRESUPUESTO / CONSULTA",
    otro: "OTRO",
  };
  return categorias[categoria] || "GESTIÓN SIN CLASIFICAR";
}

function obtenerTextoTipoArchivo(tipoContenido = "") {
  if (tipoContenido.startsWith("image/")) return "Imagen";
  if (tipoContenido.startsWith("video/")) return "Video";
  if (tipoContenido === "application/pdf") return "PDF";
  if (tipoContenido.includes("word")) return "Documento Word";
  if (tipoContenido.includes("sheet") || tipoContenido.includes("excel")) return "Planilla";
  return "Documento";
}

function formatearTamanoArchivo(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function renderizarInsigniasGestiones(gestiones = []) {
  if (!gestiones.length) {
    return '<span class="texto-secundario">Todavía no tiene gestiones.</span>';
  }

  const estados = ["realizado", "pendiente", "cancelado"];
  const conteos = estados
    .map((estado) => ({
      estado,
      cantidad: gestiones.filter((gestion) => gestion.estado === estado).length
    }))
    .filter((item) => item.cantidad > 0);

  return `
    <div class="resumen-estados-cliente">
      ${conteos.map((item) => `
        <span class="resumen-estado">
          ${renderizarEtiquetaEstado(item.estado)}
          <strong>${item.cantidad}</strong>
        </span>
      `).join("")}
    </div>
  `;
}

function renderizarCabeceraModulo(titulo, descripcion, vista = "clientes", usuario = null) {
  const encabezado = `
    <section class="encabezado-modulo">
      <div>
        <p class="etiqueta-seccion">GESTIÓN DE CLIENTES</p>
        <h1>${escaparHTML(titulo)}</h1>
        <p>${escaparHTML(descripcion)}</p>
      </div>
    </section>
  `;

  return `${renderizarCabeceraNavegacion(usuario, vista)}${encabezado}`;
}

function renderizarModal(contenido, titulo, claseAdicional = "") {
  return `
    <div class="fondo-modal" data-accion="cerrar-modal-fondo">
      <section class="ventana-modal ${escaparHTML(claseAdicional)}" role="dialog" aria-modal="true" aria-label="${escaparHTML(titulo)}" data-contenedor-modal>
        <div class="encabezado-modal">
          <h2>${escaparHTML(titulo)}</h2>
          <button class="boton-cerrar-modal" type="button" aria-label="Cerrar" data-accion="cerrar-modal">×</button>
        </div>
        ${contenido}
      </section>
    </div>
  `;
}

function renderizarCamposCliente(cliente = {}) {
  return `
    <form class="formulario-modulo" data-formulario="cliente" data-cliente-id="${escaparHTML(cliente.id || "")}">
      <div class="rejilla-formulario">
        <label class="campo-formulario campo-formulario--completo">
          <span>Nombre y apellido <strong>*</strong></span>
          <input name="nombre" type="text" maxlength="120" value="${escaparHTML(cliente.nombre || "")}" required autocomplete="name" placeholder="Ej.: Juan Pérez">
        </label>

        <label class="campo-formulario">
          <span>Teléfono</span>
          <input name="telefono" type="tel" maxlength="40" value="${escaparHTML(cliente.telefono || "")}" autocomplete="tel" placeholder="Ej.: 11 1234-5678">
        </label>

        <label class="campo-formulario">
          <span>Correo electrónico</span>
          <input name="correo" type="email" maxlength="160" value="${escaparHTML(cliente.correo || "")}" autocomplete="email" placeholder="nombre@correo.com">
        </label>

        <label class="campo-formulario campo-formulario--completo">
          <span>Dirección</span>
          <input name="direccion" type="text" maxlength="180" value="${escaparHTML(cliente.direccion || "")}" autocomplete="street-address" placeholder="Calle y altura">
        </label>

        <label class="campo-formulario">
          <span>Localidad / barrio</span>
          <input name="localidad" type="text" maxlength="100" value="${escaparHTML(cliente.localidad || "")}" placeholder="Ej.: Caballito">
        </label>

        <label class="campo-formulario">
          <span>Provincia</span>
          <input name="provincia" type="text" maxlength="100" value="${escaparHTML(cliente.provincia || "")}" placeholder="Ej.: Buenos Aires">
        </label>

        <label class="campo-formulario campo-formulario--completo">
          <span>Observaciones generales</span>
          <textarea name="observacionesGenerales" rows="3" maxlength="3000" placeholder="Información general del cliente...">${escaparHTML(cliente.observacionesGenerales || "")}</textarea>
        </label>
      </div>

      <div class="acciones-formulario">
        <button class="boton-secundario" type="button" data-accion="cerrar-modal">Cancelar</button>
        <button class="boton-principal boton-formulario" type="submit">${cliente.id ? "Guardar cambios" : "Crear cliente"}</button>
      </div>
    </form>
  `;
}


// ============================================
// LISTADO Y FILTROS DE CLIENTES
// ============================================

export function renderizarVistaClientes(contenedor, clientes, filtros = {}, usuario = null) {
  const busqueda = filtros.busqueda || "";
  const filtroEstado = filtros.filtroEstado || "todos";

  const clientesFiltrados = clientes.filter((cliente) => {
    const estaArchivado = Boolean(cliente.archivado);

    if (filtroEstado === "archivados" && !estaArchivado) return false;
    if (filtroEstado !== "archivados" && estaArchivado) return false;

    if (["realizado", "pendiente", "cancelado"].includes(filtroEstado)) {
      const tieneEstado = (cliente.gestiones || []).some(
        (gestion) => gestion.estado === filtroEstado
      );
      if (!tieneEstado) return false;
    }

    const textoBusqueda = [
      cliente.nombre,
      cliente.telefono,
      cliente.correo,
      cliente.direccion,
      cliente.localidad,
      cliente.provincia
    ].join(" ").toLocaleLowerCase("es-AR");

    return textoBusqueda.includes(busqueda.toLocaleLowerCase("es-AR"));
  });

  const tarjetasClientes = clientesFiltrados.length
    ? clientesFiltrados.map((cliente) => `
      <article class="tarjeta-cliente ${cliente.archivado ? "tarjeta-cliente--archivada" : ""}">
        <div class="encabezado-tarjeta-cliente">
          <div class="identidad-cliente">
            <span class="avatar-cliente" aria-hidden="true">${escaparHTML((cliente.nombre || "C").trim().charAt(0).toUpperCase())}</span>
            <div>
              <h3>${escaparHTML(cliente.nombre || "Cliente sin nombre")}</h3>
              <p>${escaparHTML(cliente.localidad || cliente.direccion || "Sin ubicación cargada")}</p>
            </div>
          </div>
          ${cliente.archivado ? '<span class="insignia-archivo">Archivado</span>' : ""}
        </div>

        <div class="datos-resumen-cliente">
          <span>${cliente.telefono ? `☎ ${escaparHTML(cliente.telefono)}` : "Sin teléfono"}</span>
          <span>${cliente.correo ? `✉ ${escaparHTML(cliente.correo)}` : "Sin correo"}</span>
        </div>

        ${renderizarInsigniasGestiones(cliente.gestiones || [])}

        <div class="pie-tarjeta-cliente">
          <span>${(cliente.gestiones || []).length} ${(cliente.gestiones || []).length === 1 ? "gestión" : "gestiones"}</span>
          <button class="boton-enlace" type="button" data-accion="abrir-cliente" data-cliente-id="${escaparHTML(cliente.id)}">Ver ficha <span aria-hidden="true">→</span></button>
        </div>
      </article>
    `).join("")
    : `
      <div class="estado-vacio-clientes">
        <span class="icono-vacio" aria-hidden="true">⌕</span>
        <h2>${busqueda || filtroEstado !== "todos" ? "No encontramos clientes" : "Todavía no hay clientes"}</h2>
        <p>${busqueda || filtroEstado !== "todos" ? "Probá cambiar la búsqueda o el filtro seleccionado." : "Creá tu primera ficha para empezar a registrar contactos, presupuestos y trabajos."}</p>
        ${!busqueda && filtroEstado === "todos" ? '<button class="boton-principal" type="button" data-accion="nuevo-cliente">Agregar primer cliente</button>' : ""}
      </div>
    `;

  contenedor.innerHTML = `
    <div class="pagina-panel">
      ${renderizarCabeceraModulo("Clientes", "Administrá contactos, presupuestos y todas las gestiones de cada cliente.", "clientes", usuario)}

      <main class="contenido-modulo">
        <div class="barra-acciones-modulo">
          <div class="contador-resultados">
            <strong>${clientesFiltrados.length}</strong>
            <span>${clientesFiltrados.length === 1 ? "cliente" : "clientes"} ${filtroEstado === "archivados" ? "archivados" : "en la vista"}</span>
          </div>
          <button class="boton-principal boton-agregar" type="button" data-accion="nuevo-cliente"><span aria-hidden="true">＋</span> Nuevo cliente</button>
        </div>

        <section class="panel-filtros" aria-label="Búsqueda y filtros de clientes">
          <label class="campo-busqueda">
            <span aria-hidden="true">⌕</span>
            <input id="busquedaClientes" type="search" value="${escaparHTML(busqueda)}" placeholder="Buscar por nombre, teléfono, correo o dirección" autocomplete="off">
          </label>

          <label class="campo-filtro-estado">
            <span>Filtrar por</span>
            <select id="filtroEstadoClientes">
              <option value="todos" ${filtroEstado === "todos" ? "selected" : ""}>Clientes activos</option>
              <option value="realizado" ${filtroEstado === "realizado" ? "selected" : ""}>Con gestiones realizadas</option>
              <option value="pendiente" ${filtroEstado === "pendiente" ? "selected" : ""}>Con gestiones pendientes</option>
              <option value="cancelado" ${filtroEstado === "cancelado" ? "selected" : ""}>Con gestiones canceladas</option>
              <option value="archivados" ${filtroEstado === "archivados" ? "selected" : ""}>Archivados</option>
            </select>
          </label>
        </section>

        <section class="rejilla-clientes" aria-label="Listado de clientes">
          ${tarjetasClientes}
        </section>
      </main>

      <div id="contenedorModal"></div>
    </div>
  `;
}


// ============================================
// DETALLE DEL CLIENTE Y SUS GESTIONES
// ============================================

function renderizarElementoHistorial(elemento) {
  const claseTipo = elemento.tipo === "observacion" ? "historial-item--observacion" : "";

  return `
    <li class="historial-item ${claseTipo}">
      <span class="historial-punto" aria-hidden="true"></span>
      <div class="historial-contenido">
        <p>${escaparHTML(elemento.mensaje || "Actividad registrada")}</p>
        <span>${formatearFecha(elemento.creadoEn, true)}${elemento.creadoPor ? ` · ${escaparHTML(elemento.creadoPor)}` : ""}</span>
      </div>
    </li>
  `;
}

function renderizarArchivo(archivo, clienteId, gestionId) {
  return `
    <li class="fila-archivo">
      <span class="icono-archivo" aria-hidden="true">${archivo.tipoContenido?.startsWith("image/") ? "▧" : archivo.tipoContenido?.startsWith("video/") ? "▶" : "▤"}</span>
      <div class="datos-archivo">
        <strong>${escaparHTML(archivo.nombreOriginal || "Archivo")}</strong>
        <span>${obtenerTextoTipoArchivo(archivo.tipoContenido)} · ${formatearTamanoArchivo(archivo.tamanoBytes)}${archivo.descripcion ? ` · ${escaparHTML(archivo.descripcion)}` : ""}</span>
      </div>
      <div class="acciones-archivo">
        <button class="boton-enlace" type="button" data-accion="abrir-archivo" data-cliente-id="${escaparHTML(clienteId)}" data-gestion-id="${escaparHTML(gestionId)}" data-archivo-id="${escaparHTML(archivo.id)}">Abrir / descargar ↗</button>
        <button class="boton-icono-peligro" type="button" aria-label="Eliminar archivo ${escaparHTML(archivo.nombreOriginal)}" title="Eliminar archivo" data-accion="eliminar-archivo" data-cliente-id="${escaparHTML(clienteId)}" data-gestion-id="${escaparHTML(gestionId)}" data-archivo-id="${escaparHTML(archivo.id)}">×</button>
      </div>
    </li>
  `;
}

const NOMBRES_TIPOS_EQUIPO = {
  camara: "Cámara",
  grabador_dvr: "DVR",
  grabador_nvr: "NVR",
  central_alarma: "Central de alarma",
  sensor: "Sensor",
  router: "Router",
  switch: "Switch",
  fuente_alimentacion: "Fuente de alimentación",
  disco_rigido: "Disco rígido",
  videoportero: "Videoportero",
  otro: "Otro equipo"
};

function renderizarArchivoEquipo(archivo, clienteId, gestionId, equipoId, permitirEliminacion = true) {
  return `
    <li class="fila-archivo fila-archivo-equipo">
      <span class="icono-archivo" aria-hidden="true">${archivo.tipoContenido?.startsWith("image/") ? "▧" : archivo.tipoContenido?.startsWith("video/") ? "▶" : "▤"}</span>
      <div class="datos-archivo">
        <strong>${escaparHTML(archivo.nombreOriginal || "Archivo")}</strong>
        <span>${obtenerTextoTipoArchivo(archivo.tipoContenido)} · ${formatearTamanoArchivo(archivo.tamanoBytes)}${archivo.descripcion ? ` · ${escaparHTML(archivo.descripcion)}` : ""}</span>
      </div>
      <div class="acciones-archivo">
        <button class="boton-enlace" type="button" data-accion="abrir-archivo-equipo" data-cliente-id="${escaparHTML(clienteId)}" data-gestion-id="${escaparHTML(gestionId)}" data-equipo-id="${escaparHTML(equipoId)}" data-archivo-id="${escaparHTML(archivo.id)}">Abrir / descargar ↗</button>
        ${permitirEliminacion ? `<button class="boton-icono-peligro" type="button" aria-label="Eliminar archivo ${escaparHTML(archivo.nombreOriginal)}" title="Eliminar archivo" data-accion="eliminar-archivo-equipo" data-cliente-id="${escaparHTML(clienteId)}" data-gestion-id="${escaparHTML(gestionId)}" data-equipo-id="${escaparHTML(equipoId)}" data-archivo-id="${escaparHTML(archivo.id)}">×</button>` : ""}
      </div>
    </li>
  `;
}

function construirTextoBusquedaEquipo(equipo) {
  return [
    equipo.nombre, equipo.tipoEquipo, equipo.marca, equipo.modelo,
    equipo.numeroSerie, equipo.resolucion, equipo.lente, equipo.tecnologia,
    equipo.canales, equipo.capacidadDisco, equipo.direccionIp,
    equipo.direccionMac, equipo.ubicacionFisica,
    equipo.caracteristicasTecnicas, equipo.observaciones,
    ...(equipo.archivos || []).flatMap((archivo) => [archivo.nombreOriginal, archivo.descripcion]),
    ...(equipo.historial || []).map((elemento) => elemento.mensaje)
  ].filter(Boolean).join(" ").toLocaleLowerCase("es-AR");
}

function obtenerDatoVisibleEquipo(valor) {
  const texto = String(valor ?? "").trim();
  return texto && !["-", "–", "—"].includes(texto) ? texto : "";
}

function renderizarTarjetaEquipo(equipo, clienteId, gestionId, clienteArchivado = false, indice = 0, cantidad = 1) {
  const nombreTipo = NOMBRES_TIPOS_EQUIPO[equipo.tipoEquipo] || "Equipo";
  const archivos = equipo.archivos?.length
    ? `<ul class="lista-archivos">${equipo.archivos.map((archivo) => renderizarArchivoEquipo(archivo, clienteId, gestionId, equipo.id, !clienteArchivado && equipo.estadoEquipo === "activo")).join("")}</ul>`
    : '<p class="texto-secundario">Todavía no hay fotografías ni documentación para este equipo.</p>';
  const historial = equipo.historial?.length
    ? `<ul class="lista-historial">${equipo.historial.map(renderizarElementoHistorial).join("")}</ul>`
    : '<p class="texto-secundario">Todavía no hay movimientos registrados.</p>';
  const esActivo = equipo.estadoEquipo === "activo";
  const datos = [
    ["Marca", equipo.marca], ["Modelo", equipo.modelo], ["Número de serie", equipo.numeroSerie],
    ["Resolución", equipo.resolucion], ["Lente", equipo.lente], ["Tecnología", equipo.tecnologia],
    ["Canales", equipo.canales], ["Disco / capacidad", equipo.capacidadDisco],
    ["Dirección IP", equipo.direccionIp], ["Dirección MAC", equipo.direccionMac],
    ["Ubicación física", equipo.ubicacionFisica],
    ["Fecha de instalación", obtenerDatoVisibleEquipo(equipo.fechaInstalacion) ? formatearFecha(equipo.fechaInstalacion) : ""]
  ].map(([etiqueta, valor]) => [etiqueta, obtenerDatoVisibleEquipo(valor)])
    .filter(([, valor]) => valor);
  const caracteristicasTecnicas = obtenerDatoVisibleEquipo(equipo.caracteristicasTecnicas);
  const observacionesEquipo = obtenerDatoVisibleEquipo(equipo.observaciones);
  const fechaReemplazo = obtenerDatoVisibleEquipo(equipo.fechaReemplazo);
  const motivoReemplazo = obtenerDatoVisibleEquipo(equipo.motivoReemplazo);
  const reemplazadoPorNombre = obtenerDatoVisibleEquipo(equipo.reemplazadoPorNombre);
  const nombreEquipoAnterior = obtenerDatoVisibleEquipo(equipo.nombreEquipoAnterior);
  const fechaRetiro = obtenerDatoVisibleEquipo(equipo.fechaRetiro);
  const motivoRetiro = obtenerDatoVisibleEquipo(equipo.motivoRetiro);
  const nombreOrden = obtenerDatoVisibleEquipo(equipo.nombre) || obtenerDatoVisibleEquipo(equipo.modelo) || nombreTipo;
  const datosResumen = [nombreTipo, equipo.marca, equipo.modelo].map(obtenerDatoVisibleEquipo).filter(Boolean).join(" · ");
  const nombreVisibleEquipo = obtenerDatoVisibleEquipo(equipo.nombre) || obtenerDatoVisibleEquipo(equipo.modelo) || nombreTipo;

  return `
    <details class="fila-equipo-acordeon ${esActivo ? "fila-equipo-acordeon--activo" : "fila-equipo-acordeon--historico"}"
      data-fila-equipo data-equipo-id="${escaparHTML(equipo.id)}"
      data-texto-busqueda="${escaparHTML(construirTextoBusquedaEquipo(equipo))}"
      data-categoria="${escaparHTML(equipo.tipoEquipo || "otro")}" data-estado-equipo="${escaparHTML(equipo.estadoEquipo || "activo")}" 
      data-nombre-orden="${escaparHTML(nombreOrden)}" data-ubicacion-orden="${escaparHTML(equipo.ubicacionFisica || "")}" 
      data-fecha-orden="${escaparHTML(equipo.fechaInstalacion || "")}" data-orden="${Number(equipo.orden) || 0}">
      <summary class="resumen-equipo-acordeon">
        <span class="icono-tipo-equipo" aria-hidden="true">${nombreTipo === "Cámara" ? "◉" : nombreTipo === "DVR" || nombreTipo === "NVR" ? "▣" : "▦"}</span>
        <span class="identificacion-resumen-equipo">
          <strong>${escaparHTML(nombreVisibleEquipo)}</strong>
          <small>${escaparHTML(datosResumen)}</small>
        </span>
        <span class="insignia-equipo ${esActivo ? "insignia-equipo--activo" : "insignia-equipo--historico"}">${esActivo ? "● Activo" : equipo.estadoEquipo === "reemplazado" ? "↻ Reemplazado" : "○ Retirado"}</span>
        <span class="flecha-desplegable-equipo" aria-hidden="true">⌄</span>
      </summary>
      <div class="contenido-equipo-acordeon">
        ${datos.length ? `<dl class="datos-tecnicos-equipo">${datos.map(([etiqueta, valor]) => `<div><dt>${etiqueta}</dt><dd>${escaparHTML(valor)}</dd></div>`).join("")}</dl>` : '<p class="texto-secundario">Todavía no se cargaron características técnicas.</p>'}
        ${caracteristicasTecnicas ? `<div class="detalle-tecnico-cliente"><strong>Características técnicas:</strong><p>${escaparHTML(caracteristicasTecnicas)}</p></div>` : ""}
        ${observacionesEquipo ? `<div class="detalle-tecnico-cliente"><strong>Observaciones:</strong><p>${escaparHTML(observacionesEquipo)}</p></div>` : ""}
        ${fechaReemplazo ? `<p class="nota-reemplazo-equipo"><strong>Reemplazado:</strong> ${formatearFecha(fechaReemplazo)}${motivoReemplazo ? ` · ${escaparHTML(motivoReemplazo)}` : ""}${reemplazadoPorNombre ? ` · Equipo nuevo: ${escaparHTML(reemplazadoPorNombre)}` : ""}</p>` : ""}
        ${obtenerDatoVisibleEquipo(equipo.reemplazaA) ? `<p class="nota-reemplazo-equipo"><strong>Equipo instalado en reemplazo de:</strong> ${escaparHTML(nombreEquipoAnterior || "Equipo anterior")}${motivoReemplazo ? ` · ${escaparHTML(motivoReemplazo)}` : ""}</p>` : ""}
        ${fechaRetiro ? `<p class="nota-reemplazo-equipo"><strong>Retirado:</strong> ${formatearFecha(fechaRetiro)}${motivoRetiro ? ` · ${escaparHTML(motivoRetiro)}` : ""}</p>` : ""}
        <div class="acciones-equipo">
          ${esActivo && !clienteArchivado ? `
            <button class="boton-secundario boton-secundario--compacto" type="button" data-accion="editar-equipo" data-gestion-id="${escaparHTML(gestionId)}" data-equipo-id="${escaparHTML(equipo.id)}">Editar equipo</button>
            <button class="boton-secundario boton-secundario--compacto" type="button" data-accion="duplicar-equipo" data-gestion-id="${escaparHTML(gestionId)}" data-equipo-id="${escaparHTML(equipo.id)}">Agregar otro igual</button>
            <button class="boton-secundario boton-secundario--compacto" type="button" data-accion="reemplazar-equipo" data-gestion-id="${escaparHTML(gestionId)}" data-equipo-id="${escaparHTML(equipo.id)}">Registrar reemplazo</button>
            <button class="boton-secundario boton-secundario--compacto" type="button" data-accion="retirar-equipo" data-gestion-id="${escaparHTML(gestionId)}" data-equipo-id="${escaparHTML(equipo.id)}">Retirar equipo</button>
            <button class="boton-secundario boton-secundario--compacto" type="button" data-accion="adjuntar-archivo-equipo" data-gestion-id="${escaparHTML(gestionId)}" data-equipo-id="${escaparHTML(equipo.id)}">＋ Foto / documentación</button>
          ` : ""}
          <div class="acciones-orden-equipo" ${clienteArchivado ? "hidden" : ""}>
            <span>Orden manual</span>
            <button class="boton-icono-orden" type="button" aria-label="Mover equipo hacia arriba" title="Mover arriba" data-accion="mover-equipo-orden" data-direccion="arriba" data-gestion-id="${escaparHTML(gestionId)}" data-equipo-id="${escaparHTML(equipo.id)}" ${indice <= 0 ? "disabled" : ""}>↑</button>
            <button class="boton-icono-orden" type="button" aria-label="Mover equipo hacia abajo" title="Mover abajo" data-accion="mover-equipo-orden" data-direccion="abajo" data-gestion-id="${escaparHTML(gestionId)}" data-equipo-id="${escaparHTML(equipo.id)}" ${indice >= cantidad - 1 ? "disabled" : ""}>↓</button>
          </div>
        </div>
        <details class="desplegable-gestion desplegable-equipo"><summary>Fotografías y documentación (${equipo.archivos?.length || 0})</summary>${archivos}</details>
        <details class="desplegable-gestion desplegable-equipo"><summary>Historial del equipo (${equipo.historial?.length || 0})</summary>${historial}</details>
      </div>
    </details>
  `;
}

function renderizarSeccionEquiposInstalacion(gestion, clienteId, clienteArchivado = false) {
  const equipos = gestion.equipos || [];
  const activos = equipos.filter((equipo) => equipo.estadoEquipo === "activo");
  const historicos = equipos.filter((equipo) => equipo.estadoEquipo !== "activo");
  const listaActivos = activos.length
    ? `<div class="lista-equipos-acordeon" data-lista-equipos="activos">${activos.map((equipo, indice) => renderizarTarjetaEquipo(equipo, clienteId, gestion.id, clienteArchivado, indice, activos.length)).join("")}</div>`
    : historicos.length
      ? '<div class="estado-vacio-equipos"><p>No hay equipos activos en esta instalación.</p><span>Los equipos reemplazados o retirados se conservan en el historial.</span></div>'
      : '<div class="estado-vacio-equipos"><p>Esta instalación todavía no tiene equipos registrados.</p><span>Agregá cámaras, grabadores, centrales, sensores, routers y otros dispositivos.</span></div>';
  const listaHistoricos = historicos.length
    ? `<details class="historial-equipos-instalacion"><summary>Equipos reemplazados o retirados (${historicos.length})</summary><div class="lista-equipos-acordeon" data-lista-equipos="historicos">${historicos.map((equipo, indice) => renderizarTarjetaEquipo(equipo, clienteId, gestion.id, clienteArchivado, indice, historicos.length)).join("")}</div></details>`
    : "";
  const opcionesCategorias = Object.entries(NOMBRES_TIPOS_EQUIPO).map(([valor, texto]) =>
    `<option value="${escaparHTML(valor)}">${escaparHTML(texto)}</option>`
  ).join("");

  return `
    <section class="seccion-equipos-instalacion" aria-label="Equipos de la instalación" data-seccion-equipos="${escaparHTML(gestion.id)}">
      <div class="encabezado-equipos-instalacion">
        <div>
          <h4>Equipos de esta instalación</h4>
          <p><span data-conteo-equipos>${equipos.length}</span> ${equipos.length === 1 ? "equipo registrado" : "equipos registrados"} · ${activos.length} activos · Los datos quedan vinculados solamente a esta instalación.</p>
        </div>
        <div class="acciones-encabezado-equipos">
          <button class="boton-secundario boton-secundario--compacto" type="button" data-accion="generar-ficha-tecnica-pdf" data-gestion-id="${escaparHTML(gestion.id)}">▤ Ficha técnica PDF</button>
          ${!clienteArchivado ? `<button class="boton-secundario boton-secundario--compacto" type="button" data-accion="nuevo-equipo" data-gestion-id="${escaparHTML(gestion.id)}">＋ Agregar equipo</button>` : '<span class="aviso-cliente-archivado">Restaurá el cliente para modificar sus equipos.</span>'}
        </div>
      </div>

      ${equipos.length ? `
        <div class="controles-equipos-instalacion">
          <label class="campo-busqueda campo-busqueda-equipos">
            <span aria-hidden="true">⌕</span>
            <input type="search" data-control-equipo="busqueda" data-gestion-id="${escaparHTML(gestion.id)}" placeholder="Buscar por nombre, marca, modelo, serie, IP o ubicación" autocomplete="off">
          </label>
          <label class="campo-filtro-equipo"><span>Categoría</span><select data-control-equipo="categoria" data-gestion-id="${escaparHTML(gestion.id)}"><option value="todos">Todas</option>${opcionesCategorias}</select></label>
          <label class="campo-filtro-equipo"><span>Estado</span><select data-control-equipo="estado" data-gestion-id="${escaparHTML(gestion.id)}"><option value="todos">Todos</option><option value="activo">Activos</option><option value="reemplazado">Reemplazados</option><option value="retirado">Retirados</option></select></label>
          <label class="campo-filtro-equipo"><span>Ordenar</span><select data-control-equipo="orden" data-gestion-id="${escaparHTML(gestion.id)}"><option value="manual">Orden personalizado</option><option value="categoria">Categoría</option><option value="nombre">Nombre</option><option value="ubicacion">Ubicación</option><option value="fecha">Fecha de instalación</option></select></label>
        </div>
      ` : ""}
      ${listaActivos}
      ${listaHistoricos}
      <p class="sin-resultados-equipos" data-sin-resultados-equipos hidden>No hay equipos que coincidan con la búsqueda y los filtros.</p>
    </section>
  `;
}

function renderizarGestion(gestion, clienteId, clienteArchivado = false) {
  const estadosPermitidos = ["realizado", "pendiente", "cancelado"];
  const claseEstado = estadosPermitidos.includes(gestion.estado)
    ? `tarjeta-gestion--${gestion.estado}`
    : "tarjeta-gestion--sin-definir";

  const historial = gestion.historial?.length
    ? `<ul class="lista-historial">${gestion.historial.map(renderizarElementoHistorial).join("")}</ul>`
    : '<p class="texto-secundario">Todavía no hay observaciones ni actividad registrada para esta gestión.</p>';

  const archivos = gestion.archivos?.length
    ? `<ul class="lista-archivos">${gestion.archivos.map((archivo) => renderizarArchivo(archivo, clienteId, gestion.id)).join("")}</ul>`
    : '<p class="texto-secundario">Todavía no hay archivos adjuntos.</p>';

  return `
    <article class="tarjeta-gestion ${claseEstado}">
      <div class="encabezado-gestion">
        <div>
          <p class="etiqueta-seccion">${escaparHTML(obtenerNombreCategoriaGestion(gestion.categoriaGestion))}${gestion.tipoServicio ? ` · ${escaparHTML(gestion.tipoServicio)}` : ""}</p>
          <h3>${escaparHTML(gestion.titulo)}</h3>
        </div>
        ${renderizarEtiquetaEstado(gestion.estado)}
      </div>

      ${gestion.descripcion ? `<p class="descripcion-gestion">${escaparHTML(gestion.descripcion)}</p>` : ""}

      <div class="datos-gestion">
        <span><strong>Presupuesto:</strong> ${formatearImporte(gestion.presupuestoMonto)}</span>
        <span><strong>Contacto:</strong> ${gestion.fechaContacto ? formatearFecha(gestion.fechaContacto) : "Sin fecha"}</span>
        <span><strong>Fecha prevista:</strong> ${gestion.fechaProgramada ? formatearFecha(gestion.fechaProgramada) : "Sin programar"}</span>
        ${gestion.categoriaGestion === "servicio_tecnico" && gestion.fechaServicio ? `<span><strong>Fecha del servicio:</strong> ${formatearFecha(gestion.fechaServicio)}</span>` : ""}
        ${gestion.categoriaGestion === "servicio_tecnico" && gestion.tipoIntervencion ? `<span><strong>Intervención:</strong> ${escaparHTML(gestion.tipoIntervencion.replaceAll("_", " "))}</span>` : ""}
      </div>
      ${gestion.categoriaGestion === "servicio_tecnico" && gestion.diagnostico ? `<div class="detalle-tecnico-cliente"><strong>Diagnóstico:</strong><p>${escaparHTML(gestion.diagnostico)}</p></div>` : ""}
      ${gestion.categoriaGestion === "servicio_tecnico" && gestion.solucion ? `<div class="detalle-tecnico-cliente"><strong>Solución / trabajo realizado:</strong><p>${escaparHTML(gestion.solucion)}</p></div>` : ""}
      ${gestion.categoriaGestion === "instalacion" ? renderizarSeccionEquiposInstalacion(gestion, clienteId, clienteArchivado) : ""}

      <div class="acciones-gestion">
        <button class="boton-secundario boton-secundario--compacto" type="button" data-accion="editar-gestion" data-gestion-id="${escaparHTML(gestion.id)}">Editar gestión</button>
        <button class="boton-secundario boton-secundario--compacto" type="button" data-accion="nueva-observacion" data-gestion-id="${escaparHTML(gestion.id)}">＋ Observación</button>
        <button class="boton-secundario boton-secundario--compacto" type="button" data-accion="adjuntar-archivo" data-gestion-id="${escaparHTML(gestion.id)}">＋ Adjuntar archivo</button>
      </div>

      <details class="desplegable-gestion" open>
        <summary>Archivos adjuntos (${gestion.archivos?.length || 0})</summary>
        ${archivos}
      </details>

      <details class="desplegable-gestion">
        <summary>Observaciones e historial (${gestion.historial?.length || 0})</summary>
        ${historial}
      </details>
    </article>
  `;
}

export function renderizarDetalleCliente(contenedor, cliente, usuario = null) {
  const historialGeneral = cliente.historial?.length
    ? `<ul class="lista-historial">${cliente.historial.map(renderizarElementoHistorial).join("")}</ul>`
    : '<p class="texto-secundario">Todavía no hay actividad general registrada.</p>';

  const gestiones = cliente.gestiones?.length
    ? cliente.gestiones.map((gestion) => renderizarGestion(gestion, cliente.id, Boolean(cliente.archivado))).join("")
    : `
      <div class="estado-vacio-secundario">
        <h3>Este cliente todavía no tiene gestiones</h3>
        <p>Registrá un presupuesto, una consulta o un trabajo para comenzar su historial.</p>
      </div>
    `;

  contenedor.innerHTML = `
    <div class="pagina-panel">
      ${renderizarCabeceraModulo("Ficha del cliente", "Datos de contacto, gestiones, presupuestos y documentación.", "clientes", usuario)}

      <main class="contenido-modulo">
        <button class="boton-volver" type="button" data-accion="volver-lista-clientes">← Volver a clientes</button>

        <section class="encabezado-detalle-cliente">
          <div class="identidad-detalle-cliente">
            <span class="avatar-cliente avatar-cliente--grande" aria-hidden="true">${escaparHTML((cliente.nombre || "C").trim().charAt(0).toUpperCase())}</span>
            <div>
              <p class="etiqueta-seccion">FICHA DE CLIENTE ${cliente.archivado ? "· ARCHIVADO" : ""}</p>
              <h1>${escaparHTML(cliente.nombre)}</h1>
              <p>${escaparHTML([cliente.direccion, cliente.localidad, cliente.provincia].filter(Boolean).join(" · ") || "Sin domicilio cargado")}</p>
            </div>
          </div>
          <div class="acciones-detalle-cliente">
            <button class="boton-secundario" type="button" data-accion="editar-cliente">Editar datos</button>
            ${cliente.archivado
              ? '<button class="boton-principal" type="button" data-accion="restaurar-cliente">Restaurar cliente</button>'
              : '<button class="boton-secundario boton-archivar" type="button" data-accion="archivar-cliente">Archivar cliente</button>'}
            <button class="boton-peligro" type="button" data-accion="eliminar-cliente">Eliminar definitivamente</button>
          </div>
        </section>

        <section class="rejilla-datos-cliente">
          <article class="panel-informacion-cliente">
            <h2>Datos de contacto</h2>
            <dl class="lista-datos-cliente">
              <div><dt>Teléfono</dt><dd>${escaparHTML(cliente.telefono || "No informado")}</dd></div>
              <div><dt>Correo electrónico</dt><dd>${escaparHTML(cliente.correo || "No informado")}</dd></div>
              <div><dt>Dirección</dt><dd>${escaparHTML(cliente.direccion || "No informada")}</dd></div>
              <div><dt>Localidad</dt><dd>${escaparHTML(cliente.localidad || "No informada")}</dd></div>
              <div><dt>Provincia</dt><dd>${escaparHTML(cliente.provincia || "No informada")}</dd></div>
            </dl>
          </article>

          <article class="panel-informacion-cliente">
            <h2>Observaciones generales</h2>
            <p class="texto-observaciones-generales">${escaparHTML(cliente.observacionesGenerales || "No hay observaciones generales.")}</p>
            <button class="boton-secundario boton-secundario--compacto" type="button" data-accion="nueva-observacion">＋ Agregar observación</button>
          </article>
        </section>

        <section class="seccion-gestiones-cliente">
          <div class="titulo-seccion-modulos">
            <div>
              <h2>Gestiones y trabajos</h2>
              <p>Cada presupuesto o trabajo conserva su propio estado e historial.</p>
            </div>
            ${cliente.archivado ? '<span class="aviso-cliente-archivado">Restaurá el cliente para agregar nuevas gestiones.</span>' : '<button class="boton-principal" type="button" data-accion="nueva-gestion">＋ Nueva gestión</button>'}
          </div>
          <div class="lista-gestiones">${gestiones}</div>
        </section>

        <section class="seccion-historial-general">
          <details class="panel-historial-general">
            <summary>Historial general del cliente (${cliente.historial?.length || 0})</summary>
            ${historialGeneral}
          </details>
        </section>
      </main>

      <div id="contenedorModal"></div>
    </div>
  `;
}


// ============================================
// MODALES Y FORMULARIOS
// ============================================

export function renderizarModalCliente(cliente = null) {
  return renderizarModal(
    renderizarCamposCliente(cliente || {}),
    cliente ? "Editar cliente" : "Nuevo cliente"
  );
}

export function renderizarModalGestion(gestion = null, categoriaPorDefecto = "") {
  const fechaHoy = obtenerFechaActualBuenosAires();
  const estados = [
    ["pendiente", "Pendiente"],
    ["realizado", "Realizado"],
    ["cancelado", "Cancelado"]
  ];

  const opcionesEstado = estados.map(([valor, texto]) => `
    <option value="${valor}" ${(gestion?.estado || "pendiente") === valor ? "selected" : ""}>${texto}</option>
  `).join("");

  const categoriaSeleccionada = gestion?.categoriaGestion || categoriaPorDefecto;
  const tiposIntervencion = [
    ["reclamo", "Reclamo"],
    ["mantenimiento_preventivo", "Mantenimiento preventivo"],
    ["mantenimiento_correctivo", "Mantenimiento correctivo"],
    ["reparacion", "Reparación"],
    ["configuracion", "Configuración"],
    ["revision", "Revisión"],
    ["otro", "Otro"]
  ];
  const opcionesIntervencion = tiposIntervencion.map(([valor, texto]) => `
    <option value="${valor}" ${gestion?.tipoIntervencion === valor ? "selected" : ""}>${texto}</option>
  `).join("");

  const contenido = `
    <form class="formulario-modulo" data-formulario="gestion" data-gestion-id="${escaparHTML(gestion?.id || "")}">
      <div class="rejilla-formulario">
        <label class="campo-formulario campo-formulario--completo">
          <span>Nombre de la gestión <strong>*</strong></span>
          <input name="titulo" type="text" maxlength="140" required value="${escaparHTML(gestion?.titulo || "")}" placeholder="Ej.: Instalación de 4 cámaras / Visita por pérdida de señal">
        </label>

        <label class="campo-formulario">
          <span>Categoría de gestión <strong>*</strong></span>
          <select name="categoriaGestion" id="categoriaGestion" required>
            <option value="" ${!categoriaSeleccionada ? "selected" : ""}>Seleccioná una categoría</option>
            <option value="instalacion" ${categoriaSeleccionada === "instalacion" ? "selected" : ""}>Instalación</option>
            <option value="servicio_tecnico" ${categoriaSeleccionada === "servicio_tecnico" ? "selected" : ""}>Servicio técnico</option>
            <option value="presupuesto" ${categoriaSeleccionada === "presupuesto" ? "selected" : ""}>Presupuesto / consulta</option>
            <option value="otro" ${categoriaSeleccionada === "otro" ? "selected" : ""}>Otro</option>
          </select>
          <small class="ayuda-campo">Esta categoría determina en qué módulo global aparecerá el registro. Podés cambiarla más adelante sin crear otro.</small>
        </label>

        <label class="campo-formulario">
          <span>Tipo de equipo / servicio</span>
          <input name="tipoServicio" type="text" maxlength="100" value="${escaparHTML(gestion?.tipoServicio || "CCTV / Cámaras")}" placeholder="Ej.: CCTV, alarma, mantenimiento">
        </label>

        <label class="campo-formulario">
          <span>Estado</span>
          <select name="estado">${opcionesEstado}</select>
        </label>

        <label class="campo-formulario">
          <span>Importe del presupuesto (ARS)</span>
          <input name="presupuestoMonto" type="number" min="0" step="0.01" value="${gestion?.presupuestoMonto ?? ""}" placeholder="Ej.: 250000">
        </label>

        <label class="campo-formulario">
          <span>Fecha de contacto / presupuesto</span>
          <input name="fechaContacto" type="date" value="${escaparHTML(gestion?.fechaContacto || (!gestion ? fechaHoy : ""))}">
        </label>

        <label class="campo-formulario">
          <span>Fecha prevista del trabajo</span>
          <input name="fechaProgramada" type="date" value="${escaparHTML(gestion?.fechaProgramada || (!gestion ? fechaHoy : ""))}">
        </label>

        <label class="campo-formulario campo-formulario--completo">
          <span>Descripción y detalles</span>
          <textarea name="descripcion" rows="4" maxlength="5000" placeholder="Equipos ofrecidos, alcance del trabajo, condiciones, detalles...">${escaparHTML(gestion?.descripcion || "")}</textarea>
        </label>
      </div>

      <section id="camposServicioTecnico" class="campos-servicio-tecnico ${categoriaSeleccionada === "servicio_tecnico" ? "" : "campos-servicio-tecnico--ocultos"}" aria-label="Datos específicos del servicio técnico" ${categoriaSeleccionada === "servicio_tecnico" ? "" : "hidden"}>
        <div class="encabezado-campos-servicio">
          <h3>Detalle del servicio técnico</h3>
          <p>Información específica de la visita, reclamo, mantenimiento o reparación.</p>
        </div>
        <div class="rejilla-formulario">
          <label class="campo-formulario">
            <span>Tipo de intervención</span>
            <select name="tipoIntervencion">
              <option value="">Sin especificar</option>
              ${opcionesIntervencion}
            </select>
          </label>
          <label class="campo-formulario">
            <span>Fecha del servicio</span>
            <input name="fechaServicio" type="date" value="${escaparHTML(gestion?.fechaServicio || (!gestion ? fechaHoy : ""))}">
          </label>
          <label class="campo-formulario campo-formulario--completo">
            <span>Diagnóstico / problema detectado</span>
            <textarea name="diagnostico" rows="3" maxlength="5000" placeholder="Describí la falla, síntoma o motivo de la visita...">${escaparHTML(gestion?.diagnostico || "")}</textarea>
          </label>
          <label class="campo-formulario campo-formulario--completo">
            <span>Solución / trabajo realizado</span>
            <textarea name="solucion" rows="3" maxlength="5000" placeholder="Detallá las pruebas, reparaciones, configuraciones o recomendaciones...">${escaparHTML(gestion?.solucion || "")}</textarea>
          </label>
        </div>
      </section>

      <div class="acciones-formulario">
        <button class="boton-secundario" type="button" data-accion="cerrar-modal">Cancelar</button>
        <button class="boton-principal boton-formulario" type="submit">${gestion ? "Guardar cambios" : "Crear gestión"}</button>
      </div>
    </form>
  `;

  return renderizarModal(contenido, gestion ? "Editar gestión" : "Nueva gestión");
}

const OPCIONES_TIPO_EQUIPO = [
  ["camara", "Cámara"],
  ["grabador_dvr", "DVR"],
  ["grabador_nvr", "NVR"],
  ["central_alarma", "Central de alarma"],
  ["sensor", "Sensor"],
  ["router", "Router"],
  ["switch", "Switch"],
  ["fuente_alimentacion", "Fuente de alimentación"],
  ["disco_rigido", "Disco rígido"],
  ["videoportero", "Videoportero"],
  ["otro", "Otro"]
];

function renderizarCamposDatosEquipo(equipo = {}, fechaPorDefecto = "") {
  const opcionesTipo = OPCIONES_TIPO_EQUIPO.map(([valor, texto]) => `
    <option value="${valor}" ${equipo.tipoEquipo === valor ? "selected" : ""}>${texto}</option>
  `).join("");

  return `
    <div class="rejilla-formulario">
      <label class="campo-formulario"><span>Tipo de equipo <strong>*</strong></span><select name="tipoEquipo" required>${opcionesTipo}</select></label>
      <label class="campo-formulario"><span>Nombre / identificación <strong>*</strong></span><input name="nombre" type="text" maxlength="120" required value="${escaparHTML(equipo.nombre || "")}" placeholder="Ej.: Cámara entrada principal"></label>
      <label class="campo-formulario"><span>Marca</span><input name="marca" type="text" maxlength="100" value="${escaparHTML(equipo.marca || "")}" placeholder="Ej.: Hikvision"></label>
      <label class="campo-formulario"><span>Modelo</span><input name="modelo" type="text" maxlength="140" value="${escaparHTML(equipo.modelo || "")}" placeholder="Modelo del fabricante"></label>
      <label class="campo-formulario"><span>Número de serie</span><input name="numeroSerie" type="text" maxlength="140" value="${escaparHTML(equipo.numeroSerie || "")}"></label>
      <label class="campo-formulario"><span>Ubicación física</span><input name="ubicacionFisica" type="text" maxlength="180" value="${escaparHTML(equipo.ubicacionFisica || "")}" placeholder="Ej.: Frente, acceso, depósito"></label>
      <label class="campo-formulario"><span>Resolución</span><input name="resolucion" type="text" maxlength="80" value="${escaparHTML(equipo.resolucion || "")}" placeholder="Ej.: 4 MP / 2560 × 1440"></label>
      <label class="campo-formulario"><span>Lente</span><input name="lente" type="text" maxlength="80" value="${escaparHTML(equipo.lente || "")}" placeholder="Ej.: 2.8 mm / varifocal"></label>
      <label class="campo-formulario"><span>Tecnología</span><input name="tecnologia" type="text" maxlength="100" value="${escaparHTML(equipo.tecnologia || "")}" placeholder="Ej.: IP, TurboHD, PoE"></label>
      <label class="campo-formulario"><span>Canales</span><input name="canales" type="text" maxlength="60" value="${escaparHTML(equipo.canales || "")}" placeholder="Ej.: 8 canales"></label>
      <label class="campo-formulario"><span>Capacidad de disco</span><input name="capacidadDisco" type="text" maxlength="80" value="${escaparHTML(equipo.capacidadDisco || "")}" placeholder="Ej.: 2 TB"></label>
      <label class="campo-formulario"><span>Dirección IP</span><input name="direccionIp" type="text" maxlength="45" value="${escaparHTML(equipo.direccionIp || "")}" placeholder="Ej.: 192.168.1.150"></label>
      <label class="campo-formulario"><span>Dirección MAC</span><input name="direccionMac" type="text" maxlength="32" value="${escaparHTML(equipo.direccionMac || "")}" placeholder="Ej.: AA:BB:CC:DD:EE:FF"></label>
      <label class="campo-formulario"><span>Fecha de instalación</span><input name="fechaInstalacion" type="date" value="${escaparHTML(equipo.fechaInstalacion || fechaPorDefecto)}"></label>
      <label class="campo-formulario campo-formulario--completo"><span>Otras características técnicas</span><textarea name="caracteristicasTecnicas" rows="3" maxlength="4000" placeholder="Alimentación, compresión, analítica, zonas, puertos, protocolos, etc.">${escaparHTML(equipo.caracteristicasTecnicas || "")}</textarea></label>
      <label class="campo-formulario campo-formulario--completo"><span>Observaciones</span><textarea name="observaciones" rows="3" maxlength="4000" placeholder="Configuración particular, contraseñas no; notas técnicas, detalles de montaje...">${escaparHTML(equipo.observaciones || "")}</textarea></label>
    </div>
  `;
}

export function renderizarModalEquipo(equipo = null, gestionId = "", opciones = {}) {
  const esDuplicado = Boolean(opciones.duplicar);
  const esEdicion = Boolean(equipo?.id) && !esDuplicado;
  const fechaHoy = obtenerFechaActualBuenosAires();
  const datosIniciales = esDuplicado ? {
    tipoEquipo: equipo.tipoEquipo,
    nombre: `${equipo.nombre || equipo.modelo || "Equipo"} (copia)`,
    marca: equipo.marca || "",
    modelo: equipo.modelo || "",
    numeroSerie: "",
    resolucion: equipo.resolucion || "",
    lente: equipo.lente || "",
    tecnologia: equipo.tecnologia || "",
    canales: equipo.canales || "",
    capacidadDisco: equipo.capacidadDisco || "",
    direccionIp: "",
    direccionMac: "",
    ubicacionFisica: equipo.ubicacionFisica || "",
    fechaInstalacion: fechaHoy,
    caracteristicasTecnicas: equipo.caracteristicasTecnicas || "",
    observaciones: equipo.observaciones || ""
  } : (equipo || {});

  const campoCantidad = !esEdicion ? `
    <label class="campo-formulario campo-cantidad-equipos">
      <span>Cantidad <strong>*</strong></span>
      <input name="cantidad" type="number" min="1" max="100" step="1" value="1" required>
      <small>Podés crear hasta 100 equipos iguales. Si elegís más de uno, se numerarán y quedarán vacíos el número de serie, la IP y la MAC para completarlos individualmente.</small>
    </label>
  ` : "";

  const contenido = `
    <form class="formulario-modulo" data-formulario="equipo" data-gestion-id="${escaparHTML(gestionId)}" data-equipo-id="${escaparHTML(esEdicion ? equipo.id : "")}">
      ${campoCantidad}
      ${renderizarCamposDatosEquipo(datosIniciales, esEdicion ? "" : fechaHoy)}
      <div class="acciones-formulario"><button class="boton-secundario" type="button" data-accion="cerrar-modal">Cancelar</button><button class="boton-principal boton-formulario" type="submit">${esEdicion ? "Guardar cambios" : "Registrar equipo"}</button></div>
    </form>
  `;
  const titulo = esEdicion ? "Editar equipo" : esDuplicado ? "Agregar otro equipo igual" : "Agregar equipo a la instalación";
  return renderizarModal(contenido, titulo);
}

export function renderizarModalReemplazoEquipo(equipoAnterior, gestionId = "") {
  const fechaHoy = obtenerFechaActualBuenosAires();
  const equipoNuevo = {
    tipoEquipo: equipoAnterior?.tipoEquipo || "camara",
    nombre: equipoAnterior?.nombre || "",
    ubicacionFisica: equipoAnterior?.ubicacionFisica || ""
  };
  const contenido = `
    <form class="formulario-modulo" data-formulario="reemplazo-equipo" data-gestion-id="${escaparHTML(gestionId)}" data-equipo-id="${escaparHTML(equipoAnterior?.id || "")}">
      <div class="aviso-reemplazo-equipo">
        <strong>Equipo anterior:</strong> ${escaparHTML([equipoAnterior?.nombre, equipoAnterior?.marca, equipoAnterior?.modelo].filter(Boolean).join(" · ") || "Sin identificación")}
        <p>El equipo anterior se conservará en el historial como reemplazado. Completá los datos del equipo nuevo.</p>
      </div>
      ${renderizarCamposDatosEquipo(equipoNuevo, fechaHoy)}
      <div class="rejilla-formulario">
        <label class="campo-formulario">
          <span>Fecha del reemplazo <strong>*</strong></span>
          <input name="fechaReemplazo" type="date" value="${fechaHoy}" required>
        </label>
        <label class="campo-formulario campo-formulario--completo">
          <span>Motivo del reemplazo <strong>*</strong></span>
          <textarea name="motivoReemplazo" rows="3" maxlength="2000" required placeholder="Ej.: Falla del equipo anterior, actualización tecnológica... "></textarea>
        </label>
      </div>
      <div class="acciones-formulario">
        <button class="boton-secundario" type="button" data-accion="cerrar-modal">Cancelar</button>
        <button class="boton-principal boton-formulario" type="submit">Registrar reemplazo</button>
      </div>
    </form>
  `;
  return renderizarModal(contenido, "Registrar reemplazo de equipo");
}

export function renderizarModalRetiroEquipo(equipo, gestionId = "") {
  const fechaHoy = obtenerFechaActualBuenosAires();
  const contenido = `
    <form class="formulario-modulo" data-formulario="retiro-equipo" data-gestion-id="${escaparHTML(gestionId)}" data-equipo-id="${escaparHTML(equipo?.id || "")}">
      <p>Se conservarán los datos, las fotografías, los manuales y el historial del equipo.</p>
      <label class="campo-formulario">
        <span>Fecha de retiro <strong>*</strong></span>
        <input name="fechaRetiro" type="date" value="${fechaHoy}" required>
      </label>
      <label class="campo-formulario">
        <span>Motivo del retiro <strong>*</strong></span>
        <textarea name="motivoRetiro" rows="3" maxlength="2000" required placeholder="Ej.: Se retiró por reforma del lugar... "></textarea>
      </label>
      <div class="acciones-formulario">
        <button class="boton-secundario" type="button" data-accion="cerrar-modal">Cancelar</button>
        <button class="boton-principal boton-formulario" type="submit">Registrar retiro</button>
      </div>
    </form>
  `;
  return renderizarModal(contenido, "Retirar equipo de la instalación");
}

export function renderizarModalArchivoEquipo(equipoId, gestionId = "") {
  const tiposAceptados = TIPOS_ARCHIVO_PERMITIDOS.join(",");
  const contenido = `
    <form class="formulario-modulo" data-formulario="archivo-equipo" data-gestion-id="${escaparHTML(gestionId)}" data-equipo-id="${escaparHTML(equipoId)}">
      <label class="campo-formulario">
        <span>Fotografía o documento <strong>*</strong></span>
        <input name="archivo" type="file" accept="${escaparHTML(tiposAceptados)}" required>
        <small>Podés adjuntar fotografías, manuales PDF, videos y documentos. Tamaño máximo: ${formatearTamanoArchivo(TAMANO_MAXIMO_ARCHIVO)}.</small>
      </label>
      <label class="campo-formulario">
        <span>Descripción</span>
        <input name="descripcion" type="text" maxlength="240" placeholder="Ej.: Foto de etiqueta / Manual de usuario / Hoja técnica">
      </label>
      <div id="progresoCargaEquipo" class="progreso-carga" hidden>
        <div class="progreso-carga__texto"><span>Subiendo archivo…</span><strong id="porcentajeCargaEquipo">0%</strong></div>
        <div class="progreso-carga__pista"><span id="barraProgresoEquipo"></span></div>
      </div>
      <div class="acciones-formulario">
        <button class="boton-secundario" type="button" data-accion="cerrar-modal">Cancelar</button>
        <button class="boton-principal boton-formulario" type="submit">Adjuntar al equipo</button>
      </div>
    </form>
  `;
  return renderizarModal(contenido, "Adjuntar fotografía o documentación");
}

export function renderizarModalObservacion(gestionId = null) {
  const contenido = `
    <form class="formulario-modulo" data-formulario="observacion" data-gestion-id="${escaparHTML(gestionId || "")}">
      <label class="campo-formulario">
        <span>Observación <strong>*</strong></span>
        <textarea name="observacion" rows="5" maxlength="5000" required placeholder="Escribí qué hablaste con el cliente, qué se acordó o qué quedó pendiente..."></textarea>
      </label>
      <div class="acciones-formulario">
        <button class="boton-secundario" type="button" data-accion="cerrar-modal">Cancelar</button>
        <button class="boton-principal boton-formulario" type="submit">Guardar observación</button>
      </div>
    </form>
  `;

  return renderizarModal(contenido, gestionId ? "Nueva observación de la gestión" : "Observación general del cliente");
}

export function renderizarModalArchivo(gestionId) {
  const tiposAceptados = TIPOS_ARCHIVO_PERMITIDOS.join(",");
  const contenido = `
    <form class="formulario-modulo" data-formulario="archivo" data-gestion-id="${escaparHTML(gestionId)}">
      <label class="campo-formulario">
        <span>Archivo <strong>*</strong></span>
        <input name="archivo" type="file" accept="${escaparHTML(tiposAceptados)}" required>
        <small>Imágenes, PDF, videos MP4/WebM, Word, Excel y texto. Tamaño máximo: ${formatearTamanoArchivo(TAMANO_MAXIMO_ARCHIVO)}.</small>
      </label>

      <label class="campo-formulario">
        <span>Descripción del archivo</span>
        <input name="descripcion" type="text" maxlength="240" placeholder="Ej.: Presupuesto enviado el 15/12">
      </label>

      <div id="progresoCargaArchivo" class="progreso-carga" hidden>
        <div class="progreso-carga__texto"><span>Subiendo archivo…</span><strong id="porcentajeCargaArchivo">0%</strong></div>
        <div class="progreso-carga__pista"><span id="barraProgresoArchivo"></span></div>
      </div>

      <div class="acciones-formulario">
        <button class="boton-secundario" type="button" data-accion="cerrar-modal">Cancelar</button>
        <button class="boton-principal boton-formulario" type="submit">Subir archivo</button>
      </div>
    </form>
  `;

  return renderizarModal(contenido, "Adjuntar archivo a la gestión");
}

export function renderizarModalVisorArchivo(archivo) {
  const nombre = escaparHTML(archivo?.nombreOriginal || "Archivo adjunto");
  const contenido = `
    <section class="visor-archivo" id="contenidoVisorArchivo" aria-live="polite">
      <div class="visor-archivo__cargando" role="status">
        <span class="indicador-carga" aria-hidden="true"></span>
        <p>Abriendo «${nombre}» con tu sesión autorizada…</p>
        <small>La descarga se realiza de forma privada, sin crear un enlace público.</small>
      </div>
    </section>
  `;

  return renderizarModal(contenido, nombre, "ventana-modal--visor");
}

export function renderizarContenidoVisorArchivo(archivo, urlTemporal) {
  const nombre = escaparHTML(archivo?.nombreOriginal || "Archivo adjunto");
  const tipo = archivo?.tipoContenido || "";
  const urlSegura = escaparHTML(urlTemporal);
  let vistaPrevia = "";

  if (tipo.startsWith("image/") && tipo !== "image/heic") {
    vistaPrevia = `
      <div class="visor-archivo__marco visor-archivo__marco--imagen">
        <img src="${urlSegura}" alt="${nombre}" class="visor-archivo__imagen">
      </div>
    `;
  } else if (tipo === "application/pdf") {
    vistaPrevia = `
      <div class="visor-archivo__marco visor-archivo__marco--documento">
        <iframe src="${urlSegura}" title="${nombre}" class="visor-archivo__pdf"></iframe>
      </div>
    `;
  } else if (tipo.startsWith("video/")) {
    vistaPrevia = `
      <div class="visor-archivo__marco visor-archivo__marco--video">
        <video class="visor-archivo__video" controls preload="metadata">
          <source src="${urlSegura}" type="${escaparHTML(tipo)}">
          Tu navegador no puede reproducir este video.
        </video>
      </div>
    `;
  } else {
    vistaPrevia = `
      <div class="visor-archivo__no-compatible">
        <span aria-hidden="true">▤</span>
        <strong>Este formato no tiene vista previa en el navegador.</strong>
        <p>Podés descargarlo de forma privada y abrirlo con el programa correspondiente.</p>
      </div>
    `;
  }

  return `
    ${vistaPrevia}
    <div class="visor-archivo__acciones">
      <span>${nombre} · ${escaparHTML(obtenerTextoTipoArchivo(tipo))} · ${formatearTamanoArchivo(archivo?.tamanoBytes || 0)}</span>
      <a class="boton-principal visor-archivo__descargar" href="${urlSegura}" download="${nombre}">Descargar archivo</a>
    </div>
  `;
}

export function renderizarErrorVisorArchivo(mensaje) {
  return `
    <div class="visor-archivo__error" role="alert">
      <strong>No se pudo abrir el archivo.</strong>
      <p>${escaparHTML(mensaje)}</p>
      <p>Si el mensaje menciona CORS, todavía falta aplicar la configuración CORS del bucket en Google Cloud. Esa configuración es independiente de las reglas de seguridad de Firebase Storage.</p>
    </div>
  `;
}

export function mostrarModal(contenido) {
  const contenedorModal = document.querySelector("#contenedorModal");
  if (contenedorModal) contenedorModal.innerHTML = contenido;
}
