# Jardín Zent — Prototipo Web de Monitoreo de Orquídeas

Prototipo web responsive con integración IoT (Industria 4.0) para el monitoreo en tiempo real de humedad con **NodeMCU ESP8266 + sensor capacitivo HW-390 V2.0.0**, calendario de riego con recordatorios e historial de mediciones en **Firebase Firestore**.

---

## Estructura del repositorio

```text
Jardin-zent/
├── INSTRUCCIONES_EQUIPO.md          # Plan de trabajo, roles y avances
├── README.md                        # Esta guía
├── firestore.rules                  # Reglas de seguridad de Firestore
├── docs/
│   ├── MATRIZ_REQUISITOS.md         # Trazabilidad RF1–RF7 / RF1–RF8 y RNF
│   ├── MODELO_DATOS.md              # Esquema Firestore y contrato JSON real
│   ├── VIABILIDAD_TECNICA.md        # Complejidad, viabilidad Industria 4.0 y originalidad
│   ├── PLAN_PRUEBAS.md              # Casos de prueba CP-01 a CP-12 y checklist de evidencias
│   └── diagramas/
│       └── modelo-datos.drawio      # Diagrama editable en diagrams.net (exportar PNG/JPEG)
├── web/                             # Aplicación web Nuxt 4 + Vue 3 + TypeScript
└── firmware/                        # Sketch NodeMCU ESP8266 + HW-390 y plantilla de secretos
```

---

## 1. Ejecutar el prototipo web (`web/`)

Requisitos previos: **Node.js 20+** y **npm**.

```bash
cd web
npm install
copy .env.example .env
npm run dev:lan
```

Luego abre `http://localhost:3000`. *(Usar `npm run dev:lan` expone el puerto `3000` en `0.0.0.0` para que el NodeMCU ESP8266 envíe lecturas vía Wi-Fi a `POST /api/readings`.)*

### Vistas disponibles
- **`/` — Datos en Tiempo Real:** Medidor visual de humedad (0–100 %), `ADC crudo`, contador en vivo *"hace X s"*, rangos óptimos editables, próximo riego y centro de alertas recientes.
- **`/calendario` — Calendario de Riego:** Próximo riego con cuenta regresiva, CRUD de horarios, activación/desactivación y recordatorios automáticos.
- **`/sensores` — Conectar Sensores:** Guía Wi-Fi/Bluetooth, diagnóstico de latido, configuración de nombre/umbral de desconexión e instrucciones de solución ante fallos.
- **`/historial` — Historial:** Selector de frecuencia (aplicado al instante), filtro por período, estadísticas (promedio/mín/máx/% óptimo), gráfica SVG interactiva con franja óptima y exportación a CSV.

### Comandos útiles en `web/`
- `npm run dev:lan` — servidor de desarrollo accesible desde la red local (para el ESP8266).
- `npm run dev` — servidor de desarrollo solo local.
- `npm run typecheck` — validación de tipos TypeScript.
- `npm run build` — compilación de producción.

---

## 2. Exportar el modelo de datos para el Avance 1

1. Abre [https://app.diagrams.net](https://app.diagrams.net).
2. Selecciona **Abrir diagrama existente** y carga `docs/diagramas/modelo-datos.drawio`.
3. Exporta como **PNG** o **JPEG**.

---

## 3. Cargar el firmware del sensor (`firmware/`)

Consulta [`firmware/README.md`](firmware/README.md) para el cableado (`A0 / 3V3 / GND`), la calibración aplicada (`ADC_DRY = 785`, `ADC_WET = 308`) y la configuración de `secrets.h` (ignorado por Git).
