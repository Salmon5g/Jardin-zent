# Plan de trabajo para el prototipo web de monitoreo de orquídeas

Guía inicial para repartir el trabajo entre seis integrantes y coordinar los avances del curso. El nombre final del sitio y algunos detalles técnicos quedan pendientes de acuerdo del equipo y de la confirmación del docente.

## Objetivo y alcance

Construir un prototipo web responsive para apoyar el cuidado de orquídeas en invernadero. Debe permitir configurar un calendario de riego, mostrar recordatorios, recibir mediciones de humedad relativa del aire y temperatura, advertir cuando las condiciones se alejen de los rangos definidos y consultar un historial de mediciones.

El caso entrega como referencia una humedad relativa cercana al 80 % y temperaturas entre 18 °C y 24 °C. El prototipo debe medir condiciones ambientales. Un sensor de humedad de suelo, por sí solo, no mide la humedad del aire solicitada.

El requerimiento habla de recordatorios de riego y monitoreo. No solicita activar automáticamente una bomba o válvula; no agreguen actuadores a menos que el docente amplíe el alcance.

## Herramientas y decisiones iniciales

- **Aplicación web:** Visual Studio Code, Nuxt, Vue y TypeScript. Los documentos piden un prototipo web. Usen Android Studio solo si el docente confirma que también se debe entregar una aplicación Android nativa o un APK.
- **Firmware:** Arduino IDE 2 y su monitor serial, una vez identificado el modelo de placa. El equipo debe confirmar si la placa tiene Wi-Fi o Bluetooth y si el sensor mide humedad relativa y temperatura.
- **Datos:** Firebase Firestore. Como propuesta inicial, separen la configuración (horarios, frecuencia y rangos), la última lectura para la vista en vivo y la colección de lecturas históricas.
- **Interfaz y diagramas:** Figma para el bosquejo de pantallas y diagrams.net para el modelo de datos y el flujo entre sensor, base de datos y sitio.
- **Colaboración:** GitHub y GitHub Desktop. Cada integrante trabaja en una rama por funcionalidad y solicita revisión antes de integrar cambios a main. No suban contraseñas Wi-Fi, claves privadas, archivos .env ni credenciales de servicio.

### Flujo de datos a validar con el kit

Como hipótesis, el sensor envía humedad y temperatura a la placa; la placa transmite una lectura al sistema; Firestore guarda la información y Nuxt la muestra. La vía concreta —Wi-Fi, Bluetooth o un servicio intermedio— depende de la placa que recibirán. No expongan claves privadas dentro del firmware ni del código público del navegador.

Mantengan separadas dos necesidades: actualizar la última lectura para que el panel se sienta en vivo y guardar lecturas en el historial con la frecuencia seleccionada por el usuario.

Para la primera versión, implementen el recordatorio mientras el sitio está abierto. Si el profesor pide avisos incluso con el navegador cerrado, confirmen ese alcance antes: las notificaciones web en segundo plano requieren más configuración y un servicio que las programe y envíe.

## Instrucciones por integrante

### Integrante 1 — Requisitos, coordinación e integración

1. Crear y mantener la lista de tareas del equipo y el orden de implementación.
2. Construir una matriz que relacione cada requisito con su responsable, pantalla o módulo y evidencia de prueba.
3. Registrar las decisiones pendientes: tipo de aplicación, sensor y placa, conexión del sensor, frecuencia del historial y alcance de las notificaciones.
4. Coordinar revisiones de código y la integración de las ramas. Revisar que la versión de main pueda ejecutarse antes de cada entrega.
5. Preparar el plan de pruebas y reunir las evidencias que irán en el ZIP de cada avance.
6. Consultar al docente las inconsistencias de numeración y conservar por escrito la respuesta.

**Entregables:** lista de tareas, matriz de requisitos, plan de pruebas y ZIP final de evidencias por avance.

### Integrante 2 — Diseño y estructura de la interfaz

1. Preparar el bosquejo de la interfaz en Figma: panel principal, calendario de riego y vista de historial.
2. Para el Avance 1, exportar el bosquejo como PNG o JPEG.
3. Crear la estructura de páginas y componentes responsive en Nuxt/Vue, con TypeScript.
4. Acordar con el Integrante 6 los espacios para lectura actual, estado del sensor, alertas y gráfico histórico.
5. Comprobar que las pantallas se entiendan en computador y en un celular.

**Entregables:** bosquejo exportado, estructura web y componentes de interfaz.

### Integrante 3 — Calendario y recordatorios de riego

1. Crear la interfaz para agregar, editar, desactivar y eliminar horarios.
2. Guardar la configuración del calendario en el almacenamiento acordado con el Integrante 5.
3. Implementar el aviso cuando llegue la fecha y hora programadas.
4. Probar días, horas, horarios desactivados y reinicio o recarga del sitio.
5. Aclarar con el Integrante 1 si el prototipo debe avisar solo mientras está abierto o también en segundo plano.

**Entregables:** calendario funcional, recordatorios y evidencia de pruebas para el Avance 2.

### Integrante 4 — Placa, sensores y firmware

