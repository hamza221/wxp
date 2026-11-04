// SPDX-License-Identifier: GPL-3.0-or-later
import nativeCatalog from './native-catalog.js';
import navigationCatalog from './navigation-catalog.js';
import shellCatalog from './shell-catalog.js';
import extendedLayoutCatalog from './extended-layout-catalog.js';
import extendedFormsCatalog from './extended-forms-catalog.js';

const chrome = document.querySelector('.ie-chrome');
const address = document.querySelector('#ie-address');
const addressError = document.querySelector('#ie-address-error');
const status = document.querySelector('#ie-status-text');
const caption = document.querySelector('#ie-window-caption');
const favorites = document.querySelector('.sidebar-toggle');
const search = document.querySelector('#component-search');
const back = chrome.querySelector('[data-command="back"]');
const forward = chrome.querySelector('[data-command="forward"]');
const maximize = chrome.querySelector('.ie-maximize');
const narrowViewport = matchMedia('(max-width: 760px)');
const controller = new AbortController();
const listen = (target, type, listener, options = {}) => target.addEventListener(type, listener, { ...options, signal: controller.signal });
const routes = new Set(['home', 'installation', 'research', 'licensing', ...[
  ...nativeCatalog, ...navigationCatalog, ...shellCatalog, ...extendedLayoutCatalog, ...extendedFormsCatalog,
].map((entry) => entry.id)]);

// A session-local route list deliberately never traverses the host browser's
// history: Back cannot unexpectedly leave this component catalog.
const routeHistory = [location.href];
let routeIndex = 0;
let traversing = false;
let textScale = 1;

function updateHistoryButtons() {
  back.disabled = routeIndex === 0;
  forward.disabled = routeIndex === routeHistory.length - 1;
}

function clearAddressError() {
  addressError.hidden = true;
  addressError.textContent = '';
  address.removeAttribute('aria-invalid');
}

function updateDocumentChrome(resetAddress = false) {
  caption.textContent = `${document.title} - Internet Explorer`;
  if (resetAddress || document.activeElement !== address) address.value = location.href;
  status.textContent = 'Done';
  updateHistoryButtons();
}

function traverseRoutes(direction) {
  const nextIndex = routeIndex + direction;
  if (nextIndex < 0 || nextIndex >= routeHistory.length) return;
  const oldURL = location.href;
  routeIndex = nextIndex;
  traversing = true;
  history.replaceState(history.state, '', routeHistory[routeIndex]);
  window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: location.href }));
  traversing = false;
}

listen(window, 'hashchange', () => {
  if (!traversing && routeHistory[routeIndex] !== location.href) {
    routeHistory.splice(routeIndex + 1);
    routeHistory.push(location.href);
    routeIndex = routeHistory.length - 1;
  }
  clearAddressError();
  updateDocumentChrome(true);
});

listen(chrome.querySelector('.ie-address-band'), 'submit', (event) => {
  event.preventDefault();
  let target;
  let route;
  try {
    target = new URL(address.value.trim(), location.href);
    route = decodeURIComponent(target.hash.slice(1)) || 'home';
  } catch {
    target = null;
  }
  if (!target || target.origin !== location.origin || target.pathname !== location.pathname ||
      target.search !== location.search || target.username || target.password || !routes.has(route)) {
    address.setAttribute('aria-invalid', 'true');
    addressError.textContent = 'This address bar opens only pages in this wxp catalog. Enter its local URL and a valid component or guide hash.';
    addressError.hidden = false;
    status.textContent = 'Address not opened';
    address.focus();
    return;
  }
  clearAddressError();
  if ((location.hash.slice(1) || 'home') === route) {
    updateDocumentChrome(true);
    document.querySelector('#main-content').focus({ preventScroll: true });
  } else {
    location.hash = route;
  }
});
listen(address, 'input', clearAddressError);
listen(address, 'keydown', (event) => {
  if (event.key !== 'Escape') return;
  clearAddressError();
  address.value = location.href;
  address.select();
  status.textContent = 'Done';
});

function focusAddress() {
  address.focus();
  address.select();
}

