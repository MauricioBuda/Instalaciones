# Cambios de Mis instalaciones 0.9.1

## Panel de consumo y alertas

- Los umbrales se muestran como valores de solo lectura; se habilitan únicamente al pulsar «Modificar umbrales».
- Se agregaron acciones explícitas para guardar o cancelar cambios.
- La hora de reinicio de las cuotas diarias de Firestore se convierte dinámicamente desde la medianoche del Pacífico a la hora de Buenos Aires.
- Fechas y horas se muestran en formato de 24 horas (`HH:mm hs.`) y zona `America/Argentina/Buenos_Aires`.
- Las tarjetas con umbral superado se resaltan en rojo; el nivel crítico tiene mayor contraste y un énfasis adicional respetando `prefers-reduced-motion`.
- Las alertas incluyen instrucciones específicas para identificar y reducir la causa del consumo. La ventana al ingresar incluye la primera acción recomendada.
- Se reemplazó el dibujo irregular de la rueda de configuración por un engranaje convencional relleno.
- El estado de facturación sin primer mensaje se describe como espera de la primera notificación, sin afirmar que el presupuesto no esté conectado.

## Seguridad y datos

- No se modifican las funciones de backend ni las reglas de Firebase en esta versión.
- No se alteran los documentos de clientes, instalaciones, equipos, inventario ni archivos.
- La carpeta `public/` se excluye deliberadamente del ZIP para preservar el logotipo personalizado del usuario.
- Se conservan las configuraciones locales fuera del paquete (`.env.local`) y las dependencias instaladas (`node_modules`).
