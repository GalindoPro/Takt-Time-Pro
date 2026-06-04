/**
 * Takt Time Pro — Main Application Script
 * Version: 1.0.0
 *
 * Sections:
 *   1. Config & Constants
 *   2. State Management (localStorage)
 *   3. Toast Notifications
 *   4. Takt Time Calculations
 *   5. Lean Advice Engine
 *   6. Phase & Action DOM Rendering
 *   7. Validation Logic
 *   8. Export (Word / CSV)
 *   9. Modal Management
 *  10. KPI Dashboard
 *  11. Event Listeners & Init
 */

'use strict';

/* ============================================================
   1. CONFIG & CONSTANTS
   ============================================================ */
var CONFIG = {
  VERSION:      '1.0.0',
  STORAGE_KEY:  'takttimepro_v1',
  TOAST_MS:     3200,
  NEAR_RATIO:   0.85,   // >85% of takt → "near" warning
  DEFAULTS: {
    tDisp:  480,
    demanda: 20,
    proceso: ''
  }
};

/* ============================================================
   2. STATE MANAGEMENT
   ============================================================ */
var State = (function () {
  var _data = {
    proceso: CONFIG.DEFAULTS.proceso,
    tDisp:   CONFIG.DEFAULTS.tDisp,
    demanda: CONFIG.DEFAULTS.demanda,
    fases:   []
  };

  function get()          { return _data; }
  function set(key, val)  { _data[key] = val; }

  function save() {
    try {
      localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(_data));
      return true;
    } catch (e) {
      console.warn('[TaktTimePro] Could not save:', e);
      return false;
    }
  }

  function load() {
    try {
      var raw = localStorage.getItem(CONFIG.STORAGE_KEY);
      if (raw) {
        _data = JSON.parse(raw);
        return true;
      }
    } catch (e) {
      console.warn('[TaktTimePro] Could not load:', e);
    }
    return false;
  }

  function reset() {
    _data = {
      proceso: CONFIG.DEFAULTS.proceso,
      tDisp:   CONFIG.DEFAULTS.tDisp,
      demanda: CONFIG.DEFAULTS.demanda,
      fases:   []
    };
  }

  return { get: get, set: set, save: save, load: load, reset: reset };
})();


/* ============================================================
   3. TOAST NOTIFICATIONS
   ============================================================ */
var Toast = (function () {
  var container = null;

  function init() {
    container = document.getElementById('toast-container');
  }

  function show(msg, type) {
    if (!container) return;
    type = type || 'info';

    var icons = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' };

    var el = document.createElement('div');
    el.className = 'toast ' + type;
    el.setAttribute('role', 'alert');
    el.innerHTML = '<span style="font-weight:900;font-size:0.9rem">' + (icons[type] || 'ℹ') + '</span> ' + escHtml(msg);
    container.appendChild(el);

    var timer = setTimeout(function () { dismiss(el); }, CONFIG.TOAST_MS);
    el.addEventListener('click', function () { clearTimeout(timer); dismiss(el); });
  }

  function dismiss(el) {
    el.classList.add('toast-exit');
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 260);
  }

  return { init: init, show: show };
})();


/* ============================================================
   4. TAKT TIME CALCULATIONS
   ============================================================ */
var Takt = (function () {

  function calc(tDisp, demanda) {
    var d = parseFloat(demanda) || 1;
    var t = parseFloat(tDisp)   || 0;
    return d > 0 ? t / d : 0;
  }

  function statusOf(duration, takt) {
    if (takt <= 0) return 'empty';
    if (duration <= 0) return 'empty';
    var ratio = duration / takt;
    if (ratio > 1)                    return 'excess';
    if (ratio >= CONFIG.NEAR_RATIO)   return 'near';
    return 'optimal';
  }

  function barWidth(duration, takt) {
    if (takt <= 0 || duration <= 0) return 0;
    return Math.min((duration / takt) * 100, 100);
  }

  function getLabelFor(status, duration, takt) {
    if (status === 'empty')   return '';
    if (status === 'excess')  return 'Exceso: +' + (duration - takt).toFixed(1) + ' min';
    if (status === 'near')    return 'Cerca del límite';
    return 'Ritmo óptimo';
  }

  function getTaktDisplay(tDisp, demanda) {
    return calc(tDisp, demanda).toFixed(1) + ' min';
  }

  return { calc: calc, statusOf: statusOf, barWidth: barWidth, getLabelFor: getLabelFor, getTaktDisplay: getTaktDisplay };
})();


/* ============================================================
   5. LEAN ADVICE ENGINE
   ============================================================ */
