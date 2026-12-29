import { renderizarCabeceraNavegacion } from "../componentes/cabecera.js";


export function renderizarPanelPrincipal(contenedor, usuario) {

  contenedor.innerHTML = `
    <div class="pagina-panel">
      ${renderizarCabeceraNavegacion(usuario, "inicio")}

      <main class="contenido-panel contenido-panel--inicio">
        <div class="rejilla-modulos">
          <article class="tarjeta-modulo tarjeta-modulo--clientes tarjeta-modulo--disponible">
            <span class="numero-modulo">01</span>
            <h2>Clientes</h2>
            <p>Contactos, domicilios, presupuestos, observaciones y archivos.</p>
            <button class="boton-enlace" type="button" data-accion="abrir-clientes">Abrir módulo <span aria-hidden="true">→</span></button>
          </article>

          <article class="tarjeta-modulo tarjeta-modulo--instalaciones tarjeta-modulo--disponible">
            <span class="numero-modulo">02</span>
            <h2>Instalaciones</h2>
            <p>Vista global de las instalaciones registradas en las fichas de todos los clientes.</p>
            <button class="boton-enlace" type="button" data-accion="abrir-instalaciones">Abrir módulo <span aria-hidden="true">→</span></button>
          </article>

          <article class="tarjeta-modulo tarjeta-modulo--servicios tarjeta-modulo--disponible">
            <span class="numero-modulo">03</span>
            <h2>Servicios técnicos</h2>
            <p>Visitas, reclamos, mantenimientos, diagnósticos y reparaciones.</p>
            <button class="boton-enlace" type="button" data-accion="abrir-servicios-tecnicos">Abrir módulo <span aria-hidden="true">→</span></button>
          </article>

          <article class="tarjeta-modulo tarjeta-modulo--archivos tarjeta-modulo--disponible">
            <span class="numero-modulo">04</span>
            <h2>Archivos</h2>
            <p>Biblioteca global para localizar adjuntos y presupuestos sin entrar cliente por cliente.</p>
            <button class="boton-enlace" type="button" data-accion="abrir-archivos">Abrir módulo <span aria-hidden="true">→</span></button>
          </article>

          <article class="tarjeta-modulo tarjeta-modulo--inventario tarjeta-modulo--disponible">
            <span class="numero-modulo">05</span>
            <h2>Inventario</h2>
            <p>Materiales, herramientas, cantidades disponibles, observaciones y fotografías.</p>
            <button class="boton-enlace" type="button" data-accion="abrir-inventario">Abrir módulo <span aria-hidden="true">→</span></button>
          </article>

          <article class="tarjeta-modulo tarjeta-modulo--herramientas tarjeta-modulo--disponible">
            <span class="numero-modulo">06</span>
            <h2>Herramientas</h2>
            <p>Manuales técnicos, chequeo de puertos y calculadora de almacenamiento CCTV.</p>
            <button class="boton-enlace" type="button" data-accion="abrir-herramientas">Abrir módulo <span aria-hidden="true">→</span></button>
          </article>
        </div>
      </main>
    </div>
  `;
}
