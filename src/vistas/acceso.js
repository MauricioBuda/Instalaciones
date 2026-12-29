import { renderizarMarcaAplicacion } from "../componentes/marca.js";

// ============================================
// ESCAPAR CONTENIDO HTML
// ============================================

function escaparHTML(valor) {

  return String(valor).replace(/[&<>"']/g, caracter => {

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


// ============================================
// RENDERIZAR PANTALLA DE ACCESO
// ============================================

export function renderizarPantallaAcceso(
  contenedor,
  mensajeError = "",
  estaCargando = false
) {

  const mensajeHTML = mensajeError

    ? `
      <p
        class="mensaje-acceso mensaje-acceso--error"
        role="alert"
      >
        ${escaparHTML(mensajeError)}
      </p>
    `

    : "";


  contenedor.innerHTML = `

    <main class="pagina-acceso">

      <section
        class="tarjeta-acceso"
        aria-labelledby="tituloAcceso"
      >

        ${renderizarMarcaAplicacion("marca-aplicacion--acceso")}

        <p class="etiqueta-seccion">
          GESTIÓN TÉCNICA
        </p>

        <h1 id="tituloAcceso">
          Mis instalaciones
        </h1>

        <p class="texto-introduccion">
          Clientes, instalaciones y servicios técnicos
          en un solo lugar.
        </p>

        ${mensajeHTML}

        <button
          class="boton-principal boton-iniciar-sesion"
          id="botonIniciarSesion"
          type="button"
          ${estaCargando ? "disabled" : ""}
          aria-busy="${estaCargando}"
        >

          <span
            class="simbolo-google"
            aria-hidden="true"
          >
            G
          </span>

          <span>
            ${
              estaCargando
                ? "Conectando con Google…"
                : "Ingresar con Google"
            }
          </span>

        </button>

        <p class="nota-privacidad">
          Acceso privado para la cuenta de Google autorizada.
        </p>

      </section>

      <p class="pie-acceso">
        MIS INSTALACIONES · ACCESO PRIVADO
      </p>

    </main>

  `;

}