# Pruebas manuales — Equipos por instalación v0.7.0

## Fechas

1. Crear una gestión nueva y confirmar que fecha de contacto, fecha prevista y fecha de servicio muestran la fecha actual de Buenos Aires.
2. Editar una gestión con fechas existentes y confirmar que se conservan.
3. Abrir el formulario de un equipo nuevo y confirmar que fecha de instalación muestra hoy.
4. Abrir los formularios de reemplazo y retiro y confirmar que sus fechas muestran hoy.
5. Modificar cada fecha antes de guardar y comprobar que se persiste la elegida.

## Presentación compacta y búsqueda

6. Abrir una instalación con varios equipos. Confirmar que cada uno aparece en una sola fila cerrada.
7. Expandir una fila y revisar que se muestran los datos, acciones, adjuntos e historial.
8. Buscar por nombre, marca, modelo, serie, IP y ubicación.
9. Filtrar por cada categoría y por los estados activo, reemplazado y retirado.
10. Cambiar el orden a categoría, nombre, ubicación y fecha.
11. Volver a «Orden personalizado», mover un equipo hacia arriba y abajo y recargar la ficha. Confirmar que el orden se conserva.

## Duplicación y carga múltiple

12. Duplicar un equipo activo y confirmar que sus características se precargan, pero serie, IP y MAC aparecen vacías.
13. Crear una tanda con cantidad 8. Confirmar que se crean 8 documentos independientes, con nombres numerados y sin duplicar serie, IP ni MAC.
14. Editar individualmente uno de los ocho y confirmar que los otros siete no cambian.
15. Probar la validación de cantidad: no permitir 0, negativos, decimales ni valores mayores a 100.

## Ficha técnica PDF

16. Abrir «Ficha técnica PDF» y verificar datos del cliente, dirección, gestión y todos los equipos.
17. En el diálogo de impresión, seleccionar «Guardar como PDF» y comprobar el archivo resultante.
18. Comprobar que el logotipo personalizado se muestra desde el `public/` que ya existe en el proyecto.

## Preservación y regresión

19. Confirmar que se mantienen las fotografías, manuales, adjuntos e historiales de equipos existentes.
20. Confirmar que Clientes, Instalaciones, Servicios técnicos y Archivos siguen funcionando.
21. Confirmar que no se creó una vista global ni una pestaña independiente de Equipos.
22. Confirmar que la actualización no reemplaza ni incluye la carpeta `public/`.
