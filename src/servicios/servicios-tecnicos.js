// Consultas globales para el módulo Servicios técnicos.
// Los registros se leen desde las gestiones de cada cliente: no se duplican.

import {
  obtenerGestionesGlobales,
  ordenarGestionesPorFecha
} from "./instalaciones.js";

export const TIPOS_INTERVENCION = [
  { valor: "reclamo", texto: "Reclamo" },
  { valor: "mantenimiento_preventivo", texto: "Mantenimiento preventivo" },
  { valor: "mantenimiento_correctivo", texto: "Mantenimiento correctivo" },
  { valor: "reparacion", texto: "Reparación" },
  { valor: "configuracion", texto: "Configuración" },
  { valor: "revision", texto: "Revisión" },
  { valor: "otro", texto: "Otro" }
];

export function obtenerServiciosTecnicos(clientes = [], incluirArchivados = false) {
  const servicios = obtenerGestionesGlobales(clientes, incluirArchivados)
    .filter((gestion) => gestion.categoriaGestion === "servicio_tecnico");

  return ordenarGestionesPorFecha(
    servicios.map((servicio) => ({
      ...servicio,
      fechaProgramada: servicio.fechaServicio || servicio.fechaProgramada
    }))
  );
}

export function filtrarServiciosTecnicos(servicios = [], filtros = {}) {
  const busqueda = String(filtros.busqueda || "")
    .trim()
    .toLocaleLowerCase("es-AR");
  const estado = filtros.estado || "todos";
  const tipoIntervencion = filtros.tipoIntervencion || "todos";

  return servicios.filter((servicio) => {
    if (estado !== "todos" && servicio.estado !== estado) return false;
    if (tipoIntervencion !== "todos" && servicio.tipoIntervencion !== tipoIntervencion) return false;
    if (!busqueda) return true;

    const texto = [
      servicio.titulo,
      servicio.tipoServicio,
      servicio.tipoIntervencion,
      servicio.descripcion,
      servicio.diagnostico,
      servicio.solucion,
      servicio.clienteNombre,
      servicio.clienteTelefono,
      servicio.clienteCorreo,
      servicio.clienteDireccion
    ].join(" ").toLocaleLowerCase("es-AR");

    return texto.includes(busqueda);
  });
}
