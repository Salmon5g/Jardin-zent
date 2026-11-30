# Evaluación de Complejidad, Viabilidad Técnica y Propuesta de Originalidad

**Proyecto:** Jardín Zent — Prototipo Web de Monitoreo Ambiental para Cultivo de Orquídeas  
**Asignatura:** Integración de Competencias II — Etapa III  
**Alcance:** Prototipo web responsive integrado con tecnologías Industria 4.0 (sensores ambientales, microcontroladores y base de datos en la nube).

---

## 1. Planteamiento del problema y parámetros críticos

Las orquídeas cultivadas en invernadero requieren un microclima estable para evitar estrés hídrico, deshidratación o aparición de hongos. El caso establece dos parámetros ambientales clave:

- **Humedad relativa del aire:** cercana al **80 %** (rango operativo propuesto: **75 %–85 %**, configurable).
- **Temperatura ambiental:** **18 °C – 24 °C (noche – día)**.
- **Manejo de riego:** programación periódica mediante calendario con recordatorios oportunos y trazabilidad histórica de condiciones ambientales.

El desafío consiste en combinar **captura física en invernadero (IoT / Industria 4.0)** con una **interfaz web accesible y comprensible** sin sobredimensionar costos ni introducir actuadores automáticos que excedan el alcance solicitado.

---

## 2. Evaluación de complejidad técnica por capa

| Capa | Componentes | Nivel de complejidad | Retos principales | Estrategia de control |
|---|---|---|---|---|
| **Sensorización y Firmware** | Microcontrolador (ESP32 / Arduino) + sensor ambiental dual (DHT22 / SHT31 / BME280) | Media | Asegurar lectura de humedad **del aire** (no suelo), tolerancia ante lecturas `NaN` y reconexión Wi-Fi/BT. | Validación de rango en firmware, reintentos y código modular sin credenciales hardcodeadas. |
| **Comunicación e Ingesta** | Wi-Fi (HTTP POST JSON) o Bluetooth / puente serial hacia API Nitro (`/api/readings`) | Media-Alta | Evitar exponer claves privadas en el microcontrolador y tolerar cortes de red del invernadero. | Endpoint intermedio con token de dispositivo (`X-Device-Token`) + detección de latido (*heartbeat*). |
| **Persistencia en la Nube** | Firebase Firestore (`settings`, `wateringSchedules`, `sensors`, `readings`, `alerts`) | Baja-Media | Evitar consumo excesivo de cuota de escritura si el sensor envía datos cada pocos segundos. | Separación entre `sensors.lastReading` (tiempo real) y `readings` (solo según frecuencia elegida). |
| **Aplicación Web** | Nuxt + Vue 3 + TypeScript (responsive) | Baja-Media | Presentar datos en vivo, alertas, calendario, asistente de conexión e historial de forma clara en móvil y PC. | Arquitectura por vistas alineadas a RF1–RF8 y modo simulado integrado para pruebas y demostraciones. |

---

## 3. Viabilidad técnica, operativa y económica

### 3.1 Viabilidad técnica
El proyecto es **altamente viable** dentro del plazo de 4 semanas (Semanas 12 a 15):
- **Tecnologías maduras y documentadas:** Nuxt/Vue/TypeScript y Firebase Firestore reducen el tiempo de configuración y permiten actualizaciones en tiempo real y consultas históricas filtrables sin administrar servidores dedicados.
- **Desacoplamiento hardware/software:** Al definir un contrato JSON estándar (`docs/MODELO_DATOS.md`) y un modo de simulación controlado en la web, el equipo puede validar calendario, alertas, gráficas e historial antes de completar el montaje del kit físico.
- **Compatibilidad de sensores ambientales:** Sensores digitales de bajo costo como **DHT22** (±2 % HR, ±0.5 °C) o **SHT31 / BME280** entregan simultáneamente humedad relativa del aire y temperatura en una sola lectura, resolviendo el cruce entre RF3/RF4 y RF6/RF8.

