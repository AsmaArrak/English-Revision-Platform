/**
 * Module Overview Page
 * Shows module description, learning objectives, vocabulary list,
 * grammar notes (collapsible), and exercise type cards.
 */

import { $, $$, el, sanitize, scrollToTop } from '../utils/dom.js';
import { ModuleLoader } from '../services/moduleLoader.js';
import { ProgressService } from '../services/progressService.js';
import { Router } from '../core/router.js';
import { Header } from '../components/header.js';
import { VocabularyAssistant } from '../components/vocabularyAssistant.js';

const EXERCISE_TYPES = [
  { key: 'reading',        label: 'Reading Comprehension', color: '#2563eb', bgColor: '#eff6ff', desc: 'Read passages and answer comprehension questions.' },
  { key: 'fillBlanks',     label: 'Fill in the Blanks',   color: '#7c3aed', bgColor: '#f5f3ff', desc: 'Complete paragraphs using the word bank provided.' },
  { key: 'tenses',         label: 'Tense & Form',         color: '#0891b2', bgColor: '#ecfeff', desc: 'Choose the correct tense or verb form.' },
  { key: 'rearrange',      label: 'Rearrange Words',      color: '#059669', bgColor: '#ecfdf5', desc: 'Put scrambled words into the correct sentence order.' },
  { key: 'mcq',            label: 'Grammar MCQ',          color: '#dc2626', bgColor: '#fef2f2', desc: 'Select the grammatically correct option.' },
  { key: 'vocabulary',     label: 'Vocabulary',           color: '#d97706', bgColor: '#fffbeb', desc: 'Test vocabulary meaning in context.' },
  { key: 'synonyms',       label: 'Synonyms',             color: '#0284c7', bgColor: '#f0f9ff', desc: 'Choose the word closest in meaning.' },
  { key: 'antonyms',       label: 'Antonyms',             color: '#be185d', bgColor: '#fdf2f8', desc: 'Choose the word opposite in meaning.' },
  { key: 'errorCorrection','label': 'Error Correction',   color: '#b45309', bgColor: '#fffbeb', desc: 'Find and correct the grammatical error.' },
  { key: 'mixedReview',    label: 'Mixed Review',         color: '#4f46e5', bgColor: '#eef2ff', desc: 'A mixed set of grammar and vocabulary questions.' },
];

// Dark theme colours for exercise cards
const DARK_COLORS = {
  reading:        { bg: '#1e3a5f' },
  fillBlanks:     { bg: '#2d1f4e' },
  tenses:         { bg: '#0c2d38' },
  rearrange:      { bg: '#052e1a' },
  mcq:            { bg: '#2d0a0a' },
  vocabulary:     { bg: '#1c1000' },
  synonyms:       { bg: '#0c2233' },
  antonyms:       { bg: '#2d0f1e' },
  errorCorrection:{ bg: '#1c1000' },
  mixedReview:    { bg: '#1e1b4b' },
};

