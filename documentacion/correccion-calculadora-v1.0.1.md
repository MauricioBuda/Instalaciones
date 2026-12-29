# Corrección de la calculadora de almacenamiento — v1.0.1

## Cambios

- El selector de grabación IP se muestra desde el primer renderizado cuando la tecnología predeterminada o seleccionada es IP.
- La opción se denomina «Con memoria SD (en la cámara)» para dejar claro el destino de grabación.
- Al seleccionar memoria SD con más de una cámara, aparece una confirmación propia de la aplicación. Si se acepta, la cantidad pasa a 1 y se conservan resolución, tipo de grabación, porcentaje de movimiento, compresión, FPS, complejidad, bitrate y días. Si se cancela, se restaura «Con grabadora».
- Con memoria SD, el campo de cantidad limita el máximo a 1. Si se intenta introducir un número mayor, se corrige a 1 y se informa al usuario.
- La función de cálculo también valida que una configuración IP con memoria SD contenga exactamente una cámara, como segunda protección.
- Al volver de tecnología analógica a IP se vuelve a comprobar la combinación de memoria SD y cantidad, evitando estados incompatibles.

## Pruebas

- IP predeterminado: el selector de grabadora/memoria SD debe estar visible sin pulsar «Calcular».
- IP con NVR y varias cámaras: debe calcular disco para grabadora.
- IP con memoria SD y una cámara: debe calcular tarjeta por cámara.
- IP con memoria SD y más de una cámara: el cálculo debe rechazar datos inválidos; la interfaz solicita confirmación y ajusta la cantidad a 1.
- Cancelar la confirmación debe mantener la cantidad original y volver a «Con grabadora».
- Cambiar a analógica debe ocultar la opción IP; volver a IP debe volver a validar la cantidad si quedó seleccionada memoria SD.
- Los demás valores completados deben conservarse al aceptar el cambio a una cámara.
