# Evaluación de Complejidad, Viabilidad Técnica y Propuesta de Originalidad

**Proyecto:** Jardín Zent — Prototipo Web de Monitoreo de Orquídeas  
**Asignatura:** Integración de Competencias II — Etapa III  
**Hardware integrado:** Microcontrolador **NodeMCU ESP8266 (`ESP8266MOD`, USB-C, Wi-Fi 2.4 GHz)** + Sensor capacitivo de humedad **HW-390 V2.0.0**  
**Software integrado:** **Nuxt 4 + Vue 3 + TypeScript** + **Firebase Firestore (`jardin-zent`)** + **Arduino IDE 2**

---

## 1. Planteamiento del problema y alcance técnico

El cultivo de orquídeas en invernadero exige control constante de la humedad y disciplina en el riego para prevenir tanto la deshidratación como la pudrición radicular por exceso de agua. El prototipo resuelve tres necesidades operativas concretas:

1. **Programación y recordatorio de riego** mediante calendario web (`RF1`, `RF2`).
2. **Monitoreo continuo con hardware IoT real** conectado vía Wi-Fi a la aplicación web (`RF3`, `RF4`, `RF7/RF8`).
3. **Almacenamiento histórico en base de datos en la nube** con frecuencia configurable por el usuario, visualización gráfica y exportación de registros (`RF5/RF6`, `RF6/RF7`).

> **Nota sobre el sensor físico disponible:** Aunque el caso menciona humedad del aire (~80 %) y temperatura (18 °C–24 °C), el sensor entregado en el kit es un **HW-390 capacitivo**, que mide humedad de sustrato (salida analógica `A0`) y no posee sensor de temperatura. En lugar de mostrar datos ficticios, el prototipo se calibró y validó con lecturas reales del HW-390, dejando la placa NodeMCU ESP8266 con pines digitales libres (`D1–D8`) lista para acoplar un sensor ambiental **DHT22** o **SHT31** sin rediseñar el sistema.

---

## 2. Evaluación de complejidad técnica por capa (verificada en prototipo)

| Capa | Tecnología utilizada | Complejidad | Desafíos resueltos en la implementación |
|---|---|---|---|
| **Hardware y Sensorización** | NodeMCU ESP8266 + HW-390 V2.0.0 en pin `A0` (alimentado a `3V3`) | Media | Protección eléctrica del pin `A0` (máx. 3.3 V), promediado de 10 muestras ADC para eliminar ruido y calibración física real (**seco = `ADC 785` → 0 %**, **agua = `ADC 308` → 100 %**, resolución de ~0.21 % por punto). |
| **Comunicación IoT** | Wi-Fi 2.4 GHz → HTTP POST JSON a `POST /api/readings` | Media-Alta | Eliminación de reinicios por *Watchdog Timer* (`wdt reset`) usando timeouts explícitos (`6000 ms`), `setReuse(false)` y `yield()`, además de autenticación de dispositivo mediante encabezado `X-Device-Token`. |
| **Servidor e Ingesta** | Nitro (Nuxt 4) + Firebase Auth anónima + Firestore | Media | Reducción de latencia de ~4 s a **~165 ms** mediante caché en memoria de configuración/último histórico, escrituras en paralelo (`Promise.all`), refresco inmediato (`/api/settings/refresh`) y *cooldown* de 2 minutos para alertas. |
| **Aplicación Web** | Nuxt 4 + Vue 3 + TypeScript + `onSnapshot` | Baja-Media | Sincronización en tiempo real sin recargar la página, responsive en móvil y escritorio, gráfica SVG interactiva, estadísticas de período y exportación CSV. |

---

## 3. Viabilidad técnica, operativa y económica

### 3.1 Viabilidad técnica demostrada
La arquitectura no es solo teórica: fue **implementada y validada de punta a punta** con hardware real transmitiendo hacia Firebase Firestore y actualizando la interfaz web en vivo.

### 3.2 Eficiencia y consumo en la nube (Firebase Spark)
Al separar el estado en vivo (`sensors/sensor-principal`) de los registros históricos (`readings/`):
- Actualización en vivo cada 5 s durante pruebas continuas de 1 hora: `720 escrituras/hora`.
- En operación de invernadero cada 30 s + historial cada 1 hora: **`2.904 escrituras/día`** (menos del 15 % del límite diario gratuito de 20.000 escrituras de **Firebase Spark**).

### 3.3 Viabilidad económica y operativa
- El conjunto **NodeMCU ESP8266 + HW-390** es hardware abierto de bajo costo, fácil de reemplazar y con sensor capacitivo resistente a la corrosión (a diferencia de sensores resistivos económicos que se oxidan rápidamente).
- La interfaz web responsive evita instalar apps nativas en cada teléfono del personal del invernadero.

---

## 4. Propuesta de originalidad en la combinación tecnológica

1. **Control dinámico remoto sin reprogramar el microcontrolador:**
   - El usuario puede ajustar los **rangos óptimos de humedad**, la **frecuencia de registro histórico** y el **umbral de desconexión** directamente desde la web. Mediante Firestore y `POST /api/settings/refresh`, las reglas de alerta y guardado cambian al instante sin volver a compilar ni flashear el ESP8266.
2. **Transparencia de calibración e instrumentación en vivo:**
   - La interfaz muestra junto al porcentaje de humedad el valor **`ADC crudo`** y el contador en vivo ***"actualizado hace X s"***, facilitando la verificación de campo, la calibración rápida ante cambios de sustrato y la detección inmediata de fallas de red o cableado (`RF3`).
3. **Analítica ligera integrada y exportación directa:**
   - La vista `Historial` combina franja óptima visual, tooltips interactivos por lectura, indicadores estadísticos del período (promedio, mínimo, máximo y % en rango óptimo) y **exportación directa a CSV** compatible con Excel para informes de producción del invernadero.

---

## 5. Riesgos técnicos y mitigaciones aplicadas

| Riesgo | Mitigación aplicada |
|---|---|
| Daño de entrada `A0` del ESP8266 por voltaje > 3.3 V | Alimentación estricta del HW-390 desde pin `3V3` (nunca `VV`/`Vin` 5 V). |
| Reinicios por Watchdog (`wdt reset`) o timeouts en red móvil | Caché en servidor (`~165 ms`), `Promise.all`, `setTimeout(6000)` y `yield()`. |
| Exposición de credenciales Wi-Fi o Firebase en GitHub | Archivos `web/.env` y `firmware/jardin_zent_sensor/secrets.h` excluidos en `.gitignore` + reglas `firestore.rules`. |
| Limitación de variable temperatura en el HW-390 | Documentación transparente y arquitectura modular extensible a DHT22/SHT31 por pin digital del mismo ESP8266. |

---

## 6. Conclusión

El prototipo **Jardín Zent** demuestra viabilidad técnica, económica y operativa real: integra hardware Industria 4.0 (**NodeMCU ESP8266 + HW-390**), ingesta segura de baja latencia, persistencia en **Firebase Firestore** y una aplicación web responsive funcional, cumpliendo los requerimientos del caso con evidencia verificable en tiempo real.
