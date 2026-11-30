# Plan de trabajo para el prototipo web de monitoreo de orquídeas (Jardín Zent)

Guía de trabajo para coordinar el desarrollo del prototipo web de monitoreo de orquídeas y sus entregas por avance. El nombre final del sitio (tentativamente **Jardín Zent**) y algunos detalles técnicos de hardware quedan sujetos a confirmación del equipo y del docente.

## Objetivo y alcance

Construir un prototipo web responsive para apoyar el cuidado de orquídeas en invernadero. Debe permitir:

- Configurar un **calendario de riego** y mostrar **recordatorios** cuando corresponda regar.
- Integrar y verificar la conexión de sensores ambientales a través de **Wi-Fi o Bluetooth**, incluyendo un módulo **`Conectar Sensores`** con guía paso a paso y solución de problemas ante fallos.
- Recibir y mostrar **datos en tiempo real** de **humedad relativa del aire** y **temperatura**, advirtiendo cuando las condiciones se alejen de los rangos óptimos.
- Consultar y almacenar un **historial de mediciones** en base de datos con una frecuencia seleccionada por el usuario (por ejemplo, cada 1 hora).
- Evaluar la **complejidad y viabilidad técnica** (tecnologías emergentes Industria 4.0) incorporando una propuesta de **originalidad** en la combinación de elementos tecnológicos, y documentar las **pruebas de funcionamiento**.

El caso entrega como referencia una **humedad relativa cercana al 80 %** (rango operativo sugerido: 75 %–85 %, configurable) y **temperaturas entre 18 °C y 24 °C (noche – día)**. El prototipo debe medir condiciones ambientales; un sensor de humedad de suelo, por sí solo, no mide la humedad relativa del aire solicitada.

El requerimiento habla de recordatorios de riego y monitoreo. No solicita activar automáticamente una bomba o válvula; no agreguen actuadores a menos que el docente amplíe el alcance.

## Mapa de pantallas y navegación acordado

Para alinear el prototipo con los flujos literales de las fichas de requerimientos, la aplicación web organiza sus vistas en cuatro secciones principales:

1. **`Datos en Tiempo Real`** (`/`): panel principal con última lectura de humedad relativa (%) y temperatura (°C), hora de actualización, estado del microclima (óptimo / precaución / crítico según ciclo día-noche), alertas fuera de rango y estado de conexión del sensor.
2. **`Calendario de Riego`** (`/calendario`): creación, edición, activación/desactivación y eliminación de horarios de riego, más notificaciones/recordatorios al llegar la hora programada.
3. **`Conectar Sensores`** (`/sensores`): asistente de emparejamiento (Wi-Fi o Bluetooth), verificación de conexión/latido del sensor, diagnóstico guiado con instrucciones de solución cuando la conexión falla y control de modo simulado para pruebas sin hardware.
4. **`Historial`** (`/historial`): selección de frecuencia de registro (por ejemplo, 15 min, 30 min, 1 hora), gráfica de evolución de humedad y temperatura, tabla filtrable y exportación/resumen de registros.

## Matriz resumida de requerimientos (`RF1–RF7` / fichas `RF1–RF8`)

> El detalle completo de trazabilidad, pruebas y evidencias vive en [`docs/MATRIZ_REQUISITOS.md`](docs/MATRIZ_REQUISITOS.md).

| ID Tabla | ID Ficha | Requerimiento | Vista / Módulo | Avance |
|---|---|---|---|---|
| RF1 | RF1 | Establecer Calendario de Riego | `Calendario de Riego` | Avance 2 |
| RF2 | RF2 | Notificar Hora de Riego | `Calendario de Riego` + sistema de avisos | Avance 2 |
| RF3 | RF3 | Integración de Sensores de Humedad (Wi-Fi/BT + solución de fallos) | `Conectar Sensores` + firmware | Avance 3 |
| RF4 | RF4 | Monitorear Nivel de Humedad (y alertas fuera de rango) | Firmware + ingesta + `Datos en Tiempo Real` | Avance 3 |
| RF5 | RF6 | Registro Histórico de Condiciones Ambientales (frecuencia elegida) | `Historial` + Firestore | Avance 4 |
| RF6 | RF7 | Crear Base de Datos | Firestore (`docs/MODELO_DATOS.md`) | Avance 1 y 4 |
| RF7 | RF8 | Visualización de Datos en Tiempo Real (humedad y temperatura) | `Datos en Tiempo Real` | Avance 3 |

