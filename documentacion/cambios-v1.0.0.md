# Cambios — Mis instalaciones 1.0.0

## Navegación y alertas locales

- Se agrega Herramientas a la navegación global y al panel principal.
- Las alertas de consumo son locales: al abrir la aplicación se consulta el resumen y, si hay alertas nuevas o pendientes, se muestra un aviso de 10 segundos con botón X.
- No se solicita permiso de notificaciones y no se utiliza Firebase Cloud Messaging. No hay notificaciones push.
- El aviso se vuelve a mostrar en una nueva sesión si la alerta sigue pendiente; dentro de una misma sesión no se repite el mismo identificador continuamente.

## Manuales

- Búsqueda por nombre.
- Alta con dos campos: nombre asignado y archivo.
- Fecha/hora de subida automática mediante `serverTimestamp()`.
- El listado muestra nombre y fecha; los detalles técnicos del archivo quedan como metadatos internos.
- Los archivos permanecen privados en `manuales/{uid}/{manualId}/{nombreArchivo}`.
- Se permite PDF, imagen y cualquier otro formato. El visor previsualiza formatos compatibles y permite descargar los restantes.
- Límite por archivo: 100 MiB.

## Chequeo de puertos

- Abre `https://ping.eu/port-chk/` en una pestaña nueva con `noopener noreferrer`.

## Calculadora de almacenamiento CCTV

- Recibe cantidad de cámaras, tecnología, grabadora para IP, resolución, modo de grabación, actividad estimada en modo movimiento, compresión, FPS, complejidad de escena, bitrate opcional y días.
- Siempre devuelve un rango aproximado en GB o TB y una capacidad comercial sugerida.
- Cuando el bitrate no se conoce, se estima mediante referencias orientativas por resolución, compresión, FPS y complejidad de escena. El resultado se etiqueta claramente como aproximado.
- IP sin grabadora: calcula una tarjeta microSD por cámara y advierte que debe verificarse la capacidad máxima admitida por el modelo.
- IP con NVR y analógico con DVR/XVR: calcula el almacenamiento total de la grabadora.

## Firebase

- Firestore no requiere cambios de reglas.
- Cloud Storage requiere agregar la ruta privada de Manuales usando el bloque completo de `documentacion/reglas-storage-v1.0.0.md`.
- Las Cloud Functions de consumo y facturación no cambian; no es necesario volver a desplegarlas.
