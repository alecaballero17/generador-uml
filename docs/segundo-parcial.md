# Verificación de los criterios de ambos parciales

Proyecto individual GeneradorUML. La fotografía corregida del cuestionario del segundo parcial establece los criterios de aceptación vigentes. El registro anterior de calidad, dataset, estándar de codificación y prácticas de gestión aporta evidencia complementaria. Para el primer parcial se utiliza la reconstrucción de requisitos conservada en el expediente PUDS, pendiente de confirmar contra la hoja original.

## Matriz de los diez criterios

| Parcial y criterio | Evidencia disponible | Estado de aceptación |
|---|---|---|
| 1.1 Producto completo | Editor, generación, intercambio, backend y Android comprobados | Funciones principales operativas; aceptación integral por demostrar. |
| 1.2 Modelado manual, IA y fotos | Editor, propuestas, OCR y revisión del resultado | Implementado; precisión manuscrita depende de la imagen. |
| 1.3 Intercambio con Architect | XMI ida y vuelta, clase de asociación y multiplicidades | Probado en Enterprise Architect y API. |
| 1.4 Backend CRUD y Postman | Spring Boot, PostgreSQL, colección Newman y Android físico | Probado en el dominio de ventas. |
| 1.5 Documentación según Proceso Unificado y objetivo APK | Expediente PUDS, informe, generación Flutter y APK instalada | Evidencias disponibles; confirmar formulación literal del primer parcial. |
| 2.1 Producto completamente terminado | Pruebas automatizadas, generación, colaboración, Android y despliegue | Verificado dentro del alcance implementado. |
| 2.2 Notación de clases UML 2.5 o superior al 100 % | Clases, interfaces, atributos, operaciones, asociaciones, agregación, composición, generalización, realización, dependencia y clase de asociación | Subconjunto UML 2.5.1; no se acredita cobertura del estándar completo. |
| 2.3 IA local como desarrollador colaborativo simultáneo | Intérprete de comandos en el navegador, botón de propuesta local, historial compartido y prueba de dos solicitudes simultáneas | Propuestas locales de un conjunto de comandos admitidos; los cambios se aplican con autorización y revisión vigente. |
| 2.4 Documentación PUDS y UML 2.5+ | Fases, requisitos, casos de uso, diseño, implementación y pruebas; fuentes de diagramas editables | Expediente actualizado. Publicación en plataforma académica requiere acción del estudiante. |
| 2.5 Fotografía, edición mediante IA e intercambio hacia Architect | OCR y Gemini, revisión del borrador, propuestas de edición, exportación e importación XMI | Flujo probado previamente; repetir en la defensa. |

## Proceso Unificado de Desarrollo de Software (PUDS)

La organización principal del informe sigue el Proceso Unificado de Desarrollo de Software. Las fases son Inicio, Elaboración, Construcción y Transición. Se distinguen de los dos ciclos académicos y se identifican los incrementos verificables sin atribuir fechas o actividades históricas no registradas.

| Fase | Disciplina y artefactos verificables | Evidencia de salida |
|---|---|---|
| Inicio | Visión, alcance, actores, requisitos, riesgos y casos de uso | Definición del producto y matriz de criterios. |
| Elaboración | Modelo de dominio, metamodelo UML, arquitectura, componentes, secuencias y contratos | Diagramas editables, arquitectura y validación. |
| Construcción | Implementación iterativa del editor, colaboración, IA, OCR, adaptadores y generadores | Código fuente, pruebas automatizadas e incrementos Git. |
| Transición | Despliegue, manual, generación e instalación de APK, pruebas físicas y recuperación | Render, APK de negocio, APK de seguimiento, informe y códigos QR. |

La IA local colaborativa se ejecuta en el navegador mediante el intérprete de comandos UML y comparte las propuestas en el historial del proyecto. Dos participantes pueden generar propuestas simultáneamente sobre la misma revisión. La aplicación comprueba la revisión y exige confirmación explícita antes de modificar el modelo. Si una propuesta queda desactualizada tras aplicar otra, se solicita nuevamente. Gemini sigue disponible como asistente en línea de lenguaje natural. El clasificador de intención entrenado orienta la selección de la acción; no equivale a un modelo conversacional generativo local.

