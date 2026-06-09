/**
 * DOM Utility Helpers
 * Lightweight wrappers around common DOM operations.
 */

export const $ = (selector, context = document) => context.querySelector(selector);
export const $$ = (selector, context = document) => [...context.querySelectorAll(selector)];

export function el(tag, attrs = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class') {
      element.className = value;
    } else if (key === 'html') {
      element.innerHTML = value;
    } else if (key === 'text') {
      element.textContent = value;
    } else if (key.startsWith('on') && typeof value === 'function') {
      element.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === 'data') {
      for (const [dk, dv] of Object.entries(value)) {
        element.dataset[dk] = dv;
      }
    } else {
      element.setAttribute(key, value);
    }
  }
  for (const child of children) {
    if (typeof child === 'string') {
      element.appendChild(document.createTextNode(child));
    } else if (child instanceof Node) {
      element.appendChild(child);
    }
  }
  return element;
}

export function setContent(container, content) {
  if (typeof container === 'string') container = $(container);
  if (!container) return;
  if (typeof content === 'string') {
    container.innerHTML = content;
  } else if (content instanceof Node) {
    container.innerHTML = '';
    container.appendChild(content);
  }
}

export function show(el) {
  if (typeof el === 'string') el = $(el);
  if (el) el.classList.remove('hidden');
}

export function hide(el) {
  if (typeof el === 'string') el = $(el);
  if (el) el.classList.add('hidden');
}

export function toggle(el, force) {
  if (typeof el === 'string') el = $(el);
  if (el) el.classList.toggle('hidden', force !== undefined ? !force : undefined);
}

export function addClass(el, ...classes) {
  if (typeof el === 'string') el = $(el);
  if (el) el.classList.add(...classes);
}

export function removeClass(el, ...classes) {
  if (typeof el === 'string') el = $(el);
  if (el) el.classList.remove(...classes);
}

export function toggleClass(el, cls, force) {
  if (typeof el === 'string') el = $(el);
  if (el) el.classList.toggle(cls, force);
}

export function on(target, event, selector, handler) {
  if (typeof target === 'string') target = $(target);
  if (!target) return;
  if (typeof selector === 'function') {
    target.addEventListener(event, selector);
    return;
  }
  target.addEventListener(event, (e) => {
    const matched = e.target.closest(selector);
    if (matched && target.contains(matched)) {
      handler.call(matched, e, matched);
    }
  });
}

export function scrollToTop(smooth = true) {
  window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
}

export function showToast(message, type = 'default', duration = 2800) {
  let container = $('#toast-container');
  if (!container) {
    container = el('div', { id: 'toast-container', class: 'toast-container' });
    document.body.appendChild(container);
  }

  const typeClass = type !== 'default' ? ` ${type}` : '';
  const toast = el('div', { class: `toast${typeClass}` }, message);
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(12px)';
    toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

export function sanitize(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

export function highlightText(text, query) {
  if (!query) return sanitize(text);
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  return sanitize(text).replace(regex, '<mark>$1</mark>');
}

export function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function throttle(fn, limit = 100) {
  let lastCall = 0;
  return (...args) => {
    const now = Date.now();
    if (now - lastCall >= limit) {
      lastCall = now;
      fn(...args);
    }
  };
}
