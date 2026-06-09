/**
 * Exercise Page
 * Renders all exercises of a given type for a module.
 */

import { el, sanitize, scrollToTop } from '../utils/dom.js';
import { ModuleLoader } from '../services/moduleLoader.js';
import { ProgressService } from '../services/progressService.js';
import { ExerciseRenderer } from '../components/exerciseRenderer.js';
import { Router } from '../core/router.js';
import { Header } from '../components/header.js';

const TYPE_LABELS = {
  reading:        'Reading Comprehension',
  fillBlanks:     'Fill in the Blanks',
  tenses:         'Tense & Form',
  rearrange:      'Rearrange Words',
  mcq:            'Grammar MCQ',
  vocabulary:     'Vocabulary Practice',
  synonyms:       'Synonyms',
  antonyms:       'Antonyms',
  errorCorrection:'Error Correction',
  mixedReview:    'Mixed Review',
};

const TYPE_DESCS = {
  reading:        'Read each passage carefully and answer the comprehension questions. Use "Show Answer" to verify your understanding.',
  fillBlanks:     'Complete each paragraph using the word bank. Click a word to place it in the focused blank, or type directly.',
  tenses:         'Select the correct tense or verb form for each gap. Consider the time expressions in each sentence.',
  rearrange:      'Click the words in the correct order to form a grammatically correct sentence.',
  mcq:            'Select the grammatically correct option for each question.',
  vocabulary:     'Choose the correct meaning or form for each vocabulary item.',
  synonyms:       'Choose the word that is closest in meaning to the given word.',
  antonyms:       'Choose the word that is most opposite in meaning to the given word.',
  errorCorrection:'Each sentence contains exactly one grammatical error. Identify it, then reveal the correction.',
  mixedReview:    'A mixed set of grammar and vocabulary questions. Apply the appropriate skill to each question.',
};

export const ExercisePage = {
  async render(container, moduleId, exerciseType) {
    scrollToTop(false);

    container.innerHTML = `<div class="main-content"><div class="loading-spinner" style="margin: var(--space-12) auto"></div></div>`;

    try {
      const mod       = await ModuleLoader.loadById(moduleId);
      const exercises = (mod.exercises || {})[exerciseType] || [];
      const label     = TYPE_LABELS[exerciseType] || exerciseType;
      const desc      = TYPE_DESCS[exerciseType] || '';

      container.innerHTML = '';
      container.className = 'main-content page-enter';

      Header.setBreadcrumb([
        { label: 'All Modules',   route: '#/' },
        { label: mod.title,       route: `#/module/${moduleId}` },
        { label: label },
      ]);

      // Page header with progress
      const allQIds = _getTypeQuestionIds(exercises, exerciseType);
      const pct     = ProgressService.getTypeCompletion(moduleId, allQIds);
      const done    = allQIds.filter(id => ProgressService.isAnswered(moduleId, id)).length;

      // Meaningful unit count: paragraphs for para-based types, questions otherwise
      const { unitCount, unitLabel } = _getUnitCount(exercises);

      this._renderPageHeader(container, mod, label, desc, unitCount, unitLabel, done, allQIds.length, pct, moduleId, exerciseType);

      // Render exercises
      const rendered = ExerciseRenderer.render(exerciseType, exercises, moduleId);
      container.appendChild(rendered);

      // Bottom nav
      this._renderBottomNav(container, mod, moduleId, exerciseType);

    } catch (err) {
      container.innerHTML = `
        <div class="main-content">
          <div class="empty-state">
            <p class="empty-state-title">Could not load exercises</p>
            <p class="empty-state-desc">${sanitize(err.message)}</p>
            <button class="btn btn-primary" style="margin-top:var(--space-4)"
              onclick="location.hash='#/'">Back to Modules</button>
          </div>
        </div>`;
    }
  },

  _renderPageHeader(container, mod, label, desc, unitCount, unitLabel, done, total, pct, moduleId, exerciseType) {
    const header = el('div', { class: 'exercise-page-header' });

    // Back link
    const backLink = el('button', {
      class: 'btn btn-ghost btn-sm',
      html: `${iconBack()} Back to ${sanitize(mod.title)}`,
      style: 'margin-bottom: var(--space-4); margin-left: -8px',
    });
    backLink.addEventListener('click', () => Router.navigate(`#/module/${moduleId}`));
    header.appendChild(backLink);

    header.appendChild(el('h1', { class: 'exercise-page-title', text: label }));
    header.appendChild(el('p', { class: 'exercise-page-desc', text: desc }));

    // Stats row
    const stats = el('div', { class: 'progress-stats', style: 'margin-top: var(--space-5)' });

    stats.appendChild(_statCard(unitLabel, String(unitCount), 'in this section'));

    if (total > 0) {
      stats.appendChild(_statCard('Answered', `${done}/${total}`, `${pct}% complete`));
    }

    header.appendChild(stats);

    // Progress bar
    if (total > 0 && pct > 0) {
      const barWrap = el('div', { style: 'margin-top: var(--space-3)' });
      barWrap.innerHTML = `
        <div class="module-progress-bar" style="height:6px">
          <div class="module-progress-fill" style="width:${pct}%"></div>
        </div>`;
      header.appendChild(barWrap);
    }

    // Reset button (only if there's progress)
    if (done > 0) {
      const resetBtn = el('button', {
        class: 'btn btn-ghost btn-sm',
        html: `${iconReset()} Reset Progress`,
        style: 'margin-top: var(--space-3); color: var(--color-error)',
      });
      resetBtn.addEventListener('click', () => {
        if (confirm('Reset your progress for this exercise section?')) {
          ProgressService.resetModule(moduleId);
          Router.navigate(`#/module/${moduleId}/${exerciseType}`);
        }
      });
      header.appendChild(resetBtn);
    }

    container.appendChild(header);
  },

  _renderBottomNav(container, mod, moduleId, exerciseType) {
    const TYPES = Object.keys(TYPE_LABELS);
    const currentIndex = TYPES.indexOf(exerciseType);

    const nav = el('div', {
      style: `margin-top: var(--space-12); padding: var(--space-6) 0;
              border-top: 1px solid var(--color-border);
              display: flex; align-items: center; justify-content: space-between; gap: var(--space-4)`,
    });

    // Previous
    if (currentIndex > 0) {
      const prevType = TYPES[currentIndex - 1];
      const prevBtn = el('button', {
        class: 'btn btn-secondary',
        html: `${iconBack()} ${sanitize(TYPE_LABELS[prevType])}`,
      });
      prevBtn.addEventListener('click', () => Router.navigate(`#/module/${moduleId}/${prevType}`));
      nav.appendChild(prevBtn);
    } else {
      nav.appendChild(el('div'));
    }

    // Module overview
    const overviewBtn = el('button', {
      class: 'btn btn-ghost btn-sm',
      html: `${iconGrid()} Module Overview`,
    });
    overviewBtn.addEventListener('click', () => Router.navigate(`#/module/${moduleId}`));
    nav.appendChild(overviewBtn);

    // Next
    if (currentIndex < TYPES.length - 1) {
      const nextType = TYPES[currentIndex + 1];
      const nextBtn = el('button', {
        class: 'btn btn-primary',
        html: `${sanitize(TYPE_LABELS[nextType])} ${iconNext()}`,
      });
      nextBtn.addEventListener('click', () => Router.navigate(`#/module/${moduleId}/${nextType}`));
      nav.appendChild(nextBtn);
    } else {
      const doneBtn = el('button', {
        class: 'btn btn-primary',
        html: `${iconCheck()} All Sections Complete`,
      });
      doneBtn.addEventListener('click', () => Router.navigate(`#/module/${moduleId}`));
      nav.appendChild(doneBtn);
    }

    container.appendChild(nav);
  },
};

