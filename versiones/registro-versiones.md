# Registro de versiones

## 0.2.0 — Módulo Clientes (candidata)

Estado: pendiente de pruebas del usuario.

Incluye:

- Alta y edición de clientes.
- Búsqueda por nombre, teléfono, correo y domicilio.
- Filtros por gestiones realizadas, pendientes, canceladas y en el aire.
- Vista de clientes archivados y restauración de fichas.
- Varias gestiones independientes por cliente.
- Estados por gestión, importe en ARS y fechas.
- Observaciones generales y por gestión.
- Historial de actividades.
- Adjuntos de imagen, PDF, video, Word, Excel y texto de hasta 100 MiB por archivo.
- Progreso de subida a Cloud Storage.
- Descarga mediante `getBlob()` sujeta a reglas de Storage.
- Documentación del modelo de datos, reglas y configuración CORS.

La versión solamente se considera referencia oficial nueva cuando el usuario confirme que el ZIP funciona en su entorno.


## 0.2.1 - Referencia oficial confirmada por el usuario

- Se reemplazó la pestaña `about:blank` por un visor privado dentro de la aplicación, con vista previa para imágenes, PDF y videos, descarga para formatos no previsualizables y mensajes de error claros.
- Se documentó y afinó la configuración CORS para los orígenes conocidos del proyecto.
- Las tarjetas de gestiones ahora reciben borde superior/lateral y sombra según el estado: verde (realizado), amarillo (pendiente), rojo (cancelado) y gris (en el aire).
- Se agregó la eliminación definitiva con doble confirmación, limpieza de objetos Storage y borrado por lotes de las subcolecciones conocidas de Firestore. El archivado reversible se mantiene.
- El usuario confirmó que carga y apertura de imágenes/PDF, estados de gestiones y eliminación completa funcionan correctamente. Esta versión reemplazó a la 0.2.0 como referencia oficial.


## 0.2.2 — Mejoras de experiencia de uso (candidata)

- Se reemplazaron los avisos nativos del navegador por notificaciones visuales no bloqueantes, con salida automática a los 2 segundos.
- Las confirmaciones de archivado, eliminación de clientes y eliminación de adjuntos ahora usan ventanas propias de la aplicación. La eliminación definitiva conserva la confirmación por escrito de `ELIMINAR`.
- Se eliminó la tarjeta grande de «Acceso confirmado» del panel principal.
- Se reemplazó el monograma «MI» por un icono SVG propio de cámara de videovigilancia, reutilizado en el acceso, el panel y el módulo Clientes.
- Las notificaciones usan un contenedor global para funcionar de manera consistente en todas las vistas.

Estado: candidata; pendiente de pruebas del usuario.


## 0.3.0 — Módulo global Instalaciones (candidata)

- El inicio queda reducido a los accesos directos a los módulos; se quitan el título «Tu espacio de trabajo», su descripción y el encabezado «Módulos del sistema» con su texto auxiliar.
- Se reemplaza el icono SVG de cámara por un espacio de imagen configurable. El archivo `public/logo-mis-instalaciones.png` es un marcador transparente que debe reemplazarse por el logotipo del usuario; el CSS define dimensiones fijas y `object-fit: contain`.
- Se agrega la categoría estructurada de gestión: instalación, servicio técnico, presupuesto/consulta u otro. El tipo de equipo o servicio sigue siendo un campo independiente.
- Se desarrolla la vista global de Instalaciones usando las gestiones existentes dentro de cada cliente, sin crear una copia de los registros. Incluye indicadores por estado, búsqueda, filtro de estado, inclusión opcional de clientes archivados, acceso a la ficha y edición de la gestión.
- Las gestiones previas sin categoría se muestran para clasificación manual; no se clasifican automáticamente por el nombre o descripción.
- Se agrega navegación directa a Instalaciones desde Inicio y Clientes.

Estado: candidata; requiere `npm run build` y pruebas reales del usuario con Firebase.


## 0.4.0 — Módulo Servicios técnicos y actualización de estados (candidata)

