// Copia este archivo como secrets.h (ignorado por Git) y completa tus datos locales.
#pragma once

// IMPORTANTE: El ESP8266 solo se conecta a redes Wi-Fi de 2.4 GHz (no 5 GHz).
#define WIFI_SSID "TU_RED_WIFI_24GHZ"
#define WIFI_PASSWORD "TU_CONTRASENA_WIFI"

// Reemplaza por la IP local de tu PC en Wi-Fi (usa 'npm run dev:lan' en web/)
#define INGEST_ENDPOINT_URL "http://192.168.1.87:3000/api/readings"

// Debe coincidir con NUXT_DEVICE_INGEST_TOKEN en web/.env
#define DEVICE_TOKEN "jardin-zent-dev-token"

#define SENSOR_ID "sensor-principal"
