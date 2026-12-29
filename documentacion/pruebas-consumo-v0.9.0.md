# Pruebas de Consumo y alertas (v0.9.0)

## Navegación

- [ ] No existe una pestaña «Inicio» en la cabecera.
- [ ] Al pulsar el logotipo se vuelve al panel principal.
- [ ] La rueda de configuración aparece junto a «Cerrar sesión».
- [ ] Consumo y alertas no aparece como pestaña de navegación.
- [ ] El botón de configuración queda visualmente activo al abrir la sección.
- [ ] La navegación conserva Clientes, Instalaciones, Servicios técnicos, Archivos e Inventario.
- [ ] La sección Herramientas no se agrega todavía.

## Vista de consumo

- [ ] Si las funciones todavía no fueron desplegadas, se muestra un mensaje explicativo y no se inventan métricas.
- [ ] Los datos de Firestore muestran lecturas, escrituras, eliminaciones y almacenamiento con sus unidades y referencias.
- [ ] Cloud Storage muestra almacenamiento, objetos, promedio mensual estimado, bytes enviados y solicitudes, diferenciando los datos informativos de las cuotas facturables.
- [ ] Si Storage está vacío y no hay puntos de métrica, aparece «Sin datos» y no un cero inventado.
- [ ] Si no llegó una notificación de presupuesto, aparece «Presupuesto todavía no conectado».
- [ ] El importe utiliza la moneda informada por Cloud Billing.
- [ ] Cada consulta muestra fecha y hora de actualización.
- [ ] La pantalla informa los retrasos posibles de las métricas.

## Umbrales y alertas

- [ ] Los umbrales iniciales son 70 %, 85 % y 95 %.
- [ ] Los umbrales aceptan solamente valores de 1 a 100, ordenados estrictamente de menor a mayor.
- [ ] Se guardan y recuperan desde Firestore.
- [ ] Una alerta pendiente provoca el punto de aviso en la rueda de configuración.
- [ ] Una alerta pendiente muestra el modal persistente cuando la aplicación está abierta.
- [ ] Escape no cierra el modal.
- [ ] El clic fuera del modal no lo cierra.
- [ ] El botón del modal abre la sección Consumo y alertas.
- [ ] Desde la sección se pueden marcar las alertas como revisadas.
- [ ] Si una métrica cambia a un nivel de severidad superior, se genera una alerta de ese nuevo nivel.
- [ ] Al volver a una pestaña que estuvo en segundo plano, se actualizan las métricas.
- [ ] Cerrar sesión detiene el temporizador y la observación de facturación.

## Backend y facturación (requiere configuración en Google Cloud)

- [ ] `obtenerConsumoFirebase` rechaza llamadas de cuentas distintas del Gmail autorizado.
- [ ] La función obtiene las métricas con la cuenta de servicio dedicada.
- [ ] La cuenta de servicio dispone de Monitoring Viewer, Datastore User y Logs Writer.
- [ ] `registrarNotificacionFacturacionFirebase` procesa el mensaje JSON de Cloud Billing.
- [ ] El documento de facturación se actualiza en `sistema/consumoFirebaseFacturacion`.
- [ ] Un evento más antiguo no reemplaza un estado más reciente.
- [ ] Los umbrales de previsión configurados en Cloud Billing coinciden con los de la aplicación.
- [ ] Las notificaciones por correo de Cloud Billing permanecen habilitadas.

## Consideraciones de prueba

No generar gastos ni cargar archivos innecesariamente para forzar una alerta. Las pruebas de umbrales se pueden realizar aislando las funciones de cálculo; la verificación real de la integración necesita métricas de Cloud Monitoring y mensajes auténticos de Cloud Billing.


## Pruebas adicionales de eficiencia y seguridad

- [ ] La consulta periódica no se ejecuta mientras la pestaña está oculta.
- [ ] Al volver a mostrar la pestaña se realiza una actualización inmediata.
- [ ] La función invocable y el receptor de Pub/Sub utilizan la cuenta de servicio dedicada.
- [ ] El panel utiliza un único presupuesto vinculado al tema Pub/Sub; no se deben conectar varios presupuestos al mismo documento sin ampliar el modelo.
- [ ] Los eventos de facturación repetidos no degradan el documento y los eventos antiguos no reemplazan a uno más reciente.
- [ ] Los días de cambio horario de Los Ángeles se computan desde su medianoche local correcta para los contadores diarios de Firestore.
