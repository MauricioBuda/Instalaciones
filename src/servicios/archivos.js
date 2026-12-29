import { collectionGroup, getDocs } from "firebase/firestore";
import { baseDatos } from "../configuracion/firebase.js";

function obtenerFechaEnMilisegundos(valor) {
  if (!valor) return 0;
  if (typeof valor.toMillis === "function") return valor.toMillis();
  if (typeof valor.toDate === "function") return valor.toDate().getTime();
  const fecha = new Date(valor).getTime();
  return Number.isFinite(fecha) ? fecha : 0;
}

/**
 * Recupera metadatos de adjuntos de gestiones y equipos.
 * No duplica archivos: consulta las subcolecciones originales.
 */
export async function obtenerArchivosGlobales(clientes = [], incluirArchivados = false) {
  const resultado = await getDocs(collectionGroup(baseDatos, "archivos"));
  const clientesPorId = new Map(clientes.map((cliente) => [cliente.id, cliente]));
  const archivos = [];

  for (const documentoArchivo of resultado.docs) {
    const segmentos = documentoArchivo.ref.path.split("/");
    const esArchivoGestion =
      segmentos.length === 6 &&
      segmentos[0] === "clientes" &&
      segmentos[2] === "gestiones" &&
      segmentos[4] === "archivos";
    const esArchivoEquipo =
      segmentos.length === 8 &&
      segmentos[0] === "clientes" &&
      segmentos[2] === "gestiones" &&
      segmentos[4] === "equipos" &&
      segmentos[6] === "archivos";

    if (!esArchivoGestion && !esArchivoEquipo) continue;

    const clienteId = segmentos[1];
    const gestionId = segmentos[3];
    const equipoId = esArchivoEquipo ? segmentos[5] : "";
    const cliente = clientesPorId.get(clienteId);
    if (!cliente || (cliente.archivado && !incluirArchivados)) continue;

    const gestion = (cliente.gestiones || []).find((item) => item.id === gestionId);
    if (!gestion) continue;

    const datosArchivo = documentoArchivo.data();
    const equipo = equipoId
      ? (gestion.equipos || []).find((item) => item.id === equipoId)
      : null;

    archivos.push({
      id: documentoArchivo.id,
      ...datosArchivo,
      clienteId: cliente.id,
      clienteNombre: cliente.nombre || "Cliente sin nombre",
      clienteTelefono: cliente.telefono || "",
      clienteCorreo: cliente.correo || "",
      clienteDireccion: [cliente.direccion, cliente.localidad, cliente.provincia]
        .filter(Boolean)
        .join(", "),
      clienteArchivado: Boolean(cliente.archivado),
      gestionId: gestion.id,
      gestionTitulo: gestion.titulo || "Gestión sin título",
      categoriaGestion: gestion.categoriaGestion || "",
      estadoGestion: gestion.estado || "pendiente",
      equipoId,
      equipoNombre: datosArchivo.equipoNombre || equipo?.nombre || ""
    });
  }

  return archivos.sort((a, b) =>
    obtenerFechaEnMilisegundos(b.creadoEn) - obtenerFechaEnMilisegundos(a.creadoEn)
  );
}

export function filtrarArchivosGlobales(archivos = [], filtros = {}) {
  const busqueda = String(filtros.busqueda || "").trim().toLocaleLowerCase("es-AR");
  const tipo = filtros.tipo || "todos";

  return archivos.filter((archivo) => {
    const contenido = String(archivo.tipoContenido || "");

    if (tipo === "imagenes" && !contenido.startsWith("image/")) return false;
    if (tipo === "videos" && !contenido.startsWith("video/")) return false;
    if (tipo === "pdf" && contenido !== "application/pdf") return false;
    if (tipo === "documentos" && (
      contenido.startsWith("image/") ||
      contenido.startsWith("video/") ||
      contenido === "application/pdf"
    )) return false;

    if (!busqueda) return true;

    const texto = [
      archivo.nombreOriginal,
      archivo.descripcion,
      archivo.clienteNombre,
      archivo.clienteTelefono,
      archivo.clienteCorreo,
      archivo.clienteDireccion,
      archivo.gestionTitulo,
      archivo.equipoNombre
    ].join(" ").toLocaleLowerCase("es-AR");

    return texto.includes(busqueda);
  });
}
