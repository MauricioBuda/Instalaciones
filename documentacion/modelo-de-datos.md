# Modelo de datos de Mis instalaciones

## Colección `clientes`

Cada documento representa una persona o empresa.

Campos principales:

- `nombre`: nombre y apellido o razón social.
- `telefono`: teléfono de contacto.
- `correo`: correo electrónico.
- `direccion`: domicilio.
- `localidad`: localidad o barrio.
- `provincia`: provincia.
- `observacionesGenerales`: información general del cliente.
- `archivado`: indica si la ficha está archivada.
- `creadoEn`, `actualizadoEn`: marcas de tiempo de Firestore.
- `creadoPor`: correo del usuario que creó la ficha.

## Subcolección `clientes/{clienteId}/gestiones`

Cada documento representa un presupuesto, consulta, instalación o trabajo independiente.

Campos principales:

- `titulo`: nombre breve de la gestión.
- `categoriaGestion`: categoría funcional obligatoria: `instalacion`, `servicio_tecnico`, `presupuesto` u `otro`. Permite construir las vistas globales sin duplicar la gestión.
- `tipoServicio`: tipo de equipo o servicio, por ejemplo CCTV, alarma o mantenimiento.
- `estado`: `realizado`, `pendiente` o `cancelado`.
- `descripcion`: alcance, equipos ofrecidos y condiciones.
- `presupuestoMonto`: importe numérico o `null`.
- `moneda`: actualmente `ARS`.
- `fechaContacto`: fecha de contacto o envío del presupuesto, en formato `AAAA-MM-DD`.
- `fechaProgramada`: fecha prevista del trabajo, en formato `AAAA-MM-DD`.
- `creadoEn`, `actualizadoEn`: marcas de tiempo de Firestore.
- `creadoPor`: correo del usuario que creó la gestión.

## Historial

- `clientes/{clienteId}/historial`: cambios y observaciones generales de la ficha.
- `clientes/{clienteId}/gestiones/{gestionId}/historial`: observaciones y actividad de una gestión concreta.

Cada evento guarda `tipo`, `mensaje`, `creadoEn` y `creadoPor`.

## Archivos

Los metadatos se guardan en:

`clientes/{clienteId}/gestiones/{gestionId}/archivos/{archivoId}`

Campos:

- `nombreOriginal`
- `tipoContenido`
- `tamanoBytes`
- `descripcion`
- `rutaAlmacenamiento`
- `creadoEn`
- `creadoPor`

El archivo original se guarda en Cloud Storage en una ruta equivalente:

`clientes/{clienteId}/gestiones/{gestionId}/archivos/{nombreUnico}`

No se guarda una URL de descarga con token en Firestore.

## Decisión sobre eliminación

En esta etapa, la ficha del cliente se archiva en lugar de eliminarse de forma irreversible. Esto evita perder accidentalmente gestiones y archivos que pueden ser necesarios para consultar presupuestos anteriores.


## Archivo y eliminación definitiva

- Archivar un cliente (`archivado: true`) es reversible y conserva toda la información.
- Eliminar definitivamente borra los documentos conocidos de `gestiones`, los historiales de cliente y de cada gestión, los metadatos de archivos, los objetos de Cloud Storage y finalmente el documento raíz. La interfaz exige confirmación y escribir `ELIMINAR`.


## Registros anteriores sin categoría

Las gestiones creadas antes de incorporar `categoriaGestion` conservan sus datos sin modificaciones. En el módulo Instalaciones aparecen en el bloque «Gestiones anteriores sin categoría». Desde allí se puede abrir su ficha y elegir explícitamente la categoría. No se infiere su categoría a partir del título ni del texto libre para evitar clasificaciones incorrectas.


## Servicios técnicos

Los servicios técnicos se almacenan como gestiones del cliente con `categoriaGestion: "servicio_tecnico"`. No se duplica el registro en otra colección global.

