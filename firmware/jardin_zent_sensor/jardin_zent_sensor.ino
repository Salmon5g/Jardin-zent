/*
 * Jardín Zent — Firmware base para lectura ambiental (Humedad Relativa + Temperatura)
 * Placa de referencia: ESP32 con sensor DHT22.
 * Ajustar pines/biblioteca según el hardware definitivo entregado en el kit.
 *
 * Pasos:
 * 1. Instalar "DHT sensor library" (Adafruit) en Arduino IDE 2.
 * 2. Copiar secrets.example.h a secrets.h con tus credenciales locales.
 * 3. Verificar salida en el Monitor Serial (115200 baudios).
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <DHT.h>
#include "secrets.h"

#define DHTPIN 4
#define DHTTYPE DHT22

const unsigned long SEND_INTERVAL_MS = 10000;
unsigned long lastSendAt = 0;

DHT dht(DHTPIN, DHTTYPE);

void connectWifi() {
  if (WiFi.status() == WL_CONNECTED) return;

  Serial.print("[WiFi] Conectando a ");
  Serial.println(WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("[WiFi] Conectado. IP local: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("[WiFi] Error: no fue posible conectar. Revisar SSID/clave y banda 2.4 GHz.");
  }
}

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("=== Jardin Zent — Inicio de sensor ambiental ===");
  dht.begin();
  connectWifi();
}

void loop() {
  unsigned long now = millis();
  if (now - lastSendAt < SEND_INTERVAL_MS) {
    return;
  }
  lastSendAt = now;

  float humidity = dht.readHumidity();
  float temperature = dht.readTemperature();

  if (isnan(humidity) || isnan(temperature)) {
    Serial.println("[ERROR] Lectura invalida (NaN) desde el sensor. Revisar cableado y alimentacion.");
    return;
  }

  Serial.print("[LECTURA] Humedad: ");
  Serial.print(humidity, 1);
  Serial.print(" % HR | Temperatura: ");
  Serial.print(temperature, 1);
  Serial.println(" C");

  if (humidity < 75.0 || humidity > 85.0 || temperature < 18.0 || temperature > 24.0) {
    Serial.println("[ALERTA] Condicion fuera de rango optimo para orquideas.");
  }

  connectWifi();
  if (WiFi.status() != WL_CONNECTED) {
    return;
  }

  HTTPClient http;
  http.begin(INGEST_ENDPOINT_URL);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Token", DEVICE_TOKEN);

  String payload = "{\"sensorId\":\"" + String(SENSOR_ID) +
                   "\",\"humidity\":" + String(humidity, 1) +
                   ",\"temperature\":" + String(temperature, 1) +
                   ",\"uptimeSeconds\":" + String(now / 1000) + "}";

  int statusCode = http.POST(payload);
  Serial.print("[HTTP] POST /api/readings -> codigo ");
  Serial.println(statusCode);
  http.end();
}
