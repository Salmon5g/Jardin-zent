# Firmware de sensores — Jardín Zent

Carpeta destinada al código del microcontrolador y al inventario físico del kit recibido en el curso.

> **Importante:** El caso exige medir **humedad relativa del aire** (~80 %) y **temperatura ambiental** (18 °C–24 °C). Un sensor de humedad de suelo no reemplaza a un sensor ambiental (DHT22, DHT11, SHT31 o BME280).

---

## Inventario del kit (completar al recibir el hardware)

- **Placa / Microcontrolador:** *(por confirmar, ej. ESP32 DevKit v1)*
- **Conectividad disponible:** *(Wi-Fi / Bluetooth / solo USB Serial)*
- **Sensor ambiental:** *(por confirmar, ej. DHT22)*
- **Pin de señal utilizado:** *(ej. GPIO 4)*
- **Bibliotecas Arduino IDE 2:** `DHT sensor library` (Adafruit) + `Adafruit Unified Sensor`

---

## Configuración segura antes de compilar

1. Abre `firmware/jardin_zent_sensor/` en **Arduino IDE 2**.
2. Duplica `secrets.example.h` y renombra la copia a `secrets.h` (está ignorado por `.gitignore`).
3. Completa `WIFI_SSID`, `WIFI_PASSWORD`, `INGEST_ENDPOINT_URL` y `DEVICE_TOKEN`.
4. Sube el sketch a la placa y abre el **Monitor Serial a 115200 baudios** para verificar lecturas válidas antes de conectar la web.