## 1. Calidad del producto y aceptación

| Recorrido | Resultado observado y evidencia |
|---|---|
| Editor web local y público | `/api/health` responde HTTP 200 en ambos. El editor local abrió un proyecto y el chat. |
| Modelo del simulacro | Cinco clases, quince atributos y tres asociaciones. Validación sin errores ni advertencias. |
| Generación | La APK compilada el 10 de noviembre coincide con el JSON del simulacro. El comparador local detectó una modificación del modelo. |
| Exportación sin SDK Flutter | Se corrigió el error 500 detectado en Render al generar código. La prueba automatizada sin SDK entrega Spring Boot, Flutter, Postman y el preparador de plataformas. Se verificó que este preparador conserva las fuentes y configura los permisos Android al ejecutarlo en la computadora. |
| CRUD generado | Backend Spring Boot con perfil de demostración H2. Se crearon las cinco entidades, se verificó la referencia y el atributo `observaciones` de Venta, y se eliminaron los registros de prueba. En Android se creó, consultó, editó y eliminó Vendedor. |
| APK de seguimiento | Compilación e instalación físicas. Seguimiento USB y Render, recepción de revisión y notificación FCM en segundo plano, y apertura desde el aviso en Render después de configurar el secreto de Firebase. |
| IA en línea | La misma solicitud de agregar `referencia: String` a Venta produjo una propuesta de cambio tanto desde localhost como en Render. |
| IA local entrenada | Clasificador de intención en el chat del equipo, evaluación reproducible en el apartado 3. |
| Regresión | 144 casos Python y 25 suites JavaScript aprobados. Advertencias de deprecación de dependencias Python registradas. |

El intercambio XMI con Enterprise Architect, CRUD con PostgreSQL y restauración Drive tienen evidencia de noviembre. Deben poder repetirse durante la demostración. La aplicación CRUD de negocio se ejecuta con su backend local en 8087. Render publica el editor y las funciones que admite el entorno público. La compilación Android utiliza las herramientas instaladas localmente.

## 2. Factores de calidad y actividades

Se conserva el modelo de once factores de McCall como evidencia complementaria de calidad del producto. El cuestionario corregido no exige un modelo de factores específico.

| Factor | Actividad explícita y evidencia | Alcance pendiente |
|---|---|---|
| Corrección | Validar modelo, comparar APK con su fuente y comprobar CRUD y referencias. Resultado favorable en el caso Ventas. | Aceptación de nuevos dominios. |
| Fiabilidad | Pruebas de reconexión, conflicto de revisiones, recuperación y fallos de compilación. Recepción de notificación real. | Medición de fallos durante uso prolongado. |
| Eficiencia | Medir diez peticiones de salud por entorno. Medianas observadas: local 4,4 ms, Render 331,65 ms. | Medir consumo de CPU/memoria y carga concurrente, incluido arranque en frío. |
| Integridad | Probar permisos administrador/editor/lector, referencias inválidas y rutas seguras. Se configuraron secretos exclusivos del servidor. | Auditoría de seguridad integral. |
| Facilidad de uso | Manual, mensajes de estado, revisión del OCR, propuestas con confirmación y sugerencia local de acción. Se recorrió el CRUD físico. | Evaluación con usuarios independientes. |
| Mantenibilidad | Separar metamodelo, validación, adaptadores, generadores y servicios. Reproducir defecto de APK antigua y verificar corrección. | Revisar deuda técnica y complejidad de módulos extensos. |
| Flexibilidad | Generar desde modelos de ventas, cursos y veterinaria; los tres ZIP públicos son íntegros (76, 46 y 76 archivos respectivamente). Los campos se obtienen del modelo. | Más combinaciones de relaciones y operaciones. |
| Facilidad de prueba | Ejecutar pytest y suites Node, medir cobertura del backend y conservar conjunto reservado del clasificador y colección Postman. Cobertura combinada de líneas y ramas: 71,9 %. | Ampliar casos de las rutas menos cubiertas y medir otros lenguajes. |
| Portabilidad | Ejecutar HTML/JS en navegador, FastAPI local y Docker público; instalar Android físico. | Otros equipos y versiones de Android. |
| Reutilización | Reutilizar metamodelo, adaptadores, componentes de terceros y plantillas de código. Entrenar clasificador sin nuevas dependencias. | Medición del costo de reutilización. |
| Interoperabilidad | Recorrido real XMI con Enterprise Architect y clase de asociación; pruebas MDJ y JSON. | Repetir StarUML en escritorio para su alcance soportado. |

