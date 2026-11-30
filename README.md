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

## 1. Cómo levantar la web en `localhost` (para todo el equipo)

No necesitas tener el microcontrolador conectado para abrir y revisar la web en tu computador.

### Requisitos previos
- **Node.js 20 o superior** (incluye `npm`): [https://nodejs.org](https://nodejs.org)
- **Visual Studio Code** y **Git / GitHub Desktop**

### Pasos para abrir el sitio en tu navegador
1. Clona el repositorio (o haz **Pull / Fetch origin** en GitHub Desktop para tener la última versión de `main`):
   ```bash
   git clone https://github.com/Salmon5g/Jardin-zent.git
   cd Jardin-zent/web
   ```
2. Instala las dependencias (solo la primera vez o cuando cambie `package.json`):
   ```bash
   npm install
   ```
3. *(Opcional, solo si quieres conectarte a los datos reales de Firebase)* pide el archivo `.env` por interno al encargado de integración y colócalo dentro de `web/.env`.
   - Si no tienes `web/.env`, la web igual abre y funciona en **modo local** para que puedas trabajar la interfaz sin problemas.
   - **Nunca subas el archivo `.env` a GitHub.**
4. Inicia el servidor local:
   ```bash
   npm run dev
   ```
5. Abre tu navegador en:
   **`http://localhost:3000`**

> **Nota para cuando se usa el sensor físico (NodeMCU ESP8266):** en el PC que recibe las lecturas del microcontrolador por Wi-Fi se debe iniciar con `npm run dev:lan` (expone el puerto `3000` en `0.0.0.0`). Para revisar o diseñar la interfaz en tu PC basta con `npm run dev`.

### Comandos útiles dentro de `web/`
- `npm run dev` — levanta la web en `http://localhost:3000` con recarga automática al guardar cambios.
- `npm run dev:lan` — levanta la web accesible en la red local para el NodeMCU ESP8266.
- `npm run build` — comprueba que la aplicación compila sin errores antes de subir cambios.
  
---

## 2. Vistas disponibles en el prototipo

- **`/` — Datos en Tiempo Real:** Medidor visual de humedad (0–100 %), `ADC crudo`, contador en vivo *"hace X s"*, rangos óptimos editables, próximo riego y centro de alertas recientes.
- **`/calendario` — Calendario de Riego:** Próximo riego con cuenta regresiva, creación/edición/activación/eliminación de horarios y recordatorios automáticos.
- **`/sensores` — Conectar Sensores:** Guía Wi-Fi/Bluetooth, diagnóstico de latido, configuración de nombre/umbral de desconexión e instrucciones de solución ante fallos.
- **`/historial` — Historial:** Selector de frecuencia, filtro por período, estadísticas (promedio/mín/máx/% óptimo), gráfica interactiva con franja óptima y exportación a CSV.

---

## 3. Exportar el modelo de datos (Avance 1)

1. Abre [https://app.diagrams.net](https://app.diagrams.net).
2. Selecciona **Abrir diagrama existente** y carga `docs/diagramas/modelo-datos.drawio`.
3. Exporta como **PNG** o **JPEG**.

---

## 5. Cargar el firmware del sensor (`firmware/`)

Consulta [`firmware/README.md`](firmware/README.md) para el cableado (`A0 / 3V3 / GND`), la calibración aplicada (`ADC_DRY = 785`, `ADC_WET = 308`) y la configuración local de `secrets.h` (ignorado por Git).
