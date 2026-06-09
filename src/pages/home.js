/**
 * Home Page
 * Displays the module grid and overall progress summary.
 */

import { el, sanitize, scrollToTop } from '../utils/dom.js';
import { ModuleLoader } from '../services/moduleLoader.js';
import { ProgressService } from '../services/progressService.js';
import { Router } from '../core/router.js';
import { Header } from '../components/header.js';

export const HomePage = {
  async render(container) {
    scrollToTop(false);
    Header.setBreadcrumb([{ label: 'All Modules', route: '#/' }]);

    container.innerHTML = '';
    container.className = 'main-content page-enter';

    // Page header
    const pageHeader = el('div', { class: 'page-header' });
    pageHeader.appendChild(el('h1', { class: 'page-title', text: 'English Revision Platform' }));
    pageHeader.appendChild(el('p', {
      class: 'page-subtitle',
      text: 'Select a module to begin reviewing vocabulary, grammar, and exercises.',
    }));
    container.appendChild(pageHeader);

    // Loading state
    const grid = el('div', { class: 'modules-grid' });
    grid.innerHTML = this._skeletonCards(3);
    container.appendChild(grid);

    try {
      const [registry, allModules] = await Promise.all([
        ModuleLoader.loadRegistry(),
        ModuleLoader.loadAll(),
      ]);

      grid.innerHTML = '';

      if (allModules.length === 0) {
        grid.innerHTML = `
          <div class="empty-state" style="grid-column:1/-1">
            <div class="empty-state-icon">${iconBook()}</div>
            <p class="empty-state-title">No modules found</p>
            <p class="empty-state-desc">Add module JSON files and register them in data/modules.json to get started.</p>
          </div>`;
        return;
      }

      allModules.forEach((mod, i) => {
        const entry    = registry[i] || {};
        const allQIds  = _getAllQuestionIds(mod);
        const pct      = ProgressService.getModuleCompletion(mod.id, allQIds);
        const card     = this._moduleCard(mod, entry, pct);
        grid.appendChild(card);
      });

    } catch (err) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <p class="empty-state-title">Failed to load modules</p>
          <p class="empty-state-desc">${sanitize(err.message)}</p>
        </div>`;
    }
  },

  _moduleCard(mod, entry, completionPct) {
    const color = entry.color || '#2563eb';

    const card = el('div', { class: 'module-card', role: 'button', tabindex: '0' });

    // Top colour bar
    const bar = el('div', { class: 'module-card-header' });
    bar.style.background = color;
    card.appendChild(bar);

    // Body
    const body = el('div', { class: 'module-card-body' });

    const title = el('h2', { class: 'module-card-title', text: mod.title });
    const desc  = el('p',  { class: 'module-card-desc',  text: mod.description || '' });

    body.appendChild(title);
    body.appendChild(desc);
    card.appendChild(body);

    // Footer
    const footer = el('div', { class: 'module-card-footer' });

    const meta = el('div', { class: 'module-card-meta' });

    // Exercise count
    const exCount = _countExercises(mod);
    if (exCount > 0) {
      meta.insertAdjacentHTML('beforeend', `
        <span class="module-card-stat">
          ${iconLayers()}
          ${exCount} exercise${exCount !== 1 ? 's' : ''}
        </span>`);
    }

    // Vocabulary count
    const vocabCount = (mod.vocabulary || []).length;
    if (vocabCount > 0) {
      meta.insertAdjacentHTML('beforeend', `
        <span class="module-card-stat">
          ${iconLetters()}
          ${vocabCount} words
        </span>`);
    }

    footer.appendChild(meta);

    // Difficulty badge
    if (entry.difficulty) {
      footer.appendChild(el('span', {
        class: `difficulty-badge difficulty-${entry.difficulty}`,
        text: entry.difficulty,
      }));
    }

    card.appendChild(footer);

    // Progress bar (below footer, inside card)
    if (_getAllQuestionIds(mod).length > 0) {
      const progressWrap = el('div', { style: 'padding: 0 var(--space-6) var(--space-4)' });
      const bar2 = el('div', { class: 'module-progress-bar' });
      const fill = el('div', { class: 'module-progress-fill' });
      fill.style.width = `${completionPct}%`;
      fill.style.background = color;
      bar2.appendChild(fill);
      progressWrap.appendChild(bar2);
      if (completionPct > 0) {
        progressWrap.insertAdjacentHTML('beforeend',
          `<div style="font-size:var(--text-xs); color:var(--color-text-muted); margin-top:4px">${completionPct}% complete</div>`);
      }
      card.appendChild(progressWrap);
    }

    // Navigate on click
    const go = () => Router.navigate(`#/module/${mod.id}`);
    card.addEventListener('click', go);
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') go(); });

    return card;
  },

  _skeletonCards(n) {
    return Array.from({ length: n }, () => `
      <div class="module-card" style="pointer-events:none">
        <div class="module-card-header" style="background:var(--color-surface-3)"></div>
        <div class="module-card-body">
          <div style="height:22px;width:55%;background:var(--color-surface-3);border-radius:4px;margin-bottom:10px"></div>
          <div style="height:14px;width:90%;background:var(--color-surface-3);border-radius:4px;margin-bottom:6px"></div>
          <div style="height:14px;width:75%;background:var(--color-surface-3);border-radius:4px"></div>
        </div>
        <div class="module-card-footer" style="background:var(--color-surface-2)">
          <div style="height:12px;width:40%;background:var(--color-surface-3);border-radius:4px"></div>
        </div>
      </div>`).join('');
  },
};

// ---- Helpers ----
function _countExercises(mod) {
  const ex = mod.exercises || {};
  return Object.values(ex).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0);
}

function _getAllQuestionIds(mod) {
  const ids = [];
  const ex  = mod.exercises || {};
  for (const [type, list] of Object.entries(ex)) {
    if (!Array.isArray(list)) continue;
    list.forEach(exercise => {
      const qs = exercise.questions || exercise.exercises || [];
      qs.forEach(q => ids.push(q.id));
      // Also track fill-blanks and tenses at exercise level
      if (exercise.blanks) ids.push(exercise.id);
      if (exercise.choices) ids.push(exercise.id);
    });
  }
  return ids;
}

// Icons
function iconBook() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"
    style="width:48px;height:48px;margin:0 auto var(--space-3)">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
  </svg>`;
}

function iconLayers() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px">
    <polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>
  </svg>`;
}

function iconLetters() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px">
    <polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/>
  </svg>`;
}
