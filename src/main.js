// ============================================
// IMPORTAR ESTILOS Y SERVICIOS
// ============================================

import "./style.css";

import {
  cerrarSesion,
  esCuentaAutorizada,
  iniciarSesionConGoogle,
  observarEstadoAutenticacion,
  obtenerMensajeErrorAutenticacion
} from "./servicios/autenticacion.js";

import {
  actualizarCliente,
  cambiarEstadoArchivoCliente,
  crearCliente,
  eliminarArchivoGestion,
  eliminarClienteDefinitivamente,
  guardarGestion,
  obtenerArchivoPrivado,
  obtenerClienteCompleto,
  obtenerClientes,
  registrarObservacion,
  subirArchivoGestion
} from "./servicios/clientes.js";

import {
  renderizarModalArchivo,
  renderizarModalArchivoEquipo,
  renderizarModalCliente,
  renderizarModalEquipo,
  renderizarModalGestion,
  renderizarModalObservacion,
  renderizarModalReemplazoEquipo,
  renderizarModalRetiroEquipo,
  renderizarModalVisorArchivo,
  renderizarContenidoVisorArchivo,
  renderizarErrorVisorArchivo,
  renderizarVistaClientes,
  renderizarDetalleCliente,
  mostrarModal
} from "./vistas/clientes.js";

import { renderizarPanelPrincipal } from "./vistas/panel.js";
import { renderizarPantallaAcceso } from "./vistas/acceso.js";
import { renderizarVistaInstalaciones } from "./vistas/instalaciones.js";
import {
  renderizarModalSeleccionClienteServicio,
  renderizarVistaServiciosTecnicos
} from "./vistas/servicios-tecnicos.js";
import { migrarEstadosEnElAireAPendiente } from "./servicios/migraciones.js";
import { obtenerArchivosGlobales } from "./servicios/archivos.js";
import { renderizarVistaArchivos } from "./vistas/archivos.js";
import { renderizarCabeceraNavegacion } from "./componentes/cabecera.js";
import {
  consultarConsumoFirebase,
  guardarConfiguracionConsumo,
  obtenerConfiguracionConsumo,
  observarFacturacionConsumo,
  reconocerAlertasConsumo
} from "./servicios/consumo.js";
import {
  renderizarModalAlertaConsumo,
  renderizarVistaConsumoFirebase
} from "./vistas/consumo.js";
import { abrirFichaTecnicaPDF } from "./utilidades/ficha-tecnica-pdf.js";
import {
  eliminarArticuloInventario,
  eliminarFotoArticuloInventario,
  guardarArticuloInventario,
  obtenerArticulosInventario,
  registrarMovimientoInventario,
  subirFotoArticuloInventario
} from "./servicios/inventario.js";
import {
  renderizarModalArticuloInventario,
  renderizarModalFotosInventario,
  renderizarModalMovimientoInventario,
  renderizarVistaInventario
} from "./vistas/inventario.js";
import {
  eliminarArchivoEquipo,
  guardarEquipo,
  guardarVariosEquipos,
  guardarOrdenEquipos,
  reemplazarEquipo,
  retirarEquipo,
  subirArchivoEquipo
} from "./servicios/equipos.js";
import {
  eliminarManual,
  guardarManual,
  obtenerManuales
} from "./servicios/manuales.js";
import { calcularAlmacenamientoCCTV } from "./utilidades/calculadora-almacenamiento.js";
import {
  renderizarModalManual,
  renderizarVistaHerramientas
} from "./vistas/herramientas.js";


// ============================================
// CONTENEDOR Y ESTADO DE LA APLICACIÓN
// ============================================

const contenedorAplicacion = document.querySelector("#contenedorAplicacion");

if (!contenedorAplicacion) {
  throw new Error("No se encontró el contenedor principal #contenedorAplicacion.");
}

let usuarioActual = null;
let inicioSesionEnCurso = false;
let mensajeAccesoPendiente = "";
let mensajeAccesoActual = "";
let vistaActual = "acceso";
let clientesActuales = [];
let clienteSeleccionado = null;
let busquedaClientes = "";
let filtroEstadoClientes = "todos";
let busquedaInstalaciones = "";
let filtroEstadoInstalaciones = "todos";
let incluirArchivadosInstalaciones = false;
let busquedaServiciosTecnicos = "";
let filtroEstadoServiciosTecnicos = "todos";
let filtroTipoIntervencionServiciosTecnicos = "todos";
let incluirArchivadosServiciosTecnicos = false;
let busquedaArchivos = "";
let filtroTipoArchivos = "todos";
let incluirArchivadosArchivos = false;
let archivosActuales = [];
let articulosInventarioActuales = [];
let busquedaInventario = "";
let manualesActuales = [];
let busquedaManuales = "";
let subseccionHerramientas = "inicio";
let datosCalculadoraActuales = {};
let resultadoCalculadoraActual = null;
let migracionEstadosCompletadaEnSesion = false;
let migracionEstadosEnCurso = null;
let cantidadEstadosMigradosAlIniciar = 0;
let retornarServiciosTrasGuardarGestion = false;
let retornarArchivosTrasGuardarGestion = false;
let formularioEnviado = false;
let urlTemporalArchivoActual = null;
let identificadorSolicitudVisor = 0;
let resumenConsumoActual = null;
let configuracionConsumoActual = { umbrales: { advertencia: 70, alta: 85, critica: 95 }, alertasReconocidas: [] };
let editandoUmbralesConsumo = false;
let alertasConsumoActuales = [];
let intervaloMonitoreoConsumo = null;
let cancelarObservacionFacturacion = null;
let consultaConsumoEnCurso = null;
let generacionMonitoreoConsumo = 0;
let modalAlertaConsumoVisible = false;
let temporizadorAlertaConsumo = null;
let identificadoresAlertasMostradasEnSesion = new Set();

// ============================================
// NORMALIZACIÓN DE LA CABECERA GLOBAL
// ============================================

const ACCIONES_NAVEGACION_OFICIALES = [
  "abrir-clientes",
  "abrir-instalaciones",
  "abrir-servicios-tecnicos",
  "abrir-archivos",
  "abrir-inventario",
  "abrir-herramientas"
];

function obtenerVistaActivaDeNavegacion() {
  if (vistaActual === "detalle-cliente") return "clientes";

  const vistaPorNombre = {
    clientes: "clientes",
    instalaciones: "instalaciones",
    "servicios-tecnicos": "servicios-tecnicos",
    archivos: "archivos",
    inventario: "inventario",
    herramientas: "herramientas",
    "consumo-firebase": "consumo-firebase"
  };

  return vistaPorNombre[vistaActual] || "inicio";
}

/**
 * Repara cualquier cabecera antigua o incompleta que haya quedado
 * en una vista. Todas las pantallas autenticadas deben mostrar las
 * seis pestañas y el nombre corto «Mauri».
 */
function asegurarCabeceraUnificada() {
  if (!usuarioActual) return;

  const cabeceras = Array.from(
    contenedorAplicacion.querySelectorAll(".barra-superior")
  );

  if (!cabeceras.length) return;

  const cabeceraActual = cabeceras[0];
  const accionesActuales = Array.from(
    cabeceraActual.querySelectorAll(".navegacion-principal [data-accion]")
  ).map((elemento) => elemento.dataset.accion);

  const tieneTodasLasPestanas = ACCIONES_NAVEGACION_OFICIALES.every(
    (accion) => accionesActuales.includes(accion)
  );
  const nombreVisible = cabeceraActual
    .querySelector(".nombre-usuario")
    ?.textContent
    ?.trim();
  const tieneMarcaInicio = Boolean(cabeceraActual.querySelector('.boton-marca-inicio[data-accion="volver-inicio"]'));
  const tieneConfiguracion = Boolean(cabeceraActual.querySelector('.boton-configuracion[data-accion="abrir-consumo-firebase"]'));
  const tieneCerrarSesion = Boolean(cabeceraActual.querySelector('#botonCerrarSesion[data-accion="cerrar-sesion"]'));
  const hayAlertasPendientes = obtenerAlertasConsumoPendientes().length > 0;
  const indicadorAlertaVisible = Boolean(cabeceraActual.querySelector(".punto-alerta-configuracion"));
  const estadoIndicadorCorrecto = hayAlertasPendientes === indicadorAlertaVisible;
  const esCabeceraUnificada =
    cabeceraActual.dataset.versionCabecera === "unificada";

  if (
    tieneTodasLasPestanas &&
    tieneMarcaInicio &&
    tieneConfiguracion &&
    tieneCerrarSesion &&
    estadoIndicadorCorrecto &&
    nombreVisible === "Mauri" &&
    esCabeceraUnificada
  ) {
    // Si hubiera cabeceras duplicadas, conservar solamente la primera.
    cabeceras.slice(1).forEach((cabecera) => cabecera.remove());
    return;
  }

  const plantilla = document.createElement("template");
  plantilla.innerHTML = renderizarCabeceraNavegacion(
    usuarioActual,
    obtenerVistaActivaDeNavegacion(),
    hayAlertasPendientes
  ).trim();

  const cabeceraNueva = plantilla.content.firstElementChild;
  if (cabeceraNueva) {
    cabeceraActual.replaceWith(cabeceraNueva);
    cabeceras.slice(1).forEach((cabecera) => cabecera.remove());
  }
}

// Algunas pantallas pueden actualizarse mediante renderizadores distintos.
// El observador verifica el encabezado después de cada renderizado y lo
// sustituye por el único componente oficial cuando detecta una versión
// antigua, incompleta o con un nombre de usuario diferente.
const observadorCabeceraUnificada = new MutationObserver(() => {
  asegurarCabeceraUnificada();
});

observadorCabeceraUnificada.observe(contenedorAplicacion, {
  childList: true,
  subtree: true
});


// ============================================
// NOTIFICACIONES
// ============================================

function obtenerContenedorNotificaciones() {
  let contenedor = document.querySelector("#contenedorNotificacionesGlobal");

  if (!contenedor) {
    contenedor = document.createElement("div");
    contenedor.id = "contenedorNotificacionesGlobal";
    contenedor.className = "contenedor-notificaciones";
    contenedor.setAttribute("aria-live", "polite");
    contenedor.setAttribute("aria-relevant", "additions text");
    document.body.append(contenedor);
  }

  return contenedor;
}

function mostrarNotificacion(mensaje, tipo = "correcta") {
  const contenedor = obtenerContenedorNotificaciones();
  const notificacion = document.createElement("div");
  const iconos = {
    correcta: "✓",
    error: "!",
    advertencia: "!",
    informacion: "i"
  };

  notificacion.className = `notificacion notificacion--${tipo}`;
  notificacion.setAttribute("role", tipo === "error" ? "alert" : "status");
  notificacion.innerHTML = `
    <span class="notificacion__icono" aria-hidden="true">${iconos[tipo] || "i"}</span>
    <span class="notificacion__mensaje"></span>
  `;
  notificacion.querySelector(".notificacion__mensaje").textContent = String(mensaje);
  contenedor.append(notificacion);

  while (contenedor.children.length > 4) {
    contenedor.firstElementChild?.remove();
  }

  window.requestAnimationFrame(() => {
    notificacion.classList.add("notificacion--visible");
  });

  // Las notificaciones informativas duran dos segundos en total.
  window.setTimeout(() => {
    notificacion.classList.add("notificacion--salida");
    window.setTimeout(() => notificacion.remove(), 200);
  }, 1800);
}

function obtenerMensajeError(error) {
  const mensajes = {
    "permission-denied": "Firebase rechazó la operación. Revisá que hayas ingresado con la cuenta autorizada y que las reglas estén publicadas.",
    "unavailable": "Firebase no está disponible en este momento. Revisá tu conexión e intentá nuevamente.",
    "resource-exhausted": "Se alcanzó un límite de uso del servicio. Revisá el consumo del proyecto.",
    "storage/unauthorized": "No tenés permisos para acceder a este archivo.",
    "storage/canceled": "La carga del archivo fue cancelada.",
    "storage/retry-limit-exceeded": "No se pudo completar la carga después de varios intentos. Revisá tu conexión.",
    "storage/unknown": "Storage informó un error al procesar el archivo. Puede faltar la configuración CORS del bucket o puede existir un problema de conexión.",
    "storage/object-not-found": "El archivo ya no existe en Cloud Storage.",
    "storage/unauthenticated": "La sesión dejó de estar autenticada. Volvé a ingresar y reintentá."
  };

  return mensajes[error?.code] || error?.message || "Ocurrió un error inesperado. Intentá nuevamente.";
}