- Se elimina «En el aire» de los estados disponibles. Los únicos estados activos son Pendiente (gris claro), Realizado (verde claro) y Cancelado (rojo).
- Se actualizan las tarjetas e insignias de Pendiente a una paleta gris clara, incluyendo Clientes e Instalaciones.
- Se agrega una migración automática y reanudable al primer inicio de sesión: convierte `en_el_aire` o `En el aire` a `pendiente` actualizando únicamente el campo `estado`. El resto de los datos de cada gestión permanece intacto.
- La migración registra su finalización en `configuracion/migraciones` y no recorre nuevamente los datos una vez completada.
- Se incorpora el módulo global Servicios técnicos, que consulta las gestiones con categoría `servicio_tecnico` desde las fichas de clientes sin duplicar documentos.
- El módulo incluye búsqueda, filtros por estado y tipo de intervención, indicadores, inclusión de clientes archivados, acceso a la ficha y edición de cada servicio.
- Se permite registrar un nuevo servicio desde el módulo seleccionando un cliente existente.
- Se agregan campos opcionales para tipo de intervención, fecha del servicio, diagnóstico y solución. Se conservan observaciones, historial y archivos en las subcolecciones existentes.
- Se incorpora navegación al módulo Servicios técnicos desde el inicio, Clientes e Instalaciones.

Estado: candidata; requiere compilación y pruebas reales del usuario contra Firebase, incluyendo la migración histórica.


## 0.5.0 — Navegación compartida y módulo global Archivos (candidata)

- Se reemplazan las cabeceras específicas de Inicio, Clientes, Instalaciones y Servicios técnicos por un único componente reutilizable. Todas las vistas autenticadas muestran siempre Inicio, Clientes, Instalaciones, Servicios técnicos y Archivos; el módulo activo se identifica visualmente.
- Se ajusta la navegación responsive: en pantallas reducidas las pestañas se desplazan horizontalmente en vez de ocultarse.
- El nombre visible en el encabezado cambia a «Mauri»; el correo de la cuenta permanece debajo.
- Se habilita la tarjeta Archivos en Inicio y se incorpora su vista global.
- La biblioteca consulta los metadatos de las subcolecciones de archivos de cada gestión existente; no crea copias ni una colección paralela.
- Se incluyen indicadores de cantidad total, imágenes, videos y PDF; búsqueda por nombre, descripción, cliente, datos de contacto, domicilio y título de gestión; filtros por tipo; inclusión opcional de clientes archivados.
- Desde la biblioteca se puede abrir un adjunto con el visor privado existente, abrir la gestión original para editarla y eliminar un adjunto con confirmación, quitándolo de Storage y Firestore.
- Se agrega documentación de arquitectura, modelo de datos y pruebas del módulo Archivos.

Estado: candidata; pendiente de compilación local y pruebas reales de navegación, búsqueda, visor, edición y eliminación de adjuntos.


## 0.5.1 — Referencia oficial confirmada por el usuario

- Se incorpora una verificación central de la cabecera desde `src/main.js`. Después de cada renderizado de una vista autenticada, se comprueba que estén visibles las cinco acciones de navegación: Inicio, Clientes, Instalaciones, Servicios técnicos y Archivos.
- Si una vista deja una cabecera antigua, incompleta o con el nombre largo de la cuenta, se reemplaza automáticamente por el componente compartido `src/componentes/cabecera.js`.
- La vista de detalle del cliente mantiene Clientes como sección activa.
- El nombre corto «Mauri» se verifica como parte de la cabecera unificada.
- Se agrega el atributo `data-version-cabecera="unificada"` para identificar el componente oficial.
- El usuario confirmó que la navegación funciona correctamente en todos los módulos. Esta versión reemplazó las anteriores como referencia oficial.

Estado: referencia oficial confirmada.


## 0.6.0 — Inventario técnico dentro de cada instalación (candidata)

- Se incorporan equipos únicamente dentro de cada gestión clasificada como Instalación, en la ficha del cliente. No se agrega una pestaña ni vista global de Equipos.
- Cada equipo admite tipo, nombre, marca, modelo, serie, resolución, lente, tecnología, canales, capacidad de disco, dirección IP, dirección MAC, ubicación, fecha de instalación, características técnicas y observaciones.
- Se agregan fotografías, manuales, PDF, videos y documentos adjuntos por equipo. Los metadatos se guardan en la subcolección del equipo; los objetos físicos reutilizan la ruta privada `/archivos/` ya protegida por las reglas actuales de Storage.
- Se agrega historial de cada equipo, registro de reemplazo (el equipo anterior se conserva y el nuevo se crea como registro separado) y retiro sin borrado.
- La ficha del cliente carga equipos y sus adjuntos/historial solamente al abrir la ficha; no se duplican registros ni se crea una colección global.
- La biblioteca global Archivos incorpora metadatos de adjuntos de equipos y permite abrirlos/eliminarlos desde su ruta original.
- El borrado definitivo del cliente incluye las nuevas subcolecciones y objetos relacionados, validando prefijos de Storage antes de borrar.
- Se impide reclasificar una instalación que ya tenga equipos registrados para no dejar ocultos los datos técnicos.
- La carpeta `public/` se excluye por completo del ZIP para preservar el PNG personalizado del usuario. No se crea ni se reemplaza ningún logotipo genérico.

