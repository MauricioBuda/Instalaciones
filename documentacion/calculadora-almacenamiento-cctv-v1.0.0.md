# Calculadora de almacenamiento CCTV — v1.0.0

La calculadora entrega siempre un rango aproximado, no una cifra exacta. El espacio real depende del bitrate efectivo, movimiento, ruido de imagen, iluminación, escena, firmware, calidad configurada y comportamiento del códec.

## Datos que se ingresan

- Cantidad de cámaras.
- Tecnología IP o analógica. Si es IP, con grabadora NVR o sin grabadora (tarjeta en cada cámara). Para analógico se considera una grabadora DVR/XVR.
- Resolución por cámara.
- Grabación continua o por movimiento. En movimiento se puede indicar el porcentaje diario estimado de actividad.
- Compresión H.264, H.265 o H.265+.
- Imágenes por segundo (FPS).
- Complejidad de la escena.
- Bitrate por cámara opcional, si se conoce.
- Días de retención.

## Método de estimación

Si se ingresa un bitrate, se toma como bitrate medio por cámara. Si se deja vacío, se usa una tabla orientativa por resolución y se ajusta por compresión, FPS y complejidad de escena. Para grabación por movimiento se aplica el porcentaje de actividad ingresado. Se agrega un 12 % de margen operativo y luego se calcula un rango de incertidumbre.

La conversión básica es: bitrate en Mbps × 1.000.000 / 8 × segundos de grabación. Luego se multiplica por cantidad de cámaras, días y porcentaje de actividad. La aplicación muestra los resultados en GB/TB decimales, como suelen expresar la capacidad los fabricantes de discos y tarjetas.

Si no se informa bitrate, el rango es deliberadamente más amplio. Si se informa, el rango se reduce, pero sigue siendo aproximado. La capacidad comercial sugerida se redondea hacia arriba para dejar margen adicional.

## Interpretación

- IP sin grabadora: se estima una tarjeta microSD por cámara. Hay que confirmar que cada modelo tenga ranura microSD y cuál es su capacidad máxima admitida.
- IP con grabadora: se estima la capacidad total de disco para un NVR.
- Analógico: se estima la capacidad total de disco para un DVR/XVR.

La calculadora no sustituye la ficha técnica de cada cámara/grabadora. Para un cálculo más preciso, usar el bitrate configurado en el equipo y verificar que el grabador admita la cantidad de cámaras, resolución y códec seleccionados.