Las actividades anteriores aportan evidencias verificables. Diez respuestas HTTP de salud describen una muestra de latencia. Se añadió una prueba de validación concurrente del mismo modelo: 30 solicitudes locales con cinco trabajadores, todas exitosas, latencia mediana de 10,39 ms y máxima de 28,99 ms; 15 solicitudes públicas con tres trabajadores, todas exitosas, mediana de 240,34 ms y máxima de 830,27 ms. El proceso local del editor ocupaba 66,42 MiB de memoria de trabajo al medirlo después. La cobertura automatizada posterior a la limpieza de código fue de 3.440 de 4.548 líneas ejecutables y 1.100 de 1.766 ramas. Se ejecutó con Coverage.py, utilizando `coverage run --branch --source=backend/app -m pytest -q`. Estas muestras no representan una certificación de carga, seguridad ni disponibilidad a largo plazo.

## 3. Inteligencia artificial y dataset

El producto integra Gemini para consultas y propuestas UML, Tesseract para OCR, y Whisper/Transformers.js para transcripción. Se utilizan modelos de terceros preentrenados, con revisión humana de sus resultados.

El 21 de diciembre se incorporó un modelo propio y local de clasificación de intención para orientar el uso del chat del equipo. El algoritmo es Naive Bayes multinomial con conteo de palabras, normalización de minúsculas y diacríticos, suavizado de Laplace y probabilidades logarítmicas. Clasifica en consulta, cambio o mensaje. El umbral de confianza de 0,65 y un mínimo de dos palabras conocidas permiten abstenerse ante entradas inciertas. La interfaz recomienda un botón y mantiene la elección en manos del usuario.

El conjunto `examples/intent_dataset.json` contiene 120 mensajes sintéticos en español, etiquetados manualmente para esta implementación. Se reservaron 30 para prueba antes de entrenar. El entrenamiento utiliza 90 mensajes, 30 por intención. La prueba utiliza diez mensajes por intención. Se comprueba que no haya duplicados normalizados entre ambos conjuntos. No contiene mensajes privados ni registros de usuarios.

| Intención | Pruebas | Aciertos | Abstenciones |
|---|---:|---:|---:|
| Consulta | 10 | 8 | 2 |
| Cambio | 10 | 10 | 0 |
| Mensaje | 10 | 10 | 0 |
| Total | 30 | 28 | 2 |

Exactitud sobre todos los casos reservados: 28/30 = 93,33 %. La cobertura de recomendaciones es 28/30 y todas las recomendaciones emitidas coincidieron con su etiqueta en esta muestra. Las frases ambiguas «Cuál debería ser el tipo del atributo comisión» y «Cómo se representa una interfaz» no recibieron sugerencia. El tamaño reducido y el origen sintético impiden extrapolar el resultado a cualquier conversación real. Los resultados no miden Gemini, OCR o Whisper.

Reproducción: ejecutar `node scripts/train-intent.cjs` desde la raíz. El entrenamiento genera `frontend/js/intent-model.js` y `examples/intent_evaluation.json`, que incluye cada ejemplo reservado con la predicción y el resultado. La prueba `node tests/test_intent_classifier.cjs` valida el modelo, las abstenciones y la separación de conjuntos. La interfaz de Equipo e IA se comprobó con ejemplos de las tres intenciones y una frase desconocida.

## 4. Estándar de codificación y revisión

