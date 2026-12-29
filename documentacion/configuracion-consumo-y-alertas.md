# Configuración de Consumo y alertas de Firebase (v0.9.0)

## Qué hace el módulo

La sección se abre desde la rueda de configuración ubicada junto al botón «Cerrar sesión». No es una pestaña de navegación.

- Al iniciar una sesión autorizada, la aplicación consulta las métricas.
- Mientras la pestaña de la aplicación permanece abierta, vuelve a consultarlas cada 30 minutos y al recuperar visibilidad.
- La aplicación escucha en Firestore el documento actualizado por las notificaciones de presupuesto de Cloud Billing.
- Si hay una alerta nueva o pendiente, al abrir una sesión autorizada muestra un aviso local durante 10 segundos. El usuario puede cerrarlo antes con una X o abrir directamente «Consumo y alertas».
- El mismo identificador no se repite continuamente durante la misma sesión. Si la alerta sigue pendiente, puede volver a avisarse en una sesión posterior.
- No se implementan notificaciones push ni se solicitan permisos del navegador.
- Las alertas revisadas se guardan en `configuracion/consumoFirebase`.
- El último estado de presupuesto recibido se guarda en `sistema/consumoFirebaseFacturacion`.

El aviso local requiere que se abra Mis instalaciones y que se complete la consulta de consumo. Para avisos por fuera de la aplicación, mantener activas las notificaciones por correo de Cloud Billing. Los presupuestos y las alertas no bloquean ni detienen automáticamente los cargos.

## Fuentes y limitaciones de los datos

### Firestore

El backend consulta en Cloud Monitoring las métricas de lecturas, escrituras, eliminaciones y tamaño de datos e índices de la base. Las referencias gratuitas utilizadas por el panel para una base de datos de Firestore son:

- 50.000 lecturas de documentos por día.
- 20.000 escrituras de documentos por día.
- 20.000 eliminaciones de documentos por día.
- 1 GiB de datos e índices almacenados.

Los contadores diarios se comparan con el día del Pacífico, porque así se define el reinicio diario del nivel gratuito. Las métricas de Firestore se muestrean cada 60 segundos y pueden tardar hasta 240 segundos en aparecer. El uso observado en Cloud Monitoring sirve como referencia operativa y puede diferir de las unidades que terminan en la factura.

### Cloud Storage

El proyecto utiliza un bucket en `US-EAST1`, una de las regiones elegibles para Always Free. El panel consulta tamaño, cantidad de objetos, byte-segundos y datos de red/solicitudes.

El promedio mensual de almacenamiento se estima a partir de la métrica de byte-segundos. Las métricas de tamaño y cantidad de objetos se miden diariamente y pueden publicarse con demora; los buckets vacíos pueden no generar puntos de datos. Por eso «Sin datos» no se convierte artificialmente en cero.

La métrica de bytes enviados se presenta solo como dato informativo: incluye distintos tipos de tráfico y **no equivale por sí sola al egreso facturable ni al tráfico elegible para la cuota gratuita**. El total de solicitudes tampoco separa las operaciones de clase A y clase B. No se muestran porcentajes para esos datos porque hacerlo sería engañoso.

La cuota Always Free de Cloud Storage depende de región, destino y clase de operación; el panel muestra expresamente qué datos son estimaciones y cuáles son recuentos generales. Verificá siempre las tarifas aplicables en la consola de Google Cloud.

### Facturación

Los importes llegan desde las notificaciones programáticas de presupuestos de Cloud Billing. Es necesario crear o seleccionar un presupuesto, elegir su alcance y conectarlo al tema Pub/Sub indicado más abajo.

Cloud Billing envía mensajes varias veces al día; el primer mensaje puede tardar varias horas. La entrega es «al menos una vez»: puede haber duplicados y mensajes fuera de orden. El backend conserva el mensaje más reciente según su marca temporal. Los importes son estimaciones y pueden cambiar antes de cerrar la factura.

La aplicación calcula el porcentaje real como costo informado dividido por presupuesto. Para que las previsiones de Google Cloud coincidan con los umbrales de la aplicación, configurá también en el presupuesto de Google Cloud los umbrales de previsión 70 %, 85 % y 95 %, o los mismos valores que después establezcas en la aplicación.

