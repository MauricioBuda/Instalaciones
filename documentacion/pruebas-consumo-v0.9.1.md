# Pruebas — Consumo y alertas 0.9.1

1. Abrir Consumo y alertas: los umbrales deben mostrarse como texto, sin inputs editables.
2. Pulsar «Modificar umbrales»: deben aparecer los tres inputs y los botones Guardar/Cancelar.
3. Pulsar Cancelar: se deben restaurar los valores guardados sin escribir en Firestore.
4. Modificar, guardar y volver a abrir: los valores deben persistir.
5. Verificar que las fechas incluyan hora `HH:mm` de 24 horas y sufijo `hs.`, sin `a. m.` ni `p. m.`.
6. Verificar la hora de reinicio diaria: 05:00 en Buenos Aires cuando Los Ángeles está en horario estándar y 04:00 cuando está en horario de verano.
7. Forzar en entorno de prueba una métrica sobre el umbral de advertencia: su tarjeta debe tomar fondo y borde rojos y debe mostrarse la instrucción correspondiente.
8. Forzar nivel crítico: tarjeta con borde más grueso y énfasis visual adicional; comprobar también la preferencia de movimiento reducido.
9. Ingresar con alertas pendientes: debe abrirse la ventana de aviso con título, porcentaje y una acción recomendada.
10. Confirmar que una alerta reconocida no vuelve a bloquear el ingreso mientras mantenga el mismo identificador; si escala de severidad, debe tratarse como nueva alerta.
11. Confirmar que el estado de facturación sin mensaje diga que está a la espera del primer aviso, no que el presupuesto no está conectado.
12. Verificar que el engranaje de configuración se vea proporcionado en escritorio y móvil.