## Herramientas y decisiones iniciales

- **Aplicación web (`web/`):** Visual Studio Code, Nuxt, Vue y TypeScript. Los documentos y precondiciones de todas las fichas confirman que es una aplicación web. Usen Android Studio solo si el docente confirma explícitamente que también se debe entregar una aplicación Android nativa o un APK.
- **Firmware (`firmware/`):** Arduino IDE 2 y su monitor serial, una vez identificado el modelo de placa. El equipo debe confirmar si la placa tiene Wi-Fi o Bluetooth y que el sensor mida humedad relativa del aire y temperatura (por ejemplo, DHT22, SHT31 o BME280).
- **Datos:** Firebase Firestore. El modelo separa configuración (horarios, frecuencia y rangos), dispositivos/sensores (estado y última lectura para la vista en vivo) y la colección de lecturas históricas. Ver contrato en [`docs/MODELO_DATOS.md`](docs/MODELO_DATOS.md).
- **Interfaz y diagramas (`docs/`):** Figma para el bosquejo de pantallas y diagrams.net para el modelo de datos y la arquitectura entre sensor, base de datos y sitio.
- **Colaboración:** GitHub y GitHub Desktop. Trabajar en ramas por funcionalidad y revisar antes de integrar cambios a `main`. No subir contraseñas Wi-Fi, claves privadas, archivos `.env` ni credenciales de servicio.

### Estructura del repositorio

```text
Jardin-zent/
├── INSTRUCCIONES_EQUIPO.md   # Plan de trabajo y reglas generales
├── README.md                 # Guía rápida de instalación, ejecución y carga de firmware
├── docs/                     # Documentación de avances, diagramas, viabilidad y pruebas
│   ├── MATRIZ_REQUISITOS.md  # Trazabilidad RF1–RF7 / RF1–RF8 y evidencias
│   ├── MODELO_DATOS.md       # Esquema Firestore, contrato JSON y reglas de seguridad
│   ├── VIABILIDAD_TECNICA.md # Análisis de complejidad, viabilidad Industria 4.0 y originalidad
│   ├── PLAN_PRUEBAS.md       # Casos de prueba de funcionamiento y plantilla de evidencias
│   └── diagramas/            # Archivos editables (.drawio) y exportables del modelo de datos
├── web/                      # Prototipo web responsive en Nuxt + Vue + TypeScript
└── firmware/                 # Código Arduino/ESP32, inventario de hardware y secretos de ejemplo
```

### Flujo de datos a validar con el kit

Como hipótesis, el sensor envía humedad y temperatura a la placa; la placa transmite la lectura al sistema (idealmente mediante un endpoint intermedio o puente local para no exponer claves de servicio); Firestore guarda la información y Nuxt la muestra. La vía concreta —Wi-Fi, Bluetooth o puente serial— depende de la placa que recibirán. No expongan claves privadas dentro del firmware ni del código público del navegador.

Mantengan separadas dos necesidades: actualizar la última lectura para que el panel `Datos en Tiempo Real` se sienta en vivo y guardar lecturas en el historial con la frecuencia seleccionada por el usuario.

Para la primera versión, implementen el recordatorio mientras la aplicación web está abierta (acorde a la precondición *"El usuario accede a la aplicación web"*). Si el profesor pide avisos incluso con el navegador cerrado, confirmen ese alcance antes: las notificaciones web en segundo plano requieren configuración adicional (Service Worker / Web Push + programador en servidor).

## Instrucciones por integrante

### Integrante 1 — Requisitos, coordinación e integración

1. Crear y mantener la lista de tareas del equipo y el orden de implementación.
2. Mantener la matriz de trazabilidad (`docs/MATRIZ_REQUISITOS.md`) que relaciona cada requisito (`RF1–RF7` / `RF1–RF8`) con su pantalla o módulo y evidencia de prueba.
3. Registrar las decisiones pendientes: tipo de aplicación, sensor y placa, conexión del sensor, frecuencia del historial y alcance de las notificaciones.
4. Coordinar el informe de **evaluación de complejidad, viabilidad técnica y originalidad** (`docs/VIABILIDAD_TECNICA.md`) para el Avance 1.
5. Coordinar revisiones de código y la integración de las ramas, revisando que `main` pueda ejecutarse antes de cada entrega.
6. Preparar el plan de pruebas (`docs/PLAN_PRUEBAS.md`) y reunir las evidencias que irán en el ZIP de cada avance.
7. Consultar al docente las inconsistencias de numeración y conservar por escrito la respuesta.

