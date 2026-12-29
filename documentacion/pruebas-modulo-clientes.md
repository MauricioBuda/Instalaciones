# Pruebas del módulo Clientes

## Comprobaciones realizadas durante la preparación de la versión candidata

- Sintaxis de todos los archivos JavaScript: tres pasadas independientes sin errores.
- Renderizado de lista y ficha de cliente con datos de prueba.
- Filtro por estado sin resultados.
- Generación de los cuatro formularios: cliente, gestión, observación y archivo.
- Escape de contenido de usuario para evitar que texto ingresado se interprete como HTML.
- Validación de cada tipo MIME permitido.
- Rechazo de formatos no permitidos, archivos vacíos y archivos superiores a 100 MiB.
- Formateo de fechas de campos `type=date` como fechas locales para evitar corrimientos de día por zona horaria.
- Contraste de las cuatro insignias de estado.

Estas comprobaciones no sustituyen la compilación ni las pruebas integradas contra el proyecto real de Firebase. La compilación y las operaciones reales de Firestore/Storage deben verificarse en el entorno local del usuario.

## Pruebas manuales pendientes en el proyecto Firebase

1. Ejecutar `npm run build`.
2. Iniciar sesión con la cuenta autorizada.
3. Crear un cliente y comprobar que aparece en la lista.
4. Editar teléfono, correo, dirección y observaciones generales.
5. Crear una gestión en cada uno de los cuatro estados.
6. Comprobar que los filtros muestran clientes que contienen gestiones en el estado seleccionado.
7. Agregar una observación general y otra a una gestión.
8. Subir una imagen y un PDF; verificar el progreso y la aparición de los metadatos.
9. Abrir una imagen, un PDF y un video dentro del visor; comprobar la descarga privada con las reglas y CORS configurados.
10. Archivar un cliente, comprobar que desaparece de la vista activa, localizarlo en Archivados y restaurarlo.
11. Eliminar un adjunto de prueba y verificar que desaparezca tanto de Storage como de Firestore.
12. Eliminar definitivamente un cliente de prueba y comprobar que se borran sus gestiones, historiales, metadatos y objetos relacionados de Storage.
13. Comprobar que cada tarjeta de gestión utiliza el acento visual del estado (verde, amarillo, rojo o gris).
14. Comprobar la visualización en escritorio y celular.


## Validaciones adicionales de la versión candidata 0.2.1

- `node --check` sobre los siete archivos JavaScript del proyecto: correcto.
- Análisis sintáctico de `src/style.css`: 209 reglas analizadas, sin errores.
- Validación del JSON CORS y comprobación de que incluye el origen de desarrollo local: correcta.
- Pruebas aisladas de renderizado: clases de los cuatro estados, botón de eliminación, visor de imagen/PDF/video y presentación de errores: correctas.
- Prueba aislada del servicio de eliminación: comprobó el borrado del objeto Storage, historiales, metadatos de adjuntos, gestión y documento raíz de cliente.
- **Pendiente en el entorno del usuario:** `npm run build` y pruebas integradas con el proyecto Firebase real. En el entorno utilizado para preparar esta candidata, la instalación npm no terminó dentro del tiempo disponible y la versión de Node disponible (22.16.0) está por debajo del requisito de motor indicado por algunos paquetes internos de Firebase del archivo de bloqueo (Node >=24.12.0). No se declara la compilación como aprobada.
