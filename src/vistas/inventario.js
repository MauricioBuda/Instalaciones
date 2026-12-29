import { renderizarCabeceraNavegacion } from "../componentes/cabecera.js";
import { filtrarArticulosInventario, TAMANO_MAXIMO_FOTO_INVENTARIO } from "../servicios/inventario.js";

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

function datoVisible(valor) {
  const texto = String(valor ?? "").trim();
  return texto && !["-", "–", "—"].includes(texto) ? texto : "";
}

function formatearCantidad(valor) {
  const cantidad = Number(valor);
  if (!Number.isFinite(cantidad)) return "0";
  return new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 }).format(cantidad);
}

function formatearTamano(bytes = 0) {
  const valor = Number(bytes) || 0;
  if (valor < 1024) return `${valor} B`;
  if (valor < 1024 * 1024) return `${(valor / 1024).toFixed(1)} KB`;
  return `${(valor / (1024 * 1024)).toFixed(1)} MB`;
}

function formatearFecha(valor) {
  if (!valor) return "";
  const fecha = typeof valor.toDate === "function" ? valor.toDate() : new Date(valor);
  if (Number.isNaN(fecha.getTime())) return "";
  return new Intl.DateTimeFormat("es-AR", { dateStyle: "medium" }).format(fecha);
}

function renderizarFotoInventario(foto, articulo, permitirCambios = true) {
  return `
    <li class="fila-foto-inventario">
      <span class="icono-foto-inventario" aria-hidden="true">IMG</span>
      <div class="datos-foto-inventario">
        <strong>${escaparHTML(foto.nombreOriginal || "Fotografía")}</strong>
        <small>${formatearTamano(foto.tamanoBytes)}${formatearFecha(foto.creadoEn) ? ` · ${formatearFecha(foto.creadoEn)}` : ""}</small>
        ${datoVisible(foto.descripcion) ? `<span>${escaparHTML(foto.descripcion)}</span>` : ""}
      </div>
      <div class="acciones-foto-inventario">
        <button class="boton-enlace" type="button" data-accion="abrir-foto-inventario" data-articulo-id="${escaparHTML(articulo.id)}" data-foto-id="${escaparHTML(foto.id)}">Abrir foto</button>
        ${permitirCambios ? `<button class="boton-icono-peligro" type="button" aria-label="Eliminar fotografía ${escaparHTML(foto.nombreOriginal || "")}" data-accion="eliminar-foto-inventario" data-articulo-id="${escaparHTML(articulo.id)}" data-foto-id="${escaparHTML(foto.id)}">×</button>` : ""}
      </div>
    </li>
  `;
}

function obtenerEtiquetaMovimiento(movimiento) {
  const etiquetas = {
    stock_inicial: "Stock inicial",
    entrada: "Entrada",
    salida: "Salida",
    ajuste: "Ajuste de cantidad"
  };
  return etiquetas[movimiento.tipo] || "Movimiento";
}

function renderizarMovimientoInventario(movimiento) {
  const anterior = Number(movimiento.cantidadAnterior) || 0;
  const nueva = Number(movimiento.cantidadNueva) || 0;
  const incremento = nueva >= anterior;
  const cantidad = formatearCantidad(movimiento.cantidad);
  const observaciones = datoVisible(movimiento.observaciones);
  const signo = incremento ? "+" : "−";

  return `
    <li class="fila-movimiento-inventario fila-movimiento-inventario--${incremento ? "entrada" : "salida"}">
      <div class="datos-movimiento-inventario">
        <strong>${escaparHTML(obtenerEtiquetaMovimiento(movimiento))}</strong>
        <small>${formatearFecha(movimiento.creadoEn) || "Fecha no disponible"}</small>
        ${observaciones ? `<span>${escaparHTML(observaciones)}</span>` : ""}
      </div>
      <div class="resumen-movimiento-inventario">
        <strong>${signo}${cantidad}</strong>
        <small>${formatearCantidad(anterior)} → ${formatearCantidad(nueva)}</small>
      </div>
    </li>
  `;
}

