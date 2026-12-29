// Marca visual configurable de Mis instalaciones.
// Para cambiar el logotipo, reemplazar public/logo-mis-instalaciones.png.

export function renderizarMarcaAplicacion(claseAdicional = "") {
  return `
    <span class="marca-aplicacion ${claseAdicional}" aria-label="Mis instalaciones">
      <img
        class="marca-aplicacion__imagen"
        src="/logo-mis-instalaciones.png"
        alt="Logo de Mis instalaciones"
        width="46"
        height="46"
      >
    </span>
  `;
}
