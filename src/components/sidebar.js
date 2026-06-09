/**
 * Sidebar Component
 * Renders the left navigation sidebar with module navigation and theme toggle.
 */

import { $, $$, el } from '../utils/dom.js';
import { ModuleLoader } from '../services/moduleLoader.js';
import { Router } from '../core/router.js';

const EXERCISE_TYPES = [
  { key: 'reading',        label: 'Reading Comprehension' },
  { key: 'fillBlanks',     label: 'Fill in the Blanks' },
  { key: 'tenses',         label: 'Tense & Form' },
  { key: 'rearrange',      label: 'Rearrange Words' },
  { key: 'mcq',            label: 'Grammar MCQ' },
  { key: 'vocabulary',     label: 'Vocabulary' },
  { key: 'synonyms',       label: 'Synonyms' },
  { key: 'antonyms',       label: 'Antonyms' },
  { key: 'errorCorrection','label': 'Error Correction' },
  { key: 'mixedReview',    label: 'Mixed Review' },
];

let currentModuleId = null;
let sidebarEl = null;
let overlayEl = null;

export const Sidebar = {
  async init() {
    sidebarEl  = $('#sidebar');
    overlayEl  = $('#sidebar-overlay');
    if (!sidebarEl) return;

    await this._renderNav();
    this._bindEvents();
    this._applyTheme();
  },

  async _renderNav() {
    const registry = await ModuleLoader.loadRegistry();
    const navEl = $('#sidebar-nav');
    if (!navEl) return;

    navEl.innerHTML = '';

    // Home link
    const homeSection = el('div', { class: 'sidebar-section' });
    homeSection.appendChild(this._makeItem({
      label: 'All Modules',
      icon: iconGrid(),
      route: '#/',
      id: 'nav-home',
    }));
    navEl.appendChild(homeSection);

    // Modules section
    if (registry.length > 0) {
      const modSection = el('div', { class: 'sidebar-section' });
      modSection.appendChild(el('div', { class: 'sidebar-section-heading', text: 'Modules' }));

      for (const entry of registry) {
        const moduleItem = this._makeModuleItem(entry);
        modSection.appendChild(moduleItem);
      }

      navEl.appendChild(modSection);
    }
  },

  _makeItem({ label, icon, route, id, badge }) {
    const item = el('button', {
      class: 'sidebar-item',
      'data-route': route,
      id: id || '',
    });

    const iconWrap = el('span', { class: 'sidebar-item-icon' });
    if (icon) iconWrap.innerHTML = icon;
    item.appendChild(iconWrap);

    item.appendChild(el('span', { class: 'sidebar-item-text', text: label }));

    if (badge) {
      item.appendChild(el('span', { class: 'sidebar-item-badge', text: String(badge) }));
    }

    item.addEventListener('click', () => {
      Router.navigate(route);
      this._closeMobile();
    });

    return item;
  },

  _makeModuleItem(entry) {
    const wrapper = el('div', { class: 'sidebar-module-wrapper', 'data-module-id': entry.id });

    const item = el('button', { class: 'sidebar-item', 'data-route': `#/module/${entry.id}` });

    const iconWrap = el('span', { class: 'sidebar-item-icon' });
    iconWrap.innerHTML = iconBook();
    item.appendChild(iconWrap);

    item.appendChild(el('span', { class: 'sidebar-item-text', text: entry.title }));

    const chevron = el('span', { class: 'sidebar-item-icon', html: iconChevron() });
    chevron.style.transition = 'transform 0.2s ease';
    chevron.style.marginLeft = 'auto';
    chevron.style.marginRight = '0';
    item.appendChild(chevron);

    item.addEventListener('click', (e) => {
      const isOpen = submenu.classList.contains('open');
      // Close all other submenus
      $$('.sidebar-submenu.open').forEach(s => {
        s.classList.remove('open');
        const parentChevron = s.previousElementSibling?.querySelector('.sidebar-item-icon:last-child');
        if (parentChevron) parentChevron.style.transform = '';
      });

      if (!isOpen) {
        submenu.classList.add('open');
        chevron.style.transform = 'rotate(90deg)';
      } else {
        chevron.style.transform = '';
      }

      Router.navigate(`#/module/${entry.id}`);
      this._closeMobile();
    });

    // Submenu with exercise types
    const submenu = el('div', { class: 'sidebar-submenu', 'data-module-submenu': entry.id });

    for (const exType of EXERCISE_TYPES) {
      const subItem = el('button', {
        class: 'sidebar-submenu-item',
        'data-route': `#/module/${entry.id}/${exType.key}`,
      });
      subItem.appendChild(el('span', { class: 'sidebar-submenu-dot' }));
      subItem.appendChild(el('span', { text: exType.label }));
      subItem.addEventListener('click', () => {
        Router.navigate(`#/module/${entry.id}/${exType.key}`);
        this._closeMobile();
      });
      submenu.appendChild(subItem);
    }

    wrapper.appendChild(item);
    wrapper.appendChild(submenu);
    return wrapper;
  },

  /**
   * Update the active state in the sidebar based on current route.
   */
  updateActive(route) {
    $$('.sidebar-item.active', sidebarEl).forEach(i => i.classList.remove('active'));
    $$('.sidebar-submenu-item.active', sidebarEl).forEach(i => i.classList.remove('active'));

    // Activate matching top-level item — use dataset compare to avoid CSS.escape issues with #
    const match = $$('[data-route]', sidebarEl).find(el => el.dataset.route === route);
    if (match) match.classList.add('active');

    // If it's an exercise type route, open the module submenu
    const exerciseMatch = route.match(/^#\/module\/([^/]+)\/(.+)$/);
    if (exerciseMatch) {
      const [, modId] = exerciseMatch;
      const submenu = $(`[data-module-submenu="${modId}"]`, sidebarEl);
      if (submenu && !submenu.classList.contains('open')) {
        submenu.classList.add('open');
        const parentChevron = submenu.previousElementSibling?.querySelector('.sidebar-item-icon:last-child');
        if (parentChevron) parentChevron.style.transform = 'rotate(90deg)';
      }
    }

    // Open module submenu for module overview routes too
    const moduleMatch = route.match(/^#\/module\/([^/]+)$/);
    if (moduleMatch) {
      const [, modId] = moduleMatch;
      const submenu = $(`[data-module-submenu="${modId}"]`, sidebarEl);
      if (submenu && !submenu.classList.contains('open')) {
        submenu.classList.add('open');
        const parentChevron = submenu.previousElementSibling?.querySelector('.sidebar-item-icon:last-child');
        if (parentChevron) parentChevron.style.transform = 'rotate(90deg)';
      }
    }
  },

  toggleMobile() {
    sidebarEl.classList.toggle('open');
    overlayEl.classList.toggle('visible');
  },

  _closeMobile() {
    sidebarEl.classList.remove('open');
    overlayEl.classList.remove('visible');
  },

  _bindEvents() {
    // Overlay click closes sidebar
    if (overlayEl) {
      overlayEl.addEventListener('click', () => this._closeMobile());
    }

    // Theme toggle button in sidebar footer
    const themeBtn = $('#sidebar-theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => this._toggleTheme());
    }

    // Mobile sidebar toggle button in header
    const mobileToggle = $('#sidebar-mobile-toggle');
    if (mobileToggle) {
      mobileToggle.addEventListener('click', () => this.toggleMobile());
    }
  },

  _toggleTheme() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const newTheme = isDark ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('erp_theme', newTheme);
    this._applyTheme();
  },

  _applyTheme() {
    const saved = localStorage.getItem('erp_theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    const themeBtn = $('#sidebar-theme-toggle');
    if (!themeBtn) return;
    const isDark = saved === 'dark';
    themeBtn.innerHTML = `
      <span class="sidebar-item-icon">${isDark ? iconSun() : iconMoon()}</span>
      <span class="sidebar-item-text">${isDark ? 'Light Mode' : 'Dark Mode'}</span>
    `;
    // Also update header theme button tooltip
    const headerThemeBtn = $('#header-theme-btn');
    if (headerThemeBtn) {
      headerThemeBtn.innerHTML = isDark ? iconSun() : iconMoon();
      headerThemeBtn.title = isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode';
    }
  },
};

// ---- SVG Icons ----
function iconGrid() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
    <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
  </svg>`;
}

function iconBook() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
  </svg>`;
}

function iconChevron() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="9 18 15 12 9 6"/>
  </svg>`;
}

function iconMoon() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
  </svg>`;
}

function iconSun() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="5"/>
    <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
    <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
  </svg>`;
}