var Advice = (function () {

  var _rules = [
    {
      keywords: ['montaje', 'ensamblaje', 'ensamble', 'assembly'],
      title: 'Estrategias para Ensamblaje',
      bullets: [
        'Rediseñar el layout en U para minimizar desplazamientos entre estaciones.',
        'Implementar estaciones Kitting: pre-ensamblar componentes en kits listos.',
        'Aplicar herramientas de sujeción rápida (Quick Release) para reducir tiempos de fijación.'
      ],
      detail: 'En el ensamblaje, el mayor desperdicio (muda) suele ser el movimiento innecesario. Reducir la distancia entre piezas y operario ajustará el tiempo de ciclo al Takt Time.'
    },
    {
      keywords: ['soldadura', 'soldar', 'welding', 'mecánico', 'mecanizado', 'torneado', 'fresado'],
      title: 'Estrategias para Procesos Mecánicos',
      bullets: [
        'Estandarizar parámetros del proceso (velocidad, presión, temperatura).',
        'Implementar dispositivos de posicionamiento (jigs y fixtures) para reducir tiempos de setup.',
        'Aplicar la técnica SMED para reducir los cambios de herramienta a menos de 10 minutos.'
      ],
      detail: 'La variabilidad en procesos manuales de fuerza o unión es el principal desperdicio. La estandarización y el uso de dispositivos eliminan esa variabilidad en su raíz.'
    },
    {
      keywords: ['calidad', 'inspección', 'control', 'verificación', 'revisión', 'testing', 'test'],
      title: 'Estrategias para Control de Calidad',
      bullets: [
        'Implementar dispositivos Poka-Yoke para prevenir errores en el origen, no al final.',
        'Pasar de inspección final a autocontrol: el operario valida su propia operación.',
        'Automatizar validación de dimensiones clave con sensores o visión artificial.'
      ],
      detail: 'La calidad no se inspecciona: se construye en el proceso. Al mover la validación al origen se elimina el cuello de botella de la inspección final y se reduce el retrabajo.'
    },
    {
      keywords: ['pintura', 'pintar', 'recubrimiento', 'coating', 'acabado'],
      title: 'Estrategias para Procesos de Acabado',
      bullets: [
        'Optimizar tiempos de secado/curado con temperatura controlada o UV.',
        'Usar sistemas de mascarado reutilizables para reducir preparación.',
        'Agrupar lotes similares para minimizar cambios de color o material.'
      ],
      detail: 'Los procesos de acabado suelen tener altos tiempos de espera. Reducir el tiempo no-productivo entre aplicaciones es la palanca principal de mejora.'
    },
    {
      keywords: ['empaque', 'embalaje', 'packaging', 'etiquetado', 'paletizado'],
      title: 'Estrategias para Empaque y Logística',
      bullets: [
        'Estandarizar el diseño del puesto de empaque con herramientas en posición fija (5S).',
        'Implementar pistolas de etiquetado automáticas o semi-automáticas.',
        'Crear un flujo pull: empacar solo lo que el proceso anterior entrega.'
      ],
      detail: 'El empaque es frecuentemente el paso final que absorbe variaciones de todo el proceso anterior. Estabilizarlo permite que los problemas de calidad y ritmo sean visibles inmediatamente.'
    }
  ];

  var _default = {
    title: 'Estrategias Lean Generales',
    bullets: [
      'Realizar un estudio de tiempos detallado para identificar y eliminar micro-paradas.',
      'Balancear las tareas entre operarios según la carga de trabajo real.',
      'Revisar el flujo de materiales entre fases para eliminar esperas y transportes innecesarios.',
      'Aplicar 5S en el puesto de trabajo antes de cualquier otra mejora.'
    ],
    detail: 'Identificar el "muda" (desperdicio) en cada micro-tarea permitirá liberar capacidad y acercar el proceso al ritmo exacto que el cliente demanda.'
  };

  function get(faseName, excessMin) {
    var name = (faseName || '').toLowerCase();
    var rule = null;

    for (var i = 0; i < _rules.length; i++) {
      var kws = _rules[i].keywords;
      for (var j = 0; j < kws.length; j++) {
        if (name.indexOf(kws[j]) !== -1) {
          rule = _rules[i];
          break;
        }
      }
      if (rule) break;
    }

    var base = rule || _default;
    return {
      title:   base.title + ' (Exceso: +' + excessMin.toFixed(1) + ' min)',
      bullets: base.bullets,
      detail:  base.detail
    };
  }

  return { get: get };
})();


/* ============================================================
   6. PHASE & ACTION DOM RENDERING
   ============================================================ */