// ---- Helpers ----

/** Returns how many trackable question IDs exist for progress tracking. */
function _getTypeQuestionIds(exerciseList, type) {
  const ids = [];
  exerciseList.forEach(ex => {
    if (ex.paragraphs) {
      ex.paragraphs.forEach((p, pi) => ids.push(`${ex.id}_p${pi}`));
    } else {
      const qs = ex.questions || ex.exercises || [];
      qs.forEach(q => ids.push(q.id));
      if (ex.blanks || ex.choices) ids.push(ex.id);
    }
  });
  return ids;
}

/** Returns a { unitCount, unitLabel } for the header stat card. */
function _getUnitCount(exerciseList) {
  // If all exercises use paragraphs format → show paragraph count
  const allParas = exerciseList.length > 0 && exerciseList.every(ex => Array.isArray(ex.paragraphs));
  if (allParas) {
    const count = exerciseList.reduce((s, ex) => s + ex.paragraphs.length, 0);
    return { unitCount: count, unitLabel: 'Paragraphs' };
  }
  // Otherwise count questions
  const count = exerciseList.reduce((s, ex) => {
    if (ex.questions) return s + ex.questions.length;
    if (ex.exercises) return s + ex.exercises.length;
    if (ex.blanks)    return s + Object.keys(ex.blanks).length;
    return s + 1;
  }, 0);
  return { unitCount: count, unitLabel: 'Questions' };
}

function _statCard(label, value, sub) {
  const card = el('div', { class: 'stat-card' });
  card.appendChild(el('div', { class: 'stat-label', text: label }));
  card.appendChild(el('div', { class: 'stat-value', text: value }));
  if (sub) card.appendChild(el('div', { class: 'stat-sub', text: sub }));
  return card;
}

// Icons
function iconBack() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
    stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px">
    <polyline points="15 18 9 12 15 6"/>
  </svg>`;
}

function iconNext() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
    stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px">
    <polyline points="9 18 15 12 9 6"/>
  </svg>`;
}

function iconReset() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px">
    <polyline points="1 4 1 10 7 10"/>
    <path d="M3.51 15a9 9 0 1 0 .49-3"/>
  </svg>`;
}

function iconGrid() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px">
    <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
    <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
  </svg>`;
}

function iconCheck() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
    stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px">
    <polyline points="20 6 9 17 4 12"/>
  </svg>`;
}