Campos específicos opcionales:
- `tipoIntervencion`: `reclamo`, `mantenimiento_preventivo`, `mantenimiento_correctivo`, `reparacion`, `configuracion`, `revision` u `otro`.
- `fechaServicio`: fecha de visita o intervención, en formato `AAAA-MM-DD`.
- `diagnostico`: problema o falla detectada.
- `solucion`: tareas realizadas, pruebas y recomendaciones.

El módulo global consulta esas mismas gestiones desde las fichas de clientes. Las observaciones, archivos e historial continúan almacenados en sus subcolecciones actuales.

## Migración de estados

En el primer inicio de sesión con esta versión se buscan gestiones cuyo estado almacenado sea `en_el_aire` o `En el aire` y se actualiza únicamente el campo `estado` a `pendiente`. No se modifican `actualizadoEn`, fechas, importes, categorías, observaciones, historial ni archivos.

La finalización se registra en `configuracion/migraciones`, con un marcador para evitar volver a recorrer los datos en cada inicio. Si la migración falla antes del marcador, el siguiente inicio vuelve a intentar solamente con los registros que todavía conservan el estado anterior.


## Biblioteca global de archivos (v0.5.0)

El módulo Archivos consulta los documentos de metadatos ya existentes en las rutas `clientes/{clienteId}/gestiones/{gestionId}/archivos/{archivoId}` mediante una consulta de grupo de colección (`collectionGroup`) a `archivos`. No crea una colección global ni copia los adjuntos. La consulta evita recorrer una por una las subcolecciones vacías de cada gestión.

Cada resultado agrega en memoria el contexto de la ficha y de la gestión: `clienteId`, `clienteNombre`, teléfono, correo, dirección, `clienteArchivado`, `gestionId`, `gestionTitulo`, `categoriaGestion` y `estadoGestion`. Estos campos de contexto no se escriben en Firestore.

La biblioteca permite buscar por nombre, descripción, cliente, teléfono, correo, dirección y título de gestión; filtrar por imágenes, videos, PDF u otros documentos; incluir opcionalmente adjuntos de clientes archivados; abrir archivos mediante el visor privado existente; editar la gestión de origen y eliminar el adjunto desde su ruta original.


## Equipos de una instalación (v0.6.0)

Los equipos se registran únicamente dentro de una gestión cuya `categoriaGestion` sea `instalacion`. No existe una colección global ni una pestaña independiente de Equipos.

Ruta principal:

`clientes/{clienteId}/gestiones/{gestionId}/equipos/{equipoId}`

Cada documento representa un dispositivo físico instalado e incluye:

- `tipoEquipo`: `camara`, `grabador_dvr`, `grabador_nvr`, `central_alarma`, `sensor`, `router`, `switch`, `fuente_alimentacion`, `disco_rigido`, `videoportero` u `otro`.
- `nombre`: identificación descriptiva dentro de la instalación, por ejemplo «Cámara entrada principal».
- `marca`, `modelo`, `numeroSerie`.
- `resolucion`, `lente`, `tecnologia`, `canales`, `capacidadDisco`.
- `direccionIp`, `direccionMac`, `ubicacionFisica`.
- `fechaInstalacion`, `caracteristicasTecnicas`, `observaciones`.
- `estadoEquipo`: `activo`, `reemplazado` o `retirado`.
- En reemplazos, `reemplazaA`, `reemplazadoPor`, `nombreEquipoAnterior`, `reemplazadoPorNombre`, `fechaReemplazo` y `motivoReemplazo` permiten consultar ambos lados de la relación.
- En retiros, `fechaRetiro` y `motivoRetiro` explican el movimiento.
- `creadoEn`, `actualizadoEn`, `creadoPor`.

### Documentación y fotografías de cada equipo

Los metadatos se guardan en:

`clientes/{clienteId}/gestiones/{gestionId}/equipos/{equipoId}/archivos/{archivoId}`

