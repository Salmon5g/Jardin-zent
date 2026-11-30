/*
 * Jardín Zent — Firmware para NodeMCU ESP8266 + Sensor Capacitivo HW-390 V2.0.0
 *
 * Cableado físico:
 *   Sensor HW-390 (Amarillo / AUOT) -> NodeMCU A0
 *   Sensor HW-390 (Negro    / GND ) -> NodeMCU GND
 *   Sensor HW-390 (Rojo     / VCC ) -> NodeMCU 3V3 (NO usar VV ni Vin de 5V)
 *
 * Configuración en Arduino IDE 2:
 *   1. Placa: NodeMCU 1.0 (ESP-12E Module)  (paquete esp8266 by ESP8266 Community)
 *   2. Puerto: COM7 (o el COM detectado como USB-SERIAL CH340)
 *   3. Monitor Serial: 115200 baudios
 *   4. Completa tu red Wi-Fi 2.4 GHz en secrets.h (ignorado por Git)
 */

#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <WiFiClient.h>
#include "secrets.h"

const int SENSOR_PIN = A0;

// Calibración medida en tu HW-390 alimentado a 3.3V:
// - Seco al aire: ~785 (0 %)
// - Sumergido en agua hasta la línea blanca: ~308 (100 %)
const int ADC_DRY = 785;
const int ADC_WET = 308;

const unsigned long SEND_INTERVAL_MS = 5000;
unsigned long lastSendAt = 0;

int readAveragedAdc(int samples = 10) {
  long total = 0;
  for (int i = 0; i < samples; i++) {
    total += analogRead(SENSOR_PIN);
    delay(15);
    yield();
  }
  return (int)(total / samples);
}

float adcToHumidityPercent(int rawAdc) {
  if (ADC_DRY == ADC_WET) return 0.0f;
  float pct = (float)(ADC_DRY - rawAdc) * 100.0f / (float)(ADC_DRY - ADC_WET);
  if (pct < 0.0f) pct = 0.0f;
  if (pct > 100.0f) pct = 100.0f;
  return pct;
}

bool wifiConfigured() {
  return String(WIFI_SSID) != "TU_RED_WIFI_24GHZ" && String(WIFI_SSID).length() > 0;
}

void connectWifi() {
  if (!wifiConfigured()) return;
  if (WiFi.status() == WL_CONNECTED) return;

  Serial.print("[WiFi] Conectando a ");
  Serial.println(WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 24) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("[WiFi] Conectado! IP del NodeMCU: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("[WiFi] No se pudo conectar. Verifica nombre/clave y que la red sea 2.4 GHz.");
  }
}

void setup() {
  Serial.begin(115200);
  delay(800);
  Serial.println();
  Serial.println("=== Jardin Zent — NodeMCU ESP8266 + HW-390 V2.0.0 ===");
  Serial.println("Sensor activo: HW-390 Capacitive v2.0.0 en pin A0 (humedad %).");

  if (!wifiConfigured()) {
    Serial.println("[AVISO] Edita secrets.h con tu WIFI_SSID y WIFI_PASSWORD para enviar datos a la web.");
  } else {
    connectWifi();
  }
}

void loop() {
  unsigned long now = millis();
  if (now - lastSendAt < SEND_INTERVAL_MS) {
    return;
  }
  lastSendAt = now;

  int rawAdc = readAveragedAdc(10);
  float humidity = adcToHumidityPercent(rawAdc);

  Serial.print("[LECTURA] ADC crudo: ");
  Serial.print(rawAdc);
  Serial.print(" | Humedad estimada: ");
  Serial.print(humidity, 1);
  Serial.println(" %");

  if (rawAdc <= 15 || rawAdc >= 1020) {
    Serial.println("[ADVERTENCIA] Valor ADC extremo: revisa cableado (Amarillo->A0, Rojo->3V3, Negro->GND).");
  }

  if (humidity < 75.0f || humidity > 85.0f) {
    Serial.println("[ALERTA] Humedad fuera del rango objetivo (75 % - 85 %).");
  }

  if (!wifiConfigured()) {
    return;
  }

  connectWifi();
  if (WiFi.status() != WL_CONNECTED) {
    return;
  }

  WiFiClient client;
  client.setTimeout(6000);
  HTTPClient http;
  http.setTimeout(6000);
  http.setReuse(false);
  if (!http.begin(client, INGEST_ENDPOINT_URL)) {
    Serial.println("[HTTP] Error inicializando cliente HTTP.");
    return;
  }

  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Token", DEVICE_TOKEN);

  String payload = "{";
  payload += "\"sensorId\":\"" + String(SENSOR_ID) + "\",";
  payload += "\"humidity\":" + String(humidity, 1) + ",";
  payload += "\"rawAdc\":" + String(rawAdc) + ",";
  payload += "\"sensorKind\":\"soil-capacitive\",";
  payload += "\"hardwareModel\":\"HW-390 Capacitive v2.0.0\",";
  payload += "\"boardModel\":\"NodeMCU ESP8266\",";
  payload += "\"uptimeSeconds\":" + String(now / 1000);
  payload += "}";

  yield();
  int statusCode = http.POST(payload);
  Serial.print("[HTTP] POST ");
  Serial.print(INGEST_ENDPOINT_URL);
  Serial.print(" -> codigo ");
  Serial.println(statusCode);

  if (statusCode > 0) {
    Serial.println("[HTTP] Respuesta: " + http.getString());
  } else {
    Serial.println("[HTTP] Error de red: " + http.errorToString(statusCode));
    Serial.println("       Asegurate de ejecutar 'npm run dev:lan' en web/ y permitir el puerto 3000 en el Firewall.");
  }

  http.end();
  client.stop();
  yield();
}