var Phases = (function () {

  var _faseCount = 0;

  /* ---- Render a single action row ---- */
  function _buildActionRow(rowNum, nombre, duracion, documentado, tipo, notas) {
    var tr = document.createElement('tr');
    tr.setAttribute('data-action-row', '');

    var numCell = _td('<span class="font-mono text-slate-400 text-xs">' + rowNum + '</span>');

    // Description
    var descInput = _input('text', nombre || '', 'Descripción de la acción...', 'accion-desc');
    var descCell  = document.createElement('td');
    descCell.setAttribute('data-label', 'Acción');
    descCell.appendChild(descInput);

    // Duration
    var durInput  = _input('number', duracion || 0, '', 'duracion');
    durInput.setAttribute('min', '0');
    durInput.setAttribute('step', '0.5');
    var barTrack  = document.createElement('div');
    barTrack.className = 'dur-bar-track';
    var barFill   = document.createElement('div');
    barFill.className = 'dur-bar-fill';
    barTrack.appendChild(barFill);
    var durWrap   = document.createElement('div');
    durWrap.className = 'dur-wrap';
    durWrap.appendChild(durInput);
    durWrap.appendChild(barTrack);
    var durCell   = document.createElement('td');
    durCell.setAttribute('data-label', 'Duración (min)');
    durCell.style.whiteSpace = 'nowrap';
    durCell.appendChild(durWrap);

    // Documented checkbox
    var chk = document.createElement('input');
    chk.type = 'checkbox';
    chk.className = 'accion-doc';
    if (documentado) chk.checked = true;
    var chkCell = document.createElement('td');
    chkCell.setAttribute('data-label', '¿Doc?');
    chkCell.style.textAlign = 'center';
    chkCell.appendChild(chk);

    // Type
    var tipoInput = _input('text', tipo || '', 'Ej: VA, NVA, Espera...', 'tipo-accion');
    var tipoCell  = document.createElement('td');
    tipoCell.setAttribute('data-label', 'Tipo');
    tipoCell.appendChild(tipoInput);

    // Notes
    var notasInput = _input('text', notas || '', 'Observaciones...', 'notas-accion');
    var notasCell  = document.createElement('td');
    notasCell.setAttribute('data-label', 'Notas');
    notasCell.appendChild(notasInput);

    // Status badge
    var statusCell = document.createElement('td');
    statusCell.setAttribute('data-label', 'Estado');
    statusCell.className = 'status-cell';
    var badge = document.createElement('span');
    badge.className = 'status-badge badge-empty';
    badge.setAttribute('data-status-badge', '');
    statusCell.appendChild(badge);

    // Delete row button
    var delBtn = document.createElement('button');
    delBtn.className = 'btn btn-xs btn-danger-ghost btn-icon-only';
    delBtn.setAttribute('type', 'button');
    delBtn.setAttribute('title', 'Eliminar acción');
    delBtn.setAttribute('aria-label', 'Eliminar esta acción');
    delBtn.innerHTML = '<svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"/></svg>';
    delBtn.addEventListener('click', function () { _removeActionRow(tr); });
    var delCell = document.createElement('td');
    delCell.style.textAlign = 'center';
    delCell.appendChild(delBtn);

    tr.appendChild(numCell);
    tr.appendChild(descCell);
    tr.appendChild(durCell);
    tr.appendChild(chkCell);
    tr.appendChild(tipoCell);
    tr.appendChild(notasCell);
    tr.appendChild(statusCell);
    tr.appendChild(delCell);

    return tr;
  }

  function _removeActionRow(tr) {
    var tbody = tr.parentNode;
    if (tbody.rows.length <= 1) {
      Toast.show('Debe haber al menos una acción por fase.', 'warning');
      return;
    }
    tr.parentNode.removeChild(tr);
    _renumberRows(tbody);
  }

  function _renumberRows(tbody) {
    var rows = tbody.querySelectorAll('tr');
    for (var i = 0; i < rows.length; i++) {
      var numSpan = rows[i].querySelector('.font-mono');
      if (numSpan) numSpan.textContent = i + 1;
    }
  }

  /* ---- Render a full phase block ---- */
  function addFase(data) {
    data = data || {};
    _faseCount++;
    var num = _faseCount;

    var container = document.getElementById('fases-list');
    var emptyEl   = document.getElementById('fases-empty');

    // Hide empty state
    if (emptyEl) emptyEl.classList.add('hidden');

    /* === Phase wrapper === */
    var div = document.createElement('div');
    div.className = 'fase-block not-validated';
    div.setAttribute('data-fase', num);

    /* --- Phase header --- */
    var header = document.createElement('div');
    header.className = 'fase-header';

    var numSpan = document.createElement('span');
    numSpan.className = 'fase-number';
    numSpan.textContent = '#' + num;
    numSpan.setAttribute('aria-hidden', 'true');

    var nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'fase-name-input';
    nameInput.value = data.nombre || 'Fase ' + num;
    nameInput.placeholder = 'Nombre de la fase...';
    nameInput.setAttribute('aria-label', 'Nombre de la fase ' + num);

    var faseActions = document.createElement('div');
    faseActions.className = 'fase-actions';

    var delFaseBtn = document.createElement('button');
    delFaseBtn.className = 'btn btn-xs btn-danger-ghost';
    delFaseBtn.setAttribute('type', 'button');
    delFaseBtn.setAttribute('title', 'Eliminar fase');
    delFaseBtn.setAttribute('aria-label', 'Eliminar fase ' + num);
    delFaseBtn.innerHTML = '<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg> Eliminar fase';
    (function (faseDiv) {
      delFaseBtn.addEventListener('click', function () { removeFase(faseDiv); });
    })(div);

    faseActions.appendChild(delFaseBtn);
    header.appendChild(numSpan);
    header.appendChild(nameInput);
    header.appendChild(faseActions);

    /* --- Action table --- */
    var tableWrap = document.createElement('div');
    tableWrap.className = 'action-table-wrap';
    tableWrap.setAttribute('role', 'region');
    tableWrap.setAttribute('aria-label', 'Tabla de acciones');
    tableWrap.setAttribute('tabindex', '0');

    var table = document.createElement('table');
    table.className = 'action-table';
    table.setAttribute('aria-label', 'Acciones de la fase ' + num);

    var thead = document.createElement('thead');
    thead.innerHTML = '<tr>'
      + '<th style="width:2.5rem">#</th>'
      + '<th>Acción / Tarea</th>'
      + '<th style="width:7rem">Duración (min)</th>'
      + '<th style="width:3.5rem">¿Doc?</th>'
      + '<th style="width:8rem">Tipo</th>'
      + '<th>Notas</th>'
      + '<th style="width:8rem">Estado</th>'
      + '<th style="width:2.5rem"></th>'
      + '</tr>';

    var tbody = document.createElement('tbody');
    tbody.className = 'action-body';

    /* Pre-populate actions if loading saved data */
    var acciones = data.acciones || [];
    if (acciones.length === 0) acciones = [{}];
    for (var i = 0; i < acciones.length; i++) {
      var a = acciones[i];
      tbody.appendChild(_buildActionRow(i + 1, a.nombre, a.duracion, a.documentado, a.tipo, a.notas));
    }

    table.appendChild(thead);
    table.appendChild(tbody);
    tableWrap.appendChild(table);

    /* --- Add action button --- */
    var addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn-add-action';
    addBtn.textContent = '+ Añadir acción';
    addBtn.setAttribute('aria-label', 'Añadir nueva acción a la fase ' + num);
    (function (tb) {
      addBtn.addEventListener('click', function () {
        var rowCount = tb.rows.length + 1;
        tb.appendChild(_buildActionRow(rowCount));
        updateKPIs();
      });
    })(tbody);

    /* --- Result container --- */
    var resultDiv = document.createElement('div');
    resultDiv.className = 'result-container hidden';
    resultDiv.setAttribute('aria-live', 'polite');

    var summaryDiv = document.createElement('div');
    summaryDiv.className = 'result-summary';
    summaryDiv.setAttribute('data-summary', '');

    var adviceDiv = document.createElement('div');
    adviceDiv.className = 'advice-box hidden';
    adviceDiv.setAttribute('data-advice', '');

    resultDiv.appendChild(summaryDiv);
    resultDiv.appendChild(adviceDiv);

    /* --- Assemble --- */
    div.appendChild(header);
    div.appendChild(tableWrap);
    div.appendChild(addBtn);
    div.appendChild(resultDiv);

    container.appendChild(div);

    updateFaseCountBadge();
    updateKPIs();

    nameInput.focus();
    return div;
  }

  function removeFase(faseDiv) {
    var container  = document.getElementById('fases-list');
    var remaining  = container.querySelectorAll('.fase-block');
    if (remaining.length <= 1) {
      Toast.show('Debe haber al menos una fase en el proceso.', 'warning');
      return;
    }
    faseDiv.parentNode.removeChild(faseDiv);
    _renumberAllFases();
    updateFaseCountBadge();
    updateKPIs();
    Toast.show('Fase eliminada.', 'info');
  }

  function _renumberAllFases() {
    var fases = document.querySelectorAll('.fase-block');
    _faseCount = fases.length;
    for (var i = 0; i < fases.length; i++) {
      var numEl = fases[i].querySelector('.fase-number');
      if (numEl) numEl.textContent = '#' + (i + 1);
      fases[i].setAttribute('data-fase', i + 1);
    }
  }

  function updateFaseCountBadge() {
    var count  = document.querySelectorAll('.fase-block').length;
    var badge  = document.getElementById('fases-count-badge');
    var kpiEl  = document.getElementById('kpi-fases');
    if (badge)  badge.textContent  = count + ' fase' + (count === 1 ? '' : 's');
    if (kpiEl)  kpiEl.textContent  = count;

    var emptyEl = document.getElementById('fases-empty');
    if (emptyEl) {
      if (count === 0) emptyEl.classList.remove('hidden');
      else              emptyEl.classList.add('hidden');
    }
  }

  function resetAll() {
    _faseCount = 0;
    var list = document.getElementById('fases-list');
    if (list) list.innerHTML = '';
    updateFaseCountBadge();
    updateKPIs();
  }

  function getFaseCount() { return _faseCount; }

  /* ---- Helpers ---- */
  function _input(type, value, placeholder, cls) {
    var el = document.createElement('input');
    el.type = type;
    el.value = value;
    if (placeholder) el.placeholder = placeholder;
    if (cls) el.className = cls;
    return el;
  }
  function _td(html) {
    var td = document.createElement('td');
    td.innerHTML = html;
    return td;
  }

  return {
    addFase:              addFase,
    removeFase:           removeFase,
    updateFaseCountBadge: updateFaseCountBadge,
    resetAll:             resetAll,
    getFaseCount:         getFaseCount
  };
})();


