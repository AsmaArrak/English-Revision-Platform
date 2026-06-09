/**
 * Search Service
 * Searches across modules, vocabulary, and exercises.
 * Returns categorised results for the search UI.
 */

import { ModuleLoader } from './moduleLoader.js';
import { DictionaryService } from './dictionaryService.js';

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

export const SearchService = {
  /**
   * Main search entry point.
   * @param {string} query
   * @returns {Promise<{ modules: [], vocabulary: [], exercises: [] }>}
   */
  async search(query) {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return { modules: [], vocabulary: [], exercises: [] };

    const [registry, dictResults] = await Promise.all([
      ModuleLoader.loadRegistry(),
      DictionaryService.search(q, 5),
    ]);

    // Module search
    const modules = registry
      .filter(m =>
        m.title.toLowerCase().includes(q) ||
        (m.description || '').toLowerCase().includes(q)
      )
      .map(m => ({
        id: m.id,
        title: m.title,
        description: m.description || '',
        type: 'module',
      }));

    // Vocabulary search (from dictionary)
    const vocabulary = dictResults.map(entry => ({
      word: entry.word,
      definition: entry.definition,
      partOfSpeech: entry.partOfSpeech,
      type: 'vocabulary',
    }));

    // Exercise search (search question text inside loaded modules)
    const exercises = [];
    for (const entry of registry) {
      try {
        const mod = await ModuleLoader.loadModule(entry);
        const found = this._searchExercises(mod, q);
        exercises.push(...found);
        if (exercises.length >= 6) break;
      } catch {
        // skip unloadable modules
      }
    }

    return { modules, vocabulary, exercises: exercises.slice(0, 6) };
  },

  _searchExercises(mod, q) {
    const results = [];
    const exercises = mod.exercises || {};

    for (const [type, list] of Object.entries(exercises)) {
      if (!Array.isArray(list)) continue;
      for (const exercise of list) {
        if (this._exerciseMatchesQuery(exercise, type, q)) {
          results.push({
            moduleId: mod.id,
            moduleTitle: mod.title,
            exerciseType: type,
            exerciseTypeLabel: EXERCISE_TYPE_LABELS[type] || type,
            exerciseTitle: exercise.title || exercise.id,
            type: 'exercise',
          });
          if (results.length >= 6) return results;
        }
      }
    }
    return results;
  },

  _exerciseMatchesQuery(exercise, type, q) {
    const searchIn = (str) => (str || '').toLowerCase().includes(q);

    if (searchIn(exercise.title)) return true;
    if (searchIn(exercise.passage)) return true;
    if (searchIn(exercise.text)) return true;
    if (searchIn(exercise.question)) return true;

    const questions = exercise.questions || exercise.exercises || [];
    for (const qItem of questions) {
      if (searchIn(qItem.question)) return true;
      if (searchIn(qItem.sentence)) return true;
      if (searchIn(qItem.word)) return true;
      if (Array.isArray(qItem.options) && qItem.options.some(o => searchIn(o))) return true;
    }

    return false;
  }
};