function focusSearch() {
  const visible = narrowViewport.matches
    ? document.body.classList.contains('drawer-open')
    : !document.body.classList.contains('favorites-hidden');
  if (!visible) favorites.click();
  search.focus();
  search.select();
}

function setTextScale(value) {
  textScale = Math.max(.8, Math.min(1.4, Math.round(value * 10) / 10));
  document.documentElement.style.setProperty('--ie-text-scale', textScale);
  chrome.querySelector('[data-command="text-larger"]').disabled = textScale >= 1.4;
  chrome.querySelector('[data-command="text-smaller"]').disabled = textScale <= .8;
  status.textContent = `Content size: ${Math.round(textScale * 100)}%`;
}

const menuButtons = [...chrome.querySelectorAll('.ie-menu > button')];
let openMenu = null;
let selectedEditor = null;

function captureEditor() {
  const element = document.activeElement;
  selectedEditor = element instanceof HTMLTextAreaElement ||
    (element instanceof HTMLInputElement && element.selectionStart !== null) ? element : null;
}

function closeMenu(restoreFocus = false) {
  if (!openMenu) return;
  const trigger = openMenu;
  document.getElementById(trigger.getAttribute('aria-controls')).hidden = true;
  trigger.setAttribute('aria-expanded', 'false');
  openMenu = null;
  if (restoreFocus) trigger.focus();
}

function menuItems(trigger = openMenu) {
  if (!trigger) return [];
  return [...document.getElementById(trigger.getAttribute('aria-controls')).querySelectorAll('[role^="menuitem"]')].filter((item) => !item.disabled);
}

function selectMenuButton(trigger) {
  menuButtons.forEach((button) => { button.tabIndex = button === trigger ? 0 : -1; });
}

function showMenu(trigger, last = false) {
  closeMenu();
  selectMenuButton(trigger);
  const selectAll = chrome.querySelector('[data-command="select-all"]');
  selectAll.disabled = !selectedEditor?.isConnected;
  chrome.querySelector('[data-command="favorites"]').setAttribute('aria-checked', favorites.getAttribute('aria-expanded'));
  const menu = document.getElementById(trigger.getAttribute('aria-controls'));
  menu.hidden = false;
  trigger.setAttribute('aria-expanded', 'true');
  openMenu = trigger;
  const items = menuItems();
  (last ? items.at(-1) : items[0])?.focus();
}

const commands = {
  back: () => traverseRoutes(-1),
  forward: () => traverseRoutes(1),
  refresh: () => location.reload(),
  home: () => { location.hash = 'home'; },
  address: focusAddress,
  search: focusSearch,
  favorites: () => favorites.click(),
  print: () => window.print(),
  'select-all': () => {
    if (!selectedEditor?.isConnected) return;
    selectedEditor.focus();
    selectedEditor.select();
  },
  'text-larger': () => setTextScale(textScale + .1),
  'text-normal': () => setTextScale(1),
  'text-smaller': () => setTextScale(textScale - .1),
};

listen(chrome, 'click', (event) => {
  const command = event.target.closest('[data-command]');
  if (command && !command.disabled) {
    closeMenu(true);
    commands[command.dataset.command]?.();
  } else if (event.target.closest('.ie-menu-popup a')) {
    closeMenu(true);
  }
});

menuButtons.forEach((trigger) => {
  listen(trigger, 'pointerdown', () => { if (!openMenu) captureEditor(); });
  listen(trigger, 'click', () => {
    if (openMenu === trigger) closeMenu(true);
    else showMenu(trigger);
  });
  listen(trigger, 'pointerenter', () => { if (openMenu && openMenu !== trigger) showMenu(trigger); });
});

