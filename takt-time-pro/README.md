# Takt Time Pro

**Gestor de Procesos y Takt Time** — Herramienta profesional de Lean Manufacturing para el equilibrio de líneas de producción y la detección de cuellos de botella.

---

## Descripción

Takt Time Pro es una aplicación web **100% del lado del cliente** (sin backend, sin dependencias de servidor) diseñada para que ingenieros de procesos, supervisores de producción y consultores Lean puedan:

- Calcular el **Takt Time** de cualquier proceso productivo en tiempo real.
- Desglosar el ciclo en **fases y acciones** con sus tiempos de ejecución.
- **Validar** automáticamente cada acción contra el Takt Time objetivo.
- Recibir **recomendaciones Lean contextuales** cuando se detectan cuellos de botella.
- **Exportar** el informe completo a Word o CSV.
- **Guardar y restaurar** el proceso en el navegador (localStorage).

---

## Capturas de pantalla

```
┌─────────────────────────────────────────────────────┐
│  ⚙ Takt Time Pro                  [Guardar] [Cargar] │
├─────────────────────────────────────────────────────┤
│  PROCESO     TIEMPO DISP.    DEMANDA DIARIA          │
│  [________]  [480 min]       [20 unid]               │
│  ┌──────────────────────────────────────────────┐   │
│  │ Takt Time │ Fases │ Cuellos botella │ Efic.  │   │
│  │  24.0 min │   2   │     1 detectado │   78%  │   │
│  └──────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────┤
│  #1 Ensamblaje                           [Eliminar]  │
│  ┌────────────────────────────────────────────┐     │
│  │ # │ Acción     │ Dur │ Doc │ Tipo │ Estado │     │
│  │ 1 │ Colocación │ 8.0 │ ✓   │  VA  │ Óptimo │     │
│  │ 2 │ Fijación   │ 32  │     │  VA  │Exceso:+8│    │
│  └────────────────────────────────────────────┘     │
│  💡 Estrategias: layout en U, kitting, quick-release │
└─────────────────────────────────────────────────────┘
```

---

## Instalación y uso

No requiere instalación. Abre `index.html` directamente en cualquier navegador moderno.

```bash
# Opcionalmente, servir con cualquier servidor estático
npx serve .
# o
python3 -m http.server 3000
```

Luego abre `http://localhost:3000` en tu navegador.

---

## Estructura del proyecto

```
takt-time-pro/
├── index.html          # Estructura HTML5 semántica + modales
├── css/
│   └── styles.css      # Estilos personalizados + compatibilidad cross-browser
├── js/
│   └── app.js          # Lógica completa de la aplicación
├── README.md           # Esta documentación
├── CHANGELOG.md        # Historial de versiones
├── CLAUDE.md           # Contexto para el asistente de desarrollo
└── .gitignore
```

---

## Conceptos clave

### Takt Time
```
Takt Time = Tiempo disponible por jornada ÷ Demanda del cliente
```
El Takt Time es el ritmo al que el proceso debe producir para satisfacer exactamente la demanda. Es el "latido" de la línea de producción.

| Relación Ciclo / Takt | Significado |
|---|---|
| Ciclo ≈ Takt | Proceso equilibrado ✓ |
| Ciclo > Takt | Cuello de botella — retrasos y pedidos incumplidos |
| Ciclo < Takt | Capacidad ociosa — oportunidad de redistribuir trabajo |

### Indicadores de color
| Color | Estado |
|---|---|
| 🟢 Verde | Duración ≤ 85% del Takt Time (óptimo) |
| 🟡 Amarillo | Duración entre 85% – 100% del Takt Time (cerca del límite) |
| 🔴 Rojo | Duración > 100% del Takt Time (cuello de botella) |

---

## Funcionalidades

| Función | Descripción |
|---|---|
| **Takt Time en vivo** | Se actualiza automáticamente al cambiar tiempo/demanda |
| **Añadir/Eliminar fases** | Organiza el proceso en etapas |
| **Acciones detalladas** | Nombre, duración, tipo (VA/NVA), notas, documentado |
| **Barras visuales** | Indicador de duración vs. Takt por cada acción |
| **Validar proceso** | Analiza todas las fases y calcula eficiencia |
| **Consejos Lean** | Sugerencias según el tipo de fase detectado |
| **Guardar / Cargar** | Persistencia en localStorage del navegador |
| **Exportar Word** | Informe completo con tablas y sugerencias |
| **Exportar CSV** | Datos tabulares para análisis en Excel |
| **Imprimir** | Vista de impresión limpia y optimizada |
| **Atajos de teclado** | Ver tabla más abajo |
| **Auto-restauración** | Si hay un proceso guardado, se carga al inicio |

---

## Atajos de teclado

| Atajo | Acción |
|---|---|
| `Ctrl + S` | Guardar proceso |
| `Ctrl + Enter` | Validar proceso |
| `Ctrl + P` | Imprimir / Vista previa |
| `Escape` | Cerrar modal activo |
| `Ctrl + ↓` | Añadir nueva fase |

---

## Compatibilidad de navegadores

| Navegador | Versión mínima | Estado |
|---|---|---|
| Chrome / Chromium | 60+ | ✓ Completo |
| Firefox | 55+ | ✓ Completo |
| Safari | 11+ | ✓ Completo |
| Edge (Chromium) | 79+ | ✓ Completo |
| Opera | 47+ | ✓ Completo |
| Safari iOS | 12+ | ✓ Completo |
| Chrome Android | 60+ | ✓ Completo |

> Internet Explorer no es compatible (retirado por Microsoft en 2022).

---

## Motor de consejos Lean

El sistema detecta el tipo de fase por palabras clave en el nombre y genera recomendaciones específicas:

| Palabras clave detectadas | Estrategias sugeridas |
|---|---|
| montaje, ensamblaje | Layout en U, Kitting, Quick Release |
| soldadura, mecánico, torneado | SMED, jigs, estandarización |
| calidad, inspección, control | Poka-Yoke, autocontrol, sensores |
| pintura, recubrimiento, acabado | Curado optimizado, mascarado reutilizable |
| empaque, embalaje, etiquetado | 5S, flujo pull, automatización |
| (cualquier otra) | Estudio de tiempos, balanceo, 5S |

---

## Tecnologías utilizadas

- **HTML5** — Estructura semántica con ARIA
- **Tailwind CSS** (via CDN) — Sistema de utilidades CSS
- **CSS3 personalizado** — Animaciones, variables, print, cross-browser prefixes
- **JavaScript ES6** (vanilla, sin frameworks) — Módulos IIFE, DOM API
- **localStorage** — Persistencia del lado del cliente

---

## Licencia

MIT License — libre para uso personal y comercial.
