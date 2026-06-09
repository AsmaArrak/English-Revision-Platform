/**
 * App Entry Point
 * Initialises the router, sidebar, header, vocabulary assistant,
 * and wires everything together.
 */

import { Router }              from './router.js';
import { Sidebar }             from '../components/sidebar.js';
import { Header }              from '../components/header.js';
import { VocabularyAssistant } from '../components/vocabularyAssistant.js';
import { HomePage }            from '../pages/home.js';
import { ModulePage }          from '../pages/modulePage.js';
import { ExercisePage }        from '../pages/exercisePage.js';
import { $, scrollToTop }      from '../utils/dom.js';

async function boot() {
  // Apply saved theme before anything renders to prevent flash
  const savedTheme = localStorage.getItem('erp_theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);

  const content = $('#main-content');
  if (!content) {
    console.error('[ERP] #main-content element not found. Check index.html.');
    return;
  }

  // ---- Register routes ----
  Router
    .on('#/', () => HomePage.render(content))
    .on('#/module/:id', ({ id }) => ModulePage.render(content, id))
    .on('#/module/:id/:type', ({ id, type }) => ExercisePage.render(content, id, type));

  // Update sidebar active state on every navigation
  Router.onChange(route => {
    Sidebar.updateActive(route);
    scrollToTop(true);
  });

  // ---- Initialise components ----
  await Sidebar.init();
  Header.init();
  VocabularyAssistant.init();

  // ---- Start router (dispatches initial route) ----
  Router.start();

  // ---- Keyboard shortcut: Ctrl+K / Cmd+K opens search ----
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      const searchInput = $('#header-search');
      if (searchInput) {
        searchInput.focus();
        searchInput.select();
      }
    }
  });

  // ---- Keyboard shortcut: Ctrl+D toggles dark mode ----
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
      e.preventDefault();
      // Delegate fully to the header button so icon + sidebar label stay in sync
      const headerBtn = $('#header-theme-btn');
      if (headerBtn) headerBtn.click();
    }
  });
}

// Boot when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