// ============================================
// PANTALLAS PRINCIPALES
// ============================================

function mostrarPantallaAcceso(mensajeError = mensajeAccesoActual, estaCargando = false) {
  vistaActual = "acceso";
  mensajeAccesoActual = mensajeError;

  renderizarPantallaAcceso(
    contenedorAplicacion,
    mensajeError,
    estaCargando
  );

  const botonIniciarSesion = document.querySelector("#botonIniciarSesion");
  botonIniciarSesion?.addEventListener("click", manejarInicioSesion);
}

function mostrarPanel(usuario) {
  usuarioActual = usuario;
  vistaActual = "inicio";
  clienteSeleccionado = null;
  renderizarPanelPrincipal(contenedorAplicacion, usuario);

}

function mostrarCarga(mensaje) {
  contenedorAplicacion.innerHTML = `
    <main class="pantalla-carga-modulo" role="status">
      <span class="indicador-carga" aria-hidden="true"></span>
      <p>${mensaje}</p>
    </main>
  `;
}


// ============================================
// MÓDULO CLIENTES: LISTADO Y DETALLE
// ============================================

async function cargarListaClientes() {
  vistaActual = "clientes";
  mostrarCarga("Cargando clientes y sus gestiones…");

  try {
    clientesActuales = await obtenerClientes();
    renderizarVistaClientes(
      contenedorAplicacion,
      clientesActuales,
      {
        busqueda: busquedaClientes,
        filtroEstado: filtroEstadoClientes
      },
      usuarioActual
    );
  } catch (error) {
    console.error("Error al cargar clientes:", error);
    contenedorAplicacion.innerHTML = `
      <main class="pantalla-error-modulo">
        <h1>No se pudieron cargar los clientes</h1>
        <p>${obtenerMensajeError(error)}</p>
        <button class="boton-principal" type="button" data-accion="abrir-clientes">Reintentar</button>
        <button class="boton-secundario" type="button" data-accion="volver-inicio">Volver al inicio</button>
      </main>
    `;
  }
}

async function cargarListaInstalaciones() {
  vistaActual = "instalaciones";
  mostrarCarga("Cargando instalaciones de todos los clientes…");

  try {
    clientesActuales = await obtenerClientes();
    renderizarVistaInstalaciones(
      contenedorAplicacion,
      clientesActuales,
      {
        busqueda: busquedaInstalaciones,
        estado: filtroEstadoInstalaciones,
        incluirArchivados: incluirArchivadosInstalaciones
      },
      usuarioActual
    );
  } catch (error) {
    console.error("Error al cargar instalaciones:", error);
    contenedorAplicacion.innerHTML = `
      <main class="pantalla-error-modulo">
        <h1>No se pudieron cargar las instalaciones</h1>
        <p>${obtenerMensajeError(error)}</p>
        <button class="boton-principal" type="button" data-accion="abrir-instalaciones">Reintentar</button>
        <button class="boton-secundario" type="button" data-accion="volver-inicio">Volver al inicio</button>
      </main>
    `;
  }
}

async function cargarListaServiciosTecnicos() {
  vistaActual = "servicios-tecnicos";
  mostrarCarga("Cargando servicios técnicos de todos los clientes…");

  try {
    clientesActuales = await obtenerClientes();
    renderizarVistaServiciosTecnicos(
      contenedorAplicacion,
      clientesActuales,
      {
        busqueda: busquedaServiciosTecnicos,
        estado: filtroEstadoServiciosTecnicos,
        tipoIntervencion: filtroTipoIntervencionServiciosTecnicos,
        incluirArchivados: incluirArchivadosServiciosTecnicos
      },
      usuarioActual
    );
  } catch (error) {
    console.error("Error al cargar servicios técnicos:", error);
    contenedorAplicacion.innerHTML = `
      <main class="pantalla-error-modulo">
        <h1>No se pudieron cargar los servicios técnicos</h1>
        <p>${obtenerMensajeError(error)}</p>
        <button class="boton-principal" type="button" data-accion="abrir-servicios-tecnicos">Reintentar</button>
        <button class="boton-secundario" type="button" data-accion="volver-inicio">Volver al inicio</button>
      </main>
    `;
  }
}


async function cargarListaArchivos() {
  vistaActual = "archivos";
  mostrarCarga("Buscando archivos adjuntos de todos los clientes…");

  try {
    clientesActuales = await obtenerClientes();
    archivosActuales = await obtenerArchivosGlobales(
      clientesActuales,
      incluirArchivadosArchivos
    );

    renderizarVistaArchivos(
      contenedorAplicacion,
      archivosActuales,
      {
        busqueda: busquedaArchivos,
        tipo: filtroTipoArchivos,
        incluirArchivados: incluirArchivadosArchivos
      },
      usuarioActual
    );
  } catch (error) {
    console.error("Error al cargar la biblioteca de archivos:", error);
    contenedorAplicacion.innerHTML = `
      <main class="pantalla-error-modulo">
        <h1>No se pudieron cargar los archivos</h1>
        <p>${obtenerMensajeError(error)}</p>
        <button class="boton-principal" type="button" data-accion="abrir-archivos">Reintentar</button>
        <button class="boton-secundario" type="button" data-accion="volver-inicio">Volver al inicio</button>
      </main>
    `;
  }
}

async function cargarListaInventario() {
  vistaActual = "inventario";
  mostrarCarga("Cargando artículos del inventario y sus fotografías…");

  try {
    articulosInventarioActuales = await obtenerArticulosInventario();
    renderizarVistaInventario(
      contenedorAplicacion,
      articulosInventarioActuales,
      { busqueda: busquedaInventario },
      usuarioActual
    );
  } catch (error) {
    console.error("Error al cargar el inventario:", error);
    contenedorAplicacion.innerHTML = `
      <main class="pantalla-error-modulo">
        <h1>No se pudo cargar el inventario</h1>
        <p>${escaparTextoHTML(obtenerMensajeError(error))}</p>
        <button class="boton-principal" type="button" data-accion="abrir-inventario">Reintentar</button>
        <button class="boton-secundario" type="button" data-accion="volver-inicio">Volver al inicio</button>
      </main>
    `;
  }
}

async function cargarVistaHerramientas(subseccion = "inicio") {
  vistaActual = "herramientas";
  subseccionHerramientas = subseccion;

  if (subseccion === "manuales") {
    mostrarCarga("Cargando manuales guardados…");
    try {
      manualesActuales = await obtenerManuales();
    } catch (error) {
      console.error("No se pudieron cargar los manuales:", error);
      mostrarNotificacion(obtenerMensajeError(error), "error");
      manualesActuales = [];
    }
  }

  renderizarVistaHerramientas(
    contenedorAplicacion,
    usuarioActual,
    subseccionHerramientas,
    manualesActuales,
    busquedaManuales,
    datosCalculadoraActuales,
    resultadoCalculadoraActual
  );
}


function obtenerAlertasConsumoPendientes() {
  const reconocidas = new Set(configuracionConsumoActual?.alertasReconocidas || []);
  return alertasConsumoActuales.filter((alerta) => !reconocidas.has(alerta.id));
}

function actualizarIndicadorConfiguracionConsumo() {
  const botonConfiguracion = document.querySelector('.boton-configuracion[data-accion="abrir-consumo-firebase"]');
  if (!botonConfiguracion) return;
  const hayAlertas = obtenerAlertasConsumoPendientes().length > 0;
  botonConfiguracion.classList.toggle("boton-configuracion--alerta", hayAlertas);
  let indicador = botonConfiguracion.querySelector(".punto-alerta-configuracion");
  if (hayAlertas && !indicador) {
    indicador = document.createElement("span");
    indicador.className = "punto-alerta-configuracion";
    indicador.setAttribute("aria-label", "Hay alertas de consumo pendientes");
    botonConfiguracion.append(indicador);
  } else if (!hayAlertas && indicador) {
    indicador.remove();
  }
}

function mostrarModalAlertaConsumoPendiente() {
  const pendientes = obtenerAlertasConsumoPendientes();
  if (!pendientes.length || vistaActual === "consumo-firebase" || modalAlertaConsumoVisible) return;

  const alertasNuevas = pendientes.filter((alerta) => {
    const identificador = String(alerta.id || `${alerta.clave || "alerta"}-${alerta.severidad || "advertencia"}`);
    return !identificadoresAlertasMostradasEnSesion.has(identificador);
  });
  if (!alertasNuevas.length) return;

  alertasNuevas.forEach((alerta) => {
    identificadoresAlertasMostradasEnSesion.add(
      String(alerta.id || `${alerta.clave || "alerta"}-${alerta.severidad || "advertencia"}`)
    );
  });

  modalAlertaConsumoVisible = true;
  const plantilla = document.createElement("template");
  plantilla.innerHTML = renderizarModalAlertaConsumo(alertasNuevas).trim();
  contenedorAplicacion.append(plantilla.content);

  // Aviso local: se muestra al abrir la aplicación o cuando se detecta
  // un nuevo nivel de alerta. No solicita permisos push ni envía mensajes.
  temporizadorAlertaConsumo = window.setTimeout(() => {
    cerrarModalAlertaConsumo();
  }, 10_000);
}

function cerrarModalAlertaConsumo() {
  if (temporizadorAlertaConsumo) {
    window.clearTimeout(temporizadorAlertaConsumo);
    temporizadorAlertaConsumo = null;
  }
  document.querySelector(".aviso-alerta-consumo-local")?.remove();
  modalAlertaConsumoVisible = false;
}

async function refrescarResumenConsumo({ mostrarAviso = false } = {}) {
  if (!usuarioActual) return null;
  if (consultaConsumoEnCurso) return consultaConsumoEnCurso;

  const usuarioId = usuarioActual.uid;
  const generacionConsulta = generacionMonitoreoConsumo;
  let promesaConsulta;

  promesaConsulta = (async () => {
    try {
      const [configuracion, resumen] = await Promise.all([
        obtenerConfiguracionConsumo(),
        consultarConsumoFirebase()
      ]);

      // Descarta resultados que hayan terminado después de cerrar sesión.
      if (!usuarioActual || usuarioActual.uid !== usuarioId || generacionConsulta !== generacionMonitoreoConsumo) {
        return null;
      }

      configuracionConsumoActual = configuracion;
      resumenConsumoActual = resumen;
      alertasConsumoActuales = Array.isArray(resumen.alertas) ? resumen.alertas : [];
      actualizarIndicadorConfiguracionConsumo();
      if (vistaActual === "consumo-firebase" && !editandoUmbralesConsumo && !document.activeElement?.closest?.('form[data-formulario="configuracion-consumo"]')) {
        renderizarVistaConsumoFirebase(
          contenedorAplicacion,
          usuarioActual,
          resumenConsumoActual,
          configuracionConsumoActual,
          null,
          false,
          editandoUmbralesConsumo
        );
      }
      if (mostrarAviso) mostrarModalAlertaConsumoPendiente();
      return resumen;
    } catch (error) {
      console.warn("No se pudieron actualizar las métricas de consumo:", error);
      if (usuarioActual && usuarioActual.uid === usuarioId && generacionConsulta === generacionMonitoreoConsumo
        && mostrarAviso && vistaActual === "consumo-firebase") {
        renderizarVistaConsumoFirebase(
          contenedorAplicacion,
          usuarioActual,
          resumenConsumoActual,
          configuracionConsumoActual,
          error,
          false,
          editandoUmbralesConsumo
        );
      }
      return null;
    } finally {
      if (consultaConsumoEnCurso === promesaConsulta) {
        consultaConsumoEnCurso = null;
      }
    }
  })();

  consultaConsumoEnCurso = promesaConsulta;
  return promesaConsulta;
}

