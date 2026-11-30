# Modelo de Datos y Contrato de Integración (Firebase Firestore)

Este documento define la estructura de base de datos del prototipo **Jardín Zent** para dar soporte a los requerimientos `RF1–RF7` (fichas `RF1–RF4`, `RF6–RF8`) y desacoplar el desarrollo web del hardware físico.

> El archivo editable para **diagrams.net** se encuentra en [`docs/diagramas/modelo-datos.drawio`](./diagramas/modelo-datos.drawio). Ábrelo en [app.diagrams.net](https://app.diagrams.net/) y expórtalo como PNG o JPEG para incluirlo en el ZIP del **Avance 1**.

---

## 1. Principio de diseño

Para mantener la aplicación rápida y dentro de la capa gratuita de Firebase (plan Spark), se separan **cuatro responsabilidades**:

1. **`settings/greenhouse` (documento único):** parámetros globales editables desde la web (rangos óptimos de humedad/temperatura, frecuencia de guardado del historial en minutos y umbral de desconexión).
2. **`wateringSchedules` (colección):** programación del calendario de riego (`RF1`, `RF2`).
3. **`sensors` (colección):** inventario de dispositivos, método de conexión (`wifi` / `bluetooth` / `simulated`), estado de salud y **última lectura embebida (`lastReading`)** para actualizar `Datos en Tiempo Real` sin crear miles de documentos por hora (`RF3`, `RF4`, `RF7/RF8`).
4. **`readings` (colección):** serie histórica de mediciones de humedad relativa y temperatura guardadas **solo según la frecuencia elegida por el usuario** (`RF5/RF6`, `RF6/RF7`).
5. **`alerts` (colección):** bitácora de recordatorios de riego y advertencias de fuera de rango o desconexión (`RF2`, excepción `RF4`).

---

## 2. Diagrama del modelo de datos

```mermaid
erDiagram
    SETTINGS_GREENHOUSE {
        string id PK "greenhouse"
        number humidityTarget "80"
        number humidityMin "75"
        number humidityMax "85"
        number tempMin "18"
        number tempMax "24"
        number tempNightTarget "18"
        number tempDayTarget "24"
        number historyIntervalMinutes "60"
        number staleThresholdSeconds "120"
        boolean simulationEnabled "true"
        timestamp updatedAt
    }

    WATERING_SCHEDULES {
        string scheduleId PK
        string label
        number[] daysOfWeek "0=Dom..6=Sab"
        string time "HH:mm"
        boolean enabled
        string notes
        timestamp lastTriggeredAt
        timestamp createdAt
        timestamp updatedAt
    }

    SENSORS {
        string sensorId PK
        string name
        string hardwareModel "DHT22 | SHT31 | BME280"
        string boardModel "ESP32 | Arduino"
        string connectionType "wifi | bluetooth | simulated"
        string status "online | stale | offline | error"
        number lastHumidity
        number lastTemperature
        timestamp lastReadingAt
        timestamp lastSeenAt
        string lastError
    }

    READINGS {
        string readingId PK
        string sensorId FK
        number humidity "% HR"
        number temperature "C"
        string conditionStatus "optimal | warning | critical"
        string source "hardware | simulated"
        number intervalMinutes
        timestamp recordedAt
    }

    ALERTS {
        string alertId PK
        string type "watering | humidity | temperature | disconnect"
        string severity "info | warning | critical"
        string sensorId FK "nullable"
        string scheduleId FK "nullable"
        string message
        boolean acknowledged
        timestamp createdAt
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
  "tempMin": 18,
  "tempMax": 24,
  "tempNightTarget": 18,
  "tempDayTarget": 24,
  "historyIntervalMinutes": 60,
  "staleThresholdSeconds": 120,
  "simulationEnabled": true,
  "updatedAt": "2026-11-29T23:45:00Z"
}
```

### 3.2 `wateringSchedules/{scheduleId}`
```json
{
  "label": "Riego matutino Phalaenopsis",
  "daysOfWeek": [1, 3, 5],
  "time": "08:30",
  "enabled": true,
  "notes": "Riego ligero sin encharcar raíces",
  "lastTriggeredAt": null,
  "createdAt": "2026-11-29T23:45:00Z",
  "updatedAt": "2026-11-29T23:45:00Z"
}
```
> Convención de `daysOfWeek`: `0` = Domingo, `1` = Lunes, `2` = Martes, `3` = Miércoles, `4` = Jueves, `5` = Viernes, `6` = Sábado.

### 3.3 `sensors/{sensorId}`
```json
{
  "name": "Invernadero Principal — Zona A",
  "hardwareModel": "DHT22",
  "boardModel": "ESP32",
  "connectionType": "wifi",
  "status": "online",
  "lastReading": {
    "humidity": 79.4,
    "temperature": 21.8,
    "recordedAt": "2026-11-29T23:45:00Z"
  },
  "lastSeenAt": "2026-11-29T23:45:00Z",
  "lastError": null
}
```

### 3.4 `readings/{readingId}`
```json
{
  "sensorId": "sensor-principal",
  "humidity": 79.4,
  "temperature": 21.8,
  "conditionStatus": "optimal",
  "source": "hardware",
  "intervalMinutes": 60,
  "recordedAt": "2026-11-29T23:45:00Z"
}
```

### 3.5 `alerts/{alertId}`
```json
{
  "type": "humidity",
  "severity": "warning",
  "sensorId": "sensor-principal",
  "scheduleId": null,
  "message": "Humedad relativa baja (68.2 %). El objetivo es ~80 % (75 %–85 %).",
  "acknowledged": false,
  "createdAt": "2026-11-29T23:45:00Z"
}
```

---

## 4. Contrato de ingesta entre Firmware y Web/Backend

Para no exponer credenciales de Firebase Admin en el firmware ni abrir reglas de escritura pública en Firestore, el microcontrolador envía un payload JSON simple (por HTTP POST vía Wi-Fi o mediante un puente Serial/Bluetooth en el equipo):

```json
{
  "sensorId": "sensor-principal",
  "humidity": 79.4,
  "temperature": 21.8,
  "uptimeSeconds": 1840
}
```

**Flujo en el servidor (`POST /api/readings`):**
1. Valida un encabezado de dispositivo (`X-Device-Token` configurado en variables de entorno, nunca en Git).
2. Valida rangos físicos plausibles (`humidity` entre `0` y `100`, `temperature` entre `-10` y `60`).
3. Actualiza `sensors/{sensorId}.lastReading` y `lastSeenAt` para `Datos en Tiempo Real`.
4. Comprueba cuándo se guardó el último registro histórico; si ya transcurrió `historyIntervalMinutes`, inserta un nuevo documento en `readings`.
5. Si la humedad o temperatura salen del rango definido en `settings/greenhouse`, registra una alerta en `alerts`.

---

## 5. Índices y reglas de seguridad iniciales en Firestore

### Índice compuesto recomendado
- Colección `readings`: `sensorId` (`ASC`) + `recordedAt` (`DESC`) para filtrar historial por sensor y fecha rápidamente.

### Borrador de `firestore.rules`
> En desarrollo académico con autenticación anónima o por correo de Firebase Auth, limitar las escrituras a usuarios autenticados y validar tipos de campos. Nunca usar `allow read, write: if true;` en la versión entregada.

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() {
      return request.auth != null;
    }

    match /settings/{docId} {
      allow read: if isSignedIn();
      allow write: if isSignedIn()
        && request.resource.data.humidityMin >= 0
        && request.resource.data.humidityMax <= 100
        && request.resource.data.tempMin < request.resource.data.tempMax
        && request.resource.data.historyIntervalMinutes >= 1;
    }

    match /wateringSchedules/{scheduleId} {
      allow read, delete: if isSignedIn();
      allow create, update: if isSignedIn()
        && request.resource.data.label is string
        && request.resource.data.time is string
        && request.resource.data.enabled is bool;
    }

    match /sensors/{sensorId} {
      allow read: if isSignedIn();
      allow write: if isSignedIn();
    }

    match /readings/{readingId} {
      allow read: if isSignedIn();
      allow create: if isSignedIn()
        && request.resource.data.humidity >= 0
        && request.resource.data.humidity <= 100
        && request.resource.data.temperature >= -10
        && request.resource.data.temperature <= 60;
      allow update, delete: if false;
    }

    match /alerts/{alertId} {
      allow read, create, update: if isSignedIn();
      allow delete: if false;
    }
  }
}
```