## Configuración inicial en Google Cloud

Esta configuración se realiza una sola vez. Iniciá sesión con la cuenta que administra el proyecto `instalaciones-fef33` y su facturación.

### 1. Habilitar las API necesarias

Abrí Google Cloud Shell o una terminal con `gcloud` autenticado y ejecutá:

```bash
gcloud services enable monitoring.googleapis.com pubsub.googleapis.com cloudfunctions.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com run.googleapis.com eventarc.googleapis.com --project=instalaciones-fef33
```

### 2. Crear el tema de Pub/Sub

```bash
gcloud pubsub topics create alertas-facturacion-firebase --project=instalaciones-fef33
```

Si el tema ya existe, no hace falta crearlo de nuevo.

### 3. Crear la cuenta de servicio de ejecución

Las dos funciones usan una cuenta de servicio dedicada para no depender de una cuenta personal ni descargar claves privadas.

```bash
gcloud iam service-accounts create mis-instalaciones-consumo --project=instalaciones-fef33 --display-name="Mis instalaciones - monitoreo de consumo"
```

Su dirección será:

`mis-instalaciones-consumo@instalaciones-fef33.iam.gserviceaccount.com`

Otorgale solo estos roles en el proyecto:

```bash
gcloud projects add-iam-policy-binding instalaciones-fef33 --member="serviceAccount:mis-instalaciones-consumo@instalaciones-fef33.iam.gserviceaccount.com" --role="roles/monitoring.viewer"
gcloud projects add-iam-policy-binding instalaciones-fef33 --member="serviceAccount:mis-instalaciones-consumo@instalaciones-fef33.iam.gserviceaccount.com" --role="roles/datastore.user"
gcloud projects add-iam-policy-binding instalaciones-fef33 --member="serviceAccount:mis-instalaciones-consumo@instalaciones-fef33.iam.gserviceaccount.com" --role="roles/logging.logWriter"
```

- `roles/monitoring.viewer`: permite leer series temporales de Cloud Monitoring.
- `roles/datastore.user`: permite a las funciones leer y actualizar los documentos de configuración y facturación de Firestore.
- `roles/logging.logWriter`: permite escribir registros de ejecución.

La cuenta que realiza el despliegue también necesita poder utilizar esta cuenta de servicio. Para la cuenta Gmail autorizada del proyecto:

```bash
gcloud iam service-accounts add-iam-policy-binding mis-instalaciones-consumo@instalaciones-fef33.iam.gserviceaccount.com --project=instalaciones-fef33 --member="user:mauricio.ariel.buda@gmail.com" --role="roles/iam.serviceAccountUser"
```

Si `gcloud` informa que falta permiso para crear cuentas de servicio o modificar políticas de IAM, la cuenta administradora del proyecto deberá otorgar esos permisos antes de continuar.

### 4. Crear o configurar el presupuesto de Cloud Billing

1. Abrí Google Cloud Console → Facturación → Presupuestos y alertas.
2. Elegí la cuenta de facturación vinculada al proyecto.
3. Creá un presupuesto o abrí uno existente.
4. En el alcance, seleccioná el proyecto `instalaciones-fef33`.
5. Definí el importe del presupuesto según el máximo que quieras vigilar. No hay un importe universal: depende de tu cuenta y moneda de facturación.
6. Configurá alertas de costo real y de previsión en 70 %, 85 % y 95 % (o los mismos porcentajes que elijas en la aplicación).
7. En «Administrar notificaciones», elegí «Conectar un tema de Pub/Sub a este presupuesto».
8. Seleccioná el proyecto `instalaciones-fef33` y el tema `alertas-facturacion-firebase`.
9. Guardá la configuración y mantené activas las notificaciones por correo.

**Importante:** esta primera versión del panel espera un único presupuesto de proyecto conectado a ese tema. Si más adelante querés supervisar varios presupuestos en paralelo, habrá que ampliar el modelo para guardar y mostrar cada `budgetId` por separado.

