# Estándar de codificación del GeneradorUML

Revisión del 21 de diciembre de 2026. Aplica a los fuentes propios del backend FastAPI, editor web, aplicación Android, generadores y pruebas. Las bibliotecas externas conservan su formato original. El código generado aplica las convenciones del lenguaje de destino.

## Convenciones y controles

| Ámbito | Regla | Actividad de comprobación |
|---|---|---|
| Python | Clases en PascalCase, funciones y variables en snake_case, indentación de cuatro espacios en código nuevo, funciones con responsabilidades claras. | Analizar AST de todos los módulos del backend; revisión de nombres y responsabilidades al modificar archivos. |
| JavaScript | Clases en PascalCase, funciones y variables en camelCase, `const` por defecto y `let` cuando cambia el valor, indentación consistente. | `node --check` en cada archivo propio y suites Node. |
| HTML y CSS | Etiquetas semánticas, controles con nombre accesible, identificadores únicos, estilos organizados y separación de comportamiento. | Revisar los recorridos web y los estados de la interfaz; probar teclado y lector de las funciones modificadas. |
| Java y Dart | Clases PascalCase, métodos y variables camelCase. Separar modelos, acceso a datos y pantallas o controladores. | Compilar APK informativa con Gradle, proyectos generados con Maven y Flutter; revisar las plantillas. |
| Datos y API | Validar entradas, mantener contratos JSON, roles y vínculos; devolver errores explícitos. | Pruebas de validación, acceso, relaciones y regresión. |
| Configuración | Credenciales fuera de Git y del código público; variables de entorno o archivos secretos. | Revisar `.gitignore`, cambios antes del commit y configuración de despliegue. |
| IA | Validar acciones propuestas, no alterar datos desde una recomendación sin una decisión explícita. Documentar datos, parámetros, métricas y límites. | Ejecutar evaluación reservada y pruebas de propuestas, confirmación y rechazo. |
| Mantenimiento | Comentar decisiones que necesiten explicación; evitar duplicación y cambios ajenos al objetivo. | Revisar diferencias en Git, mantener pruebas relacionadas y registrar el resultado. |

## Registro de ejecución

- Python: 21 archivos de backend analizados con `ast.parse`, cero errores.
- JavaScript: 14 archivos propios analizados con `node --check`, cero errores.
- Python: revisión estática con `ruff check --isolated --select E9,F backend/app`, cero hallazgos tras corregir 47 avisos. En la revisión adicional de nombres quedaron seis excepciones justificadas: cinco campos camelCase del contrato JSON público y la excepción existente `MergeConflict`.
- HTML: 216 identificadores del editor y 36 del seguimiento revisados, ninguno duplicado.
- Regresión vigente: 144 pruebas Python y 25 suites JavaScript aprobadas.
- Cobertura combinada de líneas y ramas del backend: 71,9 % (3.440/4.548 líneas y 1.100/1.766 ramas cubiertas). Se mide mediante Coverage.py con la opción `--branch`.
- Aplicación Android informativa: `assembleDebug` exitoso e instalación física comprobada el 21 de diciembre.
- Generación Spring Boot/Flutter: compilación histórica conservada y CRUD físico actualizado comprobado.

El control sintáctico y las reglas estáticas indicadas se ejecutaron sobre los archivos disponibles. La cobertura corresponde a la suite Python del backend. Las convenciones de legibilidad y arquitectura requieren revisión humana y se aplican al mantenimiento actual, con excepciones de compatibilidad registradas.