### 3.2 Eficiencia y proyección de capacidad (cuota Firestore)
Con un sensor enviando lecturas de monitoreo y guardando en historial según configuración del usuario:
- **Historial cada 1 hora:** `24 escrituras/día` (~720/mes).
- **Historial cada 15 minutos:** `96 escrituras/día` (~2.880/mes).
- **Actualización de `lastReading` cada 30 s:** `2.880 escrituras/día`.

Incluso en el escenario más intenso, el sistema opera cómodamente dentro del plan gratuito **Firebase Spark** (20.000 escrituras/día y 50.000 lecturas/día), demostrando eficiencia operativa y sostenibilidad para una pequeña o mediana empresa floricultora.

### 3.3 Viabilidad económica y operativa
- **Costo de hardware prototipo:** Placa ESP32 + sensor DHT22/SHT31 + cableado básico representa una inversión reducida y fácil de reemplazar en caso de falla en ambiente húmedo.
- **Operación por personal del invernadero:** Al ser una aplicación web responsive, el equipo técnico no requiere instalar software especializado y puede consultar el estado desde cualquier celular o computador.

---

## 4. Propuesta de originalidad en la combinación tecnológica

Sin agregar hardware fuera del alcance (como válvulas o bombas), el prototipo propone **tres elementos diferenciadores** que combinan Industria 4.0 con usabilidad orientada al cultivo de orquídeas:

1. **Evaluación contextual del microclima Día / Noche:**
   - En lugar de mostrar solo dos números aislados, el prototipo interpreta la lectura actual respecto al ciclo **nocturno (~18 °C)** y **diurno (~24 °C)** y a la humedad objetivo (~80 %), clasificando el estado en *Óptimo*, *Precaución* o *Crítico* y sugiriendo acciones concretas para el cultivador (por ejemplo, ventilar, nebulizar o revisar riego).
2. **Módulo interactivo `"Conectar Sensores"` con diagnóstico guiado y modo de contingencia (RF3):**
   - Incorpora un asistente de emparejamiento paso a paso, verificación activa de latido (*heartbeat*), diagnóstico automático con instrucciones de solución ante fallos de conexión y un **modo simulado controlado** que permite capacitar al equipo y ejecutar pruebas controladas cuando el sensor físico está en mantenimiento.
3. **Control dinámico de frecuencia histórica y umbrales desde la web sin reprogramar firmware:**
   - Cuando el usuario cambia la frecuencia de registro histórico (ej. de 1 hora a 15 minutos) o ajusta rangos en la web, la lógica de ingesta adopta el nuevo criterio en caliente sin tener que compilar ni volver a cargar código en el microcontrolador.

---

## 5. Riesgos técnicos identificados y plan de mitigación

| Riesgo | Impacto | Mitigación |
|---|---|---|
| El kit recibido incluye sensor de humedad de suelo en lugar de humedad del aire | Alto | Verificar inventario el día 1; gestionar reemplazo por DHT22/DHT11/SHT31/BME280 y documentar la observación técnica al docente. |
| La placa no incluye Wi-Fi (ej. Arduino Uno) | Medio | Usar módulo Bluetooth/ESP-01 o un puente ligero en PC (Serial → `/api/readings`) manteniendo el mismo contrato JSON. |
| Caída de red o desconexión física del sensor | Medio | Mostrar estado `stale`/`offline` en el panel al superar `staleThresholdSeconds` y activar guía de solución en `Conectar Sensores`. |
| Fuga de credenciales Wi-Fi o claves de Firebase en el repositorio | Alto | Uso obligatorio de `.env` y `firmware/secrets.example.h` + `.gitignore` + reglas de seguridad en Firestore. |

---

## 6. Conclusión de viabilidad

La arquitectura propuesta (**sensor ambiental dual + microcontrolador + ingesta desacoplada + Firestore + aplicación web responsive en Nuxt/Vue/TypeScript**) es **técnicamente viable, eficiente en recursos y escalable**. Cumple íntegramente los requerimientos funcionales `RF1–RF7` (`RF1–RF8`), incorpora medidas concretas de seguridad y diagnóstico, y aporta valor diferencial adaptado a la realidad operativa de un invernadero de orquídeas.