1. Al recibir el kit, anotar el modelo exacto de la placa y de cada sensor, junto con sus conexiones y bibliotecas necesarias.
2. Confirmar que el sensor mide humedad relativa del aire y temperatura. No tratar una lectura de humedad del suelo como equivalente.
3. Conectar el sensor con cuidado y mostrar lecturas válidas en el monitor serial del Arduino IDE.
4. Registrar unidades, valores esperados, errores de lectura y cómo se detecta una desconexión.
5. Acordar con el Integrante 5 el formato de los datos y el método de transmisión antes de integrar la nube.
6. Guardar el código del firmware en el repositorio, sin incluir contraseñas ni claves.

**Entregables:** lectura por consola, firmware comentado, inventario del hardware y evidencia de integración para el Avance 3.

### Integrante 5 — Firestore y recepción de datos

1. Crear el proyecto Firebase y preparar Firestore con el modelo acordado.
2. Diseñar las colecciones o documentos para configuración, última lectura e historial. Incluir identificador del sensor, humedad, temperatura y fecha/hora.
3. Configurar reglas de seguridad para limitar quién puede leer y escribir los datos.
4. Implementar y documentar la vía entre la placa y Firestore según el hardware disponible.
5. Permitir que el sitio obtenga la última lectura y consulte el historial.
6. Probar primero con datos de ejemplo para que el equipo de interfaz pueda avanzar antes de tener el sensor conectado.

**Entregables:** diagrama del modelo de datos, configuración Firestore, reglas y recepción de lecturas.

### Integrante 6 — Monitoreo, alertas e historial visible

1. Construir el panel que muestra la última humedad y temperatura y la hora de la lectura.
2. Indicar visualmente si la humedad está cerca del objetivo y si la temperatura sale del rango entregado por el caso.
3. Mostrar el estado de conexión o avisar si los datos dejaron de actualizarse.
4. Crear una gráfica o vista sencilla del historial y aplicar la frecuencia elegida por el usuario.
5. Coordinar el formato de lectura con los Integrantes 4 y 5; no inventar campos distintos a los acordados.
6. Probar la vista con datos simulados y luego con lecturas reales.

**Entregables:** monitoreo en vivo, alertas visuales e historial consultable.

## Secuencia de avances

| Hito | Trabajo y evidencia |
|---|---|
| Preparación del equipo | Crear repositorio y tablero de tareas. Al recibir el kit, identificar placa y sensor y probar una lectura por consola. Si el hardware aún no está listo, usar datos simulados en la web. |
| Avance 1 — Semana 12 | Evaluar viabilidad, preparar bosquejo web en PNG/JPEG y modelo de base de datos en imagen. Reunir ambas evidencias en un ZIP. El Integrante 5 puede iniciar el esquema de Firestore aunque la pauta solicite el modelo como evidencia. |
| Avance 2 — Semana 13 | Implementar calendario de riego y recordatorios. Presentar el flujo funcional y sus pruebas en un ZIP. |
| Avance 3 — Semana 14 | Integrar sensor y microcontrolador, observar lecturas por consola, detectar valores fuera de rango y mostrar datos en tiempo real. Reunir evidencias en un ZIP. |
| Avance 4 — Semana 15 | Completar Firestore y guardar el historial con la frecuencia seleccionada. Ejecutar y documentar pruebas de funcionamiento. Reunir evidencias en un ZIP. |

Construyan la base de datos antes del Avance 4 para habilitar las integraciones previas; en ese avance se debe completar y demostrar el registro histórico solicitado.

## Pruebas mínimas del prototipo

- Guardar y modificar un calendario de riego, y comprobar que el recordatorio aparece a la hora definida.
- Mostrar mediciones de humedad y temperatura con sus unidades y hora.
- Comprobar qué ocurre cuando una lectura supera los rangos, cuando el sensor se desconecta y cuando los datos están desactualizados.
- Confirmar que el historial guarda lecturas según la frecuencia configurada y que pueden consultarse.
- Revisar reglas de Firestore y verificar que el sitio no dependa de credenciales privadas incluidas en el repositorio.
- Guardar capturas, resultados y observaciones para documentar las pruebas pedidas en el caso.

## Uso de GitHub Desktop

1. Mantener main como versión integrable y ejecutable.
2. Abrir una rama por funcionalidad, por ejemplo: calendario, firmware-sensor, firestore o historial.
3. Hacer commits pequeños con mensajes que expliquen el cambio.
4. Antes de integrar, sincronizar la rama, revisar el cambio y probarlo con datos de ejemplo.
5. No subir carpetas generadas como node_modules ni archivos de secretos.
6. Mantener un README con los pasos para instalar dependencias, ejecutar el sitio y cargar el firmware.

## Aclaraciones para el docente

- El documento de requisitos enumera RF1–RF7, pero las fichas detalladas desplazan historial, base de datos y visualización hasta RF6–RF8. La descripción de la ficha RF8 también parece repetir por error el texto de crear la base de datos.
- La pauta de la semana 14 tiene un encabezado que indica Avance 4, aunque su desarrollo dice Avance 3. El plan de este archivo sigue la secuencia del desarrollo semanal: semana 14 como Avance 3 y semana 15 como Avance 4.
- Confirmar que el sensor mida temperatura además de humedad, porque el caso menciona ambas variables.
- Confirmar si el recordatorio debe funcionar con el navegador cerrado y si se espera una web o una aplicación Android nativa.

Hasta recibir esas respuestas, el equipo puede avanzar con el prototipo web, los diagramas, datos simulados y la prueba del hardware.
