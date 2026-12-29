# Pruebas — Herramientas v1.0.0

## Preparación

- [ ] Conservar `.env.local`, `node_modules/` y `public/` existentes.
- [ ] Publicar las reglas completas de Cloud Storage de `documentacion/reglas-storage-v1.0.0.md`.
- [ ] Confirmar que el usuario autenticado es la cuenta autorizada.

## Navegación

- [ ] La pestaña Herramientas aparece junto al resto de los módulos.
- [ ] El logotipo vuelve al panel principal.
- [ ] La cabecera conserva todas las pestañas dentro de Manuales y Calculadora.

## Manuales

- [ ] Abrir Herramientas → Manuales.
- [ ] Agregar un manual con nombre y PDF.
- [ ] Confirmar que se muestra nombre y fecha/hora de subida, sin campos adicionales.
- [ ] Abrir el PDF mediante el visor privado.
- [ ] Agregar una imagen y comprobar la vista previa.
- [ ] Agregar un formato no previsualizable y comprobar que ofrece descarga privada.
- [ ] Buscar manuales por nombre.
- [ ] Eliminar un manual y comprobar que desaparecen su documento de Firestore y objeto de Storage.
- [ ] Probar un archivo que exceda 100 MiB: la aplicación debe rechazarlo.

## Chequeo de puertos

- [ ] Pulsar el acceso y comprobar que `https://ping.eu/port-chk/` abre en una pestaña nueva.

## Calculadora

- [ ] Probar IP con NVR, múltiples cámaras y grabación continua.
- [ ] Probar IP sin grabadora: debe devolver capacidad por cámara y sugerir una microSD por cámara.
- [ ] Probar analógico: debe estimar un disco total para DVR/XVR.
- [ ] Cambiar de IP a analógico: el selector de grabadora IP debe ocultarse.
- [ ] Cambiar a grabación por movimiento: debe aparecer el porcentaje de actividad.
- [ ] Dejar bitrate vacío: el resultado debe ser un rango aproximado, no una cifra exacta.
- [ ] Ingresar bitrate: el resultado debe seguir siendo un rango, con incertidumbre menor.
- [ ] Validar valores inválidos, decimales en campos enteros y valores fuera de rango.
- [ ] Comprobar la capacidad comercial sugerida y el margen.

## Avisos locales de consumo

- [ ] Con una alerta activa y no reconocida, iniciar una nueva sesión: debe aparecer el aviso local.
- [ ] Confirmar que se cierra solo después de 10 segundos.
- [ ] Confirmar que la X lo cierra antes.
- [ ] Confirmar que el aviso permite ir al panel Consumo y alertas.
- [ ] Confirmar que no solicita permisos push ni muestra avisos push.
- [ ] Confirmar que el mismo identificador no vuelve a mostrarse repetidamente durante la misma sesión.

## Calculadora — corrección v1.0.1

- [ ] Al abrir la calculadora con IP seleccionado, «Con grabadora / Con memoria SD» aparece de inmediato, antes de calcular.
- [ ] Al seleccionar «Con memoria SD» con más de una cámara, aparece una confirmación explicando que la cantidad cambiará a 1.
- [ ] Al aceptar, la cantidad cambia a 1 y se conservan los demás parámetros completados.
- [ ] Al cancelar, se restaura «Con grabadora» y se conserva la cantidad original.
- [ ] Con memoria SD, el campo de cantidad tiene máximo 1 y no permite calcular con una cantidad superior.
- [ ] Si se cambia a analógica y luego se vuelve a IP con memoria SD seleccionada, la combinación vuelve a validarse.

## Compilación

- [ ] Ejecutar `npm run build` con Node.js 24.12.0 o superior.
