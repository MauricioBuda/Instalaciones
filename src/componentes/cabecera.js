import { renderizarMarcaAplicacion } from "./marca.js";

const MODULOS_NAVEGACION = [
  { vista: "clientes", texto: "Clientes", accion: "abrir-clientes" },
  { vista: "instalaciones", texto: "Instalaciones", accion: "abrir-instalaciones" },
  { vista: "servicios-tecnicos", texto: "Servicios técnicos", accion: "abrir-servicios-tecnicos" },
  { vista: "archivos", texto: "Archivos", accion: "abrir-archivos" },
  { vista: "inventario", texto: "Inventario", accion: "abrir-inventario" },
  { vista: "herramientas", texto: "Herramientas", accion: "abrir-herramientas" }
];

/** Cabecera única. El logotipo siempre vuelve al panel principal. */
export function renderizarCabeceraNavegacion(
  usuario = null,
  vistaActiva = "inicio",
  hayAlertasConsumo = false
) {
  const botonesNavegacion = MODULOS_NAVEGACION.map((modulo) => `
    <button
      class="boton-navegacion ${vistaActiva === modulo.vista ? "boton-navegacion--activo" : ""}"
      type="button"
      data-accion="${modulo.accion}"
      ${vistaActiva === modulo.vista ? 'aria-current="page"' : ""}
    >${modulo.texto}</button>
  `).join("");

  return `
    <header class="barra-superior" data-version-cabecera="unificada">
      <button
        class="boton-marca-inicio"
        type="button"
        data-accion="volver-inicio"
        aria-label="Volver al panel principal"
        title="Volver al panel principal"
      >
        ${renderizarMarcaAplicacion()}
        <span class="nombre-aplicacion">Mis instalaciones</span>
      </button>

      <nav class="navegacion-principal" aria-label="Navegación principal">
        ${botonesNavegacion}
      </nav>

      <div class="controles-usuario">
        <div class="datos-usuario">
          <span class="nombre-usuario">Mauri</span>
          <span class="correo-usuario">${escaparHTML(usuario?.email || "")}</span>
        </div>

        <button
          class="boton-configuracion ${vistaActiva === "consumo-firebase" ? "boton-configuracion--activo" : ""} ${hayAlertasConsumo ? "boton-configuracion--alerta" : ""}"
          type="button"
          data-accion="abrir-consumo-firebase"
          aria-label="Consumo y alertas de Firebase"
          title="Consumo y alertas de Firebase"
          aria-current="${vistaActiva === "consumo-firebase" ? "page" : "false"}"
        >
          <svg class="icono-configuracion" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path fill="currentColor" fill-rule="evenodd" d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.63-.07-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.28 7.28 0 0 0-1.63-.94l-.36-2.54a.49.49 0 0 0-.49-.42h-3.66a.49.49 0 0 0-.49.42L9.32 5.32c-.6.23-1.14.54-1.63.94L5.3 5.3a.5.5 0 0 0-.6.22L2.78 8.84a.5.5 0 0 0 .12.64l2.03 1.58c-.04.3-.07.62-.07.94s.02.63.07.94L2.9 14.52a.5.5 0 0 0-.12.64l1.92 3.32a.5.5 0 0 0 .6.22l2.39-.96c.49.4 1.04.71 1.63.94l.36 2.54c.03.24.24.42.49.42h3.66c.25 0 .46-.18.49-.42l.36-2.54c.6-.23 1.14-.54 1.63-.94l2.39.96a.5.5 0 0 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58ZM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z"/>
          </svg>
          ${hayAlertasConsumo ? '<span class="punto-alerta-configuracion" aria-label="Hay alertas de consumo"></span>' : ""}
        </button>

        <button class="boton-secundario" id="botonCerrarSesion" type="button" data-accion="cerrar-sesion">Cerrar sesión</button>
      </div>
    </header>
  `;
}

function escaparHTML(valor = "") {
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
