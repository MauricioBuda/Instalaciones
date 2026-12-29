# Pruebas del módulo Servicios técnicos — 0.4.0

## Listado global
- Abrir Servicios técnicos desde el inicio y desde la navegación superior.
- Confirmar que aparecen solamente gestiones con `categoriaGestion: "servicio_tecnico"`.
- Buscar por cliente, teléfono, dirección, título, tipo de servicio, diagnóstico y solución.
- Probar filtros de estado: Pendiente, Realizado y Cancelado.
- Probar filtros por tipo de intervención.
- Comprobar que los clientes archivados quedan ocultos inicialmente y aparecen al activar el filtro.

## Alta
- Pulsar «Registrar servicio».
- Elegir un cliente activo.
- Comprobar que la categoría Servicio técnico queda preseleccionada.
- Registrar tipo de intervención, fecha, diagnóstico y solución.
- Guardar y comprobar que el servicio aparece en el listado global y en la ficha del cliente.

## Edición
- Editar un servicio existente desde el listado global.
- Modificar su estado, diagnóstico y solución.
- Guardar y comprobar que vuelve al listado global y conserva los archivos e historial anteriores.
- Cambiar la categoría de una gestión desde la ficha del cliente y comprobar que deja de aparecer en Servicios técnicos si ya no pertenece a esa categoría.

## Migración de estados
- Antes del primer inicio con 0.4.0, comprobar si existen gestiones con `estado: "en_el_aire"`.
- Iniciar sesión y esperar a que termine la actualización inicial.
- Confirmar que esas gestiones pasan a `estado: "pendiente"`.
- Comparar fechas, importes, categoría, observaciones, documentos e historial antes y después: deben permanecer intactos.
- Recargar la aplicación y comprobar que el marcador `configuracion/migraciones.estadoEnElAireConvertidoAPendiente.completada` evita una segunda migración.
- Verificar que formularios, filtros, contadores e insignias solo ofrecen los tres estados definitivos.
