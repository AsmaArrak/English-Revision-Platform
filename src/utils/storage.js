/**
 * LocalStorage Wrapper
 * Provides typed, namespaced access to localStorage with JSON serialisation.
 */

const NAMESPACE = 'erp_';

export const storage = {
  get(key, defaultValue = null) {
    try {
      const raw = localStorage.getItem(NAMESPACE + key);
      if (raw === null) return defaultValue;
      return JSON.parse(raw);
    } catch {
      return defaultValue;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(NAMESPACE + key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },

  remove(key) {
    localStorage.removeItem(NAMESPACE + key);
  },

  clear() {
    const keys = Object.keys(localStorage).filter(k => k.startsWith(NAMESPACE));
    keys.forEach(k => localStorage.removeItem(k));
  },

  has(key) {
    return localStorage.getItem(NAMESPACE + key) !== null;
  }
};
