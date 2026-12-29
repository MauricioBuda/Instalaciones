# Cambios de la versión 0.2.2

## Experiencia de uso

- Los mensajes de resultado y error aparecen como notificaciones discretas y se retiran automáticamente a los 2 segundos.
- Las acciones que requieren una decisión (archivar, borrar un adjunto o eliminar un cliente) usan ventanas de confirmación integradas. No desaparecen automáticamente para evitar aceptar o cancelar una acción por accidente.
- Para eliminar definitivamente un cliente, sigue siendo obligatorio escribir `ELIMINAR`.
- Se quitó del inicio la tarjeta grande «Acceso confirmado».
- El monograma `MI` se sustituyó por un icono SVG de cámara de videovigilancia reutilizable. No requiere descargar ni configurar una imagen externa.

## Archivos modificados

- `src/main.js`
- `src/style.css`
- `src/vistas/acceso.js`
- `src/vistas/panel.js`
- `src/vistas/clientes.js`
- `src/componentes/iconos.js` (nuevo)
- `package.json` y `package-lock.json`

## Pruebas

La validación de sintaxis JavaScript y las verificaciones de ausencia de diálogos nativos se ejecutan al preparar esta versión. La compilación con Vite y las pruebas de interacción deben confirmarse en el equipo del usuario.