function detenerMonitoreoConsumo() {
  editandoUmbralesConsumo = false;
  generacionMonitoreoConsumo += 1;
  consultaConsumoEnCurso = null;
  if (intervaloMonitoreoConsumo) {
    window.clearInterval(intervaloMonitoreoConsumo);
    intervaloMonitoreoConsumo = null;
  }
  if (typeof cancelarObservacionFacturacion === "function") {
    cancelarObservacionFacturacion();
    cancelarObservacionFacturacion = null;
  }
  cerrarModalAlertaConsumo();
  identificadoresAlertasMostradasEnSesion.clear();
  resumenConsumoActual = null;
  alertasConsumoActuales = [];
  configuracionConsumoActual = {
    umbrales: { advertencia: 70, alta: 85, critica: 95 },
    alertasReconocidas: []
  };
}

function iniciarMonitoreoConsumo() {
  if (!usuarioActual || intervaloMonitoreoConsumo) return;

  void refrescarResumenConsumo({ mostrarAviso: true });
  intervaloMonitoreoConsumo = window.setInterval(() => {
    // No consumir consultas periódicas mientras la pestaña está en segundo plano.
    if (document.visibilityState !== "visible") return;
    void refrescarResumenConsumo({ mostrarAviso: true });
  }, 30 * 60 * 1000);

  cancelarObservacionFacturacion = observarFacturacionConsumo(
    () => {
      // Al volver a primer plano, el evento visibilitychange fuerza una actualización.
      if (document.visibilityState === "visible") {
        void refrescarResumenConsumo({ mostrarAviso: true });
      }
    },
    (error) => console.warn("No se pudo observar el documento de facturación:", error)
  );
}

// Si el navegador suspendió las consultas mientras la pestaña estaba oculta,
// volver a consultar al recuperar visibilidad para no depender del temporizador.
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && usuarioActual) {
      void refrescarResumenConsumo({ mostrarAviso: true });
    }
  });
}

async function cargarVistaConsumoFirebase() {
  vistaActual = "consumo-firebase";
  mostrarCarga("Consultando consumo y alertas de Firebase…");

  try {
    const [configuracion, resumen] = await Promise.all([
      obtenerConfiguracionConsumo(),
      consultarConsumoFirebase()
    ]);
    configuracionConsumoActual = configuracion;
    resumenConsumoActual = resumen;
    alertasConsumoActuales = Array.isArray(resumen.alertas) ? resumen.alertas : [];
    renderizarVistaConsumoFirebase(
      contenedorAplicacion,
      usuarioActual,
      resumenConsumoActual,
      configuracionConsumoActual,
      null,
      false,
      editandoUmbralesConsumo
    );
    actualizarIndicadorConfiguracionConsumo();
  } catch (error) {
    console.error("No se pudo abrir el panel de consumo:", error);
    renderizarVistaConsumoFirebase(
      contenedorAplicacion,
      usuarioActual,
      resumenConsumoActual,
      configuracionConsumoActual,
      error,
      false,
      editandoUmbralesConsumo
    );
    actualizarIndicadorConfiguracionConsumo();
  }
}

async function guardarUmbralesConsumo(formulario) {
  const datos = new FormData(formulario);
  const umbrales = {
    advertencia: Number(datos.get("advertencia")),
    alta: Number(datos.get("alta")),
    critica: Number(datos.get("critica"))
  };
  await guardarConfiguracionConsumo(umbrales);
  editandoUmbralesConsumo = false;
  configuracionConsumoActual = await obtenerConfiguracionConsumo();
  await cargarVistaConsumoFirebase();
  mostrarNotificacion("Umbrales de consumo guardados correctamente.");
}

function renderizarConfiguracionUmbralesActual() {
  renderizarVistaConsumoFirebase(
    contenedorAplicacion,
    usuarioActual,
    resumenConsumoActual,
    configuracionConsumoActual,
    null,
    false,
    editandoUmbralesConsumo
  );
}

async function reconocerAlertasConsumoActuales() {
  const pendientes = obtenerAlertasConsumoPendientes();
  if (!pendientes.length) {
    mostrarNotificacion("No hay alertas pendientes de revisar.", "informacion");
    return;
  }
  await reconocerAlertasConsumo(pendientes.map((alerta) => alerta.id));
  configuracionConsumoActual = await obtenerConfiguracionConsumo();
  actualizarIndicadorConfiguracionConsumo();
  await cargarVistaConsumoFirebase();
  mostrarNotificacion("Las alertas actuales quedaron marcadas como revisadas.");
}

async function cargarContextoArchivoGlobal(clienteId, gestionId, archivoId, equipoId = "") {
  const cliente = await obtenerClienteCompleto(clienteId);
  const gestion = cliente.gestiones.find((item) => item.id === gestionId);
  if (!gestion) throw new Error("No se encontró la gestión asociada al archivo.");

  const equipo = equipoId
    ? (gestion.equipos || []).find((item) => item.id === equipoId)
    : null;
  if (equipoId && !equipo) throw new Error("No se encontró el equipo asociado al archivo.");

  const archivo = equipo
    ? (equipo.archivos || []).find((item) => item.id === archivoId)
    : (gestion.archivos || []).find((item) => item.id === archivoId);
  if (!archivo) throw new Error("No se encontró el archivo solicitado.");

  clienteSeleccionado = cliente;
  return { cliente, gestion, equipo, archivo };
}

async function abrirArchivoDesdeBiblioteca(clienteId, gestionId, archivoId, equipoId = "") {
  const { archivo } = await cargarContextoArchivoGlobal(clienteId, gestionId, archivoId, equipoId);
  abrirModal(renderizarModalVisorArchivo(archivo));
  await cargarArchivoEnVisor(archivo);
}

async function abrirGestionDesdeBiblioteca(clienteId, gestionId) {
  const cliente = await obtenerClienteCompleto(clienteId);
  const gestion = cliente.gestiones.find((item) => item.id === gestionId);

  if (!gestion) {
    throw new Error("No se encontró la gestión asociada a este archivo.");
  }

  clienteSeleccionado = cliente;
  retornarArchivosTrasGuardarGestion = true;
  abrirModal(renderizarModalGestion(gestion));
}

async function abrirGestionDesdeServicios(clienteId, gestionId) {
  await abrirFichaCliente(clienteId);
  if (!clienteSeleccionado) return;

  const gestion = clienteSeleccionado.gestiones.find((item) => item.id === gestionId);
  if (!gestion) {
    mostrarNotificacion("No se encontró el servicio técnico solicitado.", "error");
    return;
  }

  retornarServiciosTrasGuardarGestion = true;
  abrirModal(renderizarModalGestion(gestion));
}

async function asegurarMigracionEstados() {
  if (migracionEstadosCompletadaEnSesion) return;
  if (!migracionEstadosEnCurso) {
    migracionEstadosEnCurso = migrarEstadosEnElAireAPendiente()
      .then((resultado) => {
        migracionEstadosCompletadaEnSesion = true;
        cantidadEstadosMigradosAlIniciar = resultado.cantidadActualizada || 0;
        return resultado;
      })
      .finally(() => {
        migracionEstadosEnCurso = null;
      });
  }
  return migracionEstadosEnCurso;
}

function mostrarErrorMigracionEstados(error) {
  vistaActual = "error-migracion";
  contenedorAplicacion.innerHTML = `
    <main class="pantalla-error-modulo">
      <h1>No se pudo completar la actualización de estados</h1>
      <p>${escaparTextoHTML(obtenerMensajeError(error))}</p>
      <p>Los datos que ya se actualizaron permanecen guardados. Podés reintentar: la migración solo modifica los registros que todavía tengan el estado anterior.</p>
      <button class="boton-principal" type="button" data-accion="reintentar-migracion-estados">Reintentar actualización</button>
      <button class="boton-secundario" type="button" data-accion="cerrar-sesion">Cerrar sesión</button>
    </main>
  `;
}

async function abrirGestionDesdeInstalaciones(clienteId, gestionId, editar = false) {
  await abrirFichaCliente(clienteId);
  if (!editar || !clienteSeleccionado) return;

  const gestion = clienteSeleccionado.gestiones.find((item) => item.id === gestionId);
  if (!gestion) {
    mostrarNotificacion("No se encontró la gestión solicitada.", "error");
    return;
  }

  abrirModal(renderizarModalGestion(gestion));
}


async function abrirFichaCliente(clienteId) {
  vistaActual = "detalle-cliente";
  clienteSeleccionado = null;
  mostrarCarga("Abriendo ficha del cliente…");

  try {
    clienteSeleccionado = await obtenerClienteCompleto(clienteId);
    renderizarDetalleCliente(contenedorAplicacion, clienteSeleccionado, usuarioActual);
  } catch (error) {
    console.error("Error al abrir la ficha del cliente:", error);
    mostrarNotificacion(obtenerMensajeError(error), "error");
    await cargarListaClientes();
  }
}

async function actualizarFichaSeleccionada() {
  if (!clienteSeleccionado?.id) return;
  await abrirFichaCliente(clienteSeleccionado.id);
}

function obtenerGestionSeleccionada(gestionId) {
  const gestion = clienteSeleccionado?.gestiones?.find((item) => item.id === gestionId);
  if (!gestion) throw new Error("No se encontró la instalación seleccionada.");
  if (gestion.categoriaGestion !== "instalacion") {
    throw new Error("Los equipos solamente pueden administrarse dentro de una instalación.");
  }
  return gestion;
}

function obtenerEquipoSeleccionado(gestionId, equipoId) {
  const gestion = obtenerGestionSeleccionada(gestionId);
  const equipo = gestion.equipos?.find((item) => item.id === equipoId);
  if (!equipo) throw new Error("No se encontró el equipo seleccionado.");
  return { gestion, equipo };
}

