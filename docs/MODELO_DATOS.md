# Modelo de Datos y Contrato de Integración (Firebase Firestore)

Este documento describe el modelo de datos implementado en **Firebase Firestore** (proyecto `jardin-zent`) para el prototipo web **Jardín Zent**, conectado en tiempo real con **NodeMCU ESP8266** y el sensor capacitivo de humedad **HW-390 V2.0.0**.

> El diagrama editable para **diagrams.net** se encuentra en [`docs/diagramas/modelo-datos.drawio`](./diagramas/modelo-datos.drawio). Ábrelo en [app.diagrams.net](https://app.diagrams.net/) y expórtalo como PNG o JPEG para los entregables del curso.

---

## 1. Principio de diseño

Para mantener una visualización fluida en tiempo real y operar cómodamente dentro de la capa gratuita de Firebase (**plan Spark**), el modelo separa cinco estructuras:

1. **`settings/greenhouse` (documento único):** parámetros configurables en caliente desde la web (meta y rango óptimo de humedad, frecuencia de registro histórico en minutos y umbral de desconexión).
2. **`wateringSchedules` (colección):** calendario de riego (`RF1`, `RF2`).
3. **`sensors` (colección):** inventario del dispositivo conectado, estado (`online` / `stale` / `offline` / `error`) y **última lectura embebida (`lastReading`)** con humedad (%) y valor `rawAdc` para la vista `Datos en Tiempo Real` (`RF3`, `RF4`, `RF7/RF8`).
4. **`readings` (colección):** serie histórica de mediciones de humedad del sensor físico guardadas **según la frecuencia elegida por el usuario** (`RF5/RF6`, `RF6/RF7`).
5. **`alerts` (colección):** bitácora de recordatorios de riego y alertas por humedad fuera de rango o desconexión (`RF2`, excepción `RF4`).

---

## 2. Diagrama del modelo de datos

```mermaid
erDiagram
    SETTINGS_GREENHOUSE {
        string id PK "greenhouse"
        number humidityTarget "80"
        number humidityMin "75"
        number humidityMax "85"
        number historyIntervalMinutes "60"
        number staleThresholdSeconds "120"
        string updatedAt "ISO-8601"
    }

    WATERING_SCHEDULES {
        string scheduleId PK
        string label
        number[] daysOfWeek "0=Dom..6=Sab"
        string time "HH:mm"
        boolean enabled
        string notes
        string lastTriggeredAt "ISO-8601 | null"
        string createdAt
        string updatedAt
    }

    SENSORS {
        string sensorId PK "sensor-principal"
        string name
        string hardwareModel "HW-390 Capacitive v2.0.0"
        string boardModel "NodeMCU ESP8266"
        string sensorKind "soil-capacitive"
        string connectionType "wifi | bluetooth"
        string status "online | stale | offline | error"
        number lastHumidity "%"
        number lastRawAdc "0..1023"
        string lastReadingAt "ISO-8601"
        string lastSeenAt "ISO-8601"
        string lastError "string | null"
    }

    READINGS {
        string readingId PK
        string sensorId FK
        number humidity "%"
        number rawAdc "0..1023"
        string sensorKind "soil-capacitive"
        string conditionStatus "optimal | warning | critical"
        string source "hardware"
        number intervalMinutes
        string recordedAt "ISO-8601"
    }

    ALERTS {
        string alertId PK
        string type "watering | humidity | disconnect"
        string severity "info | warning | critical"
        string sensorId FK "nullable"
        string scheduleId FK "nullable"
        string message
        boolean acknowledged
        string createdAt "ISO-8601"
    }

    SENSORS ||--o{ READINGS : "genera segun frecuencia"
    SENSORS ||--o{ ALERTS : "dispara alertas"
    WATERING_SCHEDULES ||--o{ ALERTS : "genera recordatorios"
```

---

## 3. Contrato JSON de cada colección

### 3.1 `settings/greenhouse`
```json
{
  "humidityTarget": 80,
  "humidityMin": 75,
  "humidityMax": 85,
  "historyIntervalMinutes": 60,
  "staleThresholdSeconds": 120,
  "updatedAt": "2026-11-30T19:23:53.914Z"
}
```

### 3.2 `wateringSchedules/{scheduleId}`
```json
{
  "label": "Riego matutino orquídeas",
  "daysOfWeek": [1, 3, 5],
  "time": "08:30",
  "enabled": true,
  "notes": "Aplicar riego sin encharcar el sustrato",
  "lastTriggeredAt": null,
  "createdAt": "2026-11-30T19:23:53.914Z",
  "updatedAt": "2026-11-30T19:23:53.914Z"
}
```

### 3.3 `sensors/sensor-principal`
```json
{
  "id": "sensor-principal",
  "name": "Invernadero Principal — Zona A",
  "hardwareModel": "HW-390 Capacitive v2.0.0",
  "boardModel": "NodeMCU ESP8266",
  "sensorKind": "soil-capacitive",
  "connectionType": "wifi",
  "status": "online",
  "lastReading": {
    "humidity": 80.2,
    "rawAdc": 402,
    "recordedAt": "2026-11-30T19:23:53.914Z"
  },
  "lastSeenAt": "2026-11-30T19:23:53.914Z",
  "lastError": null
}
```

### 3.4 `readings/{readingId}`
```json
{
  "sensorId": "sensor-principal",
  "humidity": 80.2,
  "rawAdc": 402,
  "sensorKind": "soil-capacitive",
  "conditionStatus": "optimal",
  "source": "hardware",
  "intervalMinutes": 60,
  "recordedAt": "2026-11-30T19:23:53.914Z"
}
```

### 3.5 `alerts/{alertId}`
```json
{
  "type": "humidity",
  "severity": "warning",
  "sensorId": "sensor-principal",
  "scheduleId": null,
  "message": "Humedad del sensor físico fuera de rango: 62.5 % (objetivo 75 % – 85 %).",
  "acknowledged": false,
  "createdAt": "2026-11-30T19:23:53.914Z"
}
```

---

## 4. Contrato de ingesta entre NodeMCU ESP8266 y Servidor Nuxt

El NodeMCU envía cada 5 segundos un JSON liviano por Wi-Fi a **`POST /api/readings`** con encabezado `X-Device-Token`:

```json
{
  "sensorId": "sensor-principal",
  "humidity": 80.2,
  "rawAdc": 402,
  "sensorKind": "soil-capacitive",
  "hardwareModel": "HW-390 Capacitive v2.0.0",
  "boardModel": "NodeMCU ESP8266",
  "uptimeSeconds": 125
}
```

**Flujo implementado en el servidor (`web/server/api/readings.post.ts`):**
1. Valida `X-Device-Token` contra `NUXT_DEVICE_INGEST_TOKEN` (en `web/.env`, excluido de Git).
2. Valida rango físico (`humidity` entre `0` y `100`).
3. Usa sesión anónima de Firebase Auth (`web/server/utils/firebaseServer.ts`) para cumplir las reglas de seguridad de Firestore.
4. Actualiza `sensors/{sensorId}.lastReading` y `lastSeenAt` en paralelo (tiempo promedio de respuesta medido: **~165 ms**).
5. Inserta en `readings/` únicamente cuando ha transcurrido `historyIntervalMinutes` (refrescado al instante vía `POST /api/settings/refresh` cuando el usuario cambia la configuración en la web).
6. Registra alertas en `alerts/` cuando la humedad sale de `[humidityMin, humidityMax]` con *cooldown* de 2 minutos para evitar duplicados.

---

## 5. Reglas de seguridad activas (`firestore.rules`)

Ver archivo raíz [`firestore.rules`](../firestore.rules): requiere autenticación (`request.auth != null`), valida tipos/rangos en `settings`, `wateringSchedules` y `readings`, e impide modificar o borrar registros históricos (`allow update, delete: if false;`).