**Entregables:** lista de tareas, matriz de requisitos, viabilidad técnica, plan de pruebas y ZIP final de evidencias por avance.

### Integrante 2 — Diseño y estructura de la interfaz

1. Preparar el bosquejo de la interfaz en Figma cubriendo las cuatro vistas: `Datos en Tiempo Real`, `Calendario de Riego`, `Conectar Sensores` e `Historial`.
2. Para el Avance 1, exportar el bosquejo como PNG o JPEG.
3. Crear la estructura de páginas y componentes responsive en Nuxt/Vue, con TypeScript.
4. Acordar con el Integrante 6 los espacios para lectura actual, estado del sensor, alertas, asistente de conexión y gráfico histórico.
5. Comprobar que las pantallas se entiendan en computador y en un celular.

**Entregables:** bosquejo exportado, estructura web y componentes de interfaz.

### Integrante 3 — Calendario y recordatorios de riego

1. Crear la interfaz de `Calendario de Riego` para agregar, editar, desactivar y eliminar horarios.
2. Guardar la configuración del calendario en el almacenamiento acordado con el Integrante 5.
3. Implementar el aviso cuando llegue la fecha y hora programadas (alerta en pantalla + soporte opcional de notificaciones del navegador).
4. Probar días, horas, horarios desactivados y reinicio o recarga del sitio.
5. Aclarar con el Integrante 1 si el prototipo debe avisar solo mientras está abierto o también en segundo plano.

**Entregables:** calendario funcional, recordatorios y evidencia de pruebas para el Avance 2.

### Integrante 4 — Placa, sensores y firmware

1. Al recibir el kit, anotar el modelo exacto de la placa y de cada sensor, junto con sus conexiones y bibliotecas necesarias.
2. Confirmar que el sensor mide humedad relativa del aire y temperatura. No tratar una lectura de humedad del suelo como equivalente.
3. Conectar el sensor con cuidado y mostrar lecturas válidas en el monitor serial del Arduino IDE.
4. Registrar unidades, valores esperados, errores de lectura, cómo se detecta una desconexión y los pasos de solución de fallos para la vista `Conectar Sensores`.
5. Acordar con el Integrante 5 el formato de los datos (`docs/MODELO_DATOS.md`) y el método de transmisión antes de integrar la nube.
6. Guardar el código del firmware en `firmware/`, sin incluir contraseñas ni claves (usar `secrets.example.h`).

**Entregables:** lectura por consola, firmware comentado, inventario del hardware y evidencia de integración para el Avance 3.

### Integrante 5 — Firestore y recepción de datos

1. Crear el proyecto Firebase y preparar Firestore con el modelo acordado en `docs/MODELO_DATOS.md`.
2. Diseñar las colecciones/documentos para configuración, sensores/última lectura e historial. Incluir identificador del sensor, humedad, temperatura y fecha/hora.
3. Configurar reglas de seguridad para limitar quién puede leer y escribir los datos.
4. Implementar y documentar la vía entre la placa y Firestore según el hardware disponible (y el chequeo de estado para `Conectar Sensores`).
5. Permitir que el sitio obtenga la última lectura y consulte el historial.
6. Probar primero con datos de ejemplo para que el equipo de interfaz pueda avanzar antes de tener el sensor conectado.

**Entregables:** diagrama del modelo de datos, configuración Firestore, reglas y recepción de lecturas.

### Integrante 6 — Monitoreo, alertas e historial visible

1. Construir la vista `Datos en Tiempo Real` con la última humedad, temperatura y hora de la lectura.
2. Indicar visualmente si la humedad está cerca del objetivo (~80 %) y si la temperatura sale del rango del caso (18 °C–24 °C, noche–día), disparando notificaciones cuando esté fuera de rango (excepción RF4).
3. Mostrar el estado de conexión, avisar si los datos dejaron de actualizarse y colaborar con el flujo `Conectar Sensores` (verificación y guía de solución ante fallo, RF3).
4. Crear una gráfica y tabla sencilla en `Historial` y aplicar la frecuencia elegida por el usuario (RF5/RF6).
5. Coordinar el formato de lectura con los Integrantes 4 y 5; no inventar campos distintos a los acordados.
6. Probar la vista con datos simulados y luego con lecturas reales.