Estado: candidata; requiere compilación local y pruebas reales con Firebase.


## v0.7.0 — referencia oficial confirmada por el usuario

- Fechas por defecto del día actual de Buenos Aires en las gestiones y operaciones de equipos, conservando fechas existentes al editar.
- Equipos en filas desplegables compactas.
- Búsqueda, filtros por categoría y estado, orden por categoría/nombre/ubicación/fecha y orden manual persistente.
- Duplicación de equipos y carga múltiple de hasta 100 unidades con nombres numerados y campos únicos vacíos (serie, IP, MAC).
- Ficha imprimible de instalación para guardar como PDF desde el navegador.
- Se preserva `public/`: la carpeta se excluye completamente del ZIP de actualización y no se modifica.
- Base de trabajo: versión 0.6.0 con equipos dentro de cada instalación. El usuario confirmó que la versión funciona correctamente y pasó a ser la referencia oficial.

Estado: referencia oficial confirmada.


## 0.8.0 — Inventario general (candidata)

- Se agrega la pestaña Inventario a la navegación compartida y una tarjeta de acceso en el inicio.
- Se crea la colección raíz `inventario`; cada artículo guarda únicamente nombre, marca, cantidad y observaciones visibles, además de metadatos internos.
- Se incorporan alta, edición, búsqueda y eliminación de artículos. Al eliminar, también se borran sus fotografías privadas y metadatos asociados.
- Cada artículo admite varias fotografías en `inventario/{articuloId}/fotos`, almacenadas en Cloud Storage y abiertas mediante el visor privado existente.
- Se incluyen progreso de carga, validación de formato (JPEG, PNG, WEBP o GIF) y límite de 20 MiB por foto.
- Los campos opcionales vacíos o compuestos por un guion se normalizan y no se muestran en la ficha del artículo.
- En las tarjetas de equipos dentro de instalaciones, los campos vacíos o con guion no se muestran; al completar el dato mediante edición, vuelve a aparecer.
- Se documenta la actualización necesaria de reglas de Cloud Storage para autorizar exclusivamente la nueva ruta privada del inventario, sin abrir el bucket ni modificar los permisos de adjuntos existentes.
- La carpeta `public/` se excluye por completo del ZIP. No se crean ni reemplazan logotipos.

Estado: candidata; pendiente de `npm run build`, publicación de reglas de Storage y pruebas reales de altas, edición, fotografías, eliminación y campos opcionales.


## v0.8.0 — Candidata

- Se incorpora el módulo global Inventario con artículos definidos por nombre, marca, cantidad y observaciones.
- Se agregan fotografías privadas por artículo en Cloud Storage, con progreso de carga y vista previa mediante el visor privado existente.
- Se registran movimientos de stock inicial, entrada, salida y ajustes en una subcolección independiente.
- Entradas y salidas utilizan transacciones de Firestore y no permiten stock negativo.
- Se incorpora el historial de movimientos con cantidad anterior, movimiento, nueva cantidad, fecha y observaciones.
- Al eliminar un artículo también se eliminan los documentos de movimientos y fotografías relacionados.
- Se ocultan campos opcionales vacíos o con guiones en los artículos y los equipos de instalaciones.
- Se amplían las reglas de Storage para la ruta privada de fotografías del inventario.
- El usuario debe publicar el bloque actualizado de reglas de Storage incluido en `documentacion/reglas-firebase.md` antes de probar las fotos.

## 0.9.0 — Candidata

