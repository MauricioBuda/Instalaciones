// Funciones para construir la vista global de instalaciones a partir
// de las gestiones ya almacenadas dentro de cada ficha de cliente.

export function obtenerGestionesGlobales(clientes = [], incluirArchivados = false) {
  const gestiones = [];

  for (const cliente of clientes) {
    if (cliente.archivado && !incluirArchivados) continue;

    for (const gestion of cliente.gestiones || []) {
      gestiones.push({
        ...gestion,
        clienteId: cliente.id,
        clienteNombre: cliente.nombre || "Cliente sin nombre",
        clienteTelefono: cliente.telefono || "",
        clienteCorreo: cliente.correo || "",
        clienteDireccion: [cliente.direccion, cliente.localidad, cliente.provincia]
          .filter(Boolean)
          .join(", "),
        clienteArchivado: Boolean(cliente.archivado)
      });
    }
  }

  return gestiones;
}

export function ordenarGestionesPorFecha(gestiones = []) {
  return [...gestiones].sort((a, b) => {
    const fechaCalculadaA = a.fechaProgramada ? new Date(`${a.fechaProgramada}T12:00:00`).getTime() : Number.MAX_SAFE_INTEGER;
    const fechaCalculadaB = b.fechaProgramada ? new Date(`${b.fechaProgramada}T12:00:00`).getTime() : Number.MAX_SAFE_INTEGER;
    const fechaA = Number.isFinite(fechaCalculadaA) ? fechaCalculadaA : Number.MAX_SAFE_INTEGER;
    const fechaB = Number.isFinite(fechaCalculadaB) ? fechaCalculadaB : Number.MAX_SAFE_INTEGER;

    if (fechaA !== fechaB) return fechaA - fechaB;

    const actualizacionA = a.actualizadoEn?.toMillis?.() || 0;
    const actualizacionB = b.actualizadoEn?.toMillis?.() || 0;
    return actualizacionB - actualizacionA;
  });
}
