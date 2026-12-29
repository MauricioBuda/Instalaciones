# Pruebas del módulo Archivos

## Navegación compartida

- [ ] Inicio muestra Inicio, Clientes, Instalaciones, Servicios técnicos y Archivos.
- [ ] Clientes muestra las cinco pestañas y mantiene activa Clientes.
- [ ] La ficha de un cliente muestra las cinco pestañas y mantiene activa Clientes.
- [ ] Instalaciones muestra las cinco pestañas y mantiene activa Instalaciones.
- [ ] Servicios técnicos muestra las cinco pestañas y mantiene activa Servicios técnicos.
- [ ] Archivos muestra las cinco pestañas y mantiene activa Archivos.
- [ ] En todas las vistas autenticadas, el nombre visible es «Mauri» y debajo aparece el correo.
- [ ] En celular, las pestañas pueden desplazarse horizontalmente sin desaparecer.

## Biblioteca de archivos

- [ ] Los adjuntos ya existentes aparecen una sola vez en la biblioteca.
- [ ] Los nombres y descripciones se muestran correctamente.
- [ ] Se muestra el cliente y la gestión a los que pertenece cada archivo.
- [ ] La búsqueda encuentra archivos por nombre, descripción, cliente, teléfono, dirección y gestión.
- [ ] Los filtros de imágenes, videos, PDF y otros documentos funcionan.
- [ ] Por defecto no aparecen adjuntos de clientes archivados.
- [ ] Al activar «Incluir archivos de clientes archivados», aparecen sus adjuntos.
- [ ] «Abrir archivo» muestra imágenes y PDF en el visor privado, y permite descargar formatos no previsualizables.
- [ ] «Ver gestión» abre el registro original; al guardarlo, regresa a la biblioteca actualizada.
- [ ] «Eliminar» pide confirmación y elimina el objeto de Storage y su documento de metadatos en Firestore.

## Datos y seguridad

- [ ] No se crean documentos duplicados ni una colección global de archivos.
- [ ] La eliminación se refleja también en la ficha original de cliente.
- [ ] Un usuario no autorizado no puede consultar ni descargar los archivos.
- [ ] La aplicación mantiene el acceso privado mediante las reglas de Storage y el visor con `getBlob()`.

## Consulta y rendimiento

- [ ] La biblioteca consulta los metadatos existentes mediante una consulta de grupo de colección (`collectionGroup`) a `archivos`.
- [ ] La consulta global no crea ni modifica metadatos y no duplica objetos en Storage.
- [ ] La interfaz se mantiene usable con una colección que contenga muchos adjuntos.
