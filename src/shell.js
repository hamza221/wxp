// SPDX-License-Identifier: GPL-3.0-or-later
// Light-DOM shell controls; all glyphs are drawn in CSS.
let sequence = 0;
const uid = (prefix) => `${prefix}-${++sequence}`;
const emit = (element, name, detail = {}, cancelable = false) =>
  element.dispatchEvent(new CustomEvent(name, { bubbles: true, detail, cancelable }));
const button = (label, className = '') => {
  const node = document.createElement('button');
  node.type = 'button';
  node.className = className;
  node.textContent = label;
  return node;
};
const titlebar = (title, controls) => {
  const bar = document.createElement('header');
  bar.className = 'xp-titlebar';
  const text = document.createElement('span');
  text.className = 'xp-window-title';
  text.id = uid('xp-title');
  text.textContent = title;
  const actions = document.createElement('div');
  actions.className = 'xp-titlebar-controls';
  for (const action of controls) {
    const control = button('', `xp-caption-button xp-caption-${action}`);
    control.dataset.action = action;
    control.setAttribute('aria-label', action[0].toUpperCase() + action.slice(1));
    control.title = control.getAttribute('aria-label');
    actions.append(control);
  }
  bar.append(text, actions);
  return bar;
};
class ShellElement extends HTMLElement {
  listen(target, name, handler, options = {}) {
    target.addEventListener(name, handler, { ...options, signal: this.lifecycle.signal });
  }
  connectedCallback() {
    this.lifecycle?.abort();
    this.lifecycle = new AbortController();
  }
  disconnectedCallback() { this.lifecycle?.abort(); }
}