function renderizarArticulo(articulo) {
  const marca = datoVisible(articulo.marca);
  const observaciones = datoVisible(articulo.observaciones);
  const fotos = articulo.fotos || [];
  const movimientos = articulo.movimientos || [];
  const detalle = [
    marca ? `<div><dt>Marca</dt><dd>${escaparHTML(marca)}</dd></div>` : "",
    `<div><dt>Cantidad</dt><dd>${formatearCantidad(articulo.cantidad)}</dd></div>`
  ].filter(Boolean).join("");

  return `
    <details class="fila-articulo-inventario" data-articulo-id="${escaparHTML(articulo.id)}">
      <summary class="resumen-articulo-inventario">
        <span class="icono-articulo-inventario" aria-hidden="true">▦</span>
        <span class="identificacion-articulo-inventario">
          <strong>${escaparHTML(articulo.nombre || "Artículo sin nombre")}</strong>
          ${marca ? `<small>${escaparHTML(marca)}</small>` : ""}
        </span>
        <span class="cantidad-articulo-inventario"><strong>${formatearCantidad(articulo.cantidad)}</strong><small>cantidad</small></span>
        <span class="flecha-articulo-inventario" aria-hidden="true">⌄</span>
      </summary>

      <div class="contenido-articulo-inventario">
        <dl class="datos-articulo-inventario">${detalle}</dl>
        ${observaciones ? `<div class="observaciones-articulo-inventario"><strong>Observaciones</strong><p>${escaparHTML(observaciones)}</p></div>` : ""}

        <div class="acciones-articulo-inventario">
          <button class="boton-secundario boton-secundario--compacto" type="button" data-accion="editar-articulo-inventario" data-articulo-id="${escaparHTML(articulo.id)}">Editar artículo</button>
          <button class="boton-secundario boton-secundario--compacto" type="button" data-accion="registrar-movimiento-inventario" data-articulo-id="${escaparHTML(articulo.id)}">＋ Registrar entrada / salida</button>
          <button class="boton-secundario boton-secundario--compacto" type="button" data-accion="agregar-fotos-articulo-inventario" data-articulo-id="${escaparHTML(articulo.id)}">＋ Agregar fotos</button>
          <button class="boton-peligro boton-peligro--compacto" type="button" data-accion="eliminar-articulo-inventario" data-articulo-id="${escaparHTML(articulo.id)}">Eliminar artículo</button>
        </div>

        <details class="desplegable-gestion desplegable-fotos-inventario">
          <summary>Fotografías (${fotos.length})</summary>
          ${fotos.length
            ? `<ul class="lista-fotos-inventario">${fotos.map((foto) => renderizarFotoInventario(foto, articulo)).join("")}</ul>`
            : '<p class="texto-secundario">Todavía no hay fotografías para este artículo.</p>'}
        </details>

        <details class="desplegable-gestion desplegable-movimientos-inventario">
          <summary>Historial de movimientos (${movimientos.length})</summary>
          ${movimientos.length
            ? `<ul class="lista-movimientos-inventario">${movimientos.map(renderizarMovimientoInventario).join("")}</ul>`
            : '<p class="texto-secundario">Todavía no hay movimientos registrados para este artículo.</p>'}
        </details>
      </div>
    </details>
  `;
}