**Entregables:** monitoreo en vivo, alertas visuales, diagnóstico de conexión e historial consultable.

## Secuencia de avances

| Hito | Trabajo y evidencia |
|---|---|
| Preparación del equipo | Crear repositorio, estructura base y tablero de tareas. Al recibir el kit, identificar placa y sensor y probar una lectura por consola. Si el hardware aún no está listo, usar datos simulados en la web. |
| Avance 1 — Semana 12 | Evaluar **complejidad, viabilidad técnica y originalidad**, preparar bosquejo web en PNG/JPEG (4 vistas) y modelo de base de datos en imagen (exportado desde `docs/diagramas/`). Reunir las evidencias en un ZIP. El Integrante 5 puede iniciar el esquema de Firestore aunque la pauta solicite el modelo como evidencia. |
| Avance 2 — Semana 13 | Implementar `Calendario de Riego` y recordatorios (RF1–RF2). Presentar el flujo funcional y sus pruebas en un ZIP. |
| Avance 3 — Semana 14 | Integrar sensor y microcontrolador, vista `Conectar Sensores` con manejo de fallos, observar lecturas por consola, detectar valores fuera de rango y mostrar `Datos en Tiempo Real` (RF3, RF4, RF7/RF8). Reunir evidencias en un ZIP. |
| Avance 4 — Semana 15 | Completar Firestore y guardar/consultar `Historial` con la frecuencia seleccionada (RF5/RF6 y RF6/RF7). Ejecutar y documentar pruebas de funcionamiento. Reunir evidencias en un ZIP. |

Construyan la base de datos antes del Avance 4 para habilitar las integraciones previas; en ese avance se debe completar y demostrar el registro histórico solicitado.

## Pruebas mínimas del prototipo

- Guardar, editar, desactivar y eliminar horarios en `Calendario de Riego`, comprobando que el recordatorio aparece a la hora definida y persiste tras recargar.
- Ejecutar el flujo `Conectar Sensores`, verificar la conexión y comprobar que ante un fallo se muestran instrucciones claras de solución.
- Mostrar en `Datos en Tiempo Real` mediciones de humedad relativa (%) y temperatura (°C) con su hora de actualización.
- Comprobar qué ocurre cuando una lectura sale de los rangos óptimos (alerta/notificación), cuando el sensor se desconecta y cuando los datos están desactualizados.
- Confirmar que `Historial` guarda lecturas según la frecuencia configurada y que pueden consultarse y graficarse.
- Revisar reglas de Firestore y verificar que el sitio y el firmware no dependan de credenciales privadas incluidas en el repositorio.
- Guardar capturas, resultados y observaciones en `docs/PLAN_PRUEBAS.md` para documentar las pruebas pedidas en el caso.

## Uso de GitHub Desktop

1. Mantener `main` como versión integrable y ejecutable.
2. Abrir una rama por funcionalidad, por ejemplo: `calendario`, `conectar-sensores`, `firmware-sensor`, `firestore` o `historial`.
3. Hacer commits pequeños con mensajes que expliquen el cambio.
4. Antes de integrar, sincronizar la rama, revisar el cambio y probarlo con datos de ejemplo.
5. No subir carpetas generadas como `node_modules`, `.nuxt`, `.output` ni archivos de secretos (`.env`, `secrets.h`).
6. Mantener actualizado el `README.md` con los pasos para instalar dependencias, ejecutar el sitio y cargar el firmware.

## Aclaraciones para el docente

- El documento de requisitos enumera `RF1–RF7` en la tabla general, pero las fichas detalladas omiten `RF5` y desplazan historial, base de datos y visualización a `RF6–RF8`. La descripción de la ficha `RF8` también repite por error el texto de crear la base de datos.
- La pauta de la semana 14 tiene un encabezado que indica Avance 4, aunque su desarrollo dice Avance 3. El plan de este archivo sigue la secuencia del desarrollo semanal: semana 14 como Avance 3 y semana 15 como Avance 4.
- Confirmar que el sensor del kit mida temperatura además de humedad relativa del aire, porque el caso y las fichas `RF6`/`RF8` mencionan ambas variables.
- Confirmar si el recordatorio debe funcionar con el navegador cerrado y ratificar que el entregable es una aplicación web (como indican las precondiciones de todas las fichas) y no una aplicación Android nativa.

Hasta recibir esas respuestas, el equipo puede avanzar con el prototipo web, los diagramas, la documentación del Avance 1, datos simulados y la prueba del hardware.
