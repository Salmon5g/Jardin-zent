# Firmware de sensores — Jardín Zent

Carpeta con el sketch para **NodeMCU ESP8266** y el inventario del hardware físico disponible.

> **Observación técnica del kit:** El sensor actualmente conectado es un **HW-390 (`Capacitive Soil Moisture Sensor V2.0.0`)**, que mide **humedad del sustrato/suelo** mediante salida analógica (`A0`). No mide humedad relativa del aire ni temperatura. Si posteriormente se agrega un sensor ambiental dual (**DHT22**, **SHT31** o **BME280**), puede conectarse en paralelo a los pines digitales (`D4` o `D1/D2`) de la misma placa NodeMCU ESP8266.

---

## Inventario del hardware actual

- **Placa / Microcontrolador:** NodeMCU ESP8266 (`ESP8266MOD`, USB Tipo C, chip USB-Serial `CH340`)
- **Conectividad disponible:** Wi-Fi 2.4 GHz integrada (802.11 b/g/n)
- **Sensor actual:** `Capacitive Soil Moisture Sensor V2.0.0` (`HW-390`)
- **Cableado:**
  - Amarillo (`AUOT`) → **`A0`**
  - Negro (`GND`) → **`GND`**
  - Rojo (`VCC`) → **`3V3`** *(no conectar a `VV`/`Vin` de 5 V para proteger `A0`)*
- **Paquete de placa en Arduino IDE 2:** `esp8266 by ESP8266 Community` → placa **NodeMCU 1.0 (ESP-12E Module)** (no requiere bibliotecas externas extra).

---

## Calibración aplicada al HW-390

Valores medidos a **3.3 V** en el pin `A0` del NodeMCU ESP8266:
- **Seco al aire (`ADC_DRY`):** `785` (0 %)
- **Sumergido en agua hasta la línea blanca (`ADC_WET`):** `308` (100 %)

Si cambia el sensor o el voltaje, basta observar `ADC crudo` en el Monitor Serial (`115200 baudios`) y ajustar `ADC_DRY` / `ADC_WET` en `jardin_zent_sensor.ino`.

---

## Configuración segura antes de compilar

1. Abre `firmware/jardin_zent_sensor/jardin_zent_sensor.ino` en **Arduino IDE 2**.
2. Edita `firmware/jardin_zent_sensor/secrets.h` (ignorado por `.gitignore`) con tu `WIFI_SSID` (red 2.4 GHz) y `WIFI_PASSWORD`.
3. En la carpeta `web/`, inicia el servidor accesible en tu red local:
   ```bash
   npm run dev:lan
   ```
4. Sube el sketch a tu NodeMCU y verifica el código `HTTP 200` en el Monitor Serial y las lecturas en tiempo real en `http://localhost:3000`.