export function renderizarVistaInventario(contenedor, articulos = [], filtros = {}, usuario = null) {
  const articulosFiltrados = filtrarArticulosInventario(articulos, filtros.busqueda);
  const fotosTotales = articulos.reduce((total, articulo) => total + (articulo.fotos?.length || 0), 0);
  const tarjetas = articulosFiltrados.length
    ? articulosFiltrados.map(renderizarArticulo).join("")
    : `
      <div class="estado-vacio-clientes estado-vacio-inventario">
        <span class="icono-vacio" aria-hidden="true">▦</span>
        <h2>${articulos.length ? "No hay artículos que coincidan" : "Todavía no hay artículos en el inventario"}</h2>
        <p>${articulos.length ? "Probá con otro nombre, marca u observación." : "Agregá los materiales y herramientas que quieras controlar."}</p>
      </div>
    `;

  contenedor.innerHTML = `
    <div class="pagina-panel">
      ${renderizarCabeceraNavegacion(usuario, "inventario")}

      <section class="encabezado-modulo encabezado-modulo--inventario">
        <div>
          <p class="etiqueta-seccion">MATERIALES Y HERRAMIENTAS</p>
          <h1>Inventario</h1>
          <p>Controlá las cantidades disponibles y guardá fotografías de cada artículo.</p>
        </div>
        <button class="boton-principal" type="button" data-accion="nuevo-articulo-inventario">＋ Agregar artículo</button>
      </section>

      <main class="contenido-modulo contenido-inventario">
        <section class="resumen-inventario" aria-label="Resumen del inventario">
          <article class="indicador-inventario indicador-inventario--articulos"><span>Artículos registrados</span><strong>${articulos.length}</strong></article>
          <article class="indicador-inventario indicador-inventario--fotos"><span>Fotografías</span><strong>${fotosTotales}</strong></article>
        </section>

        <section class="panel-filtros panel-filtros--inventario" aria-label="Buscar artículos del inventario">
          <label class="campo-busqueda">
            <span aria-hidden="true">⌕</span>
            <input id="busquedaInventario" type="search" value="${escaparHTML(filtros.busqueda || "")}" placeholder="Buscar por nombre, marca u observaciones" autocomplete="off">
          </label>
        </section>

        <div class="barra-resultado-instalaciones">
          <strong>${articulosFiltrados.length}</strong>
          <span>${articulosFiltrados.length === 1 ? "artículo encontrado" : "artículos encontrados"}</span>
        </div>

        <section class="lista-articulos-inventario" aria-label="Artículos del inventario">
          ${tarjetas}
        </section>
      </main>
      <div id="contenedorModal"></div>
    </div>
  `;
}

function renderizarModal(contenido, titulo) {
  return `
    <div class="fondo-modal" data-accion="cerrar-modal-fondo">
      <section class="ventana-modal" role="dialog" aria-modal="true" aria-label="${escaparHTML(titulo)}" data-contenedor-modal>
        <div class="encabezado-modal">
          <h2>${escaparHTML(titulo)}</h2>
          <button class="boton-cerrar-modal" type="button" aria-label="Cerrar" data-accion="cerrar-modal">×</button>
        </div>
        ${contenido}
      </section>
    </div>
  `;
}

export function renderizarModalArticuloInventario(articulo = null) {
  const esEdicion = Boolean(articulo?.id);
  const contenido = `
    <form class="formulario-modulo" data-formulario="articulo-inventario" data-articulo-id="${escaparHTML(articulo?.id || "")}">
      <div class="rejilla-formulario">
        <label class="campo-formulario campo-formulario--completo">
          <span>Nombre <strong>*</strong></span>
          <input name="nombre" type="text" maxlength="140" required value="${escaparHTML(articulo?.nombre || "")}" placeholder="Ej.: Cámara Hikvision 4 MP">
        </label>
        <label class="campo-formulario">
          <span>Marca</span>
          <input name="marca" type="text" maxlength="100" value="${escaparHTML(articulo?.marca || "")}" placeholder="Ej.: Hikvision">
        </label>
        <label class="campo-formulario">
          <span>Cantidad <strong>*</strong></span>
          <input name="cantidad" type="number" min="0" max="999999999" step="0.01" required value="${escaparHTML(articulo?.cantidad ?? "0")}">
        </label>
        <label class="campo-formulario campo-formulario--completo">
          <span>Observaciones</span>
          <textarea name="observaciones" rows="3" maxlength="3000" placeholder="Detalles que quieras recordar sobre este artículo...">${escaparHTML(articulo?.observaciones || "")}</textarea>
        </label>
      </div>
      <p class="ayuda-campo">Los campos opcionales vacíos o con un guion no se mostrarán en la ficha del artículo.</p>
      <div class="acciones-formulario">
        <button class="boton-secundario" type="button" data-accion="cerrar-modal">Cancelar</button>
        <button class="boton-principal boton-formulario" type="submit">${esEdicion ? "Guardar cambios" : "Agregar al inventario"}</button>
      </div>
    </form>
  `;
  return renderizarModal(contenido, esEdicion ? "Editar artículo" : "Agregar artículo al inventario");
}

