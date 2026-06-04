# Changelog

Todos los cambios notables de este proyecto se documentan en este archivo.

Formato basado en [Keep a Changelog](https://keepachangelog.com/es/1.0.0/).

---

## [1.0.0] — 2026-06-03

### Añadido
- Calculadora de Takt Time en tiempo real (Tiempo disponible ÷ Demanda).
- Panel KPI con Takt Time, total de fases, cuellos de botella y eficiencia estimada.
- Gestión completa de fases: añadir, renombrar y eliminar.
- Gestión completa de acciones por fase: nombre, duración, tipo, notas y campo de documentación.
- Barras visuales de duración por acción (verde / amarillo / rojo vs. Takt Time).
- Validación del proceso con colores de estado: óptimo, cerca del límite, exceso.
- Motor de consejos Lean contextual por tipo de fase (ensamblaje, soldadura, calidad, pintura, empaque).
- Persistencia en `localStorage`: guardar y cargar el proceso manualmente.
- Auto-restauración del último proceso guardado al cargar la página.
- Exportación a Word `.doc` con tablas, resumen por fase y sugerencias Lean.
- Exportación a CSV para análisis en Excel u otras herramientas.
- Funcionalidad de impresión con estilos optimizados para papel.
- Modal educativo con explicación del Takt Time y datos del proceso actual.
- Modal de confirmación antes de resetear el proceso.
- Atajos de teclado: `Ctrl+S` (guardar), `Ctrl+Enter` (validar), `Ctrl+↓` (nueva fase), `Escape` (cerrar modal).
- Toast notifications para feedback inmediato al usuario.
- Diseño completamente responsivo (móvil, tablet, escritorio).
- Compatibilidad cross-browser: Chrome 60+, Firefox 55+, Safari 11+, Edge 79+.
- Accesibilidad: roles ARIA, etiquetas `aria-label`, `aria-live`, gestión del foco en modales.
- Estilos de impresión limpios con `@media print`.
- Prefijos CSS `-webkit-` para compatibilidad con Safari/iOS.
- Estructura modular del JavaScript en secciones claramente separadas (IIFE modules).

### Arquitectura
- `index.html` — HTML5 semántico con todos los modales y estructura de la interfaz.
- `css/styles.css` — Sistema de diseño completo con variables CSS y animaciones.
- `js/app.js` — Lógica completa organizada en 11 secciones documentadas.
- `README.md` — Documentación técnica y de usuario.
- `CLAUDE.md` — Contexto de desarrollo para el asistente Claude Code.