export const ModulePage = {
  async render(container, moduleId) {
    scrollToTop(false);

    container.innerHTML = `<div class="main-content"><div class="loading-spinner" style="margin: var(--space-12) auto"></div></div>`;

    try {
      const mod = await ModuleLoader.loadById(moduleId);
      container.innerHTML = '';
      container.className = 'main-content page-enter';

      Header.setBreadcrumb([
        { label: 'All Modules', route: '#/' },
        { label: mod.title },
      ]);

      this._renderHeader(container, mod);
      this._renderExerciseTypes(container, mod);
      this._renderVocabulary(container, mod);
      this._renderGrammar(container, mod);

    } catch (err) {
      container.innerHTML = `
        <div class="main-content">
          <div class="empty-state">
            <p class="empty-state-title">Module not found</p>
            <p class="empty-state-desc">${sanitize(err.message)}</p>
            <button class="btn btn-primary" style="margin-top:var(--space-4)"
              onclick="Router.navigate('#/')">Back to Modules</button>
          </div>
        </div>`;
    }
  },

  _renderHeader(container, mod) {
    const header = el('div', { class: 'module-overview-header' });

    // Colour banner
    const banner = el('div', { class: 'module-overview-banner' });
    banner.style.background = 'var(--color-primary)';
    header.appendChild(banner);

    const body = el('div', { class: 'module-overview-body' });

    body.appendChild(el('h1', { class: 'module-overview-title', text: mod.title }));
    body.appendChild(el('p',  { class: 'module-overview-desc',  text: mod.description || '' }));

    // Learning objectives
    if (mod.learningObjectives && mod.learningObjectives.length > 0) {
      const objSection = el('div');
      objSection.appendChild(el('h3', {
        style: 'font-size:var(--text-sm); font-weight:var(--font-semibold); color:var(--color-text-muted); text-transform:uppercase; letter-spacing:0.06em; margin-bottom:var(--space-3)',
        text: 'Learning Objectives',
      }));

      const list = el('div', { class: 'objectives-list' });
      mod.learningObjectives.forEach(obj => {
        const item = el('div', { class: 'objective-item' });
        item.innerHTML = `
          <div class="objective-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"
              stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <span>${sanitize(obj)}</span>`;
        list.appendChild(item);
      });

      objSection.appendChild(list);
      body.appendChild(objSection);
    }

    header.appendChild(body);
    container.appendChild(header);
  },

  _renderExerciseTypes(container, mod) {
    const section = el('div', { class: 'mb-8' });

    const sectionHeader = el('div', { class: 'section-header' });
    sectionHeader.appendChild(el('h2', { class: 'section-title', text: 'Practice Exercises' }));
    section.appendChild(sectionHeader);

    const grid = el('div', { class: 'exercise-type-grid' });
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

    EXERCISE_TYPES.forEach(type => {
      const exerciseList = (mod.exercises || {})[type.key] || [];
      const questionIds  = _getTypeQuestionIds(exerciseList, type.key);
      const pct          = ProgressService.getTypeCompletion(mod.id, questionIds);
      // Use paragraph count for paragraph-based exercises, question count otherwise
      const allParas = exerciseList.length > 0 && exerciseList.every(ex => Array.isArray(ex.paragraphs));
      const questionCount = allParas
        ? exerciseList.reduce((sum, ex) => sum + ex.paragraphs.length, 0)
        : exerciseList.reduce((sum, ex) => {
            if (ex.blanks)    return sum + Object.keys(ex.blanks).length;
            if (ex.questions) return sum + ex.questions.length;
            return sum + 1;
          }, 0);
      const countLabel = allParas ? 'paragraph' : 'question';

      const card = el('div', { class: 'exercise-type-card' });

      // Icon
      const iconWrap = el('div', { class: 'exercise-type-icon' });
      iconWrap.style.background = isDark ? (DARK_COLORS[type.key]?.bg || '#1e293b') : type.bgColor;
      iconWrap.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="${type.color}" stroke-width="2"
        stroke-linecap="round" stroke-linejoin="round">${_typeIcon(type.key)}</svg>`;
      card.appendChild(iconWrap);

      card.appendChild(el('div', { class: 'exercise-type-name', text: type.label }));
      card.appendChild(el('div', { class: 'exercise-type-count', text: `${questionCount} ${countLabel}${questionCount !== 1 ? 's' : ''}` }));
      card.appendChild(el('p', { style: 'font-size:var(--text-xs); color:var(--color-text-muted); margin-top:var(--space-1)', text: type.desc }));

      // Progress bar
      if (questionIds.length > 0) {
        const bar = el('div', { class: 'exercise-type-progress' });
        const fill = el('div', { class: 'exercise-type-progress-fill' });
        fill.style.width   = `${pct}%`;
        fill.style.background = type.color;
        bar.appendChild(fill);
        card.appendChild(bar);
      }

      card.addEventListener('click', () => Router.navigate(`#/module/${mod.id}/${type.key}`));
      grid.appendChild(card);
    });

    section.appendChild(grid);
    container.appendChild(section);
  },

  _renderVocabulary(container, mod) {
    const vocab = mod.vocabulary || [];
    if (vocab.length === 0) return;

    const section = el('div', { class: 'mb-8' });

    const sectionHeader = el('div', { class: 'section-header mb-4' });
    sectionHeader.appendChild(el('h2', { class: 'section-title', text: `Vocabulary (${vocab.length} words)` }));
    section.appendChild(sectionHeader);

    const grid = el('div', { class: 'vocab-grid' });

    vocab.forEach(item => {
      const card = el('div', { class: 'vocab-card' });

      const wordEl = el('div', { class: 'vocab-word', text: item.word });
      wordEl.style.cursor = 'pointer';
      wordEl.title = 'Look up in dictionary';
      wordEl.addEventListener('click', () => VocabularyAssistant.lookupWord(item.word));

      card.appendChild(wordEl);

      if (item.partOfSpeech) {
        card.appendChild(el('div', { class: 'vocab-pos', text: item.partOfSpeech }));
      }

      if (item.definition) {
        card.appendChild(el('div', { class: 'vocab-definition', text: item.definition }));
      }

      if (item.example) {
        card.appendChild(el('div', { class: 'vocab-example', text: item.example }));
      }

      if ((item.synonyms && item.synonyms.length > 0) || (item.antonyms && item.antonyms.length > 0)) {
        const chips = el('div', { class: 'vocab-chips' });

        (item.synonyms || []).forEach(s => {
          const chip = el('span', { class: 'vocab-chip' });
          chip.innerHTML = `<span style="color:var(--color-success);font-size:9px;margin-right:2px">≈</span>${sanitize(s)}`;
          chip.style.cursor = 'pointer';
          chip.addEventListener('click', () => VocabularyAssistant.lookupWord(s));
          chips.appendChild(chip);
        });

        (item.antonyms || []).forEach(a => {
          const chip = el('span', { class: 'vocab-chip' });
          chip.innerHTML = `<span style="color:var(--color-error);font-size:9px;margin-right:2px">≠</span>${sanitize(a)}`;
          chip.style.cursor = 'pointer';
          chip.addEventListener('click', () => VocabularyAssistant.lookupWord(a));
          chips.appendChild(chip);
        });

        card.appendChild(chips);
      }

      grid.appendChild(card);
    });

    section.appendChild(grid);
    container.appendChild(section);
  },

  _renderGrammar(container, mod) {
    const grammar = mod.grammar || [];
    if (grammar.length === 0) return;

    const section = el('div', { class: 'mb-8' });
    section.appendChild(el('h2', { class: 'section-title mb-4', text: 'Grammar Notes' }));

    grammar.forEach((note, i) => {
      const noteEl = el('div', { class: 'grammar-note' });

      // Header (clickable)
      const noteHeader = el('div', { class: 'grammar-note-header' });
      noteHeader.insertAdjacentHTML('beforeend', `
        <span style="width:28px;height:28px;border-radius:50%;background:var(--color-primary-light);
          display:flex;align-items:center;justify-content:center;flex-shrink:0;
          font-size:var(--text-xs);font-weight:var(--font-bold);color:var(--color-primary)">${i + 1}</span>`);
      noteHeader.appendChild(el('span', { class: 'grammar-note-title', text: note.title || `Grammar Note ${i + 1}` }));
      noteHeader.insertAdjacentHTML('beforeend', `
        <svg class="grammar-note-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="6 9 12 15 18 9"/>
        </svg>`);

      noteHeader.addEventListener('click', () => {
        noteEl.classList.toggle('open');
      });

      noteEl.appendChild(noteHeader);

      // Body
      const noteBody = el('div', { class: 'grammar-note-body' });
      const noteContent = el('div', { class: 'grammar-note-content' });

      if (note.explanation) {
        noteContent.appendChild(el('p', { class: 'grammar-explanation', text: note.explanation }));
      }

      if (note.rules && note.rules.length > 0) {
        const rules = el('div', { class: 'grammar-rules' });
        note.rules.forEach(rule => {
          const ruleEl = el('div', { class: 'grammar-rule' });
          ruleEl.innerHTML = `<div class="grammar-rule-bullet"></div><span>${sanitize(rule)}</span>`;
          rules.appendChild(ruleEl);
        });
        noteContent.appendChild(rules);
      }

      if (note.examples && note.examples.length > 0) {
        const examplesEl = el('div', { class: 'grammar-examples' });
        note.examples.forEach(ex => {
          examplesEl.appendChild(el('div', { class: 'grammar-example', text: ex }));
        });
        noteContent.appendChild(examplesEl);
      }

      noteBody.appendChild(noteContent);
      noteEl.appendChild(noteBody);
      section.appendChild(noteEl);
    });

    container.appendChild(section);
  },
};

// ---- Helpers ----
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

function _typeIcon(key) {
  const icons = {
    reading:        `<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>`,
    fillBlanks:     `<line x1="3" y1="8" x2="21" y2="8"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="16" x2="12" y2="16"/>`,
    tenses:         `<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>`,
    rearrange:      `<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>`,
    mcq:            `<polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>`,
    vocabulary:     `<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>`,
    synonyms:       `<line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/>`,
    antonyms:       `<line x1="17" y1="17" x2="7" y2="7"/><polyline points="7 17 7 7 17 7"/>`,
    errorCorrection:`<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>`,
    mixedReview:    `<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>`,
  };
  return icons[key] || `<circle cx="12" cy="12" r="10"/>`;
}