Se guardan `nombreOriginal`, `tipoContenido`, `tamanoBytes`, `descripcion`, `equipoId`, `equipoNombre`, `rutaAlmacenamiento`, `creadoEn` y `creadoPor`.

Para mantener la compatibilidad con las reglas de Storage que ya están publicadas, el objeto físico se almacena bajo la ruta privada existente:

`clientes/{clienteId}/gestiones/{gestionId}/archivos/equipo_{equipoId}_{identificadorUnico}_{nombreSeguro}`

La regla vigente de Storage para `/clientes/{clienteId}/gestiones/{gestionId}/archivos/{archivoId}` continúa protegiendo estos objetos; no se necesita una regla pública ni ampliar el acceso.

### Historial y reemplazos

El historial de cada equipo se guarda en:

`clientes/{clienteId}/gestiones/{gestionId}/equipos/{equipoId}/historial/{eventoId}`

Registrar un reemplazo no sobrescribe ni elimina el equipo anterior:

- El documento anterior pasa a `estadoEquipo: "reemplazado"` y conserva datos, adjuntos e historial.
- Se crea un nuevo documento para el equipo entrante con `estadoEquipo: "activo"` y `reemplazaA` apuntando al documento anterior.
- Ambos reciben eventos de historial con fecha y motivo del reemplazo.

Retirar un equipo sin reemplazo cambia su estado a `retirado` y guarda fecha y motivo. Sus datos y archivos se conservan.

Al eliminar definitivamente un cliente, también se eliminan los documentos de equipos, sus historiales, metadatos de adjuntos y objetos de Storage relacionados. La limpieza valida las rutas antes de borrar.

La vista global Archivos incluye los adjuntos de equipos sin duplicar sus documentos.


## Inventario general (v0.8.0)

Los artículos se guardan en la colección raíz `inventario`. Este módulo no duplica equipos instalados en clientes; representa materiales o herramientas disponibles en el stock general.

Ruta del artículo:

`inventario/{articuloId}`

Campos visibles y editables del artículo:

- `nombre`: identificación del artículo (obligatorio).
- `marca`: marca, opcional.
- `cantidad`: cantidad disponible, numérica y mayor o igual que cero.
- `observaciones`: nota libre, opcional.

El documento también conserva marcas internas `creadoEn`, `actualizadoEn`, `creadoPor` y `actualizadoPor`. Los campos opcionales vacíos o compuestos únicamente por un guion se normalizan como cadenas vacías, y la interfaz no los muestra.

### Fotografías de cada artículo

Los metadatos se guardan en la subcolección:

`inventario/{articuloId}/fotos/{fotoId}`

Cada fotografía conserva `nombreOriginal`, `tipoContenido`, `tamanoBytes`, `descripcion`, `rutaAlmacenamiento`, `creadoEn` y `creadoPor`.

El objeto original se guarda en Cloud Storage en:

`inventario/{articuloId}/fotos/{fotoId}_{nombreSeguro}`

Las fotos son privadas y se recuperan usando la sesión autenticada y las reglas de Storage. Se aceptan JPEG, PNG, WEBP y GIF, hasta 20 MiB por archivo. La vista Archivos global, que corresponde a adjuntos asociados a clientes y gestiones, no duplica estas fotografías; se administran desde la ficha del artículo.

Al eliminar un artículo, la aplicación elimina primero sus fotografías del bucket y después elimina los metadatos de la subcolección y el documento del artículo.


### Subcolección `movimientos`

Ruta: `inventario/{articuloId}/movimientos/{movimientoId}`.

Cada movimiento registra `tipo` (`stock_inicial`, `entrada`, `salida` o `ajuste`), `cantidad`, `cantidadAnterior`, `cantidadNueva`, `observaciones`, `creadoEn` y `creadoPor`. Las entradas y salidas se aplican mediante una transacción de Firestore para evitar cantidades negativas y conservar la consistencia del stock.
