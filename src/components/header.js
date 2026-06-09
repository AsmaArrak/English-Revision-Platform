/**
 * Header Component
 * Handles search bar logic, breadcrumbs, theme toggle, and mobile sidebar toggle.
 */

import { $, debounce, sanitize, highlightText } from '../utils/dom.js';
import { SearchService } from '../services/searchService.js';
import { Router } from '../core/router.js';
import { Sidebar } from './sidebar.js';

const EXERCISE_TYPE_LABELS = {
  reading:        'Reading Comprehension',
  fillBlanks:     'Fill in the Blanks',
  tenses:         'Tense & Form',
  rearrange:      'Rearrange Words',
  mcq:            'Grammar MCQ',
  vocabulary:     'Vocabulary',
  synonyms:       'Synonyms',
  antonyms:       'Antonyms',
  errorCorrection:'Error Correction',
  mixedReview:    'Mixed Review',
};

export const Header = {
  init() {
    this._bindSearch();
    this._bindTheme();
    this._bindMobileToggle();
  },

  _bindSearch() {
    const input      = $('#header-search');
    const resultsBox = $('#header-search-results');
    const clearBtn   = $('#header-search-clear');

    if (!input || !resultsBox) return;

    const doSearch = debounce(async (query) => {
      if (query.trim().length < 2) {
        resultsBox.classList.remove('visible');
        resultsBox.innerHTML = '';
        return;
      }

      resultsBox.innerHTML = `<div style="padding: var(--space-4); text-align:center">
        <div class="loading-spinner" style="margin:0 auto"></div></div>`;
      resultsBox.classList.add('visible');

      try {
        const results = await SearchService.search(query);
        this._renderSearchResults(resultsBox, results, query);
      } catch {
        resultsBox.innerHTML = `<div class="search-empty">Search unavailable.</div>`;
      }
    }, 300);

    input.addEventListener('input', e => {
      doSearch(e.target.value);
    });

    input.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        resultsBox.classList.remove('visible');
        input.blur();
      }
    });

    input.addEventListener('focus', () => {
      if (input.value.trim().length >= 2) {
        resultsBox.classList.add('visible');
      }
    });

    // Close on outside click
    document.addEventListener('click', e => {
      if (!input.closest('.header-search-wrapper').contains(e.target)) {
        resultsBox.classList.remove('visible');
      }
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        input.value = '';
        resultsBox.classList.remove('visible');
        input.focus();
      });
    }
  },

  _renderSearchResults(container, results, query) {
    const { modules, vocabulary, exercises } = results;
    const total = modules.length + vocabulary.length + exercises.length;

    if (total === 0) {
      container.innerHTML = `<div class="search-empty">No results found for "<strong>${sanitize(query)}</strong>"</div>`;
      return;
    }

    container.innerHTML = '';

    if (modules.length > 0) {
      container.insertAdjacentHTML('beforeend', `<div class="search-result-section">Modules</div>`);
      modules.forEach(m => {
        const item = this._resultItem({
          icon: iconBook(),
          title: m.title,
          sub: highlightText(m.description.slice(0, 80) + (m.description.length > 80 ? '…' : ''), query),
          onClick: () => {
            Router.navigate(`#/module/${m.id}`);
            container.classList.remove('visible');
            const input = $('#header-search');
            if (input) input.value = '';
          }
        });
        container.appendChild(item);
      });
    }

    if (vocabulary.length > 0) {
      container.insertAdjacentHTML('beforeend', `<div class="search-result-section">Vocabulary</div>`);
      vocabulary.forEach(v => {
        const item = this._resultItem({
          icon: iconVocab(),
          title: v.word,
          sub: highlightText(v.definition.slice(0, 80), query),
          onClick: () => {
            // Open vocabulary assistant with this word
            import('./vocabularyAssistant.js').then(({ VocabularyAssistant }) => {
              VocabularyAssistant.lookupWord(v.word);
            });
            container.classList.remove('visible');
            const input = $('#header-search');
            if (input) input.value = '';
          }
        });
        container.appendChild(item);
      });
    }

    if (exercises.length > 0) {
      container.insertAdjacentHTML('beforeend', `<div class="search-result-section">Exercises</div>`);
      exercises.forEach(ex => {
        const item = this._resultItem({
          icon: iconExercise(),
          title: ex.exerciseTitle,
          sub: `${sanitize(ex.moduleTitle)} — ${sanitize(ex.exerciseTypeLabel)}`,
          onClick: () => {
            Router.navigate(`#/module/${ex.moduleId}/${ex.exerciseType}`);
            container.classList.remove('visible');
            const input = $('#header-search');
            if (input) input.value = '';
          }
        });
        container.appendChild(item);
      });
    }
  },

  _resultItem({ icon, title, sub, onClick }) {
    const item = document.createElement('div');
    item.className = 'search-result-item';
    item.innerHTML = `
      <div class="search-result-icon">${icon}</div>
      <div class="search-result-text">
        <div class="search-result-title">${sanitize(title)}</div>
        <div class="search-result-sub">${sub}</div>
      </div>`;
    item.addEventListener('click', onClick);
    return item;
  },

  _bindTheme() {
    const btn = $('#header-theme-btn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const newTheme = isDark ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', newTheme);
      localStorage.setItem('erp_theme', newTheme);
      btn.innerHTML = newTheme === 'dark' ? iconSun() : iconMoon();
      btn.title = newTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
      // Sync sidebar toggle label
      const sidebarBtn = $('#sidebar-theme-toggle');
      if (sidebarBtn) {
        sidebarBtn.innerHTML = `
          <span class="sidebar-item-icon">${newTheme === 'dark' ? iconSun() : iconMoon()}</span>
          <span class="sidebar-item-text">${newTheme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>`;
      }
    });
  },

  _bindMobileToggle() {
    const btn = $('#sidebar-mobile-toggle');
    if (!btn) return;
    btn.addEventListener('click', () => Sidebar.toggleMobile());
  },

  /**
   * Update breadcrumb trail based on current route.
   */
  setBreadcrumb(crumbs) {
    const container = $('#header-breadcrumb');
    if (!container) return;
    container.innerHTML = '';

    crumbs.forEach((crumb, i) => {
      if (i > 0) {
        container.insertAdjacentHTML('beforeend',
          `<svg class="breadcrumb-sep" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="9 18 15 12 9 6"/>
          </svg>`);
      }
      const isLast = i === crumbs.length - 1;
      const span = document.createElement('span');
      span.className = `breadcrumb-item${isLast ? ' current' : ''}`;
      span.textContent = crumb.label;
      if (!isLast && crumb.route) {
        span.addEventListener('click', () => Router.navigate(crumb.route));
      }
      container.appendChild(span);
    });
  },
};

// ---- Icons ----
function iconBook() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
  </svg>`;
}

function iconVocab() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
  </svg>`;
}

function iconExercise() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
  </svg>`;
}

function iconMoon() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
  </svg>`;
}

function iconSun() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="5"/>
    <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
    <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
  </svg>`;
}