- Inicio pasa a abrirse desde el logotipo y deja de ser una pestaña.
- Consumo y alertas se abre desde el botón de configuración junto al cierre de sesión.
- Se incorporan métricas de Firestore y Cloud Storage mediante Cloud Monitoring.
- Se incorpora recepción de alertas de presupuesto mediante Cloud Billing y Pub/Sub.
- Se incorporan umbrales editables y avisos modales persistentes.
- Se documenta la configuración externa de APIs, cuenta de servicio, presupuesto y despliegue.
- No incorpora aún Herramientas.
- Requiere configuración y despliegue del backend antes de mostrar métricas reales.

## 0.9.1 — Correcciones del panel de consumo

- Umbrales de alerta en modo de solo lectura con edición bajo demanda.
- Hora de reinicio de cuotas de Firestore expresada en hora de Buenos Aires y calculada según el horario estacional del Pacífico.
- Fechas y horas en formato de 24 horas.
- Tarjetas rojas ante advertencias; resaltado reforzado para nivel crítico.
- Recomendaciones operativas específicas ante cada alerta.
- Icono de configuración reemplazado por un engranaje convencional.
- Mensaje de facturación corregido para indicar espera de la primera notificación.
- ZIP candidato; requiere pruebas locales del usuario.


## 1.0.0 — Herramientas y avisos locales de consumo (candidata)

- Se incorpora la pestaña Herramientas a la navegación global y al panel principal. Incluye Manuales, Chequeo de puertos y Calculadora de almacenamiento CCTV.
- No se implementan notificaciones push. Las alertas de consumo se muestran como un aviso local al abrir Mis instalaciones o al detectar un nuevo nivel durante la sesión; duran 10 segundos y pueden cerrarse con una X.
- Manuales permite buscar por nombre y subir un archivo con un nombre asignado. La fecha/hora de subida se registra automáticamente; el listado muestra únicamente nombre y fecha.
- Los manuales se guardan de forma privada en Cloud Storage en `manuales/{uid}/{manualId}/{nombreArchivo}` y sus metadatos en Firestore. Se reutiliza el visor autenticado; no se generan enlaces públicos. Se admiten PDF, imágenes y otros formatos, con un máximo de 100 MiB por archivo.
- La carga de manuales requiere publicar la regla privada adicional de Storage incluida en `documentacion/reglas-storage-v1.0.0.md`. Firestore no necesita cambios de reglas.
- Chequeo de puertos abre `https://ping.eu/port-chk/` en una pestaña nueva.
- La calculadora contempla cantidad de cámaras, tecnología IP o analógica, grabadora NVR con/sin tarjeta microSD para IP, resolución, grabación continua o por movimiento, porcentaje de actividad, compresión, FPS, complejidad de escena, bitrate opcional y días de retención.
- La calculadora siempre devuelve un rango aproximado de GB/TB. Si no se conoce el bitrate, utiliza referencias orientativas por resolución, compresión, FPS y complejidad; nunca presenta un valor exacto. También sugiere capacidad comercial con margen.
- IP sin grabadora: estima una tarjeta microSD por cámara. IP con NVR y analógico con DVR/XVR: estima la capacidad total del disco.
- No se modifican las funciones de backend ya desplegadas; no hace falta volver a desplegarlas.
- Se excluye `public/` del ZIP para preservar el PNG personalizado. Se preservan localmente `.env.local` y `node_modules/`.

Estado: candidata; requiere compilación local, publicación de la regla adicional de Storage y pruebas de Manuales, visor, Chequeo de puertos, Calculadora y avisos locales.


## 1.0.1 — Corrección de la calculadora de almacenamiento (candidata)

- Se corrige la visibilidad inicial del selector «Con grabadora / Con memoria SD»: aparece inmediatamente al seleccionar IP, incluso antes de calcular.
- Se renombra la opción de tarjeta como «Con memoria SD (en la cámara)».
- Al seleccionar memoria SD con más de una cámara, se solicita confirmación mediante una ventana propia. Al aceptar, la cantidad pasa a 1 y se conservan los demás parámetros; al cancelar, se restaura «Con grabadora».
- El campo de cantidad limita el máximo a una cámara cuando se usa memoria SD.
- Se agrega una validación en la función de cálculo para impedir configuraciones IP con memoria SD y más de una cámara.
- Se conserva la carpeta `public/` fuera del ZIP de actualización.

Estado: candidata; requiere `npm run build` y pruebas en el navegador de los escenarios documentados en `documentacion/correccion-calculadora-v1.0.1.md`.
