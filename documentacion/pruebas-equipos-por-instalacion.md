# Pruebas manuales — Equipos dentro de cada instalación (v0.6.0)

Estas verificaciones deben hacerse con una instalación de prueba y sin usar datos reales hasta confirmar los resultados.

1. Abrir un cliente y entrar en una gestión cuya categoría sea «Instalación».
2. Confirmar que la sección «Equipos de esta instalación» aparece dentro de esa gestión y que no existe una pestaña global de Equipos.
3. Registrar una cámara con nombre, marca, modelo, número de serie, resolución, lente, tecnología, dirección IP, ubicación física y fecha de instalación.
4. Volver a cargar la ficha y confirmar que los datos del equipo persisten y permanecen vinculados a esa instalación.
5. Registrar al menos otro tipo de dispositivo (por ejemplo, DVR, NVR, central de alarma o sensor) y comprobar que ambos aparecen dentro de la misma instalación.
6. Editar un equipo activo y confirmar que los cambios se guardan sin alterar los datos de la gestión principal.
7. Adjuntar una fotografía y un PDF/manual al equipo. Comprobar el progreso, el tamaño y los metadatos del archivo.
8. Abrir la fotografía y el PDF desde la ficha del cliente. Confirmar que se utiliza el visor privado y que no se necesita un enlace público.
9. Entrar en el módulo global Archivos y comprobar que los adjuntos de equipos aparecen una sola vez, con el cliente, la gestión y el nombre del equipo asociados.
10. Abrir y eliminar un adjunto desde la biblioteca global. Confirmar que desaparece tanto de la biblioteca como de la documentación del equipo.
11. Registrar un reemplazo. Confirmar que el equipo anterior queda como «Reemplazado», conserva sus datos, archivos e historial, y que el equipo nuevo queda como «Activo».
12. Retirar un equipo. Confirmar que pasa a «Retirado» y conserva los datos y archivos.
13. Abrir la ficha de un cliente archivado. Confirmar que los equipos se pueden consultar pero no modificar.
14. Intentar cambiar a otra categoría una gestión que ya tenga equipos. La aplicación debe impedirlo para que no queden datos técnicos ocultos.
15. Con un cliente descartable, ejecutar la eliminación definitiva y comprobar que desaparecen los equipos, sus historiales, metadatos y objetos de Storage relacionados.
16. Aplicar el ZIP de actualización y confirmar que el logotipo personalizado de `public/logo-mis-instalaciones.png` permanece intacto. El ZIP v0.6.0 no contiene la carpeta `public/`.

## Resultado

Registrar aquí cualquier incidencia antes de confirmar la versión como referencia oficial.
