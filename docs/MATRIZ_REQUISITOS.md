# Matriz de Trazabilidad de Requerimientos — Jardín Zent

Relación entre los requerimientos del caso **Integración de Competencias II — Etapa III**, las vistas/módulos implementados en `web/` y `firmware/`, la base de datos en **Firebase Firestore (`jardin-zent`)** y los casos de prueba documentados en [`docs/PLAN_PRUEBAS.md`](./PLAN_PRUEBAS.md).

> **Nota sobre numeración oficial:** La tabla general del enunciado enumera `RF1–RF7`, mientras que las fichas detalladas omiten `RF5` y desplazan los tres últimos requerimientos a `RF6–RF8` (y la ficha `RF8` repite por error la descripción de `RF7`, aunque su flujo corresponde a visualización en tiempo real). Aquí se conservan ambos códigos.

---

## 1. Requerimientos Funcionales (RF)

| ID Tabla | ID Ficha | Nombre | Implementación actual | Vista / Módulo | Colección / API | Casos de prueba | Estado |
|---|---|---|---|---|---|---|---|
| **RF1** | **RF1** | Establecer Calendario de Riego | Crear, editar, activar/desactivar y eliminar horarios; cuenta regresiva al próximo riego; persistencia en Firestore. | `/calendario` (`Calendario de Riego`) | `wateringSchedules` | CP-01, CP-02 | Implementado |
| **RF2** | **RF2** | Notificar Hora de Riego | Verificación periódica del calendario, banner visible, centro de alertas recientes y notificaciones del navegador. | `/calendario` + `default.vue` + `/` | `wateringSchedules`, `alerts` | CP-03, CP-04 | Implementado |
| **RF3** | **RF3** | Integración de Sensores de Humedad | NodeMCU ESP8266 + sensor HW-390 conectados por Wi-Fi 2.4 GHz; vista `Conectar Sensores` con pasos, verificación en vivo, diagnóstico de latido e instrucciones de solución ante fallo. | `/sensores` (`Conectar Sensores`) + `firmware/` | `sensors`, `POST /api/readings` | CP-05, CP-06 | Verificado con hardware real |
| **RF4** | **RF4** | Monitorear Nivel de Humedad | Lectura promediada en pin `A0` cada 5 s, calibración real (`ADC 785–308`), análisis contra rangos editables y alertas automáticas (banner + notificación del navegador) cuando sale de rango. | `/` (`Datos en Tiempo Real`) + `firmware/` | `sensors.lastReading`, `alerts`, `settings/greenhouse` | CP-07, CP-08 | Verificado con hardware real |
| **RF5** | **RF6** | Registro Histórico | Selector de frecuencia configurable (1, 15, 30, 60, 120 min) aplicado al instante en el servidor, gráfica interactiva con franja óptima, estadísticas, filtro por período y exportación CSV. | `/historial` (`Historial`) | `settings/greenhouse`, `readings`, `POST /api/settings/refresh` | CP-09, CP-10 | Implementado |
| **RF6** | **RF7** | Crear Base de Datos | Proyecto Firebase `jardin-zent` con 5 colecciones activas, autenticación anónima y reglas de seguridad en `firestore.rules`. | `docs/MODELO_DATOS.md` + `firestore.rules` | Firestore (`jardin-zent`) | CP-11 | Implementado y verificado |
| **RF7** | **RF8** | Visualización de Datos en Tiempo Real | Panel en vivo vía `onSnapshot` con medidor visual 0–100 %, `ADC crudo`, contador en vivo *"hace X s"*, evaluación y recomendaciones accionables. | `/` (`Datos en Tiempo Real`) | `sensors.lastReading`, `settings/greenhouse` | CP-07, CP-12 | Verificado con hardware real |

---

## 2. Requerimientos No Funcionales y Transversales

| ID | Categoría | Descripción | Implementación y verificación |
|---|---|---|---|
| **RNF1** | Usabilidad / Responsive | Operable en computador y celular. | CSS responsive en `web/app/assets/css/main.css` (`CP-12`). |
| **RNF2** | Tiempo real y frescura | Baja latencia y detección de sensor desconectado/desactualizado. | Ingesta medida en ~165 ms + detección `stale`/`offline` configurable (`staleThresholdSeconds`). |
| **RNF3** | Eficiencia Firestore | Separar última lectura en vivo de la serie histórica periódica. | `sensors/sensor-principal` actualizado cada 5 s; `readings` solo según `historyIntervalMinutes`. |
| **RNF4** | Seguridad | Sin secretos en GitHub; reglas activas en Firestore y token de dispositivo en `/api/readings`. | `.gitignore` excluye `web/.env` y `firmware/**/secrets.h`; `firestore.rules` exige `request.auth != null`. |
| **RNF5** | Viabilidad y originalidad | Evaluación técnica Industria 4.0 + propuesta diferenciadora. | [`docs/VIABILIDAD_TECNICA.md`](./VIABILIDAD_TECNICA.md). |
| **RNF6** | Pruebas documentadas | Diseño, ejecución y registro de pruebas de funcionamiento. | [`docs/PLAN_PRUEBAS.md`](./PLAN_PRUEBAS.md). |

---

## 3. Observación de alcance del hardware entregado

El enunciado inicial menciona humedad relativa del aire (~80 %) y temperatura (18 °C–24 °C). El kit físico disponible consta de un **NodeMCU ESP8266** y un sensor **HW-390 (`Capacitive Soil Moisture Sensor V2.0.0`)**, el cual mide **humedad capacitiva** y no incluye termómetro. Por rigurosidad técnica, el prototipo trabaja exclusivamente con **datos reales del sensor físico** (sin simular temperatura ni emular lecturas falsas), manteniendo la arquitectura lista para incorporar un sensor ambiental dual (**DHT22** / **SHT31**) en un pin digital del mismo NodeMCU si se dispone de ese componente.
