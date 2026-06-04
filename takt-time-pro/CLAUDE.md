# CLAUDE.md — Takt Time Pro

Contexto de desarrollo para Claude Code.

## Qué es este proyecto

Aplicación web SPA (Single Page Application) de una sola página para gestión de procesos industriales bajo metodología **Lean Manufacturing**. Sin backend, sin framework JS, sin paso de build.

## Stack técnico

- **HTML5** semántico — `index.html`
- **Tailwind CSS** via CDN (Play CDN) — utilidades de layout
- **CSS3 personalizado** — `css/styles.css` (design system, animaciones, print)
- **JavaScript ES6 vanilla** — `js/app.js` (sin dependencias externas)
- **localStorage** — persistencia de datos del proceso

## Estructura del código JS (`js/app.js`)

El archivo tiene 11 secciones marcadas con comentarios `/* === SECCIÓN N === */`:

1. `CONFIG` — constantes globales (VERSION, STORAGE_KEY, umbrales)
2. `State` — IIFE que gestiona el estado y localStorage
3. `Toast` — notificaciones temporales no bloqueantes
4. `Takt` — cálculos del Takt Time y estados de duración
5. `Advice` — motor de consejos Lean por tipo de fase
6. `Phases` — creación/eliminación de fases y filas de acción en el DOM
7. `Validator` — lógica de validación de todas las fases contra el Takt
8. `Exporter` — exportación a Word (.doc) y CSV
9. `Modals` — apertura/cierre de modales con stack de foco
10. KPI helpers (`updateTakt`, `updateKPIs`)
11. Event listeners e inicialización (`DOMContentLoaded`)

## Patrones importantes

- **IIFE modules** (`var Foo = (function(){ ... return {...}; })()`): cada módulo expone solo su API pública. No usar `import/export` — no hay build step.
- **No `innerHTML` para inputs de usuario**: usar `textContent` o `escHtml()` para prevenir XSS.
- **`escHtml()`** está definido globalmente antes del section 11 — úsalo siempre que pongas datos del usuario en HTML.
- Los **datos de las fases se leen del DOM** (no hay store reactivo). `saveProcess()` serializa el DOM → objeto → localStorage.
- **Cross-browser**: evitar `?.`, `??`, `replaceAll`, `structuredClone`, `at()`, `Array.at()`. Usar `||`, `replace(/x/g, '')`, `JSON.parse(JSON.stringify(...))`.

## Convenciones CSS

- Clases utilitarias de Tailwind solo en `index.html`
- Clases semánticas propias en `css/styles.css` (ej: `.fase-block`, `.btn-primary`, `.kpi-card`)
- Variables CSS en `:root` para colores y sombras
- Prefijos `-webkit-` para: `transition`, `transform`, `flex`, `flex-direction`, `flex-wrap`, `align-items`, `justify-content`, `flex-shrink`, `user-select`, `overflow-scrolling`
- `@media print` al final del CSS con clase `.no-print`

## Cómo añadir un nuevo tipo de fase al motor Advice

En `js/app.js`, sección 5 (`Advice`), añadir un objeto al array `_rules`:
```js
{
  keywords: ['keyword1', 'keyword2'],
  title: 'Estrategias para X',
  bullets: ['Punto 1.', 'Punto 2.', 'Punto 3.'],
  detail: 'Explicación de fondo.'
}
```

## Cómo añadir un campo nuevo a las acciones

1. En `Phases._buildActionRow()` — añadir el input y la celda `<td>`
2. En `saveProcess()` — incluir el campo en el objeto `acciones`
3. En `loadProcess()` → `Phases.addFase(data)` — el objeto data ya llega completo
4. En `Exporter.toWord()` y `Exporter.toCSV()` — añadir columna

## Testing manual

No hay suite de tests automatizados. El flujo de prueba manual es:

1. Abrir `index.html` en el navegador
2. Configurar proceso con tiempo 480 min / demanda 20 → Takt debe ser 24.0 min
3. Añadir fase "Ensamblaje", añadir acción con duración 30 min
4. Hacer clic en "Validar" → debe mostrar exceso de +6.0 min con consejo Lean
5. Guardar (Ctrl+S), recargar página → debe restaurarse automáticamente
6. Exportar Word → debe descargar `.doc` con todos los datos
7. Probar en móvil (o DevTools responsive mode)
8. Imprimir → verificar que se ocultan botones y la tabla queda legible

## Notas de compatibilidad

- **`backdrop-filter`**: soportado en Chrome 76+, Firefox 103+, Safari 9+. En navegadores sin soporte el fondo del modal será solo oscuro (no borroso) — aceptable como fallback.
- **`accent-color`**: soportado Chrome 93+, Firefox 92+, Safari 15.4+. En versiones anteriores el checkbox es el estilo nativo del SO.
- **`position: sticky`**: requiere que el contenedor padre no tenga `overflow: hidden`. La action bar usa `sticky bottom`.
