# Cambios de Mis instalaciones — v0.8.0 candidata

## Inventario

- Se incorpora el módulo Inventario en la navegación y en el panel de inicio.
- Cada artículo tiene únicamente cuatro campos editables: nombre, marca, cantidad y observaciones. Los campos opcionales vacíos o con guiones no se muestran.
- Se pueden adjuntar varias fotografías por artículo. Los archivos se guardan de forma privada en Cloud Storage y se abren mediante el visor autenticado de la aplicación.
- Se agrega historial de stock inicial, entradas, salidas y ajustes de cantidad.
- Las entradas y salidas actualizan el stock mediante transacciones de Firestore y rechazan las salidas que superarían la cantidad disponible.
- Al editar la cantidad directamente, se registra un ajuste en el historial.
- Al eliminar un artículo, también se eliminan sus fotografías, metadatos y movimientos relacionados.
- En los equipos de las instalaciones, los campos opcionales vacíos o con guiones permanecen ocultos y aparecen cuando se completan al editar.

## Reglas necesarias antes de probar las fotografías

En Firebase Console → Storage → Reglas, publicar el bloque completo de Cloud Storage incluido en `documentacion/reglas-firebase.md`. Este bloque añade permiso para la ruta `inventario/{articuloId}/fotos/{fotoId}`, limitado al correo autorizado, imágenes JPEG/PNG/WEBP/GIF y un máximo de 20 MiB por archivo. Mantiene las reglas existentes para adjuntos de clientes y equipos y no habilita acceso público.

No hay cambios necesarios en las reglas de Firestore: la regla general existente ya cubre la colección `inventario` y sus subcolecciones.

## Actualización local

- Conservar `.env.local`, `node_modules` y la carpeta local `public/`.
- El ZIP de actualización excluye esas carpetas/archivos y también `dist/`.
- No se agregan dependencias nuevas.
