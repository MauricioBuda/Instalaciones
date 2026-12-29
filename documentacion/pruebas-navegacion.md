# Pruebas de navegación — versión 0.5.1

## Objetivo

Garantizar que la cabecera sea igual en todas las vistas autenticadas y que nunca desaparezcan pestañas al cambiar de sección.

## Pestañas obligatorias

1. Inicio
2. Clientes
3. Instalaciones
4. Servicios técnicos
5. Archivos

El nombre corto del usuario debe ser «Mauri».

## Vistas que deben verificarse

- Inicio
- Listado de clientes
- Ficha individual del cliente
- Instalaciones
- Servicios técnicos
- Archivos

## Protección adicional

Todas las vistas utilizan `src/componentes/cabecera.js`. Además, `src/main.js` observa los cambios del contenido principal. Si detecta una cabecera que no incluye las cinco acciones oficiales, que no muestra «Mauri» o que no utiliza la versión unificada del componente, la reemplaza automáticamente.

## Prueba manual

1. Iniciar sesión con la cuenta autorizada.
2. Entrar en Instalaciones y comprobar las cinco pestañas.
3. Entrar en Servicios técnicos y comprobar las cinco pestañas.
4. Entrar en Archivos y comprobar las cinco pestañas.
5. Entrar en Clientes, abrir una ficha y comprobar las cinco pestañas.
6. Confirmar que el nombre mostrado sea «Mauri» en todas las pantallas.
7. Probar la navegación desde las cinco pestañas y confirmar que el módulo activo se marca correctamente.

Estado: pendiente de validación visual en el equipo del usuario.
