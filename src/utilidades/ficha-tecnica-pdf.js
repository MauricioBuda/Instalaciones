function escaparHTML(valor = "") {
  return String(valor ?? "").replace(/[&<>"']/g, (caracter) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[caracter]);
}

function formatearFecha(valor = "") {
  if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return "Sin fecha";
  const [anio, mes, dia] = valor.split("-");
  return `${dia}/${mes}/${anio}`;
}

function obtenerDatosEquipo(equipo) {
  const categorias = {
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
  return [
    ["Categoría", categorias[equipo.tipoEquipo] || equipo.tipoEquipo],
    ["Nombre", equipo.nombre],
    ["Marca", equipo.marca],
    ["Modelo", equipo.modelo],
    ["Número de serie", equipo.numeroSerie],
    ["Resolución", equipo.resolucion],
    ["Lente", equipo.lente],
    ["Tecnología", equipo.tecnologia],
    ["Canales", equipo.canales],
    ["Capacidad de disco", equipo.capacidadDisco],
    ["Dirección IP", equipo.direccionIp],
    ["Dirección MAC", equipo.direccionMac],
    ["Ubicación física", equipo.ubicacionFisica],
    ["Fecha de instalación", formatearFecha(equipo.fechaInstalacion)],
    ["Características técnicas", equipo.caracteristicasTecnicas],
    ["Observaciones", equipo.observaciones]
  ].filter(([, valor]) => valor);
}

function renderizarEquipoPDF(equipo, indice) {
  const estado = equipo.estadoEquipo === "activo"
    ? "Activo"
    : equipo.estadoEquipo === "reemplazado" ? "Reemplazado" : "Retirado";
  const datos = obtenerDatosEquipo(equipo);
  const archivos = (equipo.archivos || []).map((archivo) => archivo.nombreOriginal).filter(Boolean);

  return `
    <section class="equipo-pdf">
      <div class="equipo-pdf__encabezado">
        <h2>${indice + 1}. ${escaparHTML(equipo.nombre || equipo.modelo || "Equipo sin nombre")}</h2>
        <span>${estado}</span>
      </div>
      <table>
        <tbody>
          ${datos.map(([etiqueta, valor]) => `<tr><th>${escaparHTML(etiqueta)}</th><td>${escaparHTML(valor)}</td></tr>`).join("")}
        </tbody>
      </table>
      ${equipo.fechaReemplazo ? `<p><strong>Fecha de reemplazo:</strong> ${formatearFecha(equipo.fechaReemplazo)}. ${escaparHTML(equipo.motivoReemplazo || "")}</p>` : ""}
      ${equipo.fechaRetiro ? `<p><strong>Fecha de retiro:</strong> ${formatearFecha(equipo.fechaRetiro)}. ${escaparHTML(equipo.motivoRetiro || "")}</p>` : ""}
      ${archivos.length ? `<p><strong>Documentación asociada:</strong> ${archivos.map(escaparHTML).join(" · ")}</p>` : ""}
    </section>
  `;
}

/** Abre una ficha imprimible; desde el diálogo del navegador se puede guardar como PDF. */
export function abrirFichaTecnicaPDF(cliente, gestion) {
  const ventana = window.open("", "_blank");
  if (!ventana) {
    throw new Error("El navegador bloqueó la ventana de la ficha. Permití las ventanas emergentes para localhost e intentá nuevamente.");
  }

  const equipos = [...(gestion.equipos || [])].sort((a, b) => {
    const orden = (a.orden ?? 0) - (b.orden ?? 0);
    return orden || String(a.nombre || "").localeCompare(String(b.nombre || ""), "es-AR");
  });

  const fechaEmision = new Intl.DateTimeFormat("es-AR", {
    dateStyle: "long",
    timeZone: "America/Argentina/Buenos_Aires"
  }).format(new Date());

  const contenido = `<!doctype html>
  <html lang="es">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Ficha técnica - ${escaparHTML(gestion.titulo || "Instalación")}</title>
      <style>
        * { box-sizing: border-box; }
        body { margin: 0; padding: 32px; color: #17212b; font-family: Arial, sans-serif; font-size: 12px; }
        header { display: flex; align-items: center; gap: 16px; padding-bottom: 18px; border-bottom: 2px solid #243b53; }
        header img { width: 58px; height: 58px; object-fit: contain; }
        header h1 { margin: 0 0 4px; font-size: 22px; }
        header p { margin: 0; color: #52606d; }
        h2 { font-size: 16px; }
        .datos-generales { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 20px; margin: 22px 0; }
        .dato { padding: 8px 0; border-bottom: 1px solid #d8dee6; }
        .dato strong { display: block; color: #52606d; margin-bottom: 3px; font-size: 10px; text-transform: uppercase; }
        .equipo-pdf { margin: 18px 0; padding: 14px; border: 1px solid #b8c2ce; border-radius: 8px; break-inside: avoid; }
        .equipo-pdf__encabezado { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 10px; }
        .equipo-pdf__encabezado h2 { margin: 0; }
        .equipo-pdf__encabezado span { padding: 4px 8px; background: #edf1f5; border-radius: 5px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { padding: 6px 8px; border-bottom: 1px solid #e1e6ec; text-align: left; vertical-align: top; }
        th { width: 28%; color: #52606d; font-weight: 600; }
        footer { margin-top: 28px; padding-top: 12px; border-top: 1px solid #d8dee6; color: #52606d; }
        .sin-equipos { padding: 20px; background: #f5f7fa; border-radius: 8px; }
        @page { size: A4; margin: 14mm; }
        @media print { body { padding: 0; } .equipo-pdf { page-break-inside: avoid; } }
      </style>
    </head>
    <body>
      <header>
        <img src="/logo-mis-instalaciones.png" alt="">
        <div><h1>Ficha técnica de instalación</h1><p>Mis instalaciones · Emitida el ${escaparHTML(fechaEmision)}</p></div>
      </header>
      <section class="datos-generales">
        <div class="dato"><strong>Cliente</strong>${escaparHTML(cliente.nombre || "Sin nombre")}</div>
        <div class="dato"><strong>Instalación</strong>${escaparHTML(gestion.titulo || "Sin título")}</div>
        <div class="dato"><strong>Teléfono</strong>${escaparHTML(cliente.telefono || "Sin teléfono")}</div>
        <div class="dato"><strong>Correo</strong>${escaparHTML(cliente.correo || "Sin correo")}</div>
        <div class="dato"><strong>Dirección</strong>${escaparHTML([cliente.direccion, cliente.localidad, cliente.provincia].filter(Boolean).join(", ") || "Sin dirección")}</div>
        <div class="dato"><strong>Fecha de instalación / visita</strong>${formatearFecha(gestion.fechaProgramada || gestion.fechaContacto)}</div>
      </section>
      <h2>Equipos registrados (${equipos.length})</h2>
      ${equipos.length ? equipos.map(renderizarEquipoPDF).join("") : '<p class="sin-equipos">Esta instalación todavía no tiene equipos registrados.</p>'}
      <footer>Documento generado desde los datos registrados en Mis instalaciones. Verificá los datos técnicos antes de utilizarlos como documentación de entrega.</footer>
    </body>
  </html>`;

  ventana.document.open();
  ventana.document.write(contenido);
  ventana.document.close();
  ventana.focus();
  window.setTimeout(() => {
    if (!ventana.closed) {
      ventana.focus();
      ventana.print();
    }
  }, 700);
}
