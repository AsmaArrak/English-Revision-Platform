/**
 * Vocabulary Assistant Component
 * A floating panel (fixed bottom-right) that lets students search the
 * dictionary at any time. Completely independent from exercise data.
 */

import { $, el, sanitize, debounce } from '../utils/dom.js';
import { DictionaryService } from '../services/dictionaryService.js';

let panelOpen = false;

export const VocabularyAssistant = {
  init() {
    const assistant = $('#vocab-assistant');
    if (!assistant) return;

    const fab      = $('#vocab-assistant-fab');
    const panel    = $('#vocab-assistant-panel');
    const closeBtn = $('#vocab-assistant-close');
    const input    = $('#vocab-assistant-input');
    const results  = $('#vocab-assistant-results');

    if (!fab || !panel || !input || !results) return;

    // Toggle panel
    fab.addEventListener('click', () => {
      panelOpen = !panelOpen;
      panel.classList.toggle('open', panelOpen);
      if (panelOpen) {
        setTimeout(() => input.focus(), 180);
        this._renderEmpty(results);
      }
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        panelOpen = false;
        panel.classList.remove('open');
      });
    }

    // Search on input
    const doSearch = debounce(async (query) => {
      const q = query.trim();
      if (!q) {
        this._renderEmpty(results);
        return;
      }
      this._renderLoading(results);

      try {
        // Try exact match first, then partial
        const exact = await DictionaryService.lookup(q);
        if (exact) {
          this._renderEntry(results, exact);
        } else {
          const suggestions = await DictionaryService.search(q, 5);
          if (suggestions.length === 0) {
            this._renderNotFound(results, q);
          } else if (suggestions.length === 1) {
            this._renderEntry(results, suggestions[0]);
          } else {
            this._renderSuggestions(results, suggestions, input);
          }
        }
      } catch (err) {
        this._renderError(results);
      }
    }, 280);

    input.addEventListener('input', (e) => doSearch(e.target.value));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        panelOpen = false;
        panel.classList.remove('open');
      }
    });
  },

  /**
   * Programmatically open the assistant and search for a word.
   * Called from other components when user clicks a vocabulary word.
   */
  lookupWord(word) {
    const panel = $('#vocab-assistant-panel');
    const input = $('#vocab-assistant-input');
    if (!panel || !input) return;

    panelOpen = true;
    panel.classList.add('open');
    input.value = word;
    input.dispatchEvent(new Event('input'));
    setTimeout(() => input.focus(), 180);
  },

  _renderEmpty(container) {
    container.innerHTML = `
      <div class="vocab-empty">
        ${iconBook()}
        <p>Search for any English word.<br>
        Curriculum words also show an Arabic translation.</p>
      </div>`;
  },

  _renderLoading(container) {
    container.innerHTML = `
      <div class="vocab-empty">
        <div class="loading-spinner" style="margin: 0 auto var(--space-3)"></div>
        <p>Searching…</p>
      </div>`;
  },

  _renderNotFound(container, query) {
    container.innerHTML = `
      <div class="vocab-empty">
        ${iconSearch()}
        <p>No entry found for <strong>"${sanitize(query)}"</strong>.<br>
        Try a different spelling or a related word.</p>
      </div>`;
  },

  _renderError(container) {
    container.innerHTML = `
      <div class="vocab-empty">
        <p>Could not load dictionary. Please ensure the platform is served from a local web server.</p>
      </div>`;
  },

  _renderSuggestions(container, entries, inputEl) {
    container.innerHTML = '';
    const heading = el('div', {
      style: 'font-size: var(--text-xs); font-weight: var(--font-semibold); color: var(--color-text-muted); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: var(--space-3)',
      text: 'Did you mean…',
    });
    container.appendChild(heading);

    const list = el('div', { class: 'vocab-entry-chips' });
    entries.forEach(entry => {
      const chip = el('span', { class: 'vocab-entry-chip', text: entry.word });
      chip.addEventListener('click', () => {
        inputEl.value = entry.word;
        this._renderEntry(container, entry);
      });
      list.appendChild(chip);
    });
    container.appendChild(list);
  },

  _renderEntry(container, entry) {
    container.innerHTML = '';

    const wrap = el('div', { class: 'vocab-entry' });

    // ── Word heading row ──────────────────────────────────────────────────────
    const wordRow = el('div', { style: 'display:flex; align-items:baseline; gap: var(--space-2); flex-wrap:wrap' });
    wordRow.appendChild(el('span', { class: 'vocab-entry-word', text: entry.word }));

    // For local (flat) entries, show the single POS inline
    if (!entry._fromApi && !entry._fromGroq && entry.partOfSpeech) {
      wordRow.appendChild(el('span', { class: 'vocab-entry-pos', text: entry.partOfSpeech }));
    }

    // Source badge for API/Groq results
    if (entry._fromApi || entry._fromGroq) {
      wordRow.appendChild(el('span', {
        style: `font-size:10px; padding:2px 6px; border-radius:var(--radius-full);
                background:var(--color-surface-2); border:1px solid var(--color-border);
                color:var(--color-text-disabled); margin-left:auto`,
        text: entry._fromGroq ? 'via Groq AI' : 'via dictionary API',
      }));
    }
    wrap.appendChild(wordRow);
    wrap.appendChild(el('div', { class: 'vocab-entry-divider' }));

    // ── Content ───────────────────────────────────────────────────────────────
    if ((entry._fromApi || entry._fromGroq) && Array.isArray(entry.meanings) && entry.meanings.length > 0) {
      // API entry: render each part-of-speech block separately
      entry.meanings.forEach((meaning, i) => {
        if (i > 0) wrap.appendChild(el('div', { class: 'vocab-entry-divider' }));

        // Part of speech label
        if (meaning.partOfSpeech) {
          wrap.appendChild(el('div', {
            style: 'font-size:var(--text-xs); font-weight:var(--font-semibold); color:var(--color-text-muted); text-transform:uppercase; letter-spacing:0.06em; margin-bottom:4px',
            text: meaning.partOfSpeech,
          }));
        }

        wrap.appendChild(el('div', { class: 'vocab-entry-def', text: meaning.definition }));

        if (meaning.example) {
          wrap.appendChild(el('div', { class: 'vocab-entry-example', text: `"${meaning.example}"` }));
        }

        if (meaning.synonyms?.length) {
          const chips = el('div', { class: 'vocab-entry-chips', style: 'margin-top:6px' });
          meaning.synonyms.forEach(syn => {
            const chip = el('span', { class: 'vocab-entry-chip', text: syn });
            chip.addEventListener('click', () => this.lookupWord(syn));
            chips.appendChild(chip);
          });
          wrap.appendChild(el('div', { class: 'vocab-entry-section-title', style: 'margin-top:8px', text: 'Synonyms' }));
          wrap.appendChild(chips);
        }
      });

      // Aggregated antonyms across all meanings
      const allAntonyms = [...new Set(entry.meanings.flatMap(m => m.antonyms || []))].slice(0, 6);
      if (allAntonyms.length) {
        wrap.appendChild(el('div', { class: 'vocab-entry-divider' }));
        wrap.appendChild(el('div', { class: 'vocab-entry-section-title', text: 'Antonyms' }));
        const chips = el('div', { class: 'vocab-entry-chips' });
        allAntonyms.forEach(ant => {
          const chip = el('span', { class: 'vocab-entry-chip', text: ant });
          chip.addEventListener('click', () => this.lookupWord(ant));
          chips.appendChild(chip);
        });
        wrap.appendChild(chips);
      }

      // Arabic translation — Groq provides this for every word
      if (entry.translation) {
        wrap.appendChild(el('div', { class: 'vocab-entry-divider' }));
        wrap.appendChild(el('div', {
          class: 'vocab-entry-translation',
          html: `<span class="vocab-entry-translation-label">AR</span><span>${sanitize(entry.translation)}</span>`,
        }));
      }

    } else {
      // Local (flat) entry — existing flat schema
      if (entry.definition) {
        wrap.appendChild(el('div', { class: 'vocab-entry-section-title', text: 'Definition' }));
        wrap.appendChild(el('div', { class: 'vocab-entry-def', text: entry.definition }));
      }

      if (entry.example) {
        wrap.appendChild(el('div', { class: 'vocab-entry-divider' }));
        wrap.appendChild(el('div', { class: 'vocab-entry-section-title', text: 'Example' }));
        wrap.appendChild(el('div', { class: 'vocab-entry-example', text: entry.example }));
      }

      if (entry.synonyms?.length) {
        wrap.appendChild(el('div', { class: 'vocab-entry-divider' }));
        wrap.appendChild(el('div', { class: 'vocab-entry-section-title', text: 'Synonyms' }));
        const chips = el('div', { class: 'vocab-entry-chips' });
        entry.synonyms.forEach(syn => {
          const chip = el('span', { class: 'vocab-entry-chip', text: syn });
          chip.addEventListener('click', () => this.lookupWord(syn));
          chips.appendChild(chip);
        });
        wrap.appendChild(chips);
      }

      if (entry.antonyms?.length) {
        wrap.appendChild(el('div', { class: 'vocab-entry-divider' }));
        wrap.appendChild(el('div', { class: 'vocab-entry-section-title', text: 'Antonyms' }));
        const chips = el('div', { class: 'vocab-entry-chips' });
        entry.antonyms.forEach(ant => {
          const chip = el('span', { class: 'vocab-entry-chip', text: ant });
          chip.addEventListener('click', () => this.lookupWord(ant));
          chips.appendChild(chip);
        });
        wrap.appendChild(chips);
      }

      // Arabic translation — local entries only
      if (entry.translation) {
        wrap.appendChild(el('div', { class: 'vocab-entry-divider' }));
        wrap.appendChild(el('div', {
          class: 'vocab-entry-translation',
          html: `<span class="vocab-entry-translation-label">AR</span><span>${sanitize(entry.translation)}</span>`,
        }));
      }
    }

    container.appendChild(wrap);
  },
};

// ---- Icons ----
function iconBook() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"
    stroke-linecap="round" stroke-linejoin="round" style="width:40px;height:40px;margin:0 auto var(--space-3)">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
  </svg>`;
}

function iconSearch() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"
    stroke-linecap="round" stroke-linejoin="round" style="width:40px;height:40px;margin:0 auto var(--space-3)">
    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>`;
}