/* ============================================================
   7. VALIDATION LOGIC
   ============================================================ */
var Validator = (function () {

  function run() {
    var tDisp   = parseFloat(document.getElementById('tDisp').value)   || 0;
    var demanda = parseFloat(document.getElementById('demanda').value) || 1;
    var takt    = Takt.calc(tDisp, demanda);

    if (takt <= 0) {
      Toast.show('Configura un Takt Time válido antes de validar.', 'error');
      return;
    }

    var fases         = document.querySelectorAll('.fase-block');
    var totalBottles  = 0;
    var totalEffPts   = 0;
    var totalRowsAll  = 0;

    fases.forEach(function (fase) {
      var faseName  = (fase.querySelector('.fase-name-input') || {}).value || '';
      var rows      = fase.querySelectorAll('[data-action-row]');
      var totalFase = 0;
      var maxExcess = 0;

      rows.forEach(function (tr) {
        var durInput = tr.querySelector('.duracion');
        var badge    = tr.querySelector('[data-status-badge]');
        var barFill  = tr.querySelector('.dur-bar-fill');
        var dur      = parseFloat((durInput || {}).value) || 0;

        totalFase    += dur;
        totalRowsAll += 1;

        var status = Takt.statusOf(dur, takt);
        var label  = Takt.getLabelFor(status, dur, takt);
        var width  = Takt.barWidth(dur, takt);

        if (badge) {
          badge.textContent = label || '—';
          badge.className   = 'status-badge ' + _badgeClass(status);
        }
        if (barFill) {
          barFill.style.width = width + '%';
          barFill.className   = 'dur-bar-fill ' + _barClass(status);
        }

        if (status === 'excess') maxExcess = Math.max(maxExcess, dur - takt);
      });

      /* Phase border color */
      fase.classList.remove('has-bottleneck', 'all-optimal', 'not-validated');
      if (maxExcess > 0)    fase.classList.add('has-bottleneck');
      else if (totalFase > 0) fase.classList.add('all-optimal');

      /* Phase summary */
      var resultDiv  = fase.querySelector('.result-container');
      var summaryEl  = fase.querySelector('[data-summary]');
      var adviceEl   = fase.querySelector('[data-advice]');

      if (resultDiv) resultDiv.classList.remove('hidden');

      if (summaryEl) {
        var efficiency = takt > 0 && totalFase > 0 ? Math.min(((takt / totalFase) * 100), 100).toFixed(0) : 0;
        summaryEl.innerHTML =
          '<span>Total fase: <strong>' + totalFase.toFixed(1) + ' min</strong></span>'
          + '<span>Takt Time: <strong>' + takt.toFixed(1) + ' min</strong></span>'
          + '<span>Eficiencia: <strong>' + efficiency + '%</strong></span>';
      }

      if (adviceEl) {
        if (maxExcess > 0) {
          var advice = Advice.get(faseName, maxExcess);
          var bulletsHtml = advice.bullets.map(function (b) {
            return '<li>' + escHtml(b) + '</li>';
          }).join('');
          adviceEl.innerHTML =
            '<p class="advice-title">💡 ' + escHtml(advice.title) + '</p>'
            + '<ul>' + bulletsHtml + '</ul>'
            + '<p class="advice-detail">' + escHtml(advice.detail) + '</p>';
          adviceEl.classList.remove('hidden');
          totalBottles++;
        } else {
          adviceEl.classList.add('hidden');
        }
      }

      /* Accumulate for global KPI */
      if (totalFase > 0) totalEffPts += Math.min(takt / totalFase, 1);
    });

    /* Update KPIs post-validation */
    var kpiBot = document.getElementById('kpi-bottlenecks');
    var kpiEff = document.getElementById('kpi-efficiency');
    if (kpiBot) {
      kpiBot.textContent = totalBottles > 0 ? totalBottles : '✓ Ninguno';
      kpiBot.className   = 'kpi-value ' + (totalBottles > 0 ? 'kpi-red' : 'kpi-green');
    }
    if (kpiEff && fases.length > 0) {
      var globalEff = Math.round((totalEffPts / fases.length) * 100);
      kpiEff.textContent = globalEff + '%';
      kpiEff.className   = 'kpi-value ' + (globalEff >= 80 ? 'kpi-green' : globalEff >= 60 ? 'kpi-indigo' : 'kpi-red');
    }

    var msg = totalBottles > 0
      ? totalBottles + ' cuello(s) de botella detectado(s). Revisa las sugerencias Lean.'
      : '¡Proceso validado! Todas las fases están en ritmo óptimo.';
    Toast.show(msg, totalBottles > 0 ? 'warning' : 'success');
  }

  function _badgeClass(status) {
    if (status === 'excess')  return 'badge-excess';
    if (status === 'near')    return 'badge-near';
    if (status === 'optimal') return 'badge-optimal';
    return 'badge-empty';
  }
  function _barClass(status) {
    if (status === 'excess')  return 'dur-bar-fill status-excess';
    if (status === 'near')    return 'dur-bar-fill status-near';
    if (status === 'optimal') return 'dur-bar-fill status-optimal';
    return 'dur-bar-fill';
  }

  return { run: run };
})();


