/**
 * Content Generation Utility
 *
 * This utility provides a structured interface for generating exercise content
 * from module metadata. It is designed to accept a module's vocabulary list,
 * grammar rules, and learning objectives and produce valid exercise objects
 * conforming to the platform's data schema.
 *
 * Current state: skeleton with documented schema contracts.
 * Future state: can be wired to an AI API (e.g. Claude) to auto-generate
 * exercises. The pipeline shape is already defined here so integration
 * requires only implementing the generator functions below.
 *
 * Usage (future):
 *   import { ContentGenerator } from './contentGenerator.js';
 *   const gen = new ContentGenerator(moduleData);
 *   const exercises = await gen.generate('fillBlanks', 10);
 */

export class ContentGenerator {
  constructor(moduleData) {
    this.module = moduleData;
    this.vocabulary = moduleData.vocabulary || [];
    this.grammar = moduleData.grammar || [];
    this.objectives = moduleData.learningObjectives || [];
  }

  /**
   * Generate exercises of a given type.
   * @param {string} type - Exercise type key (matches module JSON schema)
   * @param {number} count - Number of exercises to generate
   * @returns {Promise<Array>} Array of exercise objects
   */
  async generate(type, count = 10) {
    const generators = {
      reading:        this._generateReading.bind(this),
      fillBlanks:     this._generateFillBlanks.bind(this),
      tenses:         this._generateTenses.bind(this),
      rearrange:      this._generateRearrange.bind(this),
      mcq:            this._generateMcq.bind(this),
      vocabulary:     this._generateVocabulary.bind(this),
      synonyms:       this._generateSynonyms.bind(this),
      antonyms:       this._generateAntonyms.bind(this),
      errorCorrection:this._generateErrorCorrection.bind(this),
      mixedReview:    this._generateMixedReview.bind(this),
    };

    const gen = generators[type];
    if (!gen) throw new Error(`Unknown exercise type: ${type}`);
    return gen(count);
  }

  /**
   * Validate a module data object against the expected schema.
   * Returns an array of validation errors (empty = valid).
   */
  static validate(moduleData) {
    const errors = [];
    if (!moduleData.id)    errors.push('Missing required field: id');
    if (!moduleData.title) errors.push('Missing required field: title');
    if (!Array.isArray(moduleData.vocabulary)) errors.push('vocabulary must be an array');
    if (!Array.isArray(moduleData.grammar))    errors.push('grammar must be an array');
    if (!moduleData.exercises)                 errors.push('Missing required field: exercises');

    const requiredTypes = [
      'reading','fillBlanks','tenses','rearrange','mcq',
      'vocabulary','synonyms','antonyms','errorCorrection','mixedReview'
    ];

    if (moduleData.exercises) {
      for (const t of requiredTypes) {
        if (!Array.isArray(moduleData.exercises[t])) {
          errors.push(`exercises.${t} must be an array`);
        }
      }
    }

    return errors;
  }

  /**
   * Returns the expected schema for each exercise type.
   * Use this as a reference when authoring module JSON manually.
   */
  static schema() {
    return {
      reading: {
        description: 'Reading passage with multiple comprehension questions.',
        fields: {
          id: 'string — unique identifier e.g. "read_01"',
          title: 'string — exercise heading',
          passage: 'string — the full reading text',
          questions: 'array of question objects (see questionSchema)',
        },
        questionSchema: {
          id: 'string',
          question: 'string',
          options: 'string[4] — four answer choices',
          answer: 'number — index (0-3) of correct option',
          explanation: 'string',
        },
      },
      fillBlanks: {
        description: 'Paragraph with numbered blanks and a word bank.',
        fields: {
          id: 'string',
          title: 'string',
          instruction: 'string',
          text: 'string — use {1}, {2}, ... as blank placeholders',
          wordBank: 'string[] — includes all correct answers plus distractors',
          blanks: 'object keyed by blank number: { answer, explanation }',
        },
      },
      tenses: {
        description: 'Paragraph with dropdown choices for tense/form selection.',
        fields: {
          id: 'string',
          title: 'string',
          instruction: 'string',
          text: 'string — use {1}, {2}, ... as blank placeholders',
          choices: 'object keyed by blank number: { options: string[], answer: string, explanation: string }',
        },
      },
      rearrange: {
        description: 'Set of scrambled-word sentence exercises.',
        fields: {
          id: 'string',
          title: 'string',
          instruction: 'string',
          exercises: 'array of { id, scrambled: string[], answer: string, explanation }',
        },
      },
      mcq: {
        description: 'Grammar multiple-choice questions.',
        fields: {
          id: 'string',
          title: 'string',
          instruction: 'string',
          questions: 'array of question objects (see questionSchema above)',
        },
      },
      vocabulary: {
        description: 'Vocabulary meaning or gap-fill questions.',
        fields: {
          id: 'string',
          title: 'string',
          instruction: 'string',
          questions: 'array of { id, context, question, options, answer, word, explanation }',
        },
      },
      synonyms: {
        description: 'Choose the synonym of a highlighted word.',
        fields: {
          id: 'string',
          title: 'string',
          instruction: 'string',
          questions: 'array of { id, word, sentence, question, options, answer, explanation }',
        },
      },
      antonyms: {
        description: 'Choose the antonym of a highlighted word.',
        fields: {
          id: 'string',
          title: 'string',
          instruction: 'string',
          questions: 'array of { id, word, sentence, question, options, answer, explanation }',
        },
      },
      errorCorrection: {
        description: 'Find and correct the grammatical error in each sentence.',
        fields: {
          id: 'string',
          title: 'string',
          instruction: 'string',
          questions: 'array of { id, sentence, errorWord, correction, correctedSentence, explanation }',
        },
      },
      mixedReview: {
        description: 'Mixed questions combining multiple exercise types.',
        fields: {
          id: 'string',
          title: 'string',
          instruction: 'string',
          questions: 'array of question objects, each with a subType field',
        },
      },
    };
  }

  // ---------------------------------------------------------------------------
  // Stub generator methods
  // Replace the bodies with AI API calls or manual logic as needed.
  // ---------------------------------------------------------------------------

  async _generateReading(count) {
    console.warn('[ContentGenerator] Reading generator not implemented. Returning empty array.');
    return [];
  }

  async _generateFillBlanks(count) {
    console.warn('[ContentGenerator] FillBlanks generator not implemented. Returning empty array.');
    return [];
  }

  async _generateTenses(count) {
    console.warn('[ContentGenerator] Tenses generator not implemented. Returning empty array.');
    return [];
  }

  async _generateRearrange(count) {
    console.warn('[ContentGenerator] Rearrange generator not implemented. Returning empty array.');
    return [];
  }

  async _generateMcq(count) {
    console.warn('[ContentGenerator] MCQ generator not implemented. Returning empty array.');
    return [];
  }

  async _generateVocabulary(count) {
    console.warn('[ContentGenerator] Vocabulary generator not implemented. Returning empty array.');
    return [];
  }

  async _generateSynonyms(count) {
    console.warn('[ContentGenerator] Synonyms generator not implemented. Returning empty array.');
    return [];
  }

  async _generateAntonyms(count) {
    console.warn('[ContentGenerator] Antonyms generator not implemented. Returning empty array.');
    return [];
  }

  async _generateErrorCorrection(count) {
    console.warn('[ContentGenerator] ErrorCorrection generator not implemented. Returning empty array.');
    return [];
  }

  async _generateMixedReview(count) {
    console.warn('[ContentGenerator] MixedReview generator not implemented. Returning empty array.');
    return [];
  }
}
