# Matriz de Trazabilidad de Requerimientos — Jardín Zent

Este documento relaciona cada requerimiento del caso **Integración de Competencias II — Etapa III** con su vista/módulo en el prototipo web, el esquema de datos, el avance de entrega y los casos de prueba correspondientes.

> **Nota sobre numeración oficial:** La tabla general del enunciado enumera `RF1–RF7`, mientras que las fichas detalladas omiten `RF5` y desplazan los tres últimos requerimientos a `RF6–RF8` (además, la ficha `RF8` repite por error la descripción de `RF7`, aunque su flujo corresponde a visualización en tiempo real). Aquí se conservan ambos IDs para trazabilidad completa.

---

## 1. Requerimientos Funcionales (RF)

| ID Tabla | ID Ficha | Nombre | Resumen funcional y excepciones | Vista / Módulo | Colección / Fuente | Avance | Casos de prueba | Estado |
|---|---|---|---|---|---|---|---|---|
| **RF1** | **RF1** | Establecer Calendario de Riego | En *"Calendario de Riego"*, configurar días y horas de riego, editar, activar/desactivar, eliminar y guardar. | `/calendario` (`Calendario de Riego`) | `wateringSchedules` | Avance 2 | CP-01, CP-02 | Base creada |
| **RF2** | **RF2** | Notificar Hora de Riego | Verificar calendario configurado y notificar al usuario cuando llegue el momento de regar. | `/calendario` + gestor global de notificaciones | `wateringSchedules`, `alerts` | Avance 2 | CP-03, CP-04 | Base creada |
| **RF3** | **RF3** | Integración de Sensores de Humedad | En *"Conectar Sensores"*, seguir guía de emparejamiento Wi-Fi/BT, verificar conexión y **mostrar instrucciones de solución si falla**. | `/sensores` (`Conectar Sensores`) + `firmware/` | `sensors` + endpoint de ingesta | Avance 3 | CP-05, CP-06 | Base creada |
| **RF4** | **RF4** | Monitorear Nivel de Humedad | Los sensores envían humedad relativa del aire (y temperatura) en tiempo real; el sistema analiza, almacena y **notifica si sale del rango óptimo**. | `/` (`Datos en Tiempo Real`) + `firmware/` | `sensors.lastReading`, `alerts` | Avance 3 | CP-07, CP-08 | Base creada |
| **RF5** | **RF6** | Registro Histórico de Condiciones Ambientales | Seleccionar frecuencia de registro (ej. cada 1 hora), recopilar humedad y temperatura según frecuencia y consultar evolución. | `/historial` (`Historial`) | `settings/greenhouse`, `readings` | Avance 4 | CP-09, CP-10 | Base creada |
| **RF6** | **RF7** | Crear Base de Datos | Diseñar e implementar base de datos para almacenar configuración e historial ambiental continuo. | `docs/MODELO_DATOS.md` + Firebase Firestore | Todas las colecciones + reglas | Avance 1 y 4 | CP-11 | Diseñado |
| **RF7** | **RF8** | Visualización de Datos en Tiempo Real | En *"Datos en Tiempo Real"*, mostrar humedad relativa (%) y temperatura (°C) actuales, hora y estado del microclima para apoyar decisiones. | `/` (`Datos en Tiempo Real`) | `sensors.lastReading`, `settings/greenhouse` | Avance 3 | CP-07, CP-12 | Base creada |

---

## 2. Requerimientos No Funcionales y Transversales (derivados del caso)

| ID | Categoría | Descripción | Criterio de verificación | Documento / Módulo |
|---|---|---|---|---|
| **RNF1** | Usabilidad / Responsive | La aplicación web debe operar correctamente en escritorio y dispositivos móviles. | Pruebas visuales en viewport móvil (`375px`) y escritorio (`1280px+`). | `web/` |
| **RNF2** | Tiempo real y frescura | El panel en vivo debe reflejar nuevas lecturas en segundos y advertir si los datos dejan de actualizarse. | Detección de estado `stale`/`offline` tras superar el umbral configurado. | `/` y `/sensores` |
| **RNF3** | Eficiencia de almacenamiento | Separar última lectura (vista en vivo) del registro histórico periódico para no saturar Firestore. | Actualización en `sensors/{id}` vs inserción controlada en `readings`. | `docs/MODELO_DATOS.md` |
| **RNF4** | Seguridad | No almacenar credenciales Wi-Fi, claves de servicio ni `.env` en el repositorio; aplicar reglas en Firestore. | Revisión de `.gitignore`, `secrets.example.h` y reglas Firestore. | `CP-11`, `.gitignore` |
| **RNF5** | Viabilidad y originalidad | Evaluar complejidad y viabilidad técnica Industria 4.0 proponiendo originalidad tecnológica. | Informe completo y coherente con el prototipo. | `docs/VIABILIDAD_TECNICA.md` |
| **RNF6** | Verificación documentada | Diseñar, ejecutar y documentar pruebas de funcionamiento del sistema con evidencias. | Registro de ejecución y capturas en `docs/PLAN_PRUEBAS.md`. | `docs/PLAN_PRUEBAS.md` |

---

## 3. Registro de supuestos y decisiones pendientes con el docente

| Tema | Supuesto operativo actual | Estado |
|---|---|---|
| Numeración `RF1–RF7` vs `RF1–RF8` | Se documentan ambos códigos en la matriz y se sigue el flujo real de `RF8` (Visualización en tiempo real). | Pendiente confirmación escrita |
| Encabezado Semana 14 ("Avance 4" vs "Avance 3") | Semana 14 = Avance 3 (hardware + tiempo real); Semana 15 = Avance 4 (Firestore + historial + pruebas). | Pendiente confirmación escrita |
| Sensor ambiental (humedad + temperatura) | Se asume sensor ambiental dual (DHT22 / SHT31 / BME280), nunca sensor de humedad de suelo como sustituto. | Por validar al recibir el kit |
| Tolerancia de humedad relativa (~80 %) | Rango óptimo por defecto: **75 %–85 %** (configurable en `settings/greenhouse`). | Definido por el equipo |
| Rango de temperatura (18 °C–24 °C noche–día) | Rango global **18 °C–24 °C**, con referencia nocturna (18–20 °C) y diurna (21–24 °C). | Definido por el equipo |
| Notificaciones de riego (RF2) | Activas mientras la aplicación web está abierta (acorde a la precondición de todas las fichas) + Web Notifications opcionales. | Pendiente confirmar si exige segundo plano |
| Plataforma de entrega | Aplicación web responsive en Nuxt/Vue/TypeScript (no APK Android). | Pendiente ratificación |