export class XPWindow extends ShellElement {
  static observedAttributes = ['title', 'disabled'];
  connectedCallback() {
    super.connectedCallback();
    if (!this.bar) {
      this.id ||= uid('xp-window');
      this.bar = titlebar(this.getAttribute('title') || 'Window', ['minimize', 'maximize', 'close']);
      this.bar.tabIndex = 0;
      this.bar.setAttribute('aria-label', 'Window title bar. Arrow keys move; Control plus arrow keys resize.');
      this.body = document.createElement('div');
      this.body.className = 'xp-window-body';
      this.body.append(...this.childNodes);
      this.append(this.bar, this.body);
      this.setAttribute('role', 'region');
      this.setAttribute('aria-labelledby', this.bar.firstElementChild.id);
      this.dataset.state ||= 'normal';
    }
    this.updateControls();
    this.listen(this, 'pointerdown', () => this.activate());
    this.listen(this, 'focusin', () => this.activate());
    this.listen(this.bar, 'click', (event) => {
      const action = event.target.closest('[data-action]')?.dataset.action;
      if (action) this[action]();
    });
    this.listen(this.bar, 'dblclick', (event) => {
      if (!event.target.closest('button')) this.maximize();
    });
    this.listen(this.bar, 'pointerdown', (event) => this.startDrag(event));
    this.listen(this.bar, 'keydown', (event) => this.moveWithKeyboard(event));
    this.listen(window, 'resize', () => this.clamp());
    this.resizeObserver = new ResizeObserver(() => this.clamp());
    this.resizeObserver.observe(this);
    if (this.desktop) this.resizeObserver.observe(this.desktop);
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this.dragListeners?.abort();
    this.resizeObserver?.disconnect();
  }
  attributeChangedCallback() {
    if (this.bar) {
      this.bar.firstElementChild.textContent = this.getAttribute('title') || 'Window';
      this.updateControls();
      emit(this, 'xp-window-statechange', { state: this.state, window: this });
    }
  }
  get desktop() { return this.closest('xp-desktop'); }
  get state() { return this.dataset.state || 'normal'; }
  get disabled() { return this.hasAttribute('disabled'); }
  updateControls() {
    for (const control of this.bar.querySelectorAll('button')) control.disabled = this.disabled;
    const maximize = this.bar.querySelector('[data-action="maximize"]');
    maximize.classList.toggle('xp-caption-restore', this.state === 'maximized');
    maximize.setAttribute('aria-label', this.state === 'maximized' ? 'Restore' : 'Maximize');
    maximize.title = maximize.getAttribute('aria-label');
  }
  activate() {
    if (this.disabled || this.hidden) return;
    const scope = this.desktop;
    if (scope) {
      for (const sibling of scope.querySelectorAll('xp-window')) {
        if (sibling.closest('xp-desktop') === scope) sibling.toggleAttribute('inactive', sibling !== this);
      }
      this.style.zIndex = String(scope.nextLayer());
    }
    this.removeAttribute('inactive');
    emit(this, 'xp-window-activate', { window: this });
  }
  setState(state) {
    this.dataset.state = state;
    this.hidden = state === 'minimized' || state === 'closed';
    this.updateControls();
    emit(this, 'xp-window-statechange', { state, window: this });
  }
  minimize() {
    if (this.disabled || this.hidden) return;
    this.beforeMinimize = this.state;
    this.setState('minimized');
    this.focusTask();
  }
  maximize() {
    if (this.disabled) return;
    if (this.state === 'maximized') { this.restore(); return; }
    if (this.hidden) {
      this.restore();
      if (this.state === 'maximized') return;
    }
    this.savedGeometry = Object.fromEntries(['position', 'left', 'top', 'width', 'height', 'maxWidth', 'maxHeight'].map((key) => [key, this.style[key]]));
    Object.assign(this.style, { position: this.desktop ? 'absolute' : 'fixed', left: '0px', top: '0px', width: '100%', height: this.desktop ? 'calc(100% - var(--xp-taskbar-height, 0px))' : '100dvh', maxWidth: 'none', maxHeight: 'none' });
    this.setState('maximized');
    this.activate();
  }
  restore() {
    if (this.disabled) return;
    if (this.state === 'minimized') {
      this.setState(this.beforeMinimize || 'normal');
    } else {
      if (this.savedGeometry) Object.assign(this.style, this.savedGeometry);
      this.savedGeometry = null;
      this.setState('normal');
    }
    this.activate();
    this.bar.focus({ preventScroll: true });
    this.clamp();
  }
  close() {
    if (this.disabled || !emit(this, 'xp-window-beforeclose', { window: this }, true)) return;
    this.setState('closed');
    this.focusTask();
    emit(this, 'xp-window-close', { window: this });
  }
  focusTask() {
    const taskbar = this.desktop?.querySelector('xp-taskbar');
    const control = taskbar && [...taskbar.querySelectorAll('.xp-task-button')].find((item) => item.dataset.window === this.id);
    (control || taskbar?.querySelector('.xp-start-button'))?.focus({ preventScroll: true });
  }
  bounds() {
    const desktop = this.desktop;
    const bar = desktop?.querySelector('xp-taskbar');
    return { width: desktop?.clientWidth || document.documentElement.clientWidth, height: Math.max(0, (desktop?.clientHeight || window.innerHeight) - (bar?.offsetHeight || 0)) };
  }
  place(left, top) {
    const { width, height } = this.bounds();
    this.style.left = `${Math.max(0, Math.min(left, width - this.offsetWidth))}px`;
    this.style.top = `${Math.max(0, Math.min(top, height - Math.min(this.offsetHeight, height)))}px`;
  }
  clamp() {
    if (this.hidden || this.state === 'maximized') return;
    const { width, height } = this.bounds();
    this.style.maxWidth = `${width}px`;
    this.style.maxHeight = `${height}px`;
    if (this.style.position === 'fixed' || this.desktop) {
      const geometry = getComputedStyle(this);
      this.place(parseFloat(geometry.left) || 0, parseFloat(geometry.top) || 0);
    }
  }
  positionForMovement() {
    const rect = this.getBoundingClientRect();
    const parent = this.desktop?.getBoundingClientRect();
    Object.assign(this.style, { position: parent ? 'absolute' : 'fixed', width: `${rect.width}px`, height: `${rect.height}px` });
    this.place(rect.left - (parent?.left || 0) - (this.desktop?.clientLeft || 0), rect.top - (parent?.top || 0) - (this.desktop?.clientTop || 0));
  }
  startDrag(event) {
    if (event.button !== 0 || event.target.closest('button') || this.disabled || this.state === 'maximized') return;
    event.preventDefault();
    this.bar.focus({ preventScroll: true });
    this.positionForMovement();
    const start = { x: event.clientX, y: event.clientY, left: parseFloat(this.style.left), top: parseFloat(this.style.top) };
    this.dragListeners?.abort();
    this.dragListeners = new AbortController();
    const options = { signal: this.dragListeners.signal };
    this.bar.setPointerCapture(event.pointerId);
    this.bar.addEventListener('pointermove', (move) => this.place(start.left + move.clientX - start.x, start.top + move.clientY - start.y), options);
    const finish = () => {
      this.dragListeners.abort();
      if (this.bar.hasPointerCapture(event.pointerId)) this.bar.releasePointerCapture(event.pointerId);
      emit(this, 'xp-window-move', { left: parseFloat(this.style.left), top: parseFloat(this.style.top) });
    };
    this.bar.addEventListener('pointerup', finish, options);
    this.bar.addEventListener('pointercancel', finish, options);
    this.bar.addEventListener('lostpointercapture', finish, options);
  }
  moveWithKeyboard(event) {
    if (event.target !== this.bar || this.disabled || this.state === 'maximized' || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    this.positionForMovement();
    const step = event.shiftKey ? 10 : 1;
    const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
    const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
    if (event.ctrlKey) {
      const bounds = this.bounds();
      this.style.width = `${Math.min(bounds.width, Math.max(180, this.offsetWidth + dx))}px`;
      this.style.height = `${Math.min(bounds.height, Math.max(90, this.offsetHeight + dy))}px`;
      this.clamp();
      emit(this, 'xp-window-resize', { width: this.offsetWidth, height: this.offsetHeight });
    } else {
      this.place(parseFloat(this.style.left) + dx, parseFloat(this.style.top) + dy);
      emit(this, 'xp-window-move', { left: parseFloat(this.style.left), top: parseFloat(this.style.top) });
    }
  }
}

export class XPDialog extends ShellElement {
  static observedAttributes = ['open', 'disabled', 'title'];
  connectedCallback() {
    super.connectedCallback();
    if (!this.dialog) {
      this.dialog = document.createElement('dialog');
      this.dialog.className = 'xp-modal';
      const bar = titlebar(this.getAttribute('title') || 'Message', ['close']);
      this.dialog.setAttribute('aria-labelledby', bar.firstElementChild.id);
      const body = document.createElement('div');
      body.className = 'xp-dialog-body';
      body.append(...this.childNodes);
      const footer = document.createElement('footer');
      footer.className = 'xp-dialog-buttons';
      for (const label of (this.getAttribute('buttons') || 'OK').split(',').map((value) => value.trim()).filter(Boolean)) {
        const control = button(label);
        control.dataset.result = label;
        footer.append(control);
      }
      this.dialog.append(bar, body, footer);
      this.trigger = button(this.getAttribute('trigger') || 'Open dialog', 'xp-dialog-trigger');
      this.trigger.hidden = this.hasAttribute('no-trigger');
      this.append(this.trigger, this.dialog);
    }
    this.listen(this.trigger, 'click', () => this.showModal());
    this.listen(this.dialog, 'click', (event) => {
      const control = event.target.closest('button');
      if (control?.hasAttribute('data-result')) this.close(control.dataset.result);
      if (control?.dataset.action === 'close') this.close('cancel');
    });
    this.listen(this.dialog, 'cancel', (event) => { event.preventDefault(); this.close('cancel'); });
    this.listen(this.dialog, 'close', () => {
      if (this.dialog.open) return;
      this.removeAttribute('open');
      if (this.previousFocus?.isConnected) this.previousFocus.focus({ preventScroll: true });
      emit(this, 'xp-dialog-close', { value: this.dialog.returnValue });
    });
    this.attributeChangedCallback('disabled');
    if (this.hasAttribute('open')) this.showModal();
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    if (this.dialog?.open) this.dialog.close();
  }
  attributeChangedCallback(name) {
    if (!this.dialog) return;
    if (name === 'open') {
      if (this.hasAttribute('open') && this.isConnected) this.showModal();
      else if (this.dialog.open) this.close('cancel');
    }
    if (name === 'disabled') this.trigger.disabled = this.hasAttribute('disabled');
    if (name === 'title') this.dialog.querySelector('.xp-window-title').textContent = this.getAttribute('title') || 'Message';
  }
  showModal() {
    if (!this.dialog || !this.isConnected || this.hasAttribute('disabled') || this.dialog.open) return;
    this.previousFocus = document.activeElement;
    this.dialog.returnValue = '';
    this.dialog.showModal();
    this.setAttribute('open', '');
    emit(this, 'xp-dialog-open');
  }
  close(value = 'cancel') {
    if (!this.dialog?.open) return;
    if (!emit(this, 'xp-dialog-beforeclose', { value }, true)) {
      this.setAttribute('open', '');
      return;
    }
    this.dialog.close(value);
    this.removeAttribute('open');
  }
}

export class XPWizard extends ShellElement {
  static observedAttributes = ['disabled'];
  connectedCallback() {
    super.connectedCallback();
    if (!this.steps) {
      this.steps = [...this.children].filter((child) => child.matches('[data-step]'));
      this.index = 0;
      this.heading = document.createElement('div');
      this.heading.className = 'xp-wizard-heading';
      this.heading.setAttribute('aria-live', 'polite');
      this.heading.tabIndex = -1;
      this.heading.id = uid('xp-wizard-heading');
      this.setAttribute('role', 'region');
      this.setAttribute('aria-labelledby', this.heading.id);
      this.footer = document.createElement('footer');
      this.footer.className = 'xp-wizard-buttons';
      this.backButton = button('< Back');
      this.nextButton = button('Next >');
      this.cancelButton = button('Cancel');
      this.restartButton = button('Start again');
      this.footer.append(this.backButton, this.nextButton, this.cancelButton, this.restartButton);
      this.prepend(this.heading);
      this.append(this.footer);
    }
    this.listen(this.backButton, 'click', () => this.back());
    this.listen(this.nextButton, 'click', () => this.next());
    this.listen(this.cancelButton, 'click', () => this.cancel());
    this.listen(this.restartButton, 'click', () => this.reset());
    this.render();
  }
  attributeChangedCallback() { if (this.steps) this.render(); }
  render() {
    const stopped = this.hasAttribute('completed') || this.hasAttribute('cancelled');
    this.steps.forEach((step, index) => { step.hidden = stopped || index !== this.index; });
    const current = this.steps[this.index];
    this.heading.textContent = this.hasAttribute('completed') ? 'Completed' : this.hasAttribute('cancelled') ? 'Cancelled' : current ? `${current.getAttribute('data-title') || 'Step'} — ${this.index + 1} of ${this.steps.length}` : 'No steps';
    const disabled = this.hasAttribute('disabled');
    this.backButton.disabled = disabled || this.index === 0;
    this.nextButton.disabled = disabled || !current;
    this.cancelButton.disabled = disabled;
    this.restartButton.disabled = disabled;
    this.backButton.hidden = this.nextButton.hidden = this.cancelButton.hidden = stopped;
    this.restartButton.hidden = !stopped;
    this.nextButton.textContent = this.index === this.steps.length - 1 ? 'Finish' : 'Next >';
  }
  goTo(index) {
    if (this.hasAttribute('disabled') || this.hasAttribute('completed') || this.hasAttribute('cancelled') || index < 0 || index >= this.steps.length) return;
    if (!emit(this, 'xp-wizard-beforechange', { from: this.index, to: index }, true)) return;
    this.index = index;
    this.render();
    this.heading.focus({ preventScroll: true });
    emit(this, 'xp-wizard-change', { step: this.index });
  }
  next() {
    if (this.hasAttribute('disabled') || this.hasAttribute('completed') || this.hasAttribute('cancelled') || !this.steps.length) return;
    for (const field of this.steps[this.index].querySelectorAll('input, select, textarea')) {
      if (!field.reportValidity()) return;
    }
    if (this.index < this.steps.length - 1) this.goTo(this.index + 1);
    else if (emit(this, 'xp-wizard-beforefinish', { step: this.index }, true)) {
      this.setAttribute('completed', '');
      this.render();
      this.heading.focus({ preventScroll: true });
      emit(this, 'xp-wizard-finish', { step: this.index });
    }
  }
  back() { this.goTo(this.index - 1); }
  cancel() {
    if (this.hasAttribute('disabled') || !emit(this, 'xp-wizard-beforecancel', { step: this.index }, true)) return;
    this.setAttribute('cancelled', '');
    this.render();
    this.heading.focus({ preventScroll: true });
    emit(this, 'xp-wizard-cancel', { step: this.index });
  }
  reset() {
    if (this.hasAttribute('disabled')) return;
    this.removeAttribute('completed');
    this.removeAttribute('cancelled');
    this.index = 0;
    this.render();
    this.heading.focus({ preventScroll: true });
    emit(this, 'xp-wizard-change', { step: 0 });
  }
}

export class XPDesktop extends ShellElement {
  connectedCallback() {
    super.connectedCallback();
    this.layer ||= 1;
    this.setAttribute('role', 'region');
    if (!this.hasAttribute('aria-label')) this.setAttribute('aria-label', 'Desktop');
    this.listen(this, 'click', (event) => {
      const icon = event.target.closest('.xp-desktop-icon');
      if (!icon || icon.disabled || icon.closest('xp-desktop') !== this) return;
      const target = [...this.querySelectorAll('xp-window')].find((item) => item.id === icon.dataset.window);
      if (target?.hidden) target.restore();
      else if (target && !target.disabled) { target.activate(); target.bar.focus({ preventScroll: true }); }
      emit(this, 'xp-desktop-activate', { id: icon.dataset.window || null, icon });
    });
  }
  nextLayer() {
    if (++this.layer >= 900) {
      const windows = [...this.querySelectorAll('xp-window')].sort((a, b) => (Number(a.style.zIndex) || 0) - (Number(b.style.zIndex) || 0));
      windows.forEach((item, index) => { item.style.zIndex = String(index + 1); });
      this.layer = windows.length + 1;
    }
    return this.layer;
  }
}

export class XPTaskbar extends ShellElement {
  static observedAttributes = ['disabled'];
  attributeChangedCallback() {
    if (!this.startButton) return;
    this.startButton.disabled = this.hasAttribute('disabled');
    if (this.startButton.disabled) this.toggleStart(false, false);
    this.sync();
  }
  connectedCallback() {
    super.connectedCallback();
    if (!this.startButton) {
      this.startButton = button('start', 'xp-start-button');
      this.startButton.setAttribute('aria-haspopup', 'menu');
      this.startButton.setAttribute('aria-expanded', 'false');
      this.menu = document.createElement('div');
      this.menu.className = 'xp-start-menu';
      this.menu.id = uid('xp-start-menu');
      this.menu.setAttribute('role', 'menu');
      this.menu.setAttribute('aria-label', 'Start');
      this.menu.hidden = true;
      const heading = document.createElement('div');
      heading.className = 'xp-start-heading';
      heading.textContent = this.getAttribute('user') || 'Applications';
      this.windowMenu = document.createElement('div');
      this.windowMenu.className = 'xp-start-applications';
      this.customMenu = document.createElement('div');
      this.customMenu.className = 'xp-start-custom';
      this.customMenu.append(...this.childNodes);
      for (const item of this.customMenu.querySelectorAll('button, a[href]')) item.setAttribute('role', 'menuitem');
      this.menu.append(heading, this.windowMenu, this.customMenu);
      this.startButton.setAttribute('aria-controls', this.menu.id);
      this.tasks = document.createElement('div');
      this.tasks.className = 'xp-task-buttons';
      this.tasks.setAttribute('role', 'group');
      this.tasks.setAttribute('aria-label', 'Open windows');
      this.append(this.startButton, this.tasks, this.menu);
      this.setAttribute('role', 'group');
      this.setAttribute('aria-label', 'Taskbar');
    }
    this.desktop = this.closest('xp-desktop');
    if (this.desktop) this.desktop.style.setProperty('--xp-taskbar-height', '32px');
    this.listen(this.startButton, 'click', () => this.toggleStart());
    this.listen(this.startButton, 'keydown', (event) => {
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); this.toggleStart(true); }
    });
    this.listen(this, 'click', (event) => {
      if (this.hasAttribute('disabled')) { event.preventDefault(); return; }
      const target = event.target.closest('[data-window]');
      if (target) {
        const win = this.windows().find((item) => item.id === target.dataset.window);
        if (win) {
          if (target.closest('.xp-task-buttons') && !win.hidden && !win.hasAttribute('inactive')) win.minimize();
          else if (win.hidden) win.restore();
          else { win.activate(); win.bar.focus({ preventScroll: true }); }
        }
        this.toggleStart(false, false);
      }
      const custom = event.target.closest('.xp-start-custom button, .xp-start-custom a');
      if (custom && !custom.disabled && custom.getAttribute('aria-disabled') !== 'true') {
        this.toggleStart(false);
        emit(this, 'xp-start-action', { action: custom.dataset.action || null, item: custom });
      }
    });
    this.listen(this.menu, 'keydown', (event) => this.menuKeydown(event));
    this.listen(document, 'pointerdown', (event) => {
      if (!this.contains(event.target)) this.toggleStart(false, false);
    });
    this.listen(document, 'focusin', (event) => {
      if (!this.contains(event.target)) this.toggleStart(false, false);
    });
    if (this.desktop) {
      this.listen(this.desktop, 'xp-window-statechange', () => this.sync());
      this.listen(this.desktop, 'xp-window-activate', (event) => this.sync(event.detail.window));
      this.observer = new MutationObserver((records) => {
        if (records.some((record) => [...record.addedNodes, ...record.removedNodes].some((node) => node.nodeType === 1 && (node.matches('xp-window') || node.querySelector('xp-window'))))) this.sync();
      });
      this.observer.observe(this.desktop, { childList: true, subtree: true });
    }
    this.attributeChangedCallback();
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this.observer?.disconnect();
    if (this.desktop && !this.desktop.querySelector('xp-taskbar')) this.desktop.style.removeProperty('--xp-taskbar-height');
  }
  windows() { return this.desktop ? [...this.desktop.querySelectorAll('xp-window')].filter((win) => win.closest('xp-desktop') === this.desktop) : []; }
  sync(active) {
    const focused = this.contains(document.activeElement) ? document.activeElement : null;
    const focusId = focused?.dataset.window;
    const focusInMenu = focused && this.menu.contains(focused);
    const taskFragment = document.createDocumentFragment();
    const menuFragment = document.createDocumentFragment();
    for (const win of this.windows()) {
      const label = win.getAttribute('title') || 'Window';
      if (win.state !== 'closed') {
        const task = button(label, 'xp-task-button');
        task.dataset.window = win.id;
        task.disabled = win.disabled || this.hasAttribute('disabled');
        task.setAttribute('aria-pressed', String(!win.hidden && (active ? win === active : !win.hasAttribute('inactive'))));
        taskFragment.append(task);
      }
      const item = button(label, 'xp-start-item');
      item.dataset.window = win.id;
      item.setAttribute('role', 'menuitem');
      item.tabIndex = -1;
      item.disabled = win.disabled || this.hasAttribute('disabled');
      menuFragment.append(item);
    }
    this.tasks.replaceChildren(taskFragment);
    this.windowMenu.replaceChildren(menuFragment);
    for (const item of this.customMenu.querySelectorAll('[role="menuitem"]')) item.tabIndex = -1;
    if (focusId) {
      const container = focusInMenu ? this.windowMenu : this.tasks;
      [...container.children].find((item) => item.dataset.window === focusId)?.focus({ preventScroll: true });
    }
  }
  menuItems() { return [...this.menu.querySelectorAll('[role="menuitem"]')].filter((item) => !item.disabled && !item.hidden && item.getAttribute('aria-disabled') !== 'true'); }
  toggleStart(open = this.menu.hidden, returnFocus = true) {
    if (this.hasAttribute('disabled') && open) return;
    const changed = this.menu.hidden === open;
    this.menu.hidden = !open;
    this.startButton.setAttribute('aria-expanded', String(open));
    if (open) (this.menuItems()[0] || this.startButton).focus({ preventScroll: true });
    else if (changed && returnFocus) this.startButton.focus({ preventScroll: true });
    if (changed) emit(this, 'xp-start-toggle', { open });
  }
  menuKeydown(event) {
    const items = this.menuItems();
    const index = items.indexOf(document.activeElement);
    if (event.key === 'Escape') { event.preventDefault(); this.toggleStart(false); }
    else if (event.key === 'Tab') this.toggleStart(false);
    else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[next]?.focus();
    }
  }
}