/* ============================================================
   8. EXPORT (Word / CSV)
   ============================================================ */
var Exporter = (function () {

  /* ---- Export to Word (.doc) ---- */
  function toWord() {
    var proceso = esc(document.getElementById('nombreProceso').value) || 'Sin nombre';
    var tDisp   = esc(document.getElementById('tDisp').value);
    var demanda = esc(document.getElementById('demanda').value);
    var takt    = esc(document.getElementById('kpi-takt').textContent);
    var fecha   = _dateStr();

    var css = '<style>'
      + 'body{font-family:Arial,sans-serif;font-size:11pt;color:#1f2937}'
      + 'h1{color:#1e3a8a;font-size:18pt;margin-bottom:4px}'
      + 'h2{color:#1e3a8a;font-size:13pt;margin-top:18px;margin-bottom:6px;border-bottom:1px solid #e2e8f0;padding-bottom:4px}'
      + 'table{width:100%;border-collapse:collapse;font-size:9pt;margin-bottom:12px}'
      + 'th{background:#eff6ff;color:#1e3a8a;font-weight:bold;padding:6px 8px;border:1px solid #bfdbfe;text-align:left}'
      + 'td{padding:5px 8px;border:1px solid #e2e8f0;vertical-align:top}'
      + 'tr:nth-child(even) td{background:#f8fafc}'
      + '.badge-excess{color:#b91c1c;font-weight:bold}'
      + '.badge-near{color:#92400e;font-weight:bold}'
      + '.badge-optimal{color:#15803d;font-weight:bold}'
      + '.advice{background:#fffbeb;border-left:4px solid #f59e0b;padding:8px 12px;margin-top:8px;font-size:9pt}'
      + '.summary{background:#eff6ff;padding:6px 10px;font-size:9pt;margin-bottom:8px;border-radius:4px}'
      + '.meta{color:#6b7280;font-size:9pt}'
      + '</style>';

    var html = '<!DOCTYPE html><html><head><meta charset="UTF-8">' + css + '</head><body>';
    html += '<h1>Informe de Proceso: ' + proceso + '</h1>';
    html += '<p class="meta">Generado: ' + fecha + '</p>';
    html += '<p class="meta"><strong>Tiempo disponible:</strong> ' + tDisp + ' min &nbsp;|&nbsp; '
          + '<strong>Demanda diaria:</strong> ' + demanda + ' unid. &nbsp;|&nbsp; '
          + '<strong>Takt Time objetivo:</strong> ' + takt + '</p><hr>';

    var fases = document.querySelectorAll('.fase-block');
    fases.forEach(function (fase, i) {
      var nombre   = esc(fase.querySelector('.fase-name-input').value || ('Fase ' + (i + 1)));
      var summary  = fase.querySelector('[data-summary]');
      var adviceEl = fase.querySelector('[data-advice]');
      var rows     = fase.querySelectorAll('[data-action-row]');

      html += '<h2>Fase ' + (i + 1) + ': ' + nombre + '</h2>';
      if (summary && summary.textContent.trim()) {
        html += '<div class="summary">' + esc(summary.textContent.trim()) + '</div>';
      }

      html += '<table><tr><th>#</th><th>Acción</th><th>Duración (min)</th><th>Doc.</th><th>Tipo</th><th>Notas</th><th>Estado</th></tr>';
      rows.forEach(function (tr, j) {
        var desc   = esc(tr.querySelector('.accion-desc').value);
        var dur    = esc(tr.querySelector('.duracion').value);
        var doc    = tr.querySelector('.accion-doc').checked ? 'Sí' : 'No';
        var tipo   = esc(tr.querySelector('.tipo-accion').value);
        var notas  = esc(tr.querySelector('.notas-accion').value);
        var badge  = tr.querySelector('[data-status-badge]');
        var estado = badge ? esc(badge.textContent) : '—';
        var cls    = badge ? badge.className.replace('status-badge ', '') : '';
        html += '<tr><td>' + (j + 1) + '</td><td>' + desc + '</td><td>' + dur
             + '</td><td>' + doc + '</td><td>' + tipo + '</td><td>' + notas
             + '</td><td class="' + cls + '">' + estado + '</td></tr>';
      });
      html += '</table>';

      if (adviceEl && !adviceEl.classList.contains('hidden')) {
        html += '<div class="advice">' + adviceEl.innerHTML + '</div>';
      }
      html += '<br>';
    });

    html += '</body></html>';

    var filename = 'Proceso_' + proceso.replace(/[^a-z0-9]/gi, '_') + '_' + _dateFilename() + '.doc';
    _download('﻿' + html, filename, 'application/msword');
    Toast.show('Informe Word generado: ' + filename, 'success');
  }

  /* ---- Export to CSV ---- */
  function toCSV() {
    var proceso = document.getElementById('nombreProceso').value || 'Proceso';
    var takt    = document.getElementById('kpi-takt').textContent;
    var rows    = [['Proceso', 'Takt Time', 'Fase', 'Acción', 'Duración (min)', 'Documentado', 'Tipo', 'Notas', 'Estado']];

    var fases = document.querySelectorAll('.fase-block');
    fases.forEach(function (fase, i) {
      var nombre  = (fase.querySelector('.fase-name-input').value || ('Fase ' + (i + 1)));
      var actions = fase.querySelectorAll('[data-action-row]');
      actions.forEach(function (tr) {
        var badge = tr.querySelector('[data-status-badge]');
        rows.push([
          proceso,
          takt,
          nombre,
          tr.querySelector('.accion-desc').value,
          tr.querySelector('.duracion').value,
          tr.querySelector('.accion-doc').checked ? 'Sí' : 'No',
          tr.querySelector('.tipo-accion').value,
          tr.querySelector('.notas-accion').value,
          badge ? badge.textContent : ''
        ]);
      });
    });

    var csv = rows.map(function (r) {
      return r.map(function (c) {
        var v = String(c).replace(/"/g, '""');
        return (v.indexOf(',') !== -1 || v.indexOf('"') !== -1 || v.indexOf('\n') !== -1) ? '"' + v + '"' : v;
      }).join(',');
    }).join('\r\n');

    var filename = 'Proceso_' + proceso.replace(/[^a-z0-9]/gi, '_') + '_' + _dateFilename() + '.csv';
    _download('﻿' + csv, filename, 'text/csv;charset=utf-8;');
    Toast.show('CSV generado: ' + filename, 'success');
  }

  function _download(content, filename, mimeType) {
    var blob = new Blob([content], { type: mimeType });
    var url  = URL.createObjectURL(blob);
    var a    = document.createElement('a');
    a.href   = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function _dateStr() {
    var d = new Date();
    return d.toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' });
  }
  function _dateFilename() {
    var d = new Date();
    var pad = function (n) { return n < 10 ? '0' + n : n; };
    return d.getFullYear() + '' + pad(d.getMonth() + 1) + '' + pad(d.getDate());
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  return { toWord: toWord, toCSV: toCSV };
})();


/* ============================================================
   9. MODAL MANAGEMENT
   ============================================================ */
var Modals = (function () {

  var _stack = [];

  function open(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hidden');
    _stack.push(id);
    // Focus first focusable element
    var focusable = el.querySelectorAll('button, input, [tabindex]');
    if (focusable.length) focusable[0].focus();
  }

  function close(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.classList.add('hidden');
    _stack = _stack.filter(function (s) { return s !== id; });
  }

  function closeTop() {
    if (_stack.length) close(_stack[_stack.length - 1]);
  }

  function openTaktInfo() {
    var tDisp   = document.getElementById('tDisp').value;
    var demanda = document.getElementById('demanda').value;
    var takt    = Takt.calc(tDisp, demanda).toFixed(1);
    document.getElementById('mDisp').textContent   = tDisp + ' min';
    document.getElementById('mDemanda').textContent = demanda + ' unid.';
    document.getElementById('mResult').textContent  = takt + ' min';
    open('taktModal');
  }

  return { open: open, close: close, closeTop: closeTop, openTaktInfo: openTaktInfo };
})();


/* ============================================================
   10. KPI DASHBOARD
   ============================================================ */
function updateTakt() {
  var tDisp   = parseFloat(document.getElementById('tDisp').value)   || 0;
  var demanda = parseFloat(document.getElementById('demanda').value) || 1;
  var takt    = Takt.calc(tDisp, demanda);
  var display = takt.toFixed(1) + ' min';
  var kpiTakt = document.getElementById('kpi-takt');
  if (kpiTakt) kpiTakt.textContent = display;
}

function updateKPIs() {
  updateTakt();
  var count = document.querySelectorAll('.fase-block').length;
  var kpiFases = document.getElementById('kpi-fases');
  if (kpiFases) kpiFases.textContent = count;
}


/* ============================================================
   HELPER — HTML escape (used by multiple modules)
   ============================================================ */
function escHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}


/* ============================================================
   SAVE / LOAD — Serialize DOM → State → localStorage
   ============================================================ */
function saveProcess() {
  var fases  = [];
  document.querySelectorAll('.fase-block').forEach(function (fase) {
    var acciones = [];
    fase.querySelectorAll('[data-action-row]').forEach(function (tr) {
      acciones.push({
        nombre:     (tr.querySelector('.accion-desc')  || {}).value || '',
        duracion:   parseFloat((tr.querySelector('.duracion') || {}).value) || 0,
        documentado: !!(tr.querySelector('.accion-doc')  || {}).checked,
        tipo:       (tr.querySelector('.tipo-accion')  || {}).value || '',
        notas:      (tr.querySelector('.notas-accion') || {}).value || ''
      });
    });
    fases.push({
      nombre:   (fase.querySelector('.fase-name-input') || {}).value || '',
      acciones: acciones
    });
  });

  State.set('proceso', document.getElementById('nombreProceso').value);
  State.set('tDisp',   parseFloat(document.getElementById('tDisp').value)   || CONFIG.DEFAULTS.tDisp);
  State.set('demanda', parseFloat(document.getElementById('demanda').value) || CONFIG.DEFAULTS.demanda);
  State.set('fases', fases);

  var ok = State.save();
  Toast.show(ok ? 'Proceso guardado correctamente.' : 'Error al guardar (localStorage no disponible).', ok ? 'success' : 'error');
}

function loadProcess() {
  var loaded = State.load();
  if (!loaded) {
    Toast.show('No hay ningún proceso guardado.', 'warning');
    return;
  }
  var data = State.get();

  document.getElementById('nombreProceso').value = data.proceso || '';
  document.getElementById('tDisp').value          = data.tDisp   || CONFIG.DEFAULTS.tDisp;
  document.getElementById('demanda').value        = data.demanda || CONFIG.DEFAULTS.demanda;

  Phases.resetAll();

  if (data.fases && data.fases.length) {
    data.fases.forEach(function (f) { Phases.addFase(f); });
  } else {
    Phases.addFase();
  }

  updateKPIs();
  Toast.show('Proceso cargado correctamente.', 'success');
}


/* ============================================================
   11. EVENT LISTENERS & INIT
   ============================================================ */
document.addEventListener('DOMContentLoaded', function () {

  /* ---- Init sub-modules ---- */
  Toast.init();

  /* ---- Header buttons ---- */
  document.getElementById('btn-save').addEventListener('click', saveProcess);
  document.getElementById('btn-load').addEventListener('click', loadProcess);
  document.getElementById('btn-reset').addEventListener('click', function () { Modals.open('resetModal'); });

  /* ---- Config inputs → live Takt update ---- */
  document.getElementById('tDisp').addEventListener('input', updateKPIs);
  document.getElementById('demanda').addEventListener('input', updateKPIs);
  document.getElementById('nombreProceso').addEventListener('input', function () {});

  /* ---- KPI Takt info ---- */
  document.getElementById('btn-takt-info').addEventListener('click', Modals.openTaktInfo);

  /* ---- Empty state CTA ---- */
  document.getElementById('btn-add-first').addEventListener('click', function () { Phases.addFase(); });

  /* ---- Action bar buttons ---- */
  document.getElementById('btn-add-fase').addEventListener('click', function () { Phases.addFase(); });
  document.getElementById('btn-validate').addEventListener('click', function () { Validator.run(); });
  document.getElementById('btn-export-word').addEventListener('click', Exporter.toWord);
  document.getElementById('btn-export-csv').addEventListener('click', Exporter.toCSV);
  document.getElementById('btn-print').addEventListener('click', function () { window.print(); });

  /* ---- Modal: Takt Info ---- */
  document.getElementById('btn-close-takt-modal').addEventListener('click', function () { Modals.close('taktModal'); });
  document.getElementById('btn-confirm-takt-modal').addEventListener('click', function () { Modals.close('taktModal'); });

  /* ---- Modal: Reset ---- */
  document.getElementById('btn-close-reset-modal').addEventListener('click', function () { Modals.close('resetModal'); });
  document.getElementById('btn-cancel-reset').addEventListener('click', function () { Modals.close('resetModal'); });
  document.getElementById('btn-confirm-reset').addEventListener('click', function () {
    Modals.close('resetModal');
    Phases.resetAll();
    document.getElementById('nombreProceso').value = '';
    document.getElementById('tDisp').value   = CONFIG.DEFAULTS.tDisp;
    document.getElementById('demanda').value = CONFIG.DEFAULTS.demanda;
    State.reset();
    updateKPIs();
    Toast.show('Proceso reiniciado. Listo para comenzar.', 'info');
  });

  /* ---- Close modal on overlay click ---- */
  document.querySelectorAll('.modal-overlay').forEach(function (overlay) {
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) Modals.closeTop();
    });
  });

  /* ---- Keyboard shortcuts ---- */
  document.addEventListener('keydown', function (e) {
    var ctrl = e.ctrlKey || e.metaKey;

    /* Escape → close top modal */
    if (e.key === 'Escape') {
      Modals.closeTop();
      return;
    }
    /* Ctrl+S → save */
    if (ctrl && e.key === 's') {
      e.preventDefault();
      saveProcess();
      return;
    }
    /* Ctrl+Enter → validate */
    if (ctrl && e.key === 'Enter') {
      e.preventDefault();
      Validator.run();
      return;
    }
    /* Ctrl+N → new fase */
    if (ctrl && e.key === 'ArrowDown') {
      e.preventDefault();
      Phases.addFase();
      return;
    }
  });

  /* ---- Initial state ---- */
  updateKPIs();

  /* Auto-load if saved data exists (silent) */
  var hasSaved = localStorage.getItem(CONFIG.STORAGE_KEY);
  if (hasSaved) {
    try {
      var saved = JSON.parse(hasSaved);
      if (saved.fases && saved.fases.length > 0) {
        document.getElementById('nombreProceso').value = saved.proceso || '';
        document.getElementById('tDisp').value          = saved.tDisp   || CONFIG.DEFAULTS.tDisp;
        document.getElementById('demanda').value        = saved.demanda || CONFIG.DEFAULTS.demanda;
        Phases.resetAll();
        saved.fases.forEach(function (f) { Phases.addFase(f); });
        updateKPIs();
        Toast.show('Proceso anterior restaurado automáticamente.', 'info');
        return;
      }
    } catch (e) { /* ignore parse errors */ }
  }

  /* No saved data → start with one empty phase */
  Phases.addFase();

  /* Set version in footer */
  var verEl = document.getElementById('app-version');
  if (verEl) verEl.textContent = 'v' + CONFIG.VERSION;
});
