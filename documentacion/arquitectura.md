# Arquitectura de Mis instalaciones

## Tecnologías

- Vite para el entorno de desarrollo y la compilación.
- JavaScript modular y HTML.
- Firebase Authentication para el acceso con Google.
- Cloud Firestore para clientes, gestiones, observaciones e información de archivos.
- Cloud Storage for Firebase para los archivos originales.

## Organización del código

- `src/configuracion/`: inicialización y configuración de servicios.
- `src/componentes/`: elementos visuales reutilizables, incluida la marca configurable y la cabecera de navegación compartida.
- `src/servicios/`: operaciones de autenticación, persistencia y preparación de vistas globales.
- `src/vistas/`: generación de las pantallas.
- `src/main.js`: navegación, eventos y coordinación de la aplicación.
- `src/style.css`: estilos globales y adaptables.
- `documentacion/`: arquitectura, datos, seguridad y configuración técnica.
- `versiones/`: historial de versiones candidatas y confirmadas.

## Criterios

- Los identificadores, clases CSS, variables y funciones propios se escriben en español y con nombres descriptivos.
- La interfaz debe ser responsive y utilizar contraste suficiente.
- Los estados se identifican con texto y no solamente mediante color.
- Los clientes pueden tener varias gestiones independientes. Cada gestión tiene una `categoriaGestion` estructurada para que los módulos globales puedan filtrar sin duplicar datos.
- El módulo Instalaciones reutiliza las gestiones guardadas en las fichas de clientes. No crea una segunda colección ni copia documentos.
- Servicios técnicos aplica el mismo criterio y filtra las gestiones con categoría `servicio_tecnico`.
- Archivos consulta los metadatos de las subcolecciones `archivos` de cada gestión. Los objetos físicos siguen en Cloud Storage y no se duplican.
- Las gestiones antiguas sin categoría se muestran en una lista de clasificación pendiente; no se deduce su categoría automáticamente.
- La imagen de marca se sirve desde `public/logo-mis-instalaciones.png`; el CSS controla el tamaño del contenedor y la imagen usa `object-fit: contain`. La carpeta `public/` es administrada por el usuario y se excluye de todos los ZIP de actualización para preservar su logotipo personalizado. No modificarla ni incluir imágenes genéricas en las versiones nuevas.
- Los archivos se almacenan en Cloud Storage; Firestore guarda sus metadatos y rutas, no el contenido binario.
- Los adjuntos se descargan mediante `getBlob()` para que Firebase Security Rules autorice cada lectura. No se guardan URLs de descarga con token en Firestore. El visor se muestra dentro de la aplicación y necesita CORS restringido a los orígenes del proyecto.
- Las acciones que crean o actualizan un registro junto con su historial utilizan lotes de escritura de Firestore cuando corresponde.
- Archivar un cliente es reversible y conserva gestiones, observaciones y archivos. La eliminación definitiva solicita doble confirmación y elimina los adjuntos de Storage y las subcolecciones conocidas de Firestore.

## Accesibilidad de estados

Los estados incluyen una palabra y un símbolo; el color es un refuerzo y no el único indicador. Se comprobaron las relaciones de contraste entre texto y fondo de las insignias:

- Realizado: 8,04:1.
- Pendiente: 7,22:1, con fondo gris claro.
- Cancelado: 7,58:1.

Los tres estados superan el mínimo de 4,5:1 utilizado para texto normal en WCAG AA.


## Organización de la navegación

Las secciones principales son vistas globales, no copias de datos:

- **Clientes**: ficha y relación completa de cada persona o empresa.
- **Instalaciones**: vista transversal de las instalaciones de todos los clientes.
- **Servicios técnicos**: vista transversal de visitas, reclamos y mantenimientos.
- **Archivos**: biblioteca transversal de documentos y adjuntos, con búsqueda por nombre, descripción, cliente y gestión; filtros por tipo y opción de incluir clientes archivados.
- **Inventario**: artículos generales de stock con nombre, marca, cantidad, observaciones y fotografías privadas. No representa los equipos ya instalados en clientes.

Cada registro se almacena una sola vez y conserva su referencia al cliente y a la gestión correspondiente. Desde la ficha del cliente se consulta su información contextual; desde los módulos globales se filtran y administran los registros de todos los clientes. La cabecera es un componente compartido para evitar diferencias de navegación entre pantallas y muestra el nombre corto «Mauri» en el área de usuario. El inicio no es una pestaña: se abre al pulsar la marca del proyecto. Las cinco pestañas de módulos son Clientes, Instalaciones, Servicios técnicos, Archivos e Inventario. Consumo y alertas se abre desde el botón de configuración situado junto al cierre de sesión; no es una pestaña de navegación. Un observador central comprueba después de cada renderizado que estén presentes las cinco pestañas y los controles compartidos; si detecta una cabecera antigua o incompleta, la reemplaza por el componente compartido.


## Inventario técnico dentro de las instalaciones

Los equipos se almacenan como subcolección de cada gestión clasificada como instalación. No se agrega una ruta global ni una pestaña de Equipos. La ficha del cliente carga los equipos, la documentación y el historial cuando abre sus gestiones de instalación. Los módulos globales de Instalaciones y Archivos consultan los datos originales y no mantienen copias.


## Inventario general (v0.8.0)

Inventario es un módulo separado de los equipos instalados en clientes. Guarda artículos de stock en `inventario/{articuloId}` y sus fotografías en `inventario/{articuloId}/fotos/{fotoId}`. La ficha del artículo muestra únicamente nombre, marca, cantidad y observaciones; no presenta campos opcionales vacíos o escritos como un guion. Las fotos se guardan en Cloud Storage y se abren con el visor privado de la aplicación.

Los movimientos de stock inicial, entrada, salida y ajuste se guardan en `inventario/{articuloId}/movimientos/{movimientoId}`. Las entradas y salidas se ejecutan mediante transacciones de Firestore para conservar la consistencia y evitar cantidades negativas. La edición directa de la cantidad también registra un ajuste. Al eliminar un artículo se eliminan sus fotografías, metadatos y movimientos relacionados.

La carpeta `public/` se mantiene administrada por el usuario y se excluye de los ZIP de actualización.


## Herramientas (v1.0.0)

La pestaña Herramientas agrupa tres utilidades independientes:

- **Manuales**: biblioteca privada con nombre, archivo y fecha de subida. Los archivos se guardan en `manuales/{uid}/{manualId}/{nombreArchivo}` y los metadatos en Firestore.
- **Chequeo de puertos**: acceso externo a `https://ping.eu/port-chk/` en una pestaña nueva.
- **Calculadora de almacenamiento CCTV**: estimación de rango para cámaras IP o analógicas, grabación continua o por movimiento, compresión, FPS, complejidad de escena, bitrate opcional y días de retención. Nunca presenta una cifra exacta cuando faltan datos específicos.

Las alertas de consumo se muestran localmente al abrir la aplicación durante 10 segundos, con una X para cerrarlas. No se utilizan notificaciones push.
