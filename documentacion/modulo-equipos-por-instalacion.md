# Equipos por instalación — v0.7.0

## Alcance

La administración de equipos aparece dentro de cada gestión clasificada como «Instalación», en la ficha del cliente. No existe módulo ni listado global de equipos.

## Funciones disponibles

- Registrar un equipo: tipo, nombre identificatorio, marca, modelo, número de serie, resolución, lente, tecnología, canales, capacidad de disco, IP, MAC, ubicación física, fecha, características y observaciones.
- Editar los datos del equipo activo.
- Adjuntar fotografías, manuales, PDF, videos y documentos admitidos por los límites actuales de adjuntos.
- Abrir los adjuntos usando el visor privado existente.
- Registrar un reemplazo conservando el equipo anterior con su documentación e historial. Los dos registros indican el vínculo entre el dispositivo anterior y el nuevo, y muestran fecha, motivo y nombre del equipo relacionado.
- Retirar un equipo sin borrarlo, guardando fecha y motivo.
- Consultar el historial de cada equipo.

## Organización

Los datos viven en las subcolecciones `equipos`, `archivos` e `historial` debajo de la gestión de instalación. Los adjuntos físicos usan la ruta Storage ya protegida `/clientes/{clienteId}/gestiones/{gestionId}/archivos/`, con un prefijo `equipo_{equipoId}_`. Los metadatos de esos adjuntos se guardan debajo del equipo.

No se cambian las reglas actuales de Storage. Las reglas de Firestore que autorizan solo el Gmail verificado también abarcan estas subcolecciones.

## Compatibilidad y preservación

- Las instalaciones existentes sin equipos muestran un mensaje vacío y un botón para agregarlos. No se modifica ninguna instalación existente por el solo hecho de instalar esta versión.
- Una instalación con equipos no se puede reclasificar como otro tipo de gestión, para evitar dejar oculto su inventario.
- Los equipos reemplazados y retirados permanecen consultables y sus archivos no se eliminan.
- El borrado definitivo de un cliente incluye estas nuevas subcolecciones y sus objetos de Storage, con comprobación de prefijos de ruta antes de borrar.
- La biblioteca global de Archivos incorpora los adjuntos asociados a equipos.

## Pruebas manuales requeridas

1. Abrir una ficha de cliente con una gestión de categoría Instalación sin equipos.
2. Registrar una cámara y comprobar que aparece dentro de esa instalación.
3. Completar marca, modelo, serie, resolución, lente, IP y ubicación, y confirmar que se conservan tras recargar.
4. Adjuntar una fotografía y un PDF/manual al equipo y abrir ambos desde la ficha.
5. Comprobar que los adjuntos también aparecen en la biblioteca global Archivos y se pueden abrir desde allí.
6. Editar el equipo y verificar que cambia su ficha sin alterar la gestión principal.
7. Registrar un reemplazo y verificar que el equipo anterior pasa a la sección histórica y el nuevo queda activo.
8. Retirar un equipo y comprobar que queda en el historial.
9. Abrir una ficha de cliente archivado y comprobar que permite consultar, pero no modificar equipos.
10. Confirmar que no existe una pestaña independiente ni vista global de Equipos.
11. En un cliente de prueba, verificar que la eliminación definitiva borra equipos y adjuntos asociados.
12. Verificar que el logotipo personalizado en `public/` permanece intacto al instalar el ZIP.


## Protección del logotipo personalizado

La carpeta `public/` no se modifica ni se incluye en los ZIP de actualización. El archivo `public/logo-mis-instalaciones.png` permanece bajo control del usuario y debe conservarse al aplicar nuevas versiones.


## Mejoras incorporadas en v0.7.0

- Las fechas de contacto, fecha prevista, fecha de servicio, instalación de equipo, reemplazo y retiro se proponen por defecto con la fecha civil actual de `America/Argentina/Buenos_Aires`. En los formularios de edición se conservan las fechas existentes; los campos históricos vacíos no se completan automáticamente.
- Cada equipo se muestra como una fila desplegable compacta. Al expandirla se consultan sus características, acciones, archivos e historial.
- La sección de equipos incluye búsqueda por nombre, categoría, marca, modelo, serie, resolución, lente, tecnología, canales, disco, IP, MAC, ubicación, observaciones, archivos e historial.
- Hay filtros por categoría y estado del equipo, y ordenamiento por orden personalizado, categoría, nombre, ubicación o fecha de instalación.
- El orden personalizado se conserva en Firestore. Los botones de movimiento aparecen cuando está seleccionado «Orden personalizado».
- Se puede duplicar un equipo activo para precompletar sus características. El nuevo registro no copia número de serie, IP ni MAC.
- El formulario de alta incorpora cantidad de 1 a 100. Cuando se cargan varios equipos, se numeran con sufijos `01`, `02`, etc.; los identificadores únicos (serie, IP y MAC) se dejan vacíos para completarlos individualmente. Cada unidad recibe su propio documento e historial, sin compartir archivos ni identificadores.
- Se puede abrir una ficha imprimible de la instalación con los datos del cliente, la gestión y los equipos activos e históricos. Desde el diálogo de impresión del navegador se elige «Guardar como PDF».

## Consideraciones de integridad

- La carga múltiple limita la cantidad a 100 equipos por operación. El lote escribe cada equipo y su entrada de historial, manteniéndose por debajo del máximo de operaciones de un lote de Firestore.
- Los equipos existentes que todavía no tienen el campo `orden` se muestran con un orden inicial calculado sin modificar sus documentos. Al guardar el orden manual se persiste el orden de todos los dispositivos de la instalación.
- La ficha PDF se genera en una pestaña imprimible del navegador; no agrega una dependencia externa ni modifica el contenido de `public/`. Usa el logotipo personalizado existente en `/logo-mis-instalaciones.png`.