Al conectar el tema, Cloud Billing necesita permiso para publicar en él. La cuenta que realiza la vinculación debe poder otorgar el rol Pub/Sub Publisher al agente de servicio de Cloud Billing. Si la consola informa un problema de permisos, resolvelo desde la pantalla de conexión del presupuesto antes de continuar.

### 5. Instalar Firebase CLI y desplegar las funciones

En la computadora donde está el proyecto, utilizá Node.js 24.12.0 o superior para las dependencias del frontend. Las funciones se ejecutan en el entorno administrado Node.js 22.

Instalá Firebase CLI si todavía no está instalado:

```bash
npm install -g firebase-tools
firebase login
```

Desde la raíz de «Mis instalaciones», ejecutá:

```bash
npm run funciones:instalar
firebase deploy --only functions --project instalaciones-fef33
```

El archivo `firebase.json` configura el entorno de ejecución Node.js 22. El despliegue publica estas dos funciones:

- `obtenerConsumoFirebase`: función invocable por la aplicación, restringida al Gmail autorizado y a un correo verificado. Consulta Cloud Monitoring.
- `registrarNotificacionFacturacionFirebase`: recibe mensajes del tema Pub/Sub y actualiza el documento de facturación en Firestore.

No generes ni descargues claves JSON de cuentas de servicio. Las funciones obtienen credenciales de su cuenta de ejecución mediante el entorno administrado de Google Cloud.

## Verificación de la configuración

1. En Firebase Authentication, ingresá con `mauricio.ariel.buda@gmail.com`.
2. Abrí la rueda de configuración junto a «Cerrar sesión».
3. En «Consumo y alertas», usá «Actualizar ahora».
4. Si Cloud Monitoring devuelve errores 403, verificá que la cuenta `mis-instalaciones-consumo@instalaciones-fef33.iam.gserviceaccount.com` tenga `roles/monitoring.viewer` en el proyecto y que la API Cloud Monitoring esté habilitada.
5. Si aparece «Presupuesto todavía no conectado», verificá que el presupuesto esté vinculado al tema y que Cloud Billing tenga permiso para publicar. El primer mensaje puede tardar varias horas.
6. Revisá que el porcentaje, la moneda, el importe del presupuesto y la fecha del último mensaje coincidan con la notificación de Cloud Billing.
7. Para probar alertas de manera segura, no provoques gastos reales. Podés revisar los umbrales guardados y confirmar la interfaz con una prueba aislada; una notificación real requiere superar un umbral del presupuesto o recibir un mensaje de prueba compatible.

## Seguridad y costos

- El frontend nunca recibe credenciales de Google Cloud ni claves privadas.
- Las funciones vuelven a comprobar el correo y la marca `email_verified`.
- La cuenta de ejecución dedicada solo tiene permisos de lectura de métricas, lectura/escritura de Firestore y escritura de registros.
- Las funciones tienen `maxInstances: 1`; la consulta se realiza al entrar a la aplicación y cada 30 minutos mientras la pestaña permanece abierta.
- Los presupuestos notifican; no son límites de gasto ni mecanismos automáticos de bloqueo.
- No se debe interpretar un dato retrasado, ausente o parcial como un consumo de cero.


## Documentación oficial

- [Métricas de Cloud Firestore en Cloud Monitoring](https://cloud.google.com/monitoring/api/metrics_gcp#gcp-firestore).
- [Métricas de Cloud Storage en Cloud Monitoring](https://cloud.google.com/monitoring/api/metrics_gcp#gcp-storage).
- [Notificaciones programáticas de presupuestos de Cloud Billing](https://cloud.google.com/billing/docs/how-to/budgets-programmatic-notifications).
- [Entornos de ejecución de Cloud Functions for Firebase](https://firebase.google.com/docs/functions/manage-functions).


## Horario de reinicio de cuotas diarias

Las cuotas diarias de operaciones de Firestore siguen el día del Pacífico. La interfaz convierte la próxima medianoche de `America/Los_Angeles` a `America/Argentina/Buenos_Aires` y muestra la hora local. En Buenos Aires el reinicio será a las 05:00 cuando Los Ángeles esté en horario estándar y a las 04:00 durante el horario de verano estadounidense. La conversión se calcula automáticamente para contemplar los cambios estacionales.
