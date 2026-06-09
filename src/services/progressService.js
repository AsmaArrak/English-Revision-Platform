/**
 * Progress Service
 * Tracks user progress in localStorage.
 * No authentication. No accounts.
 *
 * Storage keys:
 *   erp_progress_{moduleId}  → { answered: Set<questionId>, viewed: Set<questionId> }
 */

import { storage } from '../utils/storage.js';

function key(moduleId) {
  return `progress_${moduleId}`;
}

function load(moduleId) {
  const data = storage.get(key(moduleId), { answered: [], viewed: [] });
  return {
    answered: new Set(data.answered),
    viewed:   new Set(data.viewed),
  };
}

function save(moduleId, state) {
  storage.set(key(moduleId), {
    answered: [...state.answered],
    viewed:   [...state.viewed],
  });
}

export const ProgressService = {
  /**
   * Mark a question as answered (user selected an option or checked their answer).
   */
  markAnswered(moduleId, questionId) {
    const state = load(moduleId);
    state.answered.add(questionId);
    save(moduleId, state);
  },

  /**
   * Mark a question's answer as viewed (user clicked "Show Answer").
   */
  markViewed(moduleId, questionId) {
    const state = load(moduleId);
    state.viewed.add(questionId);
    state.answered.add(questionId);
    save(moduleId, state);
  },

  isAnswered(moduleId, questionId) {
    return load(moduleId).answered.has(questionId);
  },

  isViewed(moduleId, questionId) {
    return load(moduleId).viewed.has(questionId);
  },

  /**
   * Get counts for a module.
   * @returns {{ answered: number, viewed: number }}
   */
  getCounts(moduleId) {
    const state = load(moduleId);
    return {
      answered: state.answered.size,
      viewed:   state.viewed.size,
    };
  },

  /**
   * Calculate completion percentage for an exercise type.
   * @param {string} moduleId
   * @param {string[]} questionIds - all question ids in that exercise type
   * @returns {number} 0-100
   */
  getTypeCompletion(moduleId, questionIds) {
    if (!questionIds.length) return 0;
    const state = load(moduleId);
    const done = questionIds.filter(id => state.answered.has(id)).length;
    return Math.round((done / questionIds.length) * 100);
  },

  /**
   * Calculate overall module completion percentage.
   * @param {string} moduleId
   * @param {string[]} allQuestionIds
   * @returns {number} 0-100
   */
  getModuleCompletion(moduleId, allQuestionIds) {
    return this.getTypeCompletion(moduleId, allQuestionIds);
  },

  resetModule(moduleId) {
    storage.remove(key(moduleId));
  },

  resetAll() {
    const allKeys = Object.keys(localStorage).filter(k => k.startsWith('erp_progress_'));
    allKeys.forEach(k => localStorage.removeItem(k));
  }
};
