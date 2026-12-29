# Biblioteca de manuales — v1.0.0

La solapa Herramientas contiene una sección simple de Manuales. Cada registro visible muestra solamente el nombre asignado por el usuario y la fecha/hora de subida. El formulario solicita esos dos datos de entrada: nombre y archivo. La fecha se registra automáticamente en Firestore con `serverTimestamp()`.

Los archivos se almacenan de forma privada en Cloud Storage en `manuales/{uid}/{manualId}/{nombreArchivo}`. Los metadatos se guardan en la colección Firestore `manuales`. El visor usa `getBlob()` con la sesión autenticada; no se generan enlaces públicos.

Se pueden cargar PDF, imágenes y otros formatos, con un máximo de 100 MiB por archivo. Imágenes, PDF y videos compatibles se previsualizan; otros formatos se pueden descargar.
