# Plan y Registro de Pruebas de Funcionamiento — Jardín Zent

Documento base para diseñar, ejecutar y documentar las pruebas exigidas en el caso **Integración de Competencias II — Etapa III**.

---

## 1. Entorno de pruebas

- **Aplicación web:** Nuxt + Vue + TypeScript (`web/`), probada en escritorio y vista móvil (`375px`).
- **Base de datos:** Firebase Firestore (o almacenamiento local / simulador durante fases previas a la integración final).
- **Hardware / Firmware:** Completar al recibir el kit (`placa`, `sensor`, `versión Arduino IDE`).

---

## 2. Matriz de casos de prueba

| ID | RF asociado | Escenario de prueba | Pasos principales | Resultado esperado | Estado | Evidencia (archivo/captura) |
|---|---|---|---|---|---|---|
| **CP-01** | RF1 | Crear y guardar horario de riego | Ir a `Calendario de Riego`, ingresar etiqueta, seleccionar días y hora, presionar **Guardar**. | El horario aparece en la lista y se guarda en almacenamiento/BD. | Pendiente | `evidencias/cp01.png` |
| **CP-02** | RF1 | Editar, desactivar, eliminar y recargar | Editar un horario, desactivar otro, eliminar un tercero y recargar el navegador. | Los cambios persisten tras recargar; los desactivados no disparan avisos. | Pendiente | `evidencias/cp02.png` |
| **CP-03** | RF2 | Disparo de notificación a la hora programada | Programar un horario para el minuto siguiente y permanecer en la aplicación web. | Aparece recordatorio visible (y notificación del navegador si está autorizada) a la hora exacta. | Pendiente | `evidencias/cp03.png` |
| **CP-04** | RF2 | Horario desactivado no notifica | Desactivar un horario próximo a cumplirse y esperar la hora programada. | No se genera notificación ni alerta de riego. | Pendiente | `evidencias/cp04.png` |
| **CP-05** | RF3 | Emparejamiento y verificación exitosa en `Conectar Sensores` | Abrir `Conectar Sensores`, seleccionar modo Wi-Fi/BT (o simulado), ejecutar verificación de conexión. | El sistema valida la conexión y marca estado `Conectado / En línea` con última hora de latido. | Pendiente | `evidencias/cp05.png` |
| **CP-06** | RF3 | Fallo de conexión y guía de solución | Simular o provocar desconexión del sensor y ejecutar verificación. | El sistema informa el fallo y muestra instrucciones claras paso a paso para solucionarlo. | Pendiente | `evidencias/cp06.png` |
| **CP-07** | RF4, RF7/RF8 | Visualización de `Datos en Tiempo Real` | Enviar una lectura válida (humedad ~80 %, temp 21 °C) y abrir `Datos en Tiempo Real`. | Se muestran humedad (`%`), temperatura (`°C`), hora exacta y estado **Óptimo**. | Pendiente | `evidencias/cp07.png` |
| **CP-08** | RF4 (excepción) | Alerta por lectura fuera de rango | Enviar lectura con humedad < 75 % o > 85 %, o temperatura < 18 °C o > 24 °C. | El panel cambia a estado de alerta/crítico y genera notificación visible al usuario. | Pendiente | `evidencias/cp08.png` |
| **CP-09** | RF5/RF6 | Cambio de frecuencia de registro histórico | En `Historial`, cambiar frecuencia (ej. 15 min / 30 min / 1 hora) y guardar. | El sistema guarda la nueva frecuencia y registra nuevas mediciones respetando el intervalo. | Pendiente | `evidencias/cp09.png` |
| **CP-10** | RF5/RF6 | Consulta y gráfica del historial | Abrir `Historial` con registros almacenados y filtrar por rango o cantidad. | La gráfica y la tabla reflejan fielmente humedad, temperatura y fecha/hora guardadas. | Pendiente | `evidencias/cp10.png` |
| **CP-11** | RF6/RF7, RNF4 | Validación de Firestore y seguridad | Inspeccionar colecciones en consola Firebase, reglas de seguridad y repositorio Git. | Existen colecciones acordadas, reglas activas y no hay credenciales ni `.env` subidos a Git. | Pendiente | `evidencias/cp11.png` |
| **CP-12** | RNF1, RNF2 | Responsividad y detección de datos desactualizados | Probar en pantalla móvil (`375px`) y detener lecturas superando `staleThresholdSeconds`. | Interfaz legible sin desbordes y aviso visible de sensor desconectado o datos desactualizados. | Pendiente | `evidencias/cp12.png` |

---

## 3. Registro de observaciones por avance

- **Avance 1 (Semana 12):** Documentación de viabilidad, matriz de requisitos, modelo de datos y bosquejo de pantallas.
- **Avance 2 (Semana 13):** Ejecución de `CP-01` a `CP-04`.
- **Avance 3 (Semana 14):** Ejecución de `CP-05` a `CP-08` y `CP-12` (junto a capturas de monitor serial Arduino IDE).
- **Avance 4 (Semana 15):** Ejecución de `CP-09` a `CP-11` y consolidado final de pruebas.
