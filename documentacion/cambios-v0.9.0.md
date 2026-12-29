# Cambios de la versión 0.9.0

Base: versión 0.8.0 confirmada por el usuario.

## Navegación y presentación

- Se elimina «Inicio» como pestaña de navegación.
- El logotipo/nombre del proyecto es el acceso al panel principal.
- Consumo y alertas se abre desde una rueda de configuración junto a «Cerrar sesión».
- No se agrega el módulo «Herramientas»; queda para una versión posterior.

## Consumo y alertas

- Panel de Firestore, Cloud Storage y notificaciones de Cloud Billing.
- Umbrales iniciales 70 %, 85 % y 95 %, modificables desde la interfaz.
- Modal persistente y bloqueante para alertas pendientes; no se cierra con Escape ni con clic fuera.
- Reconocimiento explícito de alertas desde la sección de consumo.
- Actualización inicial al iniciar sesión, cada 30 minutos mientras la pestaña está visible y al recuperar visibilidad. Se omiten las consultas periódicas en segundo plano para reducir llamadas innecesarias.
- La información que no está disponible se muestra como «Sin datos», nunca como cero inventado.
- Se aclara que las métricas no son una factura y que los presupuestos no detienen automáticamente los cargos.

## Backend

- Se incorpora Firebase Cloud Functions, región `southamerica-east1`, runtime Node.js 22.
- `obtenerConsumoFirebase` consulta Cloud Monitoring usando una cuenta de servicio dedicada.
- `registrarNotificacionFacturacionFirebase` recibe los avisos del presupuesto desde Pub/Sub y actualiza Firestore.
- Se agrega `firebase.json` y `.firebaserc` para el proyecto `instalaciones-fef33`.
- Se agrega documentación paso a paso para APIs, roles, presupuesto, tema Pub/Sub y despliegue.

## Datos y seguridad

- No se modifican colecciones existentes de clientes, gestiones, equipos ni inventario.
- Se agregan únicamente los documentos de sistema `configuracion/consumoFirebase` y `sistema/consumoFirebaseFacturacion`.
- Las funciones vuelven a validar correo autorizado y correo verificado.
- No se agregan claves privadas ni secretos al frontend.

## Limitaciones conocidas

- El panel solo muestra alertas dentro de la aplicación mientras está abierta; Cloud Billing debe mantener sus alertas por correo para avisos fuera de la aplicación.
- La consulta de Storage utiliza métricas diarias que pueden demorar.
- Bytes enviados y solicitudes generales no se presentan como egreso facturable u operaciones de clase A/B.
- Es necesario completar la configuración de Google Cloud y desplegar las funciones antes de obtener métricas en vivo.
