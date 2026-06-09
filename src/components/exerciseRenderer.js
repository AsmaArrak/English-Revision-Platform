/**
 * Exercise Renderer
 * Renders all 10 exercise types from module JSON data.
 * Each renderer is a pure function: (exercise, moduleId) => HTMLElement.
 *
 * The registry pattern allows new types to be added by:
 * 1. Adding a renderer function below.
 * 2. Registering it in the `renderers` map.
 */

import { el, sanitize, showToast } from '../utils/dom.js';
import { ProgressService } from '../services/progressService.js';

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export const ExerciseRenderer = {
  /**
   * Render a list of exercises of a given type.
   * @param {string} type - exercise type key
   * @param {Array}  exercises - array of exercise data objects
   * @param {string} moduleId - parent module id (for progress tracking)
   * @returns {HTMLElement} - a container div holding all rendered exercises
   */
  render(type, exercises, moduleId) {
    const renderer = renderers[type];
    if (!renderer) {
      const msg = el('div', { class: 'empty-state' });
      msg.innerHTML = `<p class="text-muted">No renderer found for exercise type: <strong>${sanitize(type)}</strong></p>`;
      return msg;
    }

    const container = el('div', { class: 'exercise-list' });

    if (!exercises || exercises.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">${iconEmpty()}</div>
          <p class="empty-state-title">No exercises yet</p>
          <p class="empty-state-desc">Exercises for this section will appear here once the module content has been added.</p>
        </div>`;
      return container;
    }

    exercises.forEach((exercise, index) => {
      const card = renderer(exercise, moduleId, index);
      if (card) container.appendChild(card);
    });

    return container;
  },
};

// ---------------------------------------------------------------------------
// Renderer registry
// ---------------------------------------------------------------------------

const renderers = {
  reading:        renderReading,
  fillBlanks:     renderFillBlanks,
  tenses:         renderTenses,
  rearrange:      renderRearrange,
  mcq:            renderMcq,
  vocabulary:     renderVocabulary,
  synonyms:       renderSynonyms,
  antonyms:       renderAntonyms,
  errorCorrection:renderErrorCorrection,
  mixedReview:    renderMixedReview,
};

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

function exerciseCard(title, index, body) {
  const card = el('div', { class: 'exercise-card' });

  const header = el('div', { class: 'exercise-card-header' });
  header.appendChild(el('span', { class: 'exercise-number', text: `Exercise ${index + 1}` }));
  header.appendChild(el('span', { class: 'exercise-card-title', text: title }));
  card.appendChild(header);

  const bodyEl = el('div', { class: 'exercise-card-body' });
  bodyEl.appendChild(body);
  card.appendChild(bodyEl);

  return card;
}

function instructionEl(text) {
  const p = el('p', { class: 'text-sm text-muted mb-4', text });
  p.style.marginBottom = 'var(--space-5)';
  return p;
}

function questionBlock({ id, number, questionText, context, body, moduleId }) {
  const block = el('div', { class: 'question-block', 'data-question-id': id });

  const header = el('div', { class: 'question-header' });
  if (number) header.appendChild(el('div', { class: 'question-number', text: `Question ${number}` }));
  header.appendChild(el('div', { class: 'question-text', text: questionText }));
  block.appendChild(header);

  const bodyEl = el('div', { class: 'question-body' });

  if (context) {
    const ctx = el('div', { class: 'question-context', text: context });
    bodyEl.appendChild(ctx);
  }

  bodyEl.appendChild(body);
  block.appendChild(bodyEl);

  // Mark already-viewed questions
  if (moduleId && ProgressService.isViewed(moduleId, id)) {
    block.classList.add('answered');
  }

  return block;
}

function answerArea({ answerId, answerContent, explanation, moduleId, questionId }) {
  const area = el('div', { class: 'answer-area' });

  const actions = el('div', { class: 'answer-actions' });

  const showAnswerBtn = el('button', {
    class: 'btn-show-answer',
    html: `${iconEye()} Show Answer`,
  });

  const showExplainBtn = el('button', {
    class: 'btn-show-explanation',
    html: `${iconInfo()} Explanation`,
  });

  const answerReveal = el('div', { class: 'answer-reveal', id: `answer-${answerId}` });
  answerReveal.appendChild(answerContent);

  const explanationReveal = el('div', { class: 'explanation-reveal', id: `explain-${answerId}` });
  explanationReveal.appendChild(el('div', {
    class: 'explanation-box',
    html: `<span class="explanation-icon">${iconInfo()}</span><span>${sanitize(explanation)}</span>`,
  }));

  showAnswerBtn.addEventListener('click', () => {
    const visible = answerReveal.classList.toggle('visible');
    showAnswerBtn.innerHTML = visible
      ? `${iconEyeOff()} Hide Answer`
      : `${iconEye()} Show Answer`;
    if (visible && moduleId && questionId) {
      ProgressService.markViewed(moduleId, questionId);
    }
  });

  showExplainBtn.addEventListener('click', () => {
    const visible = explanationReveal.classList.toggle('visible');
    showExplainBtn.innerHTML = visible
      ? `${iconInfo()} Hide Explanation`
      : `${iconInfo()} Explanation`;
  });

  actions.appendChild(showAnswerBtn);
  actions.appendChild(showExplainBtn);
  area.appendChild(actions);
  area.appendChild(answerReveal);
  area.appendChild(explanationReveal);
  return area;
}

function correctAnswerLabel(text) {
  const div = el('div', {
    class: 'answer-correct-label',
    html: `${iconCheck()} Correct Answer: <strong style="margin-left:4px">${sanitize(text)}</strong>`,
  });
  return div;
}

function mcqOptions(options, correctIndex, questionId, moduleId) {
  const list = el('div', { class: 'options-list' });
  const letters = ['A', 'B', 'C', 'D'];

  let selected = null;
  let revealed = false;

  options.forEach((optText, idx) => {
    const item = el('div', {
      class: 'option-item',
      'data-index': String(idx),
    });

    const letter = el('div', { class: 'option-letter', text: letters[idx] || String(idx + 1) });
    const text   = el('div', { class: 'option-text', text: optText });

    item.appendChild(letter);
    item.appendChild(text);

    item.addEventListener('click', () => {
      if (revealed) return;

      // Deselect previous
      if (selected !== null) {
        const prev = list.querySelector(`[data-index="${selected}"]`);
        if (prev) prev.classList.remove('selected');
      }

      item.classList.add('selected');
      selected = idx;

      if (moduleId && questionId) {
        ProgressService.markAnswered(moduleId, questionId);
      }
    });

    list.appendChild(item);
  });

  // Function to reveal correct/incorrect state (called by Show Answer btn)
  list._reveal = () => {
    revealed = true;
    list.querySelectorAll('.option-item').forEach((item, idx) => {
      item.classList.remove('selected');
      if (idx === correctIndex) {
        item.classList.add('correct');
      } else if (idx === selected) {
        item.classList.add('incorrect');
      }
    });
  };

  return list;
}

// ---------------------------------------------------------------------------
// 1. Reading Comprehension
// ---------------------------------------------------------------------------
function renderReading(exercise, moduleId, index) {
  const body = el('div');

  const passageEl = el('div', {
    class: 'reading-passage',
    text: exercise.passage || '',
  });
  body.appendChild(passageEl);

  const questions = exercise.questions || [];
  const questionsContainer = el('div', { class: 'reading-questions' });

  questions.forEach((q, qi) => {
    const qBody = el('div');
    const interactiveOptions = mcqOptions(q.options || [], q.answer, q.id, moduleId);
    qBody.appendChild(interactiveOptions);
    qBody.appendChild(answerArea({
      answerId: `${exercise.id}_${q.id}`,
      answerContent: correctAnswerLabel(q.options[q.answer] || ''),
      explanation: q.explanation || '',
      moduleId,
      questionId: q.id,
    }));

    // Capture-phase listener fires before the reveal toggle so options highlight too
    const showAnswerBtn = qBody.querySelector('.btn-show-answer');
    if (showAnswerBtn) {
      showAnswerBtn.addEventListener('click', () => {
        interactiveOptions._reveal?.();
      }, true);
    }

    const block = questionBlock({
      id: q.id,
      number: qi + 1,
      questionText: q.question,
      body: qBody,
      moduleId,
    });

    questionsContainer.appendChild(block);
  });

  body.appendChild(questionsContainer);
  return exerciseCard(exercise.title || `Reading ${index + 1}`, index, body);
}

// ---------------------------------------------------------------------------
// Shared drag-and-drop paragraph builder
// Used by both Fill in the Blanks and Tenses paragraph formats.
//
// para shape:
//   { id, title, text, blanks: { "1": {answer, explanation}, … },
//     wordBank? (fillBlanks supplies it; tenses derives it from answers) }
// exerciseId  – parent exercise id (for progress)
// paraIndex   – 0-based index in the paragraphs array
// moduleId    – for progress tracking
// labelPrefix – e.g. "Paragraph" shown in the title row
// ---------------------------------------------------------------------------
function _buildDragDropPara(para, exerciseId, paraIndex, moduleId, labelPrefix = 'Paragraph') {
  const blanks      = para.blanks || {};
  const blankNums   = Object.keys(blanks);

  // Word bank: supplied (fillBlanks) or derived from shuffled answers (tenses)
  const rawWords = para.wordBank
    ? [...para.wordBank]
    : [...blankNums.map(n => blanks[n].answer)].sort(() => Math.random() - 0.5);

  // ── Wrapper ────────────────────────────────────────────────────────────────
  const wrap = el('div', {
    style: 'margin-bottom:var(--space-6); padding-bottom:var(--space-4); border-bottom:1px solid var(--color-border)',
  });

  // Title
  wrap.appendChild(el('div', {
    style: 'font-size:var(--text-xs); font-weight:var(--font-semibold); color:var(--color-text-muted); text-transform:uppercase; letter-spacing:.06em; margin-bottom:var(--space-3)',
    text: para.title ? `${labelPrefix} ${paraIndex + 1} — ${para.title}` : `${labelPrefix} ${paraIndex + 1}`,
  }));

  // ── Word bank ──────────────────────────────────────────────────────────────
  const wbEl = el('div', { class: 'word-bank' });
  wbEl.appendChild(el('div', { class: 'word-bank-label', text: 'Word Bank — drag or click a word, then click a blank' }));

  // Each chip: draggable + click-to-select
  // We may have duplicates in rawWords; track by index
  const chips = rawWords.map((word, ci) => {
    const chip = el('span', { class: 'word-chip', text: word });
    chip.setAttribute('draggable', 'true');
    chip._word  = word;
    chip._ci    = ci;
    chip._used  = false;

    chip.addEventListener('dragstart', e => {
      e.dataTransfer.setData('text/plain', String(ci));
      chip.classList.add('dragging');
      selectedChip = chip;
    });
    chip.addEventListener('dragend', () => chip.classList.remove('dragging'));

    chip.addEventListener('click', () => {
      if (chip._used) return;
      if (selectedChip === chip) {
        // deselect
        chip.classList.remove('chip-selected');
        selectedChip = null;
      } else {
        if (selectedChip) selectedChip.classList.remove('chip-selected');
        selectedChip = chip;
        chip.classList.add('chip-selected');
      }
    });

    wbEl.appendChild(chip);
    return chip;
  });

  wrap.appendChild(wbEl);

  // ── Selected chip state (per paragraph closure) ───────────────────────────
  let selectedChip = null;

  // ── Helpers ────────────────────────────────────────────────────────────────
  function useChip(chip, slot) {
    // If slot already has a chip, return it first
    if (slot._chip) returnChip(slot._chip, slot, false);

    chip._used = true;
    chip.classList.remove('chip-selected');
    chip.classList.add('used');
    selectedChip = null;

    slot._chip       = chip;
    slot._value      = chip._word;
    slot.textContent = chip._word;
    slot.classList.remove('hint-showing', 'drag-over', 'correct', 'incorrect');
    slot.classList.add('filled');
  }

  function returnChip(chip, slot, clearSlot = true) {
    chip._used = false;
    chip.classList.remove('used');
    if (clearSlot) {
      slot._chip  = null;
      slot._value = '';
      slot.textContent = slot._hint;
      slot.classList.remove('filled', 'correct', 'incorrect', 'revealed');
      slot.classList.add('hint-showing');
    }
  }

  // ── Paragraph text with blank-slot spans ──────────────────────────────────
  const textEl = el('p', { class: 'fill-blanks-text' });
  const slots  = {};   // num → span

  // Text format: "… {N}(hint) …" or "… {N} …"
  const parts = (para.text || '').split(/(\{\d+\}(?:\([^)]+\))?)/);
  parts.forEach(part => {
    const m = part.match(/^\{(\d+)\}(?:\(([^)]+)\))?$/);
    if (m) {
      const num  = m[1];
      const hint = m[2] ? `(${m[2]})` : `(${num})`;

      const slot = el('span', { class: 'blank-slot hint-showing', text: hint });
      slot.dataset.blank = num;
      slot._hint  = hint;
      slot._value = '';
      slot._chip  = null;
      slots[num]  = slot;

      // Drag over / drop
      slot.addEventListener('dragover',  e => { e.preventDefault(); slot.classList.add('drag-over'); });
      slot.addEventListener('dragleave', ()  => slot.classList.remove('drag-over'));
      slot.addEventListener('drop', e => {
        e.preventDefault();
        slot.classList.remove('drag-over');
        const ci   = parseInt(e.dataTransfer.getData('text/plain'), 10);
        const chip = chips[ci];
        if (chip && !chip._used) useChip(chip, slot);
        else if (chip && chip._used && chip === slot._chip) {/* same chip, no-op */}
      });

      // Click: place selected chip OR return existing word
      slot.addEventListener('click', () => {
        if (selectedChip && !selectedChip._used) {
          useChip(selectedChip, slot);
        } else if (!selectedChip && slot._chip) {
          returnChip(slot._chip, slot, true);
        }
      });

      textEl.appendChild(slot);
    } else {
      // Render text; style hint-parens muted for tenses
      const span = el('span');
      span.innerHTML = part.replace(/\(([^)]+)\)/g,
        '<span style="color:var(--color-text-disabled);font-style:italic;font-size:.85em">($1)</span>');
      textEl.appendChild(span);
    }
  });

  wrap.appendChild(textEl);

  // ── Buttons ────────────────────────────────────────────────────────────────
  const btnRow = el('div', { style: 'display:flex; gap:var(--space-2); margin-top:var(--space-2); flex-wrap:wrap;' });

  // Check
  const checkBtn = el('button', { class: 'btn btn-secondary btn-sm', html: `${iconCheck()} Check` });
  checkBtn.addEventListener('click', () => {
    let correct = 0;
    blankNums.forEach(num => {
      const slot     = slots[num];
      if (!slot) return;
      const expected = (blanks[num]?.answer || '').toLowerCase().trim();
      const given    = (slot._value || '').toLowerCase().trim();
      slot.classList.remove('correct', 'incorrect');
      if (given === expected) { slot.classList.add('correct'); correct++; }
      else slot.classList.add('incorrect');
    });
    if (moduleId) ProgressService.markAnswered(moduleId, `${exerciseId}_p${paraIndex}`);
    const total = blankNums.length;
    showToast(`${correct}/${total} correct`, correct === total ? 'success' : 'default');
  });
  btnRow.appendChild(checkBtn);

  // Show Answers
  const showBtn = el('button', { class: 'btn btn-ghost btn-sm', html: `${iconEye()} Show Answers` });
  let revealed = false;
  showBtn.addEventListener('click', () => {
    if (revealed) return;
    revealed = true;
    showBtn.disabled = true;
    // Fill each slot with the correct answer chip (or just the text if chip already used)
    blankNums.forEach(num => {
      const slot   = slots[num];
      if (!slot) return;
      const answer = blanks[num]?.answer || '';
      // Find a free chip with this word
      const chip = chips.find(c => c._word === answer && !c._used);
      if (chip) useChip(chip, slot);
      else { slot.textContent = answer; slot.classList.add('filled'); }
      slot.classList.remove('incorrect');
      slot.classList.add('revealed');
    });
    if (moduleId) ProgressService.markAnswered(moduleId, `${exerciseId}_p${paraIndex}`);
  });
  btnRow.appendChild(showBtn);

  wrap.appendChild(btnRow);
  return wrap;
}

// ---------------------------------------------------------------------------
// 2. Fill in the Blanks
// ---------------------------------------------------------------------------
function renderFillBlanks(exercise, moduleId, index) {
  const body = el('div');
  body.appendChild(instructionEl(exercise.instruction || 'Drag or click a word from the word bank, then click the blank where it belongs.'));

  // ── Paragraphs format ─────────────────────────────────────────────────────
  if (Array.isArray(exercise.paragraphs) && exercise.paragraphs.length > 0) {
    exercise.paragraphs.forEach((para, pi) => {
      body.appendChild(_buildDragDropPara(para, exercise.id, pi, moduleId, 'Paragraph'));
    });
    return exerciseCard(exercise.title || `Fill in the Blanks ${index + 1}`, index, body);
  }

  // ── Legacy: single text block ─────────────────────────────────────────────
  // Wrap the legacy exercise as a single pseudo-paragraph and reuse the same renderer
  const pseudoPara = {
    id:       exercise.id,
    title:    '',
    text:     exercise.text || '',
    wordBank: exercise.wordBank || [],
    blanks:   exercise.blanks  || {},
  };
  body.appendChild(_buildDragDropPara(pseudoPara, exercise.id, 0, moduleId, 'Exercise'));
  return exerciseCard(exercise.title || `Fill in the Blanks ${index + 1}`, index, body);
}

// ---------------------------------------------------------------------------
// 3. Tenses / Correct Form
// ---------------------------------------------------------------------------
function renderTenses(exercise, moduleId, index) {
  const body = el('div');
  body.appendChild(instructionEl(exercise.instruction || 'Write the correct form for each sentence.'));

  // ── Paragraph format (drag-and-drop word bank) ────────────────────────────
  if (Array.isArray(exercise.paragraphs) && exercise.paragraphs.length > 0) {
    exercise.paragraphs.forEach((para, pi) => {
      body.appendChild(_buildDragDropPara(para, exercise.id, pi, moduleId, 'Paragraph'));
    });
    return exerciseCard(exercise.title || `Tense & Form ${index + 1}`, index, body);
  }

  // ── New format: questions array ──────────────────────────────────────────
  if (Array.isArray(exercise.questions) && exercise.questions.length > 0) {
    const inputEls = {};

    exercise.questions.forEach((q, qi) => {
      const qWrap = el('div', { style: 'display:flex; align-items:center; gap:10px; padding:10px 0; border-bottom:1px solid var(--color-border-subtle, #eee); flex-wrap:wrap;' });

      // Number badge
      const numBadge = el('span', { text: `${qi + 1}.`, style: 'min-width:24px; font-weight:600; color:var(--color-text-muted); flex-shrink:0;' });
      qWrap.appendChild(numBadge);

      // Build sentence with inline input replacing _____
      const raw = q.sentence || '';
      const parts = raw.split(/_{3,}/); // split on _____ (3+ underscores)

      const sentenceWrap = el('span', { style: 'flex:1; font-size:var(--text-sm); line-height:1.8;' });

      parts.forEach((part, pi) => {
        // Render text (highlight hint in parentheses)
        sentenceWrap.appendChild(document.createTextNode(part));

        if (pi < parts.length - 1) {
          const inp = el('input', {
            type: 'text',
            class: 'tense-input',
            placeholder: 'write here',
            'data-qid': q.id,
          });
          inp.style.cssText = [
            'display:inline-block',
            'min-width:130px',
            'margin:0 6px',
            'padding:3px 8px',
            'border:2px solid var(--color-border)',
            'border-radius:var(--radius-sm)',
            'background:var(--color-surface)',
            'color:var(--color-text)',
            'font-size:inherit',
            'vertical-align:middle',
          ].join(';');
          inputEls[q.id] = inp;
          inp.addEventListener('input', () => inp.classList.remove('correct', 'incorrect'));
          sentenceWrap.appendChild(inp);
        }
      });

      // Fallback: no blank marker in sentence
      if (!inputEls[q.id]) {
        const inp = el('input', {
          type: 'text',
          class: 'tense-input',
          placeholder: 'write here',
          'data-qid': q.id,
        });
        inp.style.cssText = 'min-width:130px;margin-left:8px;padding:3px 8px;border:2px solid var(--color-border);border-radius:var(--radius-sm);background:var(--color-surface);color:var(--color-text);font-size:inherit;vertical-align:middle;';
        inputEls[q.id] = inp;
        sentenceWrap.appendChild(inp);
      }

      qWrap.appendChild(sentenceWrap);
      body.appendChild(qWrap);
    });

    // Check Answers button
    const checkBtn = el('button', {
      class: 'btn btn-secondary btn-sm mt-4',
      html: `${iconCheck()} Check Answers`,
    });
    checkBtn.addEventListener('click', () => {
      let correct = 0;
      exercise.questions.forEach(q => {
        const inp = inputEls[q.id];
        if (!inp) return;
        const given   = inp.value.trim().toLowerCase();
        const expected = (q.answer || '').trim().toLowerCase();
        inp.classList.remove('correct', 'incorrect');
        if (!given) return;
        if (given === expected) {
          inp.classList.add('correct');
          correct++;
          if (moduleId) ProgressService.markAnswered(moduleId, q.id);
        } else {
          inp.classList.add('incorrect');
        }
      });
      showToast(`${correct}/${exercise.questions.length} correct`, correct === exercise.questions.length ? 'success' : 'default');
    });
    body.appendChild(checkBtn);

    // Show Answer reveals all correct answers + explanations
    const revealGrid = el('div', { style: 'margin-top:var(--space-4)' });
    exercise.questions.forEach((q, qi) => {
      const row = el('div', {
        class: 'tense-answer-row',
        html: `<span class="tense-blank-num">${qi + 1}.</span>
               <span class="tense-correct-answer">${sanitize(q.answer)}</span>
               <span class="tense-explanation">${sanitize(q.explanation || '')}</span>`,
      });
      revealGrid.appendChild(row);
    });

    body.appendChild(answerArea({
      answerId: exercise.id,
      answerContent: revealGrid,
      explanation: '',
      moduleId,
      questionId: exercise.id,
    }));

    const showAnswerBtn = body.querySelector('.btn-show-answer');
    if (showAnswerBtn) {
      showAnswerBtn.addEventListener('click', () => {
        exercise.questions.forEach(q => {
          const inp = inputEls[q.id];
          if (!inp) return;
          inp.value = q.answer;
          inp.classList.remove('incorrect');
          inp.classList.add('correct');
        });
      }, true);
    }

    return exerciseCard(exercise.title || `Tense & Form ${index + 1}`, index, body);
  }

  // ── Legacy format: text + choices object ────────────────────────────────
  const choices = exercise.choices || {};
  const blankNumbers = Object.keys(choices);
  const selectEls = {};

  let textTemplate = exercise.text || '';
  const parasEl = el('p', { class: 'tense-text' });
  const parts = textTemplate.split(/(\{\d+\})/);

  parts.forEach(part => {
    const match = part.match(/^\{(\d+)\}$/);
    if (match) {
      const num = match[1];
      const choice = choices[num];
      if (choice) {
        const select = el('select', { class: 'tense-select', 'data-blank': num });
        select.appendChild(el('option', { value: '', text: '-- choose --' }));
        (choice.options || []).forEach(opt => {
          select.appendChild(el('option', { value: opt, text: opt }));
        });
        selectEls[num] = select;
        select.addEventListener('change', () => {
          if (moduleId) ProgressService.markAnswered(moduleId, `${exercise.id}_${num}`);
        });
        parasEl.appendChild(select);
      }
    } else {
      parasEl.appendChild(document.createTextNode(part));
    }
  });

  body.appendChild(parasEl);

  const checkBtn = el('button', { class: 'btn btn-secondary btn-sm mt-4', html: `${iconCheck()} Check Answers` });
  checkBtn.addEventListener('click', () => {
    let allCorrect = true;
    Object.entries(selectEls).forEach(([num, select]) => {
      const correct = (choices[num]?.answer || '').toLowerCase().trim();
      const given   = (select.value || '').toLowerCase().trim();
      select.classList.remove('correct', 'incorrect');
      if (!given) return;
      if (given === correct) { select.classList.add('correct'); }
      else { select.classList.add('incorrect'); allCorrect = false; }
    });
    if (moduleId) ProgressService.markAnswered(moduleId, exercise.id);
    showToast(allCorrect ? 'All correct!' : 'Some choices need reviewing.', allCorrect ? 'success' : 'default');
  });
  body.appendChild(checkBtn);

  const allAnswers = el('div', { class: 'tenses-answer-grid' });
  blankNumbers.forEach(num => {
    const choice = choices[num];
    if (!choice) return;
    const row = el('div', {
      class: 'tense-answer-row',
      html: `<span class="tense-blank-num">${num}.</span>
             <span class="tense-correct-answer">${sanitize(choice.answer)}</span>
             <span class="tense-explanation">${sanitize(choice.explanation || '')}</span>`,
    });
    allAnswers.appendChild(row);
  });

  body.appendChild(answerArea({
    answerId: exercise.id, answerContent: allAnswers,
    explanation: 'Each blank requires a specific tense.',
    moduleId, questionId: exercise.id,
  }));

  const showAnswerBtn = body.querySelector('.btn-show-answer');
  if (showAnswerBtn) {
    showAnswerBtn.addEventListener('click', () => {
      Object.entries(selectEls).forEach(([num, select]) => {
        select.value = choices[num]?.answer || '';
        select.classList.remove('incorrect');
        select.classList.add('correct');
      });
    }, true);
  }

  return exerciseCard(exercise.title || `Tense & Form ${index + 1}`, index, body);
}

// ---------------------------------------------------------------------------
// 4. Rearrange Words
// ---------------------------------------------------------------------------
function renderRearrange(exercise, moduleId, index) {
  const body = el('div');
  body.appendChild(instructionEl(exercise.instruction || 'Click the words in the correct order to form a sentence.'));

  // Normalise: new format uses questions[].words, old format uses exercises[].scrambled
  const subExercises = (exercise.questions || []).map(q => ({
    id:       q.id,
    scrambled: [...q.words].sort(() => Math.random() - 0.5), // shuffle
    answer:   q.answer,
    explanation: q.explanation || '',
  })).concat(exercise.exercises || []);

  subExercises.forEach((sub, si) => {
    const subEl = el('div', { class: 'rearrange-exercise' });
    subEl.appendChild(el('div', { class: 'rearrange-number', text: `Sentence ${si + 1}` }));

    // Shuffle the scrambled words (they should already be scrambled in JSON)
    const words = [...sub.scrambled];

    const poolLabel = el('div', { class: 'word-pool-label', text: 'Available words — click to add:' });
    const pool = el('div', { class: 'word-pool' });
    pool.appendChild(poolLabel);

    const answerLabel = el('div', { class: 'rearrange-answer-label', text: 'Your sentence:' });
    const answerArea2 = el('div', { class: 'rearrange-answer-area' });
    answerArea2.appendChild(answerLabel);

    const placedWords = [];

    // Create tiles in pool
    words.forEach((word, wi) => {
      const tile = el('div', { class: 'word-tile', text: word, 'data-word': word, 'data-wi': String(wi) });
      pool.appendChild(tile);

      tile.addEventListener('click', () => {
        if (tile.classList.contains('placed')) return;
        tile.classList.add('placed');
        placedWords.push({ word, tile });

        const placedTile = el('div', { class: 'word-tile placed', text: word });
        placedTile.addEventListener('click', () => {
          // Remove from answer area
          const idx = placedWords.findIndex(p => p.tile === tile);
          if (idx !== -1) placedWords.splice(idx, 1);
          tile.classList.remove('placed');
          placedTile.remove();
        });
        answerArea2.appendChild(placedTile);
      });
    });

    subEl.appendChild(pool);
    subEl.appendChild(answerArea2);

    // Controls
    const controls = el('div', { class: 'rearrange-controls' });

    const checkBtn = el('button', { class: 'btn btn-secondary btn-sm', html: `${iconCheck()} Check` });
    const clearBtn = el('button', { class: 'btn btn-ghost btn-sm', html: `${iconReset()} Clear` });

    const correctSentence = el('div', { class: 'rearrange-answer-sentence' });

    checkBtn.addEventListener('click', () => {
      const given = placedWords.map(p => p.word).join(' ');
      const correct = sub.answer;
      const isCorrect = given.replace(/[.,!?;:]$/,'').toLowerCase() === correct.replace(/[.,!?;:]$/,'').toLowerCase()
        || given.toLowerCase() === correct.toLowerCase();

      answerArea2.querySelectorAll('.word-tile.placed').forEach(t => {
        t.classList.remove('correct', 'incorrect');
        t.classList.add(isCorrect ? 'correct' : 'incorrect');
      });

      showToast(isCorrect ? 'Correct!' : 'Not quite right.', isCorrect ? 'success' : 'default');
      if (moduleId) ProgressService.markAnswered(moduleId, sub.id);
    });

    clearBtn.addEventListener('click', () => {
      placedWords.splice(0);
      pool.querySelectorAll('.word-tile').forEach(t => t.classList.remove('placed'));
      answerArea2.querySelectorAll('.word-tile.placed').forEach(t => t.remove());
      correctSentence.classList.remove('visible');
    });

    controls.appendChild(checkBtn);
    controls.appendChild(clearBtn);
    subEl.appendChild(controls);
    subEl.appendChild(correctSentence);

    // Per-sentence show answer + explanation
    const subAnswerBtn = el('button', {
      class: 'btn-show-answer',
      style: 'margin-top: var(--space-3)',
      html: `${iconEye()} Show Answer`,
    });

    const subExplainBtn = el('button', {
      class: 'btn-show-explanation',
      style: 'margin-top: var(--space-3)',
      html: `${iconInfo()} Explanation`,
    });

    const subExplainDiv = el('div', { class: 'explanation-reveal', style: 'margin-top: var(--space-3)' });
    subExplainDiv.appendChild(el('div', {
      class: 'explanation-box',
      html: `<span class="explanation-icon">${iconInfo()}</span><span>${sanitize(sub.explanation || '')}</span>`,
    }));

    subAnswerBtn.addEventListener('click', () => {
      correctSentence.textContent = `✓ ${sub.answer}`;
      correctSentence.classList.toggle('visible');
      if (moduleId) ProgressService.markViewed(moduleId, sub.id);
    });

    subExplainBtn.addEventListener('click', () => {
      subExplainDiv.classList.toggle('visible');
    });

    const subActions = el('div', { class: 'answer-actions', style: 'margin-top: var(--space-3)' });
    subActions.appendChild(subAnswerBtn);
    subActions.appendChild(subExplainBtn);

    subEl.appendChild(subActions);
    subEl.appendChild(subExplainDiv);

    body.appendChild(subEl);
  });

  return exerciseCard(exercise.title || `Rearrange ${index + 1}`, index, body);
}

// ---------------------------------------------------------------------------
// 5. Grammar MCQ
// ---------------------------------------------------------------------------
function renderMcq(exercise, moduleId, index) {
  const body = el('div');
  body.appendChild(instructionEl(exercise.instruction || 'Choose the grammatically correct option.'));

  const questions = exercise.questions || [];
  const container = el('div', { class: 'reading-questions' });

  questions.forEach((q, qi) => {
    const optionsList = mcqOptions(q.options || [], q.answer, q.id, moduleId);
    const answerContent = correctAnswerLabel(q.options[q.answer] || '');

    const qBody = el('div');
    qBody.appendChild(optionsList);
    qBody.appendChild(answerArea({
      answerId: `${exercise.id}_${q.id}`,
      answerContent,
      explanation: q.explanation || '',
      moduleId,
      questionId: q.id,
    }));

    const showAnswerBtn = qBody.querySelector('.btn-show-answer');
    if (showAnswerBtn) {
      showAnswerBtn.addEventListener('click', () => optionsList._reveal?.(), true);
    }

    container.appendChild(questionBlock({
      id: q.id,
      number: qi + 1,
      questionText: q.question,
      body: qBody,
      moduleId,
    }));
  });

  body.appendChild(container);
  return exerciseCard(exercise.title || `Grammar MCQ ${index + 1}`, index, body);
}

// ---------------------------------------------------------------------------
// 6. Vocabulary
// ---------------------------------------------------------------------------
function renderVocabulary(exercise, moduleId, index) {
  const body = el('div');
  body.appendChild(instructionEl(exercise.instruction || 'Choose the correct meaning or answer for each question.'));

  const questions = exercise.questions || [];
  const container = el('div', { class: 'reading-questions' });

  questions.forEach((q, qi) => {
    const optionsList = mcqOptions(q.options || [], q.answer, q.id, moduleId);
    const answerContent = correctAnswerLabel(q.options[q.answer] || '');

    const qBody = el('div');
    if (q.context) {
      qBody.appendChild(el('div', {
        class: 'question-context',
        text: q.context,
      }));
    }
    qBody.appendChild(optionsList);
    qBody.appendChild(answerArea({
      answerId: `${exercise.id}_${q.id}`,
      answerContent,
      explanation: q.explanation || '',
      moduleId,
      questionId: q.id,
    }));

    const showAnswerBtn = qBody.querySelector('.btn-show-answer');
    if (showAnswerBtn) {
      showAnswerBtn.addEventListener('click', () => optionsList._reveal?.(), true);
    }

    container.appendChild(questionBlock({
      id: q.id,
      number: qi + 1,
      questionText: q.question,
      body: qBody,
      moduleId,
    }));
  });

  body.appendChild(container);
  return exerciseCard(exercise.title || `Vocabulary ${index + 1}`, index, body);
}

// ---------------------------------------------------------------------------
// 7. Synonyms
// ---------------------------------------------------------------------------
function renderSynonyms(exercise, moduleId, index) {
  return _renderWordRelation(exercise, moduleId, index, 'synonym');
}

// ---------------------------------------------------------------------------
// 8. Antonyms
// ---------------------------------------------------------------------------
function renderAntonyms(exercise, moduleId, index) {
  return _renderWordRelation(exercise, moduleId, index, 'antonym');
}

function _renderWordRelation(exercise, moduleId, index, relationType) {
  const body = el('div');
  body.appendChild(instructionEl(exercise.instruction || `Choose the ${relationType} for each word.`));

  const questions = exercise.questions || [];
  const container = el('div', { class: 'reading-questions' });

  questions.forEach((q, qi) => {
    const optionsList = mcqOptions(q.options || [], q.answer, q.id, moduleId);
    const answerContent = correctAnswerLabel(q.options[q.answer] || '');

    const qBody = el('div');

    // Show the target word prominently
    if (q.sentence) {
      qBody.appendChild(el('div', { class: 'question-context', text: q.sentence }));
    }

    const wordDisplay = el('div', {
      style: 'margin-bottom: var(--space-4)',
    });

    const wordBadge = el('span', {
      style: `display:inline-block; font-size: var(--text-lg); font-weight: var(--font-bold);
              color: var(--color-primary); background: var(--color-primary-light);
              padding: var(--space-1) var(--space-4); border-radius: var(--radius-full);
              border: 1.5px solid var(--color-primary-muted)`,
      text: q.word || '',
    });
    wordDisplay.appendChild(wordBadge);
    qBody.appendChild(wordDisplay);

    qBody.appendChild(optionsList);
    qBody.appendChild(answerArea({
      answerId: `${exercise.id}_${q.id}`,
      answerContent,
      explanation: q.explanation || '',
      moduleId,
      questionId: q.id,
    }));

    const showAnswerBtn = qBody.querySelector('.btn-show-answer');
    if (showAnswerBtn) {
      showAnswerBtn.addEventListener('click', () => optionsList._reveal?.(), true);
    }

    container.appendChild(questionBlock({
      id: q.id,
      number: qi + 1,
      questionText: q.question,
      body: qBody,
      moduleId,
    }));
  });

  body.appendChild(container);
  const typeLabel = relationType === 'synonym' ? 'Synonyms' : 'Antonyms';
  return exerciseCard(exercise.title || `${typeLabel} ${index + 1}`, index, body);
}

// ---------------------------------------------------------------------------
// 9. Error Correction
// ---------------------------------------------------------------------------
function renderErrorCorrection(exercise, moduleId, index) {
  function norm(s) {
    return (s || '').toLowerCase()
      .replace(/[.,!?;:'"()«»\-–—]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const body = el('div');
  body.appendChild(instructionEl(
    exercise.instruction ||
    'Each sentence contains one grammatical error. Rewrite the full sentence correctly in the box below.'
  ));

  const questions = exercise.questions || [];
  const container = el('div', { class: 'reading-questions' });

  questions.forEach((q, qi) => {
    const qBody  = el('div');
    const corrected = q.correction || q.correctedSentence || '';

    // Original sentence display
    qBody.appendChild(el('div', {
      class: 'error-sentence',
      style: 'font-size:var(--text-base); padding:var(--space-3) 0; color:var(--color-text);',
      text: q.sentence || '',
    }));

    // Rewrite input
    const textarea = el('textarea');
    textarea.placeholder = 'Rewrite the sentence correctly here…';
    textarea.rows = 2;
    textarea.style.cssText = [
      'width:100%',
      'padding:var(--space-3)',
      'border:1.5px solid var(--color-border)',
      'border-radius:var(--radius-sm)',
      'background:var(--color-surface)',
      'color:var(--color-text)',
      'font-size:var(--text-sm)',
      'font-family:inherit',
      'resize:vertical',
      'margin-top:var(--space-3)',
      'box-sizing:border-box',
    ].join(';');

    // Pre-fill with original sentence so student only needs to fix it
    textarea.value = q.sentence || '';
    textarea.addEventListener('focus', () => {
      if (textarea.value === (q.sentence || '')) {
        // Select all so they can easily edit
        textarea.select();
      }
    });

    qBody.appendChild(textarea);

    // Buttons row
    const btnRow = el('div', { style: 'display:flex; gap:var(--space-2); margin-top:var(--space-3); flex-wrap:wrap;' });

    const checkBtn = el('button', { class: 'btn btn-secondary btn-sm', html: `${iconCheck()} Check` });
    let done = false;

    checkBtn.addEventListener('click', () => {
      if (done) return;
      const given = norm(textarea.value);
      const expected = norm(corrected);

      if (!given || given === norm(q.sentence || '')) {
        showToast('Make a correction to the sentence first.', 'default');
        return;
      }

      done = true;
      checkBtn.disabled = true;
      textarea.disabled = true;

      if (given === expected) {
        textarea.style.borderColor = 'var(--color-success)';
        showToast('Correct! Well done.', 'success');
        if (moduleId) ProgressService.markAnswered(moduleId, q.id);
      } else {
        textarea.style.borderColor = 'var(--color-error)';
        showToast('Not quite — see the corrected sentence below.', 'default');
      }
    });

    btnRow.appendChild(checkBtn);
    qBody.appendChild(btnRow);

    // Show Answer
    const answerContent = el('div');
    answerContent.appendChild(el('div', {
      class: 'corrected-sentence',
      html: `<strong>Corrected:</strong> ${sanitize(corrected)}`,
    }));

    qBody.appendChild(answerArea({
      answerId:    `${exercise.id}_${q.id}`,
      answerContent,
      explanation: q.explanation || '',
      moduleId,
      questionId:  q.id,
    }));

    // Wire Show Answer to also fill textarea if not yet done
    const showBtn = qBody.querySelector('.btn-show-answer');
    if (showBtn) {
      showBtn.addEventListener('click', () => {
        if (!done) {
          done = true;
          checkBtn.disabled = true;
          textarea.disabled = true;
          textarea.value = corrected;
          textarea.style.borderColor = 'var(--color-success)';
        }
      }, true);
    }

    container.appendChild(questionBlock({
      id:           q.id,
      number:       qi + 1,
      questionText: 'Rewrite the sentence correctly:',
      body:         qBody,
      moduleId,
    }));
  });

  body.appendChild(container);
  return exerciseCard(exercise.title || `Error Correction ${index + 1}`, index, body);
}

// ---------------------------------------------------------------------------
// 10. Mixed Review
// ---------------------------------------------------------------------------
function renderMixedReview(exercise, moduleId, index) {
  const body = el('div');
  body.appendChild(instructionEl(exercise.instruction || 'Answer each question carefully, applying the appropriate skill.'));

  const questions = exercise.questions || [];
  const container = el('div', { class: 'reading-questions' });

  questions.forEach((q, qi) => {
    const optionsList = mcqOptions(q.options || [], q.answer, q.id, moduleId);
    const answerContent = correctAnswerLabel(q.options[q.answer] || '');

    const qBody = el('div');

    // Sub-type badge
    if (q.subType) {
      const subTypeBadge = el('span', {
        style: `display:inline-block; font-size:10px; font-weight:var(--font-semibold);
                padding: 2px 8px; border-radius: var(--radius-full);
                background: var(--color-surface-2); border: 1px solid var(--color-border);
                color: var(--color-text-muted); margin-bottom: var(--space-3);
                text-transform: uppercase; letter-spacing: 0.05em`,
        text: q.subType.replace(/([A-Z])/g, ' $1').trim(),
      });
      qBody.appendChild(subTypeBadge);
    }

    qBody.appendChild(optionsList);
    qBody.appendChild(answerArea({
      answerId: `${exercise.id}_${q.id}`,
      answerContent,
      explanation: q.explanation || '',
      moduleId,
      questionId: q.id,
    }));

    const showAnswerBtn = qBody.querySelector('.btn-show-answer');
    if (showAnswerBtn) {
      showAnswerBtn.addEventListener('click', () => optionsList._reveal?.(), true);
    }

    container.appendChild(questionBlock({
      id: q.id,
      number: qi + 1,
      questionText: q.question,
      body: qBody,
      moduleId,
    }));
  });

  body.appendChild(container);
  return exerciseCard(exercise.title || `Mixed Review ${index + 1}`, index, body);
}

// ---------------------------------------------------------------------------
// SVG Icons (internal)
// ---------------------------------------------------------------------------
function iconEye() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
  </svg>`;
}

function iconEyeOff() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>`;
}

function iconInfo() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
  </svg>`;
}

function iconCheck() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>`;
}

function iconReset() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3"/>
  </svg>`;
}

function iconEmpty() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="width:48px;height:48px">
    <rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="9" x2="15" y2="9"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="15" x2="12" y2="15"/>
  </svg>`;
}
