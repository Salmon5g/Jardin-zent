# Jardín Zent — Prototipo Web de Monitoreo de Orquídeas

Prototipo web responsive con integración IoT (Industria 4.0) para el monitoreo de humedad relativa del aire (~80 %), temperatura ambiental (18 °C–24 °C noche–día), calendario de riego con recordatorios e historial de mediciones en Firebase Firestore.

---

## Estructura del repositorio

```text
Jardin-zent/
├── INSTRUCCIONES_EQUIPO.md          # Plan de trabajo, roles y avances
├── README.md                        # Esta guía
├── docs/
│   ├── MATRIZ_REQUISITOS.md         # Trazabilidad RF1–RF7 / RF1–RF8 y RNF
│   ├── MODELO_DATOS.md              # Esquema Firestore, contrato JSON y reglas
│   ├── VIABILIDAD_TECNICA.md        # Complejidad, viabilidad Industria 4.0 y originalidad
│   ├── PLAN_PRUEBAS.md              # Casos de prueba CP-01 a CP-12
│   └── diagramas/
│       └── modelo-datos.drawio      # Diagrama editable en diagrams.net (exportar PNG/JPEG)
├── web/                             # Aplicación web Nuxt 4 + Vue 3 + TypeScript
└── firmware/                        # Sketch Arduino/ESP32 y plantilla de secretos
```

---

## 1. Ejecutar el prototipo web (`web/`)

Requisitos previos: **Node.js 20+** y **npm**.

```bash
cd web
npm install
copy .env.example .env
npm run dev
```

Luego abre `http://localhost:3000`.

### Vistas disponibles
- **`/` — Datos en Tiempo Real:** Humedad relativa (%), temperatura (°C), evaluación día/noche y alertas fuera de rango.
- **`/calendario` — Calendario de Riego:** Crear, editar, activar/desactivar y eliminar horarios con recordatorios.
- **`/sensores` — Conectar Sensores:** Guía Wi-Fi/Bluetooth/Simulado, verificación de conexión e instrucciones de solución ante fallos.
- **`/historial` — Historial:** Configuración de frecuencia de registro, gráfica de evolución y tabla de mediciones.

### Comandos útiles en `web/`
- `npm run dev` — servidor de desarrollo.
- `npm run typecheck` — validación de tipos TypeScript.
- `npm run build` — compilación de producción.

---

## 2. Exportar el modelo de datos para el Avance 1

1. Abre [https://app.diagrams.net](https://app.diagrams.net).
2. Selecciona **Abrir diagrama existente** y carga `docs/diagramas/modelo-datos.drawio`.
3. Exporta como **PNG** o **JPEG** para incluirlo junto al bosquejo de Figma en el ZIP del Avance 1.

---

## 3. Cargar el firmware del sensor (`firmware/`)

Consulta [`firmware/README.md`](firmware/README.md) para el inventario de hardware, bibliotecas de Arduino IDE 2 y configuración de `secrets.h` (nunca subas contraseñas Wi-Fi ni tokens reales al repositorio).