El estándar aplicable al código propio se establece en el anexo `docs/estandar-codificacion.md`. Se distingue el código del generador, las bibliotecas de terceros y las aplicaciones que produce. El control de sintaxis ejecutado sobre 21 archivos Python de backend y 14 archivos JavaScript de frontend no registró errores. Ruff, con las reglas E9 y F, tampoco registró hallazgos tras corregir las importaciones y variables innecesarias. Se verificaron 216 identificadores HTML del editor y 36 del seguimiento, todos únicos. Gradle compiló la aplicación informativa y se instaló físicamente. Las 144 pruebas Python y 25 suites JavaScript aportan verificación de comportamiento.

La conformidad de sintaxis es del 100 % para los archivos inspeccionados. La conformidad integral de nombres, legibilidad, arquitectura y seguridad requiere revisión adicional de cada módulo. No se atribuye un porcentaje global de estilo a partir de una prueba sintáctica.

## Evidencia complementaria de gestión y UML 2.5.1

El informe histórico utiliza las fases del Proceso Unificado. El historial Git documenta entregas incrementales, pero no contiene evidencia suficiente de todas las responsabilidades y eventos de Scrum durante el semestre. Para el cierre individual se registra un ciclo de trabajo verificable con prácticas de Scrum a partir del 21 de diciembre. No se reconstruyen retrospectivamente ceremonias ficticias.

**Objetivo del producto:** permitir al modelador crear, validar, intercambiar y transformar diagramas de clases en un CRUD ejecutable. **Objetivo de la iteración de cierre:** corregir los riesgos técnicos y producir evidencias de los criterios de ambos parciales.

| Elemento del Product Backlog | Criterio de aceptación | Resultado en esta revisión |
|---|---|---|
| Identificar APK correspondiente al modelo | Informar coincidencia o discrepancia | Implementado, probado y desplegado. |
| Activar seguimiento y push público | Android recibe y abre una notificación del proyecto | Comprobado físicamente. |
| Entrenar y evaluar la IA local | Conjunto etiquetado, entrenamiento, prueba reservada y sugerencia visible | Implementado y medido. |
| Definir actividades de calidad | Una actividad y evidencia por factor | Documentado con alcance. |
| Anexar estándar de código | Reglas y verificación al alcance de cada lenguaje | Documentado, revisión sintáctica ejecutada. |
| Completar aceptación académica | Ensayo práctico y revisión del docente | Pendiente de defensa. |

**Planificación:** priorizar los riesgos de funcionamiento y la nueva consigna. **Revisión del incremento:** comprobar en vivo la APK, la IA, el modelo y las pruebas. **Retrospectiva de cierre:** la APK antigua podía confundirse con la actual y Render podía perder salas. Se incorporaron comparación del diagrama, respaldo JSON y comprobación del push. El registro del producto conserva tareas aún abiertas. Estos artefactos son una aplicación de prácticas de Scrum a la fase de preparación individual. La evidencia de un equipo Scrum completo, Sprints históricos, Daily Scrums y responsables diferenciados no está disponible.

El software admite un subconjunto de UML 2.5.1, incluyendo clases, interfaces, propiedades, operaciones, multiplicidades y asociaciones con clase de asociación. La versión queda registrada como `umlVersion` en JSON. La validación, los casos de uso, diagramas de diseño y las pruebas de intercambio sustentan el uso del estándar. La Figura de Detalle en el informe muestra la relación Venta-Producto con atributos propios de la asociación.

## Referencias

- Schwaber, K. y Sutherland, J. (2020). *La Guía Scrum*. https://scrumguides.org/docs/scrumguide/v2020/2020-Scrum-Guide-Spanish-Latin-South-American.pdf
- University of Pretoria. (s. f.). *Measuring quality*, capítulo 3, tabla 3.1. https://repository.up.ac.za/server/api/core/bitstreams/efb4f2d4-c99b-480d-8b95-bc66616eed68/content
- Object Management Group. (2017). *Unified Modeling Language, versión 2.5.1*. https://www.omg.org/spec/UML/2.5.1/About-UML
