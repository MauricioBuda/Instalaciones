# Pruebas del módulo Instalaciones

## Preparación

- Ingresar con la cuenta de Google autorizada.
- Abrir el módulo Instalaciones desde la navegación superior o desde Inicio.
- Comprobar que la lista global obtiene sus datos desde las gestiones de las fichas de clientes.

## Clasificación

- Crear una gestión y elegir «Instalación» como categoría.
- Comprobar que aparece en el módulo Instalaciones.
- Crear otra gestión como «Servicio técnico», «Presupuesto / consulta» y «Otro»; comprobar que no aparecen como instalaciones.
- Abrir una gestión anterior sin categoría desde el bloque correspondiente, elegir una categoría y guardar.
- Comprobar que aparece en la vista global que corresponda.

## Búsqueda y filtros

- Buscar por nombre del cliente.
- Buscar por título de instalación.
- Buscar por tipo de equipo/servicio y por ubicación.
- Filtrar por los tres estados: Pendiente, Realizado y Cancelado.
- Activar y desactivar «Incluir clientes archivados».

## Navegación y datos

- Abrir la ficha del cliente desde una tarjeta global.
- Editar una instalación desde la vista global y comprobar que se actualiza la misma gestión dentro de la ficha.
- Volver a Inicio y a Clientes mediante la navegación superior.
- Confirmar que la cantidad de documentos de Firestore no se duplica al navegar entre vistas.

## Responsive

- Probar la vista en escritorio, tablet y celular.
- Revisar que indicadores, filtros y tarjetas no generen desplazamiento horizontal.

## Logotipo

- Reemplazar `public/logo-mis-instalaciones.png` por una imagen propia con el mismo nombre.
- Comprobar que se ve en acceso, cabecera y vistas de módulos, sin deformarse ni cambiar el tamaño de su contenedor.