export class XPBalloon extends ShellElement {
  static observedAttributes = ['disabled'];
  attributeChangedCallback() {
    if (this.dismissButton) this.dismissButton.disabled = this.hasAttribute('disabled');
  }
  connectedCallback() {
    super.connectedCallback();
    if (!this.dismissButton) {
      this.setAttribute('role', this.getAttribute('role') || 'status');
      this.setAttribute('aria-live', this.getAttribute('aria-live') || 'polite');
      this.dismissButton = button('', 'xp-balloon-close');
      this.dismissButton.setAttribute('aria-label', 'Dismiss notification');
      this.append(this.dismissButton);
      if (this.hasAttribute('title')) {
        const heading = document.createElement('strong');
        heading.className = 'xp-balloon-title';
        heading.textContent = this.getAttribute('title');
        this.prepend(heading);
      }
    }
    this.dismissButton.disabled = this.hasAttribute('disabled');
    this.listen(this.dismissButton, 'click', () => this.dismiss());
  }
  dismiss() {
    if (this.hasAttribute('disabled') || !emit(this, 'xp-balloon-beforedismiss', {}, true)) return;
    this.hidden = true;
    emit(this, 'xp-balloon-dismiss');
  }
  show() { this.hidden = false; }
}

for (const [name, implementation] of Object.entries({ 'xp-window': XPWindow, 'xp-dialog': XPDialog, 'xp-wizard': XPWizard, 'xp-desktop': XPDesktop, 'xp-taskbar': XPTaskbar, 'xp-balloon': XPBalloon })) {
  if (!customElements.get(name)) customElements.define(name, implementation);
}
