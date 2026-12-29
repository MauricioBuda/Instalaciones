/** Devuelve la fecha civil actual en la zona horaria de Buenos Aires. */
export function obtenerFechaActualBuenosAires() {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const valores = Object.fromEntries(partes.map(({ type, value }) => [type, value]));
  return `${valores.year}-${valores.month}-${valores.day}`;
}

/** Convierte yyyy-mm-dd a dd/mm/yyyy sin aplicar conversiones UTC. */
export function formatearFechaCivil(valor) {
  if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return "Sin fecha";
  const [anio, mes, dia] = valor.split("-");
  return `${dia}/${mes}/${anio}`;
}
