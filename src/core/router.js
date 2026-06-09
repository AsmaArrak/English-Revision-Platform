/**
 * Client-side Hash Router
 *
 * Routes:
 *   #/                          → Home page (module grid)
 *   #/module/:id                → Module overview
 *   #/module/:id/:exerciseType  → Exercise type page
 *
 * Usage:
 *   Router.on('#/',           handler)
 *   Router.on('#/module/:id', handler)
 *   Router.navigate('#/module/environment')
 */

const routes   = [];
let _current   = null;
const listeners = [];

export const Router = {
  /**
   * Register a route handler.
   * @param {string}   pattern  - e.g. '#/module/:id/:type'
   * @param {Function} handler  - called with params object
   */
  on(pattern, handler) {
    routes.push({ pattern, handler, regex: _buildRegex(pattern), keys: _extractKeys(pattern) });
    return this;
  },

  /**
   * Navigate to a hash route.
   */
  navigate(hash) {
    window.location.hash = hash;
  },

  /**
   * Get current route string.
   */
  current() {
    return _current;
  },

  /**
   * Subscribe to any route change.
   */
  onChange(fn) {
    listeners.push(fn);
  },

  /**
   * Start the router (call once on app boot).
   */
  start() {
    window.addEventListener('hashchange', () => _dispatch());
    _dispatch(); // handle initial load
  },
};

function _dispatch() {
  const hash = window.location.hash || '#/';
  _current   = hash;

  // Notify all change listeners
  listeners.forEach(fn => fn(hash));

  for (const route of routes) {
    const match = hash.match(route.regex);
    if (match) {
      const params = {};
      route.keys.forEach((key, i) => { params[key] = decodeURIComponent(match[i + 1] || ''); });
      route.handler(params, hash);
      return;
    }
  }
}

function _buildRegex(pattern) {
  // Step 1: escape regex special chars (colon is NOT in this set — handled next)
  // Step 2: replace :paramName with a capture group
  const escaped = pattern
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/:([a-zA-Z_]+)/g, '([^/]+)');
  return new RegExp(`^${escaped}$`);
}

function _extractKeys(pattern) {
  const keys = [];
  const re = /:([a-zA-Z_]+)/g;
  let m;
  while ((m = re.exec(pattern)) !== null) keys.push(m[1]);
  return keys;
}