listen(chrome.querySelector('.ie-menubar'), 'keydown', (event) => {
  const trigger = event.target.closest('.ie-menu')?.querySelector(':scope > button');
  if (!trigger) return;
  const onTrigger = event.target === trigger;
  const items = menuItems(trigger);
  const itemIndex = items.indexOf(document.activeElement);
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    closeMenu(true);
  } else if (event.key === 'Tab') {
    closeMenu();
  } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    const next = menuButtons[(menuButtons.indexOf(trigger) + direction + menuButtons.length) % menuButtons.length];
    selectMenuButton(next);
    if (openMenu) showMenu(next);
    else next.focus();
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    if (onTrigger) showMenu(trigger, event.key === 'ArrowUp');
    else items[(itemIndex + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
  } else if (openMenu && (event.key === 'Home' || event.key === 'End')) {
    event.preventDefault();
    (event.key === 'Home' ? items[0] : items.at(-1))?.focus();
  } else if (openMenu && event.key === ' ' && event.target instanceof HTMLAnchorElement) {
    event.preventDefault();
    event.target.click();
  } else if (openMenu && event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey) {
    const ordered = [...items.slice(itemIndex + 1), ...items.slice(0, itemIndex + 1)];
    const match = ordered.find((item) => item.textContent.trim().toLowerCase().startsWith(event.key.toLowerCase()));
    if (match) { event.preventDefault(); match.focus(); }
  }
});

listen(document, 'keydown', (event) => {
  if (!event.altKey || event.ctrlKey || event.metaKey) return;
  const key = event.key.toLowerCase();
  if (key === 'd') {
    event.preventDefault();
    closeMenu();
    focusAddress();
    return;
  }
  const trigger = menuButtons.find((button) => button.dataset.accesskey === key);
  if (!trigger) return;
  event.preventDefault();
  if (!openMenu) captureEditor();
  showMenu(trigger);
});
listen(document, 'pointerdown', (event) => {
  if (!event.target.closest('.ie-menubar')) closeMenu();
});
listen(document, 'focusin', (event) => {
  if (!event.target.closest('.ie-menubar')) closeMenu();
});
listen(chrome.querySelector('.ie-standard-toolbar'), 'keydown', (event) => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  const buttons = [...event.currentTarget.querySelectorAll('button:not(:disabled)')];
  const index = buttons.indexOf(document.activeElement);
  if (index === -1) return;
  event.preventDefault();
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
    : (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
  buttons[next].focus();
});

function measureChrome() {
  // Absolute viewport bottom also accounts for the optional restored-window inset.
  document.documentElement.style.setProperty('--ie-chrome-height', `${Math.ceil(chrome.getBoundingClientRect().bottom)}px`);
}
listen(maximize, 'click', () => {
  const windowed = document.body.classList.toggle('ie-windowed');
  maximize.setAttribute('aria-pressed', String(windowed));
  maximize.setAttribute('aria-label', windowed ? 'Maximize window' : 'Restore window');
  maximize.title = windowed ? 'Maximize window' : 'Restore window';
  measureChrome();
});

const hostname = location.hostname.toLowerCase();
const ipv4 = hostname.split('.').map(Number);
const privateIpv4 = ipv4.length === 4 && ipv4.every((part) => Number.isInteger(part) && part >= 0 && part <= 255) &&
  (ipv4[0] === 127 || ipv4[0] === 10 || (ipv4[0] === 192 && ipv4[1] === 168) ||
    (ipv4[0] === 172 && ipv4[1] >= 16 && ipv4[1] <= 31) || (ipv4[0] === 169 && ipv4[1] === 254));
const local = hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.local') ||
  hostname === '[::1]' || /^\[(?:fc|fd)[0-9a-f]{2}:/.test(hostname) || /^\[fe[89ab][0-9a-f]:/.test(hostname) || privateIpv4;
document.querySelector('#ie-zone').textContent = local ? 'Local intranet' : 'Internet';

const titleObserver = new MutationObserver(() => updateDocumentChrome());
titleObserver.observe(document.querySelector('title'), { childList: true, subtree: true, characterData: true });
const chromeObserver = new ResizeObserver(measureChrome);
chromeObserver.observe(chrome);
listen(window, 'resize', measureChrome);
updateDocumentChrome(true);
measureChrome();

function dispose() {
  controller.abort();
  titleObserver.disconnect();
  chromeObserver.disconnect();
  closeMenu();
}
// Keep observers/listeners across the back-forward cache, but release them when
// the document is discarded or this module is replaced by the development server.
listen(window, 'pagehide', (event) => { if (!event.persisted) dispose(); });
if (import.meta.hot) import.meta.hot.dispose(dispose);