export function renderizarModalFotosInventario(articulo) {
  const tamanoMaximo = `${Math.round(TAMANO_MAXIMO_FOTO_INVENTARIO / (1024 * 1024))} MiB`;
  const contenido = `
    <form class="formulario-modulo" data-formulario="fotos-articulo-inventario" data-articulo-id="${escaparHTML(articulo.id)}">
      <p>Artículo: <strong>${escaparHTML(articulo.nombre)}</strong></p>
      <label class="campo-formulario">
        <span>Fotografías <strong>*</strong></span>
        <input name="fotos" type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple required>
        <small>Podés seleccionar varias fotografías juntas. Formatos: JPG, PNG, WEBP o GIF. Máximo ${tamanoMaximo} por imagen.</small>
      </label>
      <label class="campo-formulario">
        <span>Descripción (opcional)</span>
        <input name="descripcion" type="text" maxlength="240" placeholder="Ej.: Vista frontal, etiqueta, conectores...">
      </label>
      <div id="progresoFotosInventario" class="progreso-carga" hidden>
        <div class="progreso-carga__texto"><span id="textoProgresoFotosInventario">Subiendo fotografías…</span><strong id="porcentajeProgresoFotosInventario">0%</strong></div>
        <div class="progreso-carga__pista"><span id="barraProgresoFotosInventario"></span></div>
      </div>
      <div class="acciones-formulario">
        <button class="boton-secundario" type="button" data-accion="cerrar-modal">Cancelar</button>
        <button class="boton-principal boton-formulario" type="submit">Subir fotografías</button>
      </div>
    </form>
  `;
  return renderizarModal(contenido, "Agregar fotografías al artículo");
}


export function renderizarModalMovimientoInventario(articulo) {
  const contenido = `
    <form class="formulario-modulo" data-formulario="movimiento-inventario" data-articulo-id="${escaparHTML(articulo.id)}">
      <p>Artículo: <strong>${escaparHTML(articulo.nombre)}</strong></p>
      <p class="stock-disponible-movimiento">Cantidad disponible: <strong>${formatearCantidad(articulo.cantidad)}</strong></p>
      <div class="rejilla-formulario">
        <label class="campo-formulario">
          <span>Tipo de movimiento <strong>*</strong></span>
          <select name="tipo" required>
            <option value="entrada">Entrada de stock</option>
            <option value="salida">Salida de stock</option>
          </select>
        </label>
        <label class="campo-formulario">
          <span>Cantidad <strong>*</strong></span>
          <input name="cantidad" type="number" min="0.01" max="999999999" step="0.01" required placeholder="Ej.: 5">
        </label>
        <label class="campo-formulario campo-formulario--completo">
          <span>Observaciones</span>
          <textarea name="observaciones" rows="3" maxlength="1000" placeholder="Ej.: Compra de materiales o uso en una instalación..."></textarea>
        </label>
      </div>
      <p class="ayuda-campo">Las salidas no pueden superar la cantidad disponible. Cada movimiento quedará registrado en el historial.</p>
      <div class="acciones-formulario">
        <button class="boton-secundario" type="button" data-accion="cerrar-modal">Cancelar</button>
        <button class="boton-principal boton-formulario" type="submit">Registrar movimiento</button>
      </div>
    </form>
  `;
  return renderizarModal(contenido, "Registrar movimiento de stock");
}