function normalizarTextoBusquedaEquipo(valor = "") {
  return String(valor).toLocaleLowerCase("es-AR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

function actualizarFiltrosEquiposEnDOM(seccion) {
  if (!seccion) return;

  const campoBusqueda = seccion.querySelector('[data-control-equipo="busqueda"]');
  const campoCategoria = seccion.querySelector('[data-control-equipo="categoria"]');
  const campoEstado = seccion.querySelector('[data-control-equipo="estado"]');
  const campoOrden = seccion.querySelector('[data-control-equipo="orden"]');
  const busqueda = normalizarTextoBusquedaEquipo(campoBusqueda?.value || "");
  const categoria = campoCategoria?.value || "todos";
  const estado = campoEstado?.value || "todos";
  const orden = campoOrden?.value || "manual";
  const filas = [...seccion.querySelectorAll("[data-fila-equipo]")];

  filas.forEach((fila) => {
    const coincideBusqueda = !busqueda || normalizarTextoBusquedaEquipo(fila.dataset.textoBusqueda || "").includes(busqueda);
    const coincideCategoria = categoria === "todos" || fila.dataset.categoria === categoria;
    const coincideEstado = estado === "todos" || fila.dataset.estadoEquipo === estado;
    fila.hidden = !(coincideBusqueda && coincideCategoria && coincideEstado);
  });

  const comparar = (a, b) => {
    if (orden === "categoria") return (a.dataset.categoria || "").localeCompare(b.dataset.categoria || "", "es-AR");
    if (orden === "nombre") return (a.dataset.nombreOrden || "").localeCompare(b.dataset.nombreOrden || "", "es-AR");
    if (orden === "ubicacion") return (a.dataset.ubicacionOrden || "").localeCompare(b.dataset.ubicacionOrden || "", "es-AR");
    if (orden === "fecha") return (b.dataset.fechaOrden || "").localeCompare(a.dataset.fechaOrden || "");
    return Number(a.dataset.orden || 0) - Number(b.dataset.orden || 0);
  };

  seccion.querySelectorAll("[data-lista-equipos]").forEach((lista) => {
    [...lista.querySelectorAll(":scope > [data-fila-equipo]")]
      .sort(comparar)
      .forEach((fila) => lista.appendChild(fila));
  });

  const visibles = filas.filter((fila) => !fila.hidden);
  const contador = seccion.querySelector("[data-conteo-equipos]");
  if (contador) contador.textContent = String(visibles.length);

  const historico = seccion.querySelector(".historial-equipos-instalacion");
  if (historico) {
    const tieneHistoricosVisibles = visibles.some((fila) => fila.dataset.estadoEquipo !== "activo");
    historico.hidden = !tieneHistoricosVisibles;
    if (tieneHistoricosVisibles && (estado !== "todos" || busqueda)) historico.open = true;
  }

  const sinResultados = seccion.querySelector("[data-sin-resultados-equipos]");
  if (sinResultados) sinResultados.hidden = visibles.length > 0;

  seccion.querySelectorAll(".acciones-orden-equipo").forEach((acciones) => {
    acciones.hidden = orden !== "manual";
  });
}

function liberarArchivoTemporal() {
  identificadorSolicitudVisor += 1;

  if (urlTemporalArchivoActual) {
    URL.revokeObjectURL(urlTemporalArchivoActual);
    urlTemporalArchivoActual = null;
  }
}

function abrirModal(contenido) {
  liberarArchivoTemporal();
  mostrarModal(contenido);
}

function cerrarModal() {
  liberarArchivoTemporal();
  const contenedorModal = document.querySelector("#contenedorModal");
  if (contenedorModal) contenedorModal.innerHTML = "";
}


// ============================================
// CONFIRMACIONES PERSONALIZADAS
// ============================================

let resolverConfirmacionActual = null;
let textoConfirmacionRequerido = null;

function escaparTextoHTML(valor) {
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

function finalizarConfirmacion(resultado) {
  if (!resolverConfirmacionActual) return;

  const resolver = resolverConfirmacionActual;
  resolverConfirmacionActual = null;
  textoConfirmacionRequerido = null;
  cerrarModal();
  resolver(resultado);
}

function solicitarConfirmacion({
  titulo,
  mensaje,
  textoBoton = "Confirmar",
  textoRequerido = null,
  tipo = "normal"
}) {
  if (resolverConfirmacionActual) {
    finalizarConfirmacion(false);
  }

  return new Promise((resolver) => {
    resolverConfirmacionActual = resolver;
    textoConfirmacionRequerido = textoRequerido;

    const campoConfirmacion = textoRequerido
      ? `
        <label class="campo-confirmacion" for="textoConfirmacionEliminar">
          <span>Escribí <strong>${escaparTextoHTML(textoRequerido)}</strong> para habilitar la eliminación.</span>
          <input id="textoConfirmacionEliminar" type="text" autocomplete="off" spellcheck="false" placeholder="${escaparTextoHTML(textoRequerido)}">
        </label>
      `
      : "";

    const contenido = `
      <div class="fondo-modal fondo-modal--confirmacion" data-accion="fondo-confirmacion">
        <section class="ventana-modal ventana-confirmacion" role="dialog" aria-modal="true" aria-labelledby="tituloConfirmacion" aria-describedby="mensajeConfirmacion">
          <div class="encabezado-modal">
            <h2 id="tituloConfirmacion">${escaparTextoHTML(titulo)}</h2>
            <button class="boton-cerrar-modal" type="button" aria-label="Cerrar" data-accion="cancelar-confirmacion">×</button>
          </div>
          <p class="mensaje-confirmacion" id="mensajeConfirmacion">${escaparTextoHTML(mensaje)}</p>
          ${campoConfirmacion}
          <div class="acciones-confirmacion">
            <button class="boton-secundario" type="button" data-accion="cancelar-confirmacion">Cancelar</button>
            <button class="boton-confirmacion ${tipo === "peligro" ? "boton-confirmacion--peligro" : ""}" id="botonAceptarConfirmacion" type="button" data-accion="aceptar-confirmacion" ${textoRequerido ? "disabled" : ""}>${escaparTextoHTML(textoBoton)}</button>
          </div>
        </section>
      </div>
    `;

    abrirModal(contenido);
    document.querySelector(textoRequerido ? "#textoConfirmacionEliminar" : "#botonAceptarConfirmacion")?.focus();
  });
}

async function cargarArchivoEnVisor(archivo) {
  const solicitudActual = identificadorSolicitudVisor;
  const contenedorVisor = document.querySelector("#contenidoVisorArchivo");

  if (!contenedorVisor) return;

  try {
    const contenidoArchivo = await obtenerArchivoPrivado(archivo.rutaAlmacenamiento);

    if (solicitudActual !== identificadorSolicitudVisor ||
        !document.querySelector("#contenidoVisorArchivo")) {
      return;
    }

    urlTemporalArchivoActual = URL.createObjectURL(contenidoArchivo);
    contenedorVisor.innerHTML = renderizarContenidoVisorArchivo(
      archivo,
      urlTemporalArchivoActual
    );
  } catch (error) {
    console.error("Error al recuperar el archivo privado:", error);

    if (solicitudActual !== identificadorSolicitudVisor) return;

    let mensaje = obtenerMensajeError(error);

    if (error?.code === "storage/unknown" || error?.name === "TypeError") {
      mensaje = "El navegador no pudo recuperar el archivo. Comprobá que se haya aplicado CORS al bucket y que el origen sea exactamente http://localhost:5173. Después recargá la aplicación e intentá nuevamente.";
    } else if (error?.code === "storage/unauthorized") {
      mensaje = "Firebase rechazó la lectura. Verificá que estés ingresando con tu Gmail autorizado y que las reglas publicadas permitan read para la ruta de este archivo.";
    }

    contenedorVisor.innerHTML = renderizarErrorVisorArchivo(mensaje);
  }
}


// ============================================
// INICIO Y CIERRE DE SESIÓN
// ============================================

async function manejarInicioSesion() {
  if (inicioSesionEnCurso) return;

  inicioSesionEnCurso = true;
  mostrarPantallaAcceso("", true);

  try {
    await iniciarSesionConGoogle();
  } catch (error) {
    console.error("Error al iniciar sesión:", error);
    mostrarPantallaAcceso(obtenerMensajeErrorAutenticacion(error));
  } finally {
    inicioSesionEnCurso = false;
  }
}

async function manejarCierreSesion() {
  const botonCerrarSesion = document.querySelector("#botonCerrarSesion");

  if (botonCerrarSesion) {
    botonCerrarSesion.disabled = true;
    botonCerrarSesion.textContent = "Cerrando sesión…";
  }

  try {
    await cerrarSesion();
  } catch (error) {
    console.error("Error al cerrar sesión:", error);
    if (botonCerrarSesion) {
      botonCerrarSesion.disabled = false;
      botonCerrarSesion.textContent = "Cerrar sesión";
    }
    mostrarNotificacion("No se pudo cerrar la sesión. Intentá nuevamente.", "error");
  }
}

async function manejarCambioAutenticacion(usuario) {
  if (!usuario) {
    detenerMonitoreoConsumo();
    usuarioActual = null;
    migracionEstadosCompletadaEnSesion = false;
    migracionEstadosEnCurso = null;
    cantidadEstadosMigradosAlIniciar = 0;

    if (inicioSesionEnCurso) return;

    mostrarPantallaAcceso(
      mensajeAccesoPendiente || mensajeAccesoActual
    );
    mensajeAccesoPendiente = "";
    return;
  }

  if (!esCuentaAutorizada(usuario)) {
    mensajeAccesoPendiente = "La cuenta seleccionada no está autorizada para utilizar Mis instalaciones.";

    try {
      await cerrarSesion();
    } catch (error) {
      console.error("No se pudo cerrar la sesión no autorizada:", error);
      mostrarPantallaAcceso(mensajeAccesoPendiente);
      mensajeAccesoPendiente = "";
    }
    return;
  }

  if (!migracionEstadosCompletadaEnSesion) {
    mostrarCarga("Actualizando estados anteriores a la nueva organización…");
    try {
      await asegurarMigracionEstados();
    } catch (error) {
      console.error("No se pudo migrar el estado de las gestiones:", error);
      mostrarErrorMigracionEstados(error);
      return;
    }
  }

  if (!usuarioActual || vistaActual === "acceso" || vistaActual === "error-migracion") {
    mostrarPanel(usuario);
    iniciarMonitoreoConsumo();
    if (cantidadEstadosMigradosAlIniciar > 0) {
      mostrarNotificacion(`${cantidadEstadosMigradosAlIniciar} gestión(es) anterior(es) pasaron a Pendiente.`);
      cantidadEstadosMigradosAlIniciar = 0;
    }
  } else {
    usuarioActual = usuario;
    iniciarMonitoreoConsumo();
  }
}

function manejarErrorObservador(error) {
  console.error("Error al comprobar la sesión:", error);
  mostrarPantallaAcceso(
    "No se pudo comprobar la sesión. Recargá la página e intentá nuevamente."
  );
}


// ============================================
// EVENTOS DE CLIC: NAVEGACIÓN Y ACCIONES
// ============================================

contenedorAplicacion.addEventListener("click", async (evento) => {
  const elementoAccion = evento.target.closest("[data-accion]");
  if (!elementoAccion) return;

  const accion = elementoAccion.dataset.accion;

  if (["cerrar-modal-fondo", "fondo-confirmacion"].includes(accion) && evento.target !== elementoAccion) return;

  try {
    switch (accion) {
      case "volver-inicio":
        mostrarPanel(usuarioActual);
        break;

      case "abrir-consumo-firebase":
      case "abrir-consumo-desde-alerta":
        cerrarModalAlertaConsumo();
        editandoUmbralesConsumo = false;
        await cargarVistaConsumoFirebase();
        break;

      case "actualizar-consumo-firebase":
        mostrarCarga("Actualizando métricas de consumo…");
        await cargarVistaConsumoFirebase();
        mostrarNotificacion("Datos de consumo actualizados.", "informacion");
        break;

      case "reconocer-alertas-consumo":
        await reconocerAlertasConsumoActuales();
        break;

      case "editar-umbrales-consumo":
        editandoUmbralesConsumo = true;
        renderizarConfiguracionUmbralesActual();
        break;

      case "cancelar-edicion-umbrales-consumo":
        editandoUmbralesConsumo = false;
        renderizarConfiguracionUmbralesActual();
        break;

      case "abrir-clientes":
        busquedaClientes = "";
        filtroEstadoClientes = "todos";
        await cargarListaClientes();
        break;

      case "abrir-instalaciones":
        busquedaInstalaciones = "";
        filtroEstadoInstalaciones = "todos";
        incluirArchivadosInstalaciones = false;
        await cargarListaInstalaciones();
        break;

      case "abrir-servicios-tecnicos":
        busquedaServiciosTecnicos = "";
        filtroEstadoServiciosTecnicos = "todos";
        filtroTipoIntervencionServiciosTecnicos = "todos";
        incluirArchivadosServiciosTecnicos = false;
        retornarServiciosTrasGuardarGestion = false;
        await cargarListaServiciosTecnicos();
        break;

      case "abrir-archivos":
        busquedaArchivos = "";
        filtroTipoArchivos = "todos";
        incluirArchivadosArchivos = false;
        await cargarListaArchivos();
        break;

      case "abrir-inventario":
        busquedaInventario = "";
        await cargarListaInventario();
        break;

      case "abrir-herramientas":
        busquedaManuales = "";
        await cargarVistaHerramientas("inicio");
        break;

      case "abrir-manuales":
        busquedaManuales = "";
        await cargarVistaHerramientas("manuales");
        break;

      case "abrir-calculadora-almacenamiento":
        datosCalculadoraActuales = {};
        resultadoCalculadoraActual = null;
        await cargarVistaHerramientas("calculadora");
        break;

      case "volver-herramientas":
        await cargarVistaHerramientas("inicio");
        break;

      case "nuevo-manual":
        abrirModal(renderizarModalManual());
        break;

      case "abrir-manual": {
        const manual = manualesActuales.find((item) => item.id === elementoAccion.dataset.manualId);
        if (!manual) throw new Error("No se encontró el manual solicitado.");
        abrirModal(renderizarModalVisorArchivo(manual));
        await cargarArchivoEnVisor(manual);
        break;
      }

      case "eliminar-manual": {
        const manual = manualesActuales.find((item) => item.id === elementoAccion.dataset.manualId);
        if (!manual) throw new Error("No se encontró el manual que querés eliminar.");
        const confirmar = await solicitarConfirmacion({
          titulo: "Eliminar manual",
          mensaje: `¿Querés eliminar «${manual.nombre}» y su archivo? Esta acción no se puede deshacer.`,
          textoBoton: "Eliminar manual",
          tipo: "peligro"
        });
        if (confirmar) {
          await eliminarManual(manual);
          await cargarVistaHerramientas("manuales");
          mostrarNotificacion("Manual eliminado correctamente.");
        }
        break;
      }

      case "cerrar-alerta-consumo-local":
        cerrarModalAlertaConsumo();
        break;

      case "nuevo-articulo-inventario":
        abrirModal(renderizarModalArticuloInventario());
        break;

      case "editar-articulo-inventario": {
        const articulo = articulosInventarioActuales.find(
          (item) => item.id === elementoAccion.dataset.articuloId
        );
        if (!articulo) throw new Error("No se encontró el artículo del inventario.");
        abrirModal(renderizarModalArticuloInventario(articulo));
        break;
      }

      case "agregar-fotos-articulo-inventario": {
        const articulo = articulosInventarioActuales.find(
          (item) => item.id === elementoAccion.dataset.articuloId
        );
        if (!articulo) throw new Error("No se encontró el artículo al que querés agregar fotografías.");
        abrirModal(renderizarModalFotosInventario(articulo));
        break;
      }

      case "registrar-movimiento-inventario": {
        const articulo = articulosInventarioActuales.find(
          (item) => item.id === elementoAccion.dataset.articuloId
        );
        if (!articulo) throw new Error("No se encontró el artículo para registrar el movimiento.");
        abrirModal(renderizarModalMovimientoInventario(articulo));
        break;
      }

      case "abrir-foto-inventario": {
        const articulo = articulosInventarioActuales.find(
          (item) => item.id === elementoAccion.dataset.articuloId
        );
        const foto = articulo?.fotos?.find(
          (item) => item.id === elementoAccion.dataset.fotoId
        );
        if (!foto) throw new Error("No se encontró la fotografía del artículo.");
        abrirModal(renderizarModalVisorArchivo(foto));
        await cargarArchivoEnVisor(foto);
        break;
      }

      case "eliminar-foto-inventario": {
        const articulo = articulosInventarioActuales.find(
          (item) => item.id === elementoAccion.dataset.articuloId
        );
        const foto = articulo?.fotos?.find(
          (item) => item.id === elementoAccion.dataset.fotoId
        );
        if (!articulo || !foto) throw new Error("No se encontró la fotografía que querés eliminar.");
        const confirmar = await solicitarConfirmacion({
          titulo: "Eliminar fotografía",
          mensaje: `¿Querés eliminar «${foto.nombreOriginal || "esta fotografía"}» de ${articulo.nombre}? Esta acción no se puede deshacer.`,
          textoBoton: "Eliminar fotografía",
          tipo: "peligro"
        });
        if (confirmar) {
          await eliminarFotoArticuloInventario(articulo.id, foto);
          await cargarListaInventario();
          mostrarNotificacion("Fotografía eliminada del inventario.");
        }
        break;
      }

      case "eliminar-articulo-inventario": {
        const articulo = articulosInventarioActuales.find(
          (item) => item.id === elementoAccion.dataset.articuloId
        );
        if (!articulo) throw new Error("No se encontró el artículo que querés eliminar.");
        const confirmar = await solicitarConfirmacion({
          titulo: "Eliminar artículo del inventario",
          mensaje: `Se eliminará «${articulo.nombre}» y todas las fotografías asociadas. Esta acción no se puede deshacer.`,
          textoBoton: "Eliminar artículo",
          textoRequerido: "ELIMINAR",
          tipo: "peligro"
        });
        if (confirmar) {
          mostrarCarga("Eliminando el artículo y sus fotografías…");
          await eliminarArticuloInventario(articulo.id);
          await cargarListaInventario();
          mostrarNotificacion("Artículo y fotografías eliminados correctamente.");
        }
        break;
      }

      case "abrir-archivo-desde-archivos":
        await abrirArchivoDesdeBiblioteca(
          elementoAccion.dataset.clienteId,
          elementoAccion.dataset.gestionId,
          elementoAccion.dataset.archivoId,
          elementoAccion.dataset.equipoId || ""
        );
        break;

      case "editar-gestion-desde-archivos":
        await abrirGestionDesdeBiblioteca(
          elementoAccion.dataset.clienteId,
          elementoAccion.dataset.gestionId
        );
        break;

      case "eliminar-archivo-desde-archivos": {
        const archivo = archivosActuales.find((item) =>
          item.id === elementoAccion.dataset.archivoId &&
          item.clienteId === elementoAccion.dataset.clienteId &&
          item.gestionId === elementoAccion.dataset.gestionId
        );

        if (!archivo) throw new Error("No se encontró el archivo que querés eliminar.");

        const confirmarEliminacion = await solicitarConfirmacion({
          titulo: "Eliminar archivo",
          mensaje: `¿Querés eliminar «${archivo.nombreOriginal}»? También se quitará de la ficha de su gestión. Esta acción no se puede deshacer.`,
          textoBoton: "Eliminar archivo",
          tipo: "peligro"
        });

        if (confirmarEliminacion) {
          if (archivo.equipoId) {
            await eliminarArchivoEquipo(archivo.clienteId, archivo.gestionId, archivo.equipoId, archivo);
          } else {
            await eliminarArchivoGestion(archivo.clienteId, archivo.gestionId, archivo);
          }
          await cargarListaArchivos();
          mostrarNotificacion("Archivo eliminado correctamente.");
        }
        break;
      }

      case "crear-servicio-tecnico":
        if (!clientesActuales.length) clientesActuales = await obtenerClientes();
        abrirModal(renderizarModalSeleccionClienteServicio(clientesActuales));
        break;

      case "ver-cliente-desde-servicios":
        retornarServiciosTrasGuardarGestion = false;
        await abrirFichaCliente(elementoAccion.dataset.clienteId);
        break;

      case "editar-gestion-desde-servicios":
        await abrirGestionDesdeServicios(
          elementoAccion.dataset.clienteId,
          elementoAccion.dataset.gestionId
        );
        break;

      case "reintentar-migracion-estados":
        migracionEstadosCompletadaEnSesion = false;
        try {
          await asegurarMigracionEstados();
          mostrarPanel(usuarioActual);
          if (cantidadEstadosMigradosAlIniciar > 0) {
            mostrarNotificacion(`${cantidadEstadosMigradosAlIniciar} gestión(es) anterior(es) pasaron a Pendiente.`);
            cantidadEstadosMigradosAlIniciar = 0;
          }
        } catch (error) {
          mostrarErrorMigracionEstados(error);
        }
        break;

      case "cerrar-sesion":
        await manejarCierreSesion();
        break;

      case "ver-cliente-desde-instalaciones":
        await abrirFichaCliente(elementoAccion.dataset.clienteId);
        break;

      case "editar-gestion-desde-instalaciones":
        await abrirGestionDesdeInstalaciones(
          elementoAccion.dataset.clienteId,
          elementoAccion.dataset.gestionId,
          true
        );
        break;

      case "nuevo-equipo": {
        if (!clienteSeleccionado || clienteSeleccionado.archivado) {
          throw new Error("Restaurá el cliente antes de agregar equipos.");
        }
        const gestion = obtenerGestionSeleccionada(elementoAccion.dataset.gestionId);
        abrirModal(renderizarModalEquipo(null, gestion.id));
        break;
      }

      case "generar-ficha-tecnica-pdf": {
        if (!clienteSeleccionado) throw new Error("No hay un cliente seleccionado.");
        const gestion = obtenerGestionSeleccionada(elementoAccion.dataset.gestionId);
        abrirFichaTecnicaPDF(clienteSeleccionado, gestion);
        break;
      }

      case "duplicar-equipo": {
        if (!clienteSeleccionado || clienteSeleccionado.archivado) {
          throw new Error("No se pueden duplicar equipos de un cliente archivado.");
        }
        const { gestion, equipo } = obtenerEquipoSeleccionado(
          elementoAccion.dataset.gestionId,
          elementoAccion.dataset.equipoId
        );
        if (equipo.estadoEquipo !== "activo") {
          throw new Error("Solamente se puede duplicar un equipo activo.");
        }
        abrirModal(renderizarModalEquipo(equipo, gestion.id, { duplicar: true }));
        break;
      }

      case "mover-equipo-orden": {
        if (!clienteSeleccionado || clienteSeleccionado.archivado) {
          throw new Error("No se puede modificar el orden de equipos de un cliente archivado.");
        }
        const { gestion, equipo } = obtenerEquipoSeleccionado(
          elementoAccion.dataset.gestionId,
          elementoAccion.dataset.equipoId
        );
        const grupo = gestion.equipos
          .filter((item) => (item.estadoEquipo === "activo") === (equipo.estadoEquipo === "activo"))
          .sort((a, b) => (a.orden || 0) - (b.orden || 0));
        const indiceActual = grupo.findIndex((item) => item.id === equipo.id);
        const desplazamiento = elementoAccion.dataset.direccion === "arriba" ? -1 : 1;
        const indiceNuevo = indiceActual + desplazamiento;
        if (indiceActual < 0 || indiceNuevo < 0 || indiceNuevo >= grupo.length) break;
        [grupo[indiceActual], grupo[indiceNuevo]] = [grupo[indiceNuevo], grupo[indiceActual]];

        const activos = gestion.equipos
          .filter((item) => item.estadoEquipo === "activo" && !grupo.some((ordenado) => ordenado.id === item.id))
          .sort((a, b) => (a.orden || 0) - (b.orden || 0));
        const historicos = gestion.equipos
          .filter((item) => item.estadoEquipo !== "activo" && !grupo.some((ordenado) => ordenado.id === item.id))
          .sort((a, b) => (a.orden || 0) - (b.orden || 0));
        const ordenCompleto = equipo.estadoEquipo === "activo"
          ? [...grupo, ...historicos]
          : [...activos, ...grupo];
        await guardarOrdenEquipos(clienteSeleccionado.id, gestion.id, ordenCompleto.map((item) => item.id));
        await actualizarFichaSeleccionada();
        mostrarNotificacion("Orden de equipos actualizado.");
        break;
      }

      case "editar-equipo": {
        if (!clienteSeleccionado || clienteSeleccionado.archivado) {
          throw new Error("No se pueden modificar equipos de un cliente archivado.");
        }
        const { gestion, equipo } = obtenerEquipoSeleccionado(
          elementoAccion.dataset.gestionId,
          elementoAccion.dataset.equipoId
        );
        abrirModal(renderizarModalEquipo(equipo, gestion.id));
        break;
      }

      case "reemplazar-equipo": {
        if (!clienteSeleccionado || clienteSeleccionado.archivado) {
          throw new Error("No se pueden reemplazar equipos de un cliente archivado.");
        }
        const { gestion, equipo } = obtenerEquipoSeleccionado(
          elementoAccion.dataset.gestionId,
          elementoAccion.dataset.equipoId
        );
        abrirModal(renderizarModalReemplazoEquipo(equipo, gestion.id));
        break;
      }

      case "retirar-equipo": {
        if (!clienteSeleccionado || clienteSeleccionado.archivado) {
          throw new Error("No se pueden retirar equipos de un cliente archivado.");
        }
        const { gestion, equipo } = obtenerEquipoSeleccionado(
          elementoAccion.dataset.gestionId,
          elementoAccion.dataset.equipoId
        );
        abrirModal(renderizarModalRetiroEquipo(equipo, gestion.id));
        break;
      }

      case "adjuntar-archivo-equipo": {
        if (!clienteSeleccionado || clienteSeleccionado.archivado) {
          throw new Error("No se pueden adjuntar archivos a equipos de un cliente archivado.");
        }
        const { gestion, equipo } = obtenerEquipoSeleccionado(
          elementoAccion.dataset.gestionId,
          elementoAccion.dataset.equipoId
        );
        if (equipo.estadoEquipo !== "activo") {
          throw new Error("Los adjuntos de equipos históricos se conservan, pero no se pueden modificar.");
        }
        abrirModal(renderizarModalArchivoEquipo(equipo.id, gestion.id));
        break;
      }

      case "abrir-archivo-equipo": {
        const { equipo } = obtenerEquipoSeleccionado(
          elementoAccion.dataset.gestionId,
          elementoAccion.dataset.equipoId
        );
        const archivo = equipo.archivos?.find((item) => item.id === elementoAccion.dataset.archivoId);
        if (!archivo) throw new Error("No se encontró el documento del equipo.");
        abrirModal(renderizarModalVisorArchivo(archivo));
        await cargarArchivoEnVisor(archivo);
        break;
      }

      case "eliminar-archivo-equipo": {
        if (!clienteSeleccionado || clienteSeleccionado.archivado) {
          throw new Error("No se pueden eliminar archivos de un cliente archivado.");
        }
        const { gestion, equipo } = obtenerEquipoSeleccionado(
          elementoAccion.dataset.gestionId,
          elementoAccion.dataset.equipoId
        );
        const archivo = equipo.archivos?.find((item) => item.id === elementoAccion.dataset.archivoId);
        if (!archivo) throw new Error("No se encontró el archivo del equipo.");
        const confirmar = await solicitarConfirmacion({
          titulo: "Eliminar documentación del equipo",
          mensaje: `¿Querés eliminar «${archivo.nombreOriginal}»? Esta acción no se puede deshacer.`,
          textoBoton: "Eliminar archivo",
          tipo: "peligro"
        });
        if (confirmar) {
          await eliminarArchivoEquipo(clienteSeleccionado.id, gestion.id, equipo.id, archivo);
          await actualizarFichaSeleccionada();
          mostrarNotificacion("Archivo del equipo eliminado correctamente.");
        }
        break;
      }

      case "volver-lista-clientes":
        await cargarListaClientes();
        break;

      case "nuevo-cliente":
        abrirModal(renderizarModalCliente());
        break;

      case "abrir-cliente":
        await abrirFichaCliente(elementoAccion.dataset.clienteId);
        break;

      case "editar-cliente":
        if (clienteSeleccionado) abrirModal(renderizarModalCliente(clienteSeleccionado));
        break;

      case "nueva-gestion":
        if (clienteSeleccionado && !clienteSeleccionado.archivado) {
          abrirModal(renderizarModalGestion());
        }
        break;

      case "editar-gestion": {
        const gestion = clienteSeleccionado?.gestiones.find(
          (item) => item.id === elementoAccion.dataset.gestionId
        );
        if (gestion) abrirModal(renderizarModalGestion(gestion));
        break;
      }

      case "nueva-observacion":
        abrirModal(renderizarModalObservacion(elementoAccion.dataset.gestionId || null));
        break;

      case "adjuntar-archivo":
        abrirModal(renderizarModalArchivo(elementoAccion.dataset.gestionId));
        break;

      case "cerrar-modal":
      case "cerrar-modal-fondo": {
        const volverAServicios = retornarServiciosTrasGuardarGestion;
        retornarServiciosTrasGuardarGestion = false;
        retornarArchivosTrasGuardarGestion = false;
        cerrarModal();
        if (volverAServicios) await cargarListaServiciosTecnicos();
        break;
      }

      case "cancelar-confirmacion":
      case "fondo-confirmacion":
        finalizarConfirmacion(false);
        break;

      case "aceptar-confirmacion": {
        const campoConfirmacion = document.querySelector("#textoConfirmacionEliminar");
        if (textoConfirmacionRequerido && campoConfirmacion?.value.trim() !== textoConfirmacionRequerido) {
          return;
        }
        finalizarConfirmacion(true);
        break;
      }

      case "archivar-cliente":
        if (clienteSeleccionado) {
          const confirmarArchivo = await solicitarConfirmacion({
            titulo: "Archivar cliente",
            mensaje: `¿Querés archivar a ${clienteSeleccionado.nombre}? Se conservarán sus gestiones, observaciones y archivos. Podrás restaurarlo más adelante.`,
            textoBoton: "Archivar cliente"
          });

          if (confirmarArchivo) {
            await cambiarEstadoArchivoCliente(clienteSeleccionado.id, true);
            await actualizarFichaSeleccionada();
            mostrarNotificacion("Cliente archivado. Su información se conservó.");
          }
        }
        break;

      case "eliminar-cliente":
        if (clienteSeleccionado) {
          const nombreCliente = clienteSeleccionado.nombre || "este cliente";
          const confirmaEliminacion = await solicitarConfirmacion({
            titulo: "Eliminar cliente definitivamente",
            mensaje: `Se eliminará ${nombreCliente}, junto con sus gestiones, observaciones, presupuestos, fotografías, videos y documentos. Esta acción no se puede deshacer.`,
            textoBoton: "Eliminar definitivamente",
            textoRequerido: "ELIMINAR",
            tipo: "peligro"
          });

          if (confirmaEliminacion) {
            const identificadorClienteAEliminar = clienteSeleccionado.id;
            mostrarCarga("Eliminando el cliente y todos sus archivos relacionados…");

            try {
              await eliminarClienteDefinitivamente(identificadorClienteAEliminar);
              clienteSeleccionado = null;
              await cargarListaClientes();
              mostrarNotificacion("El cliente y todos sus datos relacionados fueron eliminados.");
            } catch (error) {
              await abrirFichaCliente(identificadorClienteAEliminar);
              throw error;
            }
          }
        }
        break;

      case "restaurar-cliente":
        if (clienteSeleccionado) {
          await cambiarEstadoArchivoCliente(clienteSeleccionado.id, false);
          await actualizarFichaSeleccionada();
          mostrarNotificacion("Cliente restaurado correctamente.");
        }
        break;

      case "abrir-archivo": {
        const gestion = clienteSeleccionado?.gestiones.find(
          (item) => item.id === elementoAccion.dataset.gestionId
        );
        const archivo = gestion?.archivos.find(
          (item) => item.id === elementoAccion.dataset.archivoId
        );

        if (!archivo) throw new Error("No se encontró el archivo solicitado.");

        // La vista previa se abre dentro de la aplicación: no deja una pestaña
        // about:blank bloqueada mientras se descarga el archivo privado.
        abrirModal(renderizarModalVisorArchivo(archivo));
        await cargarArchivoEnVisor(archivo);
        break;
      }

      case "eliminar-archivo": {
        const gestion = clienteSeleccionado?.gestiones.find(
          (item) => item.id === elementoAccion.dataset.gestionId
        );
        const archivo = gestion?.archivos.find(
          (item) => item.id === elementoAccion.dataset.archivoId
        );

        if (archivo) {
          const confirmarEliminacionArchivo = await solicitarConfirmacion({
            titulo: "Eliminar archivo",
            mensaje: `¿Querés eliminar «${archivo.nombreOriginal}»? Esta acción no se puede deshacer.`,
            textoBoton: "Eliminar archivo",
            tipo: "peligro"
          });

          if (confirmarEliminacionArchivo) {
            await eliminarArchivoGestion(
              clienteSeleccionado.id,
              gestion.id,
              archivo
            );
            await actualizarFichaSeleccionada();
            mostrarNotificacion("Archivo eliminado correctamente.");
          }
        }
        break;
      }

      default:
        break;
    }
  } catch (error) {
    console.error(`Error al ejecutar la acción ${accion}:`, error);
    mostrarNotificacion(obtenerMensajeError(error), "error");
  }
});


// ============================================
// EVENTOS DE BÚSQUEDA Y FILTROS
// ============================================

contenedorAplicacion.addEventListener("input", (evento) => {
  if (evento.target.id === "textoConfirmacionEliminar") {
    const botonConfirmar = document.querySelector("#botonAceptarConfirmacion");
    if (botonConfirmar) {
      botonConfirmar.disabled = evento.target.value.trim() !== textoConfirmacionRequerido;
    }
    return;
  }

  if (evento.target.matches('[data-control-equipo="busqueda"]')) {
    actualizarFiltrosEquiposEnDOM(evento.target.closest("[data-seccion-equipos]"));
    return;
  }

  if (evento.target.id === "busquedaClientes") {
    busquedaClientes = evento.target.value;
    const posicionCursor = evento.target.selectionStart;

    renderizarVistaClientes(
      contenedorAplicacion,
      clientesActuales,
      {
        busqueda: busquedaClientes,
        filtroEstado: filtroEstadoClientes
      },
      usuarioActual
    );

    const nuevoCampoBusqueda = document.querySelector("#busquedaClientes");
    nuevoCampoBusqueda?.focus();
    nuevoCampoBusqueda?.setSelectionRange(posicionCursor, posicionCursor);
    return;
  }

  if (evento.target.id === "busquedaInstalaciones") {
    busquedaInstalaciones = evento.target.value;
    const posicionCursor = evento.target.selectionStart;

    renderizarVistaInstalaciones(
      contenedorAplicacion,
      clientesActuales,
      {
        busqueda: busquedaInstalaciones,
        estado: filtroEstadoInstalaciones,
        incluirArchivados: incluirArchivadosInstalaciones
      },
      usuarioActual
    );

    const nuevoCampoBusqueda = document.querySelector("#busquedaInstalaciones");
    nuevoCampoBusqueda?.focus();
    nuevoCampoBusqueda?.setSelectionRange(posicionCursor, posicionCursor);
    return;
  }

  if (evento.target.id === "busquedaServiciosTecnicos") {
    busquedaServiciosTecnicos = evento.target.value;
    const posicionCursor = evento.target.selectionStart;

    renderizarVistaServiciosTecnicos(
      contenedorAplicacion,
      clientesActuales,
      {
        busqueda: busquedaServiciosTecnicos,
        estado: filtroEstadoServiciosTecnicos,
        tipoIntervencion: filtroTipoIntervencionServiciosTecnicos,
        incluirArchivados: incluirArchivadosServiciosTecnicos
      },
      usuarioActual
    );

    const nuevoCampoBusqueda = document.querySelector("#busquedaServiciosTecnicos");
    nuevoCampoBusqueda?.focus();
    nuevoCampoBusqueda?.setSelectionRange(posicionCursor, posicionCursor);
  }

  if (evento.target.id === "busquedaInventario") {
    busquedaInventario = evento.target.value;
    const posicionCursor = evento.target.selectionStart;
    renderizarVistaInventario(
      contenedorAplicacion,
      articulosInventarioActuales,
      { busqueda: busquedaInventario },
      usuarioActual
    );
    const nuevoCampoBusqueda = document.querySelector("#busquedaInventario");
    nuevoCampoBusqueda?.focus();
    nuevoCampoBusqueda?.setSelectionRange(posicionCursor, posicionCursor);
    return;
  }

  if (evento.target.id === "busquedaManuales") {
    busquedaManuales = evento.target.value;
    const posicionCursor = evento.target.selectionStart;
    renderizarVistaHerramientas(
      contenedorAplicacion,
      usuarioActual,
      "manuales",
      manualesActuales,
      busquedaManuales,
      datosCalculadoraActuales,
      resultadoCalculadoraActual
    );
    const nuevoCampoBusqueda = document.querySelector("#busquedaManuales");
    nuevoCampoBusqueda?.focus();
    nuevoCampoBusqueda?.setSelectionRange(posicionCursor, posicionCursor);
    return;
  }

  if (evento.target.id === "busquedaArchivos") {
    busquedaArchivos = evento.target.value;
    const posicionCursor = evento.target.selectionStart;

    renderizarVistaArchivos(
      contenedorAplicacion,
      archivosActuales,
      {
        busqueda: busquedaArchivos,
        tipo: filtroTipoArchivos,
        incluirArchivados: incluirArchivadosArchivos
      },
      usuarioActual
    );

    const nuevoCampoBusqueda = document.querySelector("#busquedaArchivos");
    nuevoCampoBusqueda?.focus();
    nuevoCampoBusqueda?.setSelectionRange(posicionCursor, posicionCursor);
  }
});

contenedorAplicacion.addEventListener("change", async (evento) => {
  if (evento.target.matches("[data-control-equipo]")) {
    actualizarFiltrosEquiposEnDOM(evento.target.closest("[data-seccion-equipos]"));
    return;
  }

  if (evento.target.id === "tecnologiaCalculadora") {
    const formulario = evento.target.closest('form[data-formulario="calculadora-almacenamiento"]');
    const grupoGrabadora = formulario?.querySelector("#grupoGrabadoraCalculadora");
    const selectorGrabadora = formulario?.querySelector("#grabadoraCalculadora");
    const campoCantidad = formulario?.querySelector("#cantidadCamarasCalculadora");

    if (grupoGrabadora) grupoGrabadora.hidden = evento.target.value !== "ip";

    // Si se vuelve a IP con memoria SD previamente elegida y más de una cámara,
    // se confirma antes de ajustar la cantidad y se conservan los demás campos.
    if (
      evento.target.value === "ip" &&
      selectorGrabadora?.value === "sin" &&
      Number(campoCantidad?.value || 1) > 1
    ) {
      const cantidadAnterior = Number(campoCantidad.value);
      const confirmar = await solicitarConfirmacion({
        titulo: "Usar memoria SD",
        mensaje: `La grabación en memoria SD se calcula para una sola cámara. La cantidad actual es ${cantidadAnterior}; si continuás, pasará automáticamente a 1. Se conservarán la resolución, compresión, FPS, días y los demás parámetros.`,
        textoBoton: "Continuar con 1 cámara"
      });

      if (confirmar) {
        campoCantidad.value = "1";
      } else {
        selectorGrabadora.value = "con";
      }
    }

    if (formulario) {
      if (campoCantidad) {
        campoCantidad.max = selectorGrabadora?.value === "sin" && evento.target.value === "ip" ? "1" : "128";
      }
      const ayudaMemoriaSD = formulario.querySelector("#ayudaMemoriaSDCalculadora");
      if (ayudaMemoriaSD) ayudaMemoriaSD.hidden = selectorGrabadora?.value !== "sin";
      datosCalculadoraActuales = Object.fromEntries(new FormData(formulario).entries());
      resultadoCalculadoraActual = null;
    }
    return;
  }

  if (evento.target.id === "grabadoraCalculadora") {
    const formulario = evento.target.closest('form[data-formulario="calculadora-almacenamiento"]');
    const campoCantidad = formulario?.querySelector("#cantidadCamarasCalculadora");
    const cantidadActual = Number(campoCantidad?.value || 1);

    if (evento.target.value === "sin" && cantidadActual > 1) {
      const confirmar = await solicitarConfirmacion({
        titulo: "Cambiar a memoria SD",
        mensaje: `La memoria SD se utiliza en una sola cámara. La cantidad actual es ${cantidadActual}; si continuás, se cambiará automáticamente a 1. Los demás campos que ya completaste se conservarán.`,
        textoBoton: "Sí, dejar 1 cámara"
      });

      if (confirmar) {
        if (campoCantidad) campoCantidad.value = "1";
      } else {
        evento.target.value = "con";
      }
    }

    if (campoCantidad) {
      campoCantidad.max = evento.target.value === "sin" ? "1" : "128";
    }
    if (formulario) {
      const ayudaMemoriaSD = formulario.querySelector("#ayudaMemoriaSDCalculadora");
      if (ayudaMemoriaSD) ayudaMemoriaSD.hidden = evento.target.value !== "sin";
      datosCalculadoraActuales = Object.fromEntries(new FormData(formulario).entries());
      resultadoCalculadoraActual = null;
    }
    return;
  }

  if (evento.target.id === "cantidadCamarasCalculadora") {
    const formulario = evento.target.closest('form[data-formulario="calculadora-almacenamiento"]');
    const selectorGrabadora = formulario?.querySelector("#grabadoraCalculadora");
    const selectorTecnologia = formulario?.querySelector("#tecnologiaCalculadora");
    if (selectorTecnologia?.value === "ip" && selectorGrabadora?.value === "sin" && Number(evento.target.value) > 1) {
      evento.target.value = "1";
      mostrarNotificacion("Con memoria SD solo se puede calcular una cámara. La cantidad se ajustó a 1.", "advertencia");
    }
    if (formulario) {
      datosCalculadoraActuales = Object.fromEntries(new FormData(formulario).entries());
      resultadoCalculadoraActual = null;
    }
    return;
  }

  if (evento.target.id === "modoGrabacionCalculadora") {
    const grupoMovimiento = document.querySelector("#grupoMovimientoCalculadora");
    if (grupoMovimiento) grupoMovimiento.hidden = evento.target.value !== "movimiento";
    return;
  }

  if (evento.target.id === "categoriaGestion") {
    const camposServicio = document.querySelector("#camposServicioTecnico");
    if (camposServicio) {
      const mostrarCamposServicio = evento.target.value === "servicio_tecnico";
      camposServicio.hidden = !mostrarCamposServicio;
      camposServicio.classList.toggle("campos-servicio-tecnico--ocultos", !mostrarCamposServicio);
    }
    return;
  }

  if (evento.target.id === "filtroEstadoClientes") {
    filtroEstadoClientes = evento.target.value;
    renderizarVistaClientes(
      contenedorAplicacion,
      clientesActuales,
      {
        busqueda: busquedaClientes,
        filtroEstado: filtroEstadoClientes
      },
      usuarioActual
    );
    return;
  }

  if (evento.target.id === "filtroEstadoServiciosTecnicos") {
    filtroEstadoServiciosTecnicos = evento.target.value;
    renderizarVistaServiciosTecnicos(contenedorAplicacion, clientesActuales, {
      busqueda: busquedaServiciosTecnicos,
      estado: filtroEstadoServiciosTecnicos,
      tipoIntervencion: filtroTipoIntervencionServiciosTecnicos,
      incluirArchivados: incluirArchivadosServiciosTecnicos
    }, usuarioActual);
    return;
  }

  if (evento.target.id === "filtroTipoServiciosTecnicos") {
    filtroTipoIntervencionServiciosTecnicos = evento.target.value;
    renderizarVistaServiciosTecnicos(contenedorAplicacion, clientesActuales, {
      busqueda: busquedaServiciosTecnicos,
      estado: filtroEstadoServiciosTecnicos,
      tipoIntervencion: filtroTipoIntervencionServiciosTecnicos,
      incluirArchivados: incluirArchivadosServiciosTecnicos
    }, usuarioActual);
    return;
  }

  if (evento.target.id === "incluirArchivadosServiciosTecnicos") {
    incluirArchivadosServiciosTecnicos = evento.target.checked;
    renderizarVistaServiciosTecnicos(contenedorAplicacion, clientesActuales, {
      busqueda: busquedaServiciosTecnicos,
      estado: filtroEstadoServiciosTecnicos,
      tipoIntervencion: filtroTipoIntervencionServiciosTecnicos,
      incluirArchivados: incluirArchivadosServiciosTecnicos
    }, usuarioActual);
    return;
  }

  if (evento.target.id === "filtroTipoArchivos") {
    filtroTipoArchivos = evento.target.value;
    renderizarVistaArchivos(contenedorAplicacion, archivosActuales, {
      busqueda: busquedaArchivos,
      tipo: filtroTipoArchivos,
      incluirArchivados: incluirArchivadosArchivos
    }, usuarioActual);
    return;
  }

  if (evento.target.id === "incluirArchivadosArchivos") {
    incluirArchivadosArchivos = evento.target.checked;
    await cargarListaArchivos();
    return;
  }

  if (evento.target.id === "filtroEstadoInstalaciones") {
    filtroEstadoInstalaciones = evento.target.value;
  } else if (evento.target.id === "incluirArchivadosInstalaciones") {
    incluirArchivadosInstalaciones = evento.target.checked;
  } else {
    return;
  }

  renderizarVistaInstalaciones(
    contenedorAplicacion,
    clientesActuales,
    {
      busqueda: busquedaInstalaciones,
      estado: filtroEstadoInstalaciones,
      incluirArchivados: incluirArchivadosInstalaciones
    },
    usuarioActual
  );
});

// ============================================
// ENVÍO DE FORMULARIOS DEL MÓDULO CLIENTES
// ============================================

contenedorAplicacion.addEventListener("submit", async (evento) => {
  const formulario = evento.target.closest("form[data-formulario]");
  if (!formulario) return;

  evento.preventDefault();
  if (formularioEnviado) return;
  formularioEnviado = true;

  const botonEnviar = formulario.querySelector('button[type="submit"]');
  if (botonEnviar) {
    botonEnviar.disabled = true;
    botonEnviar.dataset.textoOriginal = botonEnviar.textContent;
    botonEnviar.textContent = "Guardando…";
  }

  try {
    const datosFormulario = new FormData(formulario);
    const tipoFormulario = formulario.dataset.formulario;

    if (tipoFormulario === "configuracion-consumo") {
      await guardarUmbralesConsumo(formulario);
    }

    if (tipoFormulario === "manual") {
      const nombre = datosFormulario.get("nombre");
      const archivo = datosFormulario.get("archivo");
      if (!(archivo instanceof File) || archivo.size <= 0) {
        throw new Error("Seleccioná un archivo para el manual.");
      }

      const progreso = document.querySelector("#progresoCargaManual");
      const textoProgreso = document.querySelector("#textoProgresoManual");
      const porcentajeProgreso = document.querySelector("#porcentajeProgresoManual");
      const barraProgreso = document.querySelector("#barraProgresoManual");
      if (progreso) progreso.hidden = false;

      await guardarManual(nombre, archivo, (porcentaje) => {
        const valor = Math.round(porcentaje);
        if (textoProgreso) textoProgreso.textContent = `Subiendo «${archivo.name}»…`;
        if (porcentajeProgreso) porcentajeProgreso.textContent = `${valor}%`;
        if (barraProgreso) barraProgreso.style.width = `${valor}%`;
      });

      cerrarModal();
      busquedaManuales = "";
      await cargarVistaHerramientas("manuales");
      mostrarNotificacion("Manual guardado correctamente.");
    }

    if (tipoFormulario === "calculadora-almacenamiento") {
      datosCalculadoraActuales = Object.fromEntries(datosFormulario.entries());
      resultadoCalculadoraActual = calcularAlmacenamientoCCTV(datosCalculadoraActuales);
      renderizarVistaHerramientas(
        contenedorAplicacion,
        usuarioActual,
        "calculadora",
        manualesActuales,
        busquedaManuales,
        datosCalculadoraActuales,
        resultadoCalculadoraActual
      );
    }

    if (tipoFormulario === "articulo-inventario") {
      const articuloId = formulario.dataset.articuloId || null;
      await guardarArticuloInventario(
        Object.fromEntries(datosFormulario.entries()),
        articuloId
      );
      cerrarModal();
      busquedaInventario = "";
      await cargarListaInventario();
      mostrarNotificacion(articuloId
        ? "Artículo actualizado correctamente."
        : "Artículo agregado al inventario.");
    }

    if (tipoFormulario === "movimiento-inventario") {
      const articuloId = formulario.dataset.articuloId;
      if (!articuloId) throw new Error("No se pudo identificar el artículo.");

      const cantidadNueva = await registrarMovimientoInventario(
        articuloId,
        datosFormulario.get("tipo"),
        datosFormulario.get("cantidad"),
        datosFormulario.get("observaciones") || ""
      );

      cerrarModal();
      await cargarListaInventario();
      mostrarNotificacion(`Movimiento registrado. Nuevo stock: ${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 }).format(cantidadNueva)}.`);
    }

    if (tipoFormulario === "fotos-articulo-inventario") {
      const articuloId = formulario.dataset.articuloId;
      const fotografias = datosFormulario.getAll("fotos").filter((archivo) => archivo instanceof File && archivo.size > 0);
      if (!articuloId) throw new Error("No se pudo identificar el artículo.");
      if (!fotografias.length) throw new Error("Seleccioná al menos una fotografía.");

      const descripcion = datosFormulario.get("descripcion") || "";
      const contenedorProgreso = document.querySelector("#progresoFotosInventario");
      const textoProgreso = document.querySelector("#textoProgresoFotosInventario");
      const porcentajeProgreso = document.querySelector("#porcentajeProgresoFotosInventario");
      const barraProgreso = document.querySelector("#barraProgresoFotosInventario");
      const tamanoTotal = fotografias.reduce((total, archivo) => total + archivo.size, 0);
      let bytesCompletados = 0;
      let cantidadSubida = 0;
      const erroresCarga = [];

      if (contenedorProgreso) contenedorProgreso.hidden = false;
      if (textoProgreso) textoProgreso.textContent = `Subiendo 0 de ${fotografias.length} fotografías…`;

      for (let indice = 0; indice < fotografias.length; indice += 1) {
        const fotografia = fotografias[indice];
        if (textoProgreso) textoProgreso.textContent = `Subiendo ${indice + 1} de ${fotografias.length}: ${fotografia.name}`;

        try {
          await subirFotoArticuloInventario(
            articuloId,
            fotografia,
            descripcion,
            (progreso) => {
              const porcentajeGeneral = tamanoTotal > 0
                ? Math.round(((bytesCompletados + fotografia.size * progreso / 100) / tamanoTotal) * 100)
                : 0;
              if (porcentajeProgreso) porcentajeProgreso.textContent = `${porcentajeGeneral}%`;
              if (barraProgreso) barraProgreso.style.width = `${porcentajeGeneral}%`;
            }
          );
          cantidadSubida += 1;
        } catch (error) {
          console.error(`No se pudo subir la fotografía ${fotografia.name}:`, error);
          erroresCarga.push(`${fotografia.name}: ${obtenerMensajeError(error)}`);
        }

        bytesCompletados += fotografia.size;
        const porcentajeFinal = tamanoTotal > 0 ? Math.round(bytesCompletados / tamanoTotal * 100) : 100;
        if (porcentajeProgreso) porcentajeProgreso.textContent = `${porcentajeFinal}%`;
        if (barraProgreso) barraProgreso.style.width = `${porcentajeFinal}%`;
      }

      cerrarModal();
      await cargarListaInventario();
      if (erroresCarga.length) {
        mostrarNotificacion(
          `${cantidadSubida} de ${fotografias.length} fotografías subidas. ${erroresCarga.length} no pudieron cargarse.`,
          "advertencia"
        );
        console.warn("Errores de carga de fotos del inventario:", erroresCarga);
      } else {
        mostrarNotificacion(`${cantidadSubida} fotografía(s) agregada(s) correctamente.`);
      }
    }

    if (tipoFormulario === "cliente") {
      const datos = Object.fromEntries(datosFormulario.entries());
      const clienteId = formulario.dataset.clienteId;
      let identificadorCliente = clienteId;

      if (clienteId) {
        await actualizarCliente(clienteId, datos);
      } else {
        identificadorCliente = await crearCliente(datos);
        busquedaClientes = "";
        filtroEstadoClientes = "todos";
      }

      cerrarModal();
      await abrirFichaCliente(identificadorCliente);
      mostrarNotificacion(
        clienteId
          ? "Datos del cliente actualizados."
          : "Cliente creado correctamente."
      );
    }

    if (tipoFormulario === "seleccionar-cliente-servicio") {
      const clienteId = datosFormulario.get("clienteId");
      if (!clienteId) throw new Error("Seleccioná un cliente para continuar.");

      cerrarModal();
      await abrirFichaCliente(clienteId);
      if (!clienteSeleccionado || clienteSeleccionado.archivado) {
        throw new Error("El cliente seleccionado no está disponible para nuevas gestiones.");
      }

      retornarServiciosTrasGuardarGestion = true;
      abrirModal(renderizarModalGestion(null, "servicio_tecnico"));
    }

    if (tipoFormulario === "equipo") {
      if (!clienteSeleccionado || clienteSeleccionado.archivado) {
        throw new Error("No hay un cliente disponible para registrar el equipo.");
      }
      const gestion = obtenerGestionSeleccionada(formulario.dataset.gestionId);
      const equipoId = formulario.dataset.equipoId || null;
      const datosEquipo = Object.fromEntries(datosFormulario.entries());
      const cantidad = equipoId ? 1 : Number(datosFormulario.get("cantidad") || 1);

      if (equipoId) {
        await guardarEquipo(clienteSeleccionado.id, gestion.id, datosEquipo, equipoId);
      } else if (cantidad > 1) {
        const resultado = await guardarVariosEquipos(
          clienteSeleccionado.id,
          gestion.id,
          datosEquipo,
          cantidad
        );
        datosEquipo.cantidad = resultado.cantidad;
      } else {
        await guardarEquipo(clienteSeleccionado.id, gestion.id, datosEquipo);
      }

      cerrarModal();
      await actualizarFichaSeleccionada();
      mostrarNotificacion(equipoId
        ? "Equipo actualizado correctamente."
        : cantidad > 1
          ? `${cantidad} equipos registrados correctamente.`
          : "Equipo registrado en la instalación.");
    }

    if (tipoFormulario === "reemplazo-equipo") {
      if (!clienteSeleccionado || clienteSeleccionado.archivado) {
        throw new Error("No hay un cliente disponible para reemplazar el equipo.");
      }
      const gestion = obtenerGestionSeleccionada(formulario.dataset.gestionId);
      const equipoAnterior = gestion.equipos?.find((item) => item.id === formulario.dataset.equipoId);
      if (!equipoAnterior) throw new Error("No se encontró el equipo anterior.");
      const datos = Object.fromEntries(datosFormulario.entries());
      await reemplazarEquipo(
        clienteSeleccionado.id,
        gestion.id,
        equipoAnterior,
        datos,
        datos.fechaReemplazo,
        datos.motivoReemplazo
      );
      cerrarModal();
      await actualizarFichaSeleccionada();
      mostrarNotificacion("Reemplazo registrado. El equipo anterior quedó en el historial.");
    }

    if (tipoFormulario === "retiro-equipo") {
      if (!clienteSeleccionado || clienteSeleccionado.archivado) {
        throw new Error("No hay un cliente disponible para retirar el equipo.");
      }
      const gestion = obtenerGestionSeleccionada(formulario.dataset.gestionId);
      const equipo = gestion.equipos?.find((item) => item.id === formulario.dataset.equipoId);
      if (!equipo) throw new Error("No se encontró el equipo seleccionado.");
      await retirarEquipo(
        clienteSeleccionado.id,
        gestion.id,
        equipo,
        datosFormulario.get("fechaRetiro"),
        datosFormulario.get("motivoRetiro")
      );
      cerrarModal();
      await actualizarFichaSeleccionada();
      mostrarNotificacion("Equipo retirado. Su historial y documentación se conservaron.");
    }

    if (tipoFormulario === "archivo-equipo") {
      if (!clienteSeleccionado || clienteSeleccionado.archivado) {
        throw new Error("No hay un cliente disponible para adjuntar documentación.");
      }
      const gestion = obtenerGestionSeleccionada(formulario.dataset.gestionId);
      const equipo = gestion.equipos?.find((item) => item.id === formulario.dataset.equipoId);
      if (!equipo || equipo.estadoEquipo !== "activo") {
        throw new Error("El equipo no está disponible para recibir documentación.");
      }

      const archivo = datosFormulario.get("archivo");
      const contenedorProgreso = document.querySelector("#progresoCargaEquipo");
      const textoPorcentaje = document.querySelector("#porcentajeCargaEquipo");
      const barraProgreso = document.querySelector("#barraProgresoEquipo");
      if (contenedorProgreso) contenedorProgreso.hidden = false;

      await subirArchivoEquipo(
        clienteSeleccionado.id,
        gestion.id,
        equipo.id,
        archivo,
        datosFormulario.get("descripcion"),
        (progreso) => {
          const porcentaje = Math.round(progreso);
          if (textoPorcentaje) textoPorcentaje.textContent = `${porcentaje}%`;
          if (barraProgreso) barraProgreso.style.width = `${porcentaje}%`;
        },
        equipo.nombre
      );

      cerrarModal();
      await actualizarFichaSeleccionada();
      mostrarNotificacion("Fotografía o documentación adjuntada al equipo.");
    }

    if (tipoFormulario === "gestion") {
      if (!clienteSeleccionado) throw new Error("No hay un cliente seleccionado.");

      const datos = Object.fromEntries(datosFormulario.entries());
      const gestionId = formulario.dataset.gestionId || null;
      const gestionAnterior = gestionId
        ? clienteSeleccionado.gestiones.find((item) => item.id === gestionId)
        : null;

      if (
        gestionAnterior?.categoriaGestion === "instalacion" &&
        datos.categoriaGestion !== "instalacion" &&
        (gestionAnterior.equipos || []).length > 0
      ) {
        throw new Error("Esta instalación ya tiene equipos registrados. Para conservar su inventario y su historial, no se puede cambiar su categoría.");
      }

      await guardarGestion(
        clienteSeleccionado.id,
        datos,
        gestionId,
        gestionAnterior?.estado || null
      );

      const volverAListaServicios = retornarServiciosTrasGuardarGestion;
      const volverAListaArchivos = retornarArchivosTrasGuardarGestion;
      retornarServiciosTrasGuardarGestion = false;
      retornarArchivosTrasGuardarGestion = false;
      cerrarModal();
      if (volverAListaServicios) {
        await cargarListaServiciosTecnicos();
      } else if (volverAListaArchivos) {
        await cargarListaArchivos();
      } else {
        await actualizarFichaSeleccionada();
      }
      mostrarNotificacion(gestionId ? "Gestión actualizada correctamente." : "Gestión creada correctamente.");
    }

    if (tipoFormulario === "observacion") {
      if (!clienteSeleccionado) throw new Error("No hay un cliente seleccionado.");

      await registrarObservacion(
        clienteSeleccionado.id,
        datosFormulario.get("observacion"),
        formulario.dataset.gestionId || null
      );

      cerrarModal();
      await actualizarFichaSeleccionada();
      mostrarNotificacion("Observación guardada en el historial.");
    }

    if (tipoFormulario === "archivo") {
      if (!clienteSeleccionado) throw new Error("No hay un cliente seleccionado.");

      const archivo = datosFormulario.get("archivo");
      const gestionId = formulario.dataset.gestionId;
      const contenedorProgreso = document.querySelector("#progresoCargaArchivo");
      const textoPorcentaje = document.querySelector("#porcentajeCargaArchivo");
      const barraProgreso = document.querySelector("#barraProgresoArchivo");

      if (contenedorProgreso) contenedorProgreso.hidden = false;

      await subirArchivoGestion(
        clienteSeleccionado.id,
        gestionId,
        archivo,
        datosFormulario.get("descripcion"),
        (progreso) => {
          const porcentaje = Math.round(progreso);
          if (textoPorcentaje) textoPorcentaje.textContent = `${porcentaje}%`;
          if (barraProgreso) barraProgreso.style.width = `${porcentaje}%`;
        }
      );

      cerrarModal();
      await actualizarFichaSeleccionada();
      mostrarNotificacion("Archivo adjuntado correctamente.");
    }
  } catch (error) {
    console.error("Error al guardar el formulario:", error);
    mostrarNotificacion(obtenerMensajeError(error), "error");

    if (botonEnviar) {
      botonEnviar.disabled = false;
      botonEnviar.textContent = botonEnviar.dataset.textoOriginal || "Guardar";
    }
  } finally {
    formularioEnviado = false;
  }
});


// ============================================
// CERRAR CONFIRMACIÓN CON LA TECLA ESCAPE
// ============================================

document.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape" && document.querySelector(".aviso-alerta-consumo-local")) {
    cerrarModalAlertaConsumo();
  }

  if (evento.key === "Escape" && resolverConfirmacionActual) {
    finalizarConfirmacion(false);
  }
});


// ============================================
// INICIAR APLICACIÓN
// ============================================

mostrarPantallaAcceso("");

observarEstadoAutenticacion(
  manejarCambioAutenticacion,
  manejarErrorObservador
);
