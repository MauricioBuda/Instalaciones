# Pruebas del módulo Inventario — v0.8.0 candidata

## Antes de probar

- Publicar las reglas de Cloud Storage de `documentacion/reglas-firebase.md`.
- Iniciar sesión con la cuenta autorizada.
- Mantener intacto `.env.local` y la carpeta `public/`.

## Artículos

1. Crear un artículo con nombre, marca, cantidad y observaciones.
2. Crear otro artículo dejando marca y observaciones vacías; comprobar que esos campos no aparecen en su ficha.
3. Editar el segundo artículo y completar los campos; comprobar que ahora aparecen.
4. Probar que un guion (`-`, `–` o `—`) en marca/observaciones no se muestre en la tarjeta.
5. Buscar por nombre, marca y observaciones.
6. Editar cantidad y comprobar que el resumen se actualice.
7. Eliminar un artículo de prueba con sus fotos; comprobar que se elimina el documento y los objetos asociados.

## Fotografías

1. Adjuntar una fotografía JPG o PNG.
2. Adjuntar varias fotografías juntas.
3. Comprobar el porcentaje de carga.
4. Abrir una fotografía en el visor privado.
5. Eliminar una fotografía y comprobar que desaparece del artículo y de Storage.
6. Intentar subir un PDF o un archivo mayor de 20 MiB; debe rechazarse.
7. Cerrar sesión e intentar abrir el objeto desde otra sesión; debe denegarse por reglas.

## Equipos dentro de instalaciones

1. Abrir un equipo existente con campos opcionales en blanco.
2. Guardar un guion en un campo opcional.
3. Comprobar que el campo no aparece en la fila desplegada ni en el detalle.
4. Editar el equipo y completar el campo; comprobar que aparece.
5. Verificar que los datos, fotos, historial y reemplazos existentes se conservan.

## Navegación y responsive

1. Verificar que las seis pestañas se mantienen en todas las vistas.
2. Confirmar que Inventario queda marcado como sección activa.
3. Revisar cabecera, formularios, filas y fotos en celular.


## Movimientos de stock

1. Crear un artículo con cantidad inicial mayor que cero; comprobar que se registra el movimiento «Stock inicial».
2. Registrar una entrada; comprobar que aumenta la cantidad y aparece en el historial.
3. Registrar una salida válida; comprobar que disminuye la cantidad y aparece en el historial.
4. Intentar una salida superior al stock disponible; debe rechazarse y conservarse la cantidad anterior.
5. Editar la cantidad desde el formulario del artículo; debe registrar un ajuste en el historial.
6. Comprobar que cada movimiento conserva cantidad anterior, cantidad nueva, fecha y observaciones.
7. Eliminar un artículo de prueba; comprobar que se eliminan también sus fotografías y movimientos relacionados.
