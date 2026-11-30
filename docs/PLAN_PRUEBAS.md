# Plan y Registro de Pruebas de Funcionamiento — Jardín Zent

Documento de diseño, ejecución y evidencia de pruebas del prototipo **Jardín Zent** (**Integración de Competencias II — Etapa III**).

---

## 1. Entorno de pruebas utilizado

- **Aplicación web:** Nuxt 4.7.0 + Vue 3 + TypeScript (`web/`), ejecutada con `npm run dev:lan` (`0.0.0.0:3000`).
- **Base de datos:** Firebase Firestore (proyecto `jardin-zent`, Authentication anónima habilitada y `firestore.rules` publicadas).
- **Hardware / Firmware:** NodeMCU ESP8266 (`ESP8266MOD`, USB-C, puerto `COM7` CH340) + sensor capacitivo `HW-390 V2.0.0` conectado a `A0 / 3V3 / GND`, calibrado (`ADC_DRY = 785`, `ADC_WET = 308`), compilado en Arduino IDE 2.3.10.

---

## 2. Matriz de casos de prueba

| ID | RF asociado | Escenario de prueba | Pasos principales | Resultado esperado | Estado | Observaciones / Evidencia |
|---|---|---|---|---|---|---|
| **CP-01** | RF1 | Crear y guardar horario de riego | Ir a `Calendario de Riego`, ingresar etiqueta, seleccionar días y hora, presionar **Guardar horario**. | El horario se guarda en Firestore (`wateringSchedules`) y actualiza el indicador de **Próximo riego programado**. | Por capturar | Agregar captura `evidencias/cp01.png` |
| **CP-02** | RF1 | Editar, desactivar, eliminar y recargar | Editar un horario, pausarlo, eliminar otro y recargar `F5`. | Los cambios persisten desde Firestore tras recargar el navegador. | Por capturar | Agregar captura `evidencias/cp02.png` |
| **CP-03** | RF2 | Notificación a la hora programada | Programar un horario activo 1–2 minutos adelante y permanecer en la web. | Aparece banner de recordatorio, entrada en **Centro de alertas** y notificación del navegador. | Por capturar | Agregar captura `evidencias/cp03.png` |
| **CP-04** | RF2 | Horario pausado no notifica | Desactivar un horario próximo y esperar a que pase su hora. | No se genera alerta ni notificación. | Por capturar | Agregar captura `evidencias/cp04.png` |
| **CP-05** | RF3 | Conexión Wi-Fi del NodeMCU + verificación en `Conectar Sensores` | Energizar NodeMCU + HW-390 conectado a Wi-Fi 2.4 GHz; abrir `Conectar Sensores` y presionar **Verificar conexión**. | Monitor Serie muestra `HTTP 200` (`firestoreSynced: true`); la web marca estado **`ONLINE`** con último latido en segundos. | **Aprobado** | Verificado con `COM7` → `POST /api/readings` (`165 ms`, `codigo 200`). Guardar captura `evidencias/cp05.png` |
| **CP-06** | RF3 (excepción) | Desconexión del sensor y guía de solución | Desconectar alimentación USB-C del NodeMCU, esperar `staleThresholdSeconds` y presionar **Verificar conexión**. | El estado cambia a **`STALE`** / **`OFFLINE`** y aparece el bloque rojo **Instrucciones de solución de problemas**. | Por capturar | Agregar captura `evidencias/cp06.png` |
| **CP-07** | RF4, RF7/RF8 | Lectura real calibrada en `Datos en Tiempo Real` (0 %, 35 %, 80 % y 100 %) | Probar sensor seco al aire, en humedad intermedia (~35 %), en zona óptima (~80 %) y sumergido hasta la línea blanca (100 %). | Seco: `0 %`, intermedio: `35 %`, óptimo: `80 %` (estado óptimo), agua: `100 %`. Medidor visual y contador en vivo actualizan sin recargar. | **Aprobado** | Verificado en vivo al 0 %, 35 %, 80 % y 100 % con NodeMCU + HW-390. Guardar captura `evidencias/cp07.png` |
| **CP-08** | RF4 (excepción) | Alerta fuera de rango + rangos editables | Probar lecturas fuera de `75 %–85 %` (0 %, 35 % y 100 %) y volver a rango óptimo (80 %). | Panel cambia a *Precaución/Crítico*, se guarda documento en `alerts` y dispara notificación; al volver a 80 % muestra *Condición óptima*. | **Aprobado** | Verificado en vivo con alertas y notificaciones funcionando correctamente. Guardar captura `evidencias/cp08.png` |
| **CP-09** | RF5/RF6 | Cambio de frecuencia de registro histórico | En `Historial`, seleccionar frecuencia, presionar **Guardar frecuencia** y esperar el intervalo con el NodeMCU activo. | El servidor invalida caché de inmediato (`/api/settings/refresh`) y el siguiente POST devuelve `historySaved: true`. | **Aprobado** | Verificado guardado automático en Firestore con refresco inmediato. Guardar captura `evidencias/cp09.png` |
| **CP-10** | RF5/RF6 | Gráfica interactiva, estadísticas y exportación CSV | Con registros reales en `Historial`, filtrar período, pasar mouse por puntos y presionar **Exportar CSV**. | Gráfica con ejes y franja óptima, estadísticas (prom/mín/máx/% óptimo) y descarga de `.csv` legible en Excel. | **Aprobado** | Gráfica interactiva y registros validados en vivo. Guardar captura `evidencias/cp10.png` |
| **CP-11** | RF6/RF7, RNF4 | Validación de Firestore, reglas y secretos fuera de Git | Revisar colecciones en Firebase Console, `firestore.rules` y `git check-ignore` en `web/.env` y `secrets.h`. | Reglas activas con `request.auth != null`; `web/.env` y `secrets.h` ignorados por Git; `npm run build` sin errores. | **Aprobado** | Verificado en Firebase Console y `git check-ignore` (commits `5e37d62` y `de349c2`). |
| **CP-12** | RNF1, RNF2 | Vista responsive móvil y contador en vivo | Abrir `http://localhost:3000` en vista móvil (`375px` en DevTools) y observar actualización cada 5 s. | Interfaz sin desbordes horizontales y contador *"hace X s"* reiniciándose con cada lectura del NodeMCU. | Por capturar | Agregar captura `evidencias/cp12.png` |

---

## 3. Checklist rápido de capturas para armar el ZIP final

1. Captura de **Monitor Serie (Arduino IDE 2)** mostrando `[LECTURA] ADC crudo` + `[HTTP] codigo 200`.
2. Captura de **`Datos en Tiempo Real`** (escritorio y móvil) con el sensor seco y húmedo.
3. Captura de **`Calendario de Riego`** con un horario creado y su recordatorio disparado.
4. Captura de **`Conectar Sensores`** en estado `ONLINE` y en estado `STALE` (mostrando guía de solución).
5. Captura de **`Historial`** con gráfica, estadísticas y archivo CSV exportado.
6. Captura de **Firebase Console** (colecciones y pestaña **Reglas** publicadas).
