// SPDX-License-Identifier: GPL-3.0-or-later
let sequence = 0;
const uid = (part) => `xp-${part}-${++sequence}`;
const node = (tag, className, text) => {
  const result = document.createElement(tag);
  if (className) result.className = className;
  if (text !== undefined) result.textContent = text;
  return result;
};
const notify = (host, detail) => host.dispatchEvent(new CustomEvent('xp-change', { bubbles: true, detail }));
const listen = (target, type, handler, signal) => target.addEventListener(type, handler, { signal });

// Retain native controls for labels, validation, form submission, and reset.
class NativeControl extends HTMLElement {
  connectedCallback() {
    this.controller?.abort();
    this.waiting?.disconnect();
    this.observer?.disconnect();
    const controller = new AbortController();
    this.controller = controller;
    queueMicrotask(() => {
      if (!this.isConnected || controller.signal.aborted) return;
      if (this.querySelector(this.controlSelector)) this.connect(controller.signal);
      else {
        this.waiting = new MutationObserver(() => {
          if (controller.signal.aborted || !this.querySelector(this.controlSelector)) return;
          this.waiting.disconnect();
          this.connect(controller.signal);
        });
        this.waiting.observe(this, { childList: true, subtree: true });
      }
    });
  }
  disconnectedCallback() {
    this.controller?.abort();
    this.observer?.disconnect();
    this.waiting?.disconnect();
  }
  observe(control, callback) {
    this.observer?.disconnect();
    this.observer = new MutationObserver(callback);
    this.observer.observe(control, { attributes: true, childList: true, subtree: true });
  }
  onReset(control, callback, signal) {
    const form = control.form;
    if (!form) return;
    const pending = new Set();
    signal.addEventListener('abort', () => {
      pending.forEach((timer) => clearTimeout(timer));
      pending.clear();
    }, { once: true });
    listen(form, 'reset', (event) => {
      // A microtask can run before a reset button's native default action.
      const timer = setTimeout(() => {
        pending.delete(timer);
        if (!event.defaultPrevented && !signal.aborted && this.isConnected && control.form === form) callback();
      }, 0);
      pending.add(timer);
    }, signal);
  }
}

export class XPCheckbox extends NativeControl {
  get controlSelector() { return 'input[type="checkbox"]'; }
  static observedAttributes = ['indeterminate'];
  attributeChangedCallback() {
    const input = this.querySelector(this.controlSelector);
    if (input) input.indeterminate = this.hasAttribute('indeterminate');
  }
  get indeterminate() { return this.querySelector(this.controlSelector)?.indeterminate ?? this.hasAttribute('indeterminate'); }
  set indeterminate(value) { this.toggleAttribute('indeterminate', Boolean(value)); }
  connect(signal) {
    const input = this.querySelector(this.controlSelector);
    input.indeterminate = this.hasAttribute('indeterminate');
    listen(input, 'change', () => {
      this.toggleAttribute('indeterminate', input.indeterminate);
      notify(this, { checked: input.checked, indeterminate: input.indeterminate, value: input.value });
    }, signal);
    this.onReset(input, () => { input.indeterminate = this.hasAttribute('indeterminate'); }, signal);
  }
}

export class XPToggleButton extends NativeControl {
  get controlSelector() { return 'button'; }
  connect(signal) {
    const button = this.querySelector('button');
    if (!button.hasAttribute('aria-pressed')) button.setAttribute('aria-pressed', 'false');
    listen(button, 'click', () => {
      const pressed = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(pressed));
      notify(this, { pressed });
    }, signal);
  }
}

export class XPSpinbox extends NativeControl {
  get controlSelector() { return 'input[type="number"]'; }
  get value() { return this.querySelector(this.controlSelector)?.value ?? ''; }
  set value(value) { const input = this.querySelector(this.controlSelector); if (input) input.value = value; }
  connect(signal) {
    const input = this.querySelector(this.controlSelector);
    input.classList.add('xp-input');
    if (!this.buttons) {
      const controls = node('span', 'xp-spin-buttons');
      this.buttons = [1, -1].map((direction) => {
        const button = node('button', 'xp-spin-button', direction === 1 ? '▴' : '▾');
        button.type = 'button';
        button.tabIndex = -1;
        button.setAttribute('aria-label', direction === 1 ? 'Increase value' : 'Decrease value');
        controls.append(button);
        return button;
      });
      this.append(controls);
    }
    const sync = () => this.buttons.forEach((button) => { button.disabled = input.disabled || input.readOnly; });
    this.buttons.forEach((button, index) => listen(button, 'click', () => {
      if (input.disabled || input.readOnly) return;
      const before = input.value;
      if (input.step === 'any') {
        let next = (input.valueAsNumber || 0) + (index === 0 ? 1 : -1);
        if (input.min !== '') next = Math.max(Number(input.min), next);
        if (input.max !== '') next = Math.min(Number(input.max), next);
        input.valueAsNumber = next;
      } else if (index === 0) input.stepUp();
      else input.stepDown();
      input.focus();
      if (before !== input.value) {
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }, signal));
    listen(input, 'change', () => notify(this, { value: input.value, valueAsNumber: input.valueAsNumber }), signal);
    this.observe(input, sync);
    sync();
  }
}

export class XPCombobox extends NativeControl {
  get controlSelector() { return 'select'; }
  get value() { return this.querySelector('select')?.value ?? ''; }
  set value(value) { const select = this.querySelector('select'); if (select) { select.value = value; this.sync?.(); } }
  connect(signal) {
    const select = this.querySelector('select');
    this.select = select;
    if (!this.trigger) {
      select.classList.add('xp-combo-native');
      select.tabIndex = -1;
      select.setAttribute('aria-hidden', 'true');
      this.trigger = node('button', 'xp-combo-trigger');
      this.trigger.type = 'button';
      this.trigger.setAttribute('role', 'combobox');
      this.trigger.setAttribute('aria-haspopup', 'listbox');
      this.trigger.setAttribute('aria-autocomplete', 'none');
      this.list = node('ul', 'xp-combo-list');
      this.list.id = uid('options');
      this.list.setAttribute('role', 'listbox');
      this.trigger.setAttribute('aria-controls', this.list.id);
      this.list.hidden = true;
      this.append(this.trigger, this.list);
    }
    const labels = Array.from(select.labels ?? []);
    labels.forEach((label) => { if (!label.id) label.id = uid('label'); });
    const labelledBy = select.getAttribute('aria-labelledby') || labels.map((label) => label.id).join(' ');
    if (labelledBy) this.trigger.setAttribute('aria-labelledby', labelledBy);
    else this.trigger.setAttribute('aria-label', select.getAttribute('aria-label') || 'Choose an option');
    this.sync = () => {
      this.trigger.textContent = select.selectedOptions[0]?.textContent ?? '';
      this.trigger.disabled = select.disabled;
      this.trigger.setAttribute('aria-required', String(select.required));
      this.trigger.setAttribute('aria-invalid', String(!select.validity.valid));
      this.active = select.selectedIndex;
      this.renderOptions();
      if (select.disabled) this.close();
    };
    listen(select, 'focus', () => this.trigger.focus(), signal);
    listen(select, 'invalid', () => { this.trigger.setAttribute('aria-invalid', 'true'); this.trigger.focus(); }, signal);
    listen(select, 'change', () => { this.sync(); notify(this, { value: select.value, selectedIndex: select.selectedIndex }); }, signal);
    listen(this.trigger, 'click', () => this.list.hidden ? this.open() : this.close(), signal);
    listen(this.trigger, 'keydown', (event) => this.keydown(event), signal);
    listen(this.list, 'pointerdown', (event) => event.preventDefault(), signal);
    listen(this.list, 'click', (event) => {
      const option = event.target.closest('[data-index]');
      if (option) this.choose(Number(option.dataset.index));
    }, signal);
    listen(document, 'pointerdown', (event) => { if (!this.contains(event.target)) this.close(); }, signal);
    listen(this, 'focusout', (event) => { if (!this.contains(event.relatedTarget)) this.close(); }, signal);
    this.onReset(select, () => { this.close(); this.sync(); }, signal);
    this.observe(select, this.sync);
    this.sync();
    this.close();
  }
  disabledOption(index) {
    const option = this.select.options[index];
    return !option || option.disabled || (option.parentElement.tagName === 'OPTGROUP' && option.parentElement.disabled);
  }
  renderOptions() {
    this.list.replaceChildren(...Array.from(this.select.options, (option, index) => {
      const item = node('li', 'xp-combo-option', option.textContent);
      item.id = `${this.list.id}-${index}`;
      item.dataset.index = String(index);
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', String(index === this.active));
      item.setAttribute('aria-disabled', String(this.disabledOption(index)));
      return item;
    }));
    if (!this.list.hidden && this.active >= 0) this.trigger.setAttribute('aria-activedescendant', `${this.list.id}-${this.active}`);
  }
  open() {
    if (this.select.disabled) return;
    this.list.hidden = false;
    this.trigger.setAttribute('aria-expanded', 'true');
    this.active = this.select.selectedIndex;
    this.renderOptions();
  }
  close() {
    if (!this.list) return;
    this.list.hidden = true;
    this.trigger.setAttribute('aria-expanded', 'false');
    this.trigger.removeAttribute('aria-activedescendant');
    this.search = '';
  }
  choose(index) {
    if (this.select.disabled || this.disabledOption(index)) return;
    const changed = this.select.selectedIndex !== index;
    this.select.selectedIndex = index;
    this.sync();
    this.close();
    this.trigger.focus();
    if (changed) {
      this.select.dispatchEvent(new Event('input', { bubbles: true }));
      this.select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
  keydown(event) {
    const key = event.key;
    if (key === 'Escape') { if (!this.list.hidden) { event.preventDefault(); event.stopPropagation(); this.close(); } return; }
    if (key === 'Tab') { if (!this.list.hidden) this.choose(this.active); return; }
    if ((key === 'Enter' || key === ' ') && !this.list.hidden) {
      event.preventDefault(); this.choose(this.active); return;
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) {
      event.preventDefault();
      const wasClosed = this.list.hidden;
      if (wasClosed) this.open();
      const direction = key === 'ArrowUp' || key === 'End' ? -1 : 1;
      let index = key === 'Home' ? 0 : key === 'End' ? this.select.options.length - 1 : this.active + direction;
      while (index >= 0 && index < this.select.options.length && this.disabledOption(index)) index += direction;
      if (index >= 0 && index < this.select.options.length) this.active = index;
      this.renderOptions();
      this.list.children[this.active]?.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && key !== ' ') {
      event.preventDefault();
      if (this.list.hidden) this.open();
      const now = Date.now();
      this.search = now - (this.searchTime || 0) > 700 ? key.toLowerCase() : (this.search || '') + key.toLowerCase();
      this.searchTime = now;
      const index = Array.from(this.select.options).findIndex((option, i) => !this.disabledOption(i) && option.textContent.trim().toLowerCase().startsWith(this.search));
      if (index >= 0) { this.active = index; this.renderOptions(); this.list.children[index]?.scrollIntoView({ block: 'nearest' }); }
    }
  }
  disconnectedCallback() { this.close(); super.disconnectedCallback(); }
}

const dateString = (date) => `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const parseDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  if (year < 100) return null;
  const date = new Date(year, month - 1, day, 12);
  return dateString(date) === value ? date : null;
};
const monthShift = (date, amount) => {
  const next = new Date(date.getFullYear(), date.getMonth() + amount, 1, 12);
  next.setDate(Math.min(date.getDate(), new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()));
  return next;
};

export class XPDatePicker extends NativeControl {
  get controlSelector() { return 'input'; }
  get value() { return this.querySelector('input')?.value ?? ''; }
  set value(value) { const input = this.querySelector('input'); if (input) { input.value = value; this.validate?.(); } }
  connect(signal) {
    const input = this.querySelector('input');
    this.input = input;
    input.type = 'text';
    input.classList.add('xp-input');
    if (!input.placeholder) input.placeholder = 'YYYY-MM-DD';
    if (!this.button) {
      this.button = node('button', 'xp-drop-button');
      this.button.type = 'button';
      this.button.setAttribute('aria-label', 'Choose date');
      this.button.setAttribute('aria-haspopup', 'dialog');
      this.popup = node('div', 'xp-calendar');
      this.popup.id = uid('calendar');
      this.popup.setAttribute('role', 'dialog');
      this.popup.setAttribute('aria-label', 'Choose date');
      this.popup.hidden = true;
      this.button.setAttribute('aria-controls', this.popup.id);
      this.append(this.button, this.popup);
    }
    this.validate = () => {
      const date = parseDate(input.value);
      let message = '';
      if (input.value && !date) message = 'Enter a valid date in YYYY-MM-DD format (years 0100–9999).';
      else if (date && !this.allowed(date)) message = 'Choose a date within the allowed range.';
      input.setCustomValidity(message);
      this.button.disabled = input.disabled || input.readOnly;
      if (this.button.disabled) this.close();
    };
    listen(input, 'input', this.validate, signal);
    listen(input, 'change', () => { this.validate(); notify(this, { value: input.value, valid: input.validity.valid }); }, signal);
    listen(input, 'keydown', (event) => {
      if (event.key === 'ArrowDown' && event.altKey) { event.preventDefault(); this.open(); }
      else if (event.key === 'Escape' && !this.popup.hidden) { event.stopPropagation(); this.close(); }
    }, signal);
    listen(this.button, 'click', () => this.popup.hidden ? this.open() : this.close(), signal);
    listen(this.popup, 'click', (event) => {
      const day = event.target.closest('[data-date]');
      if (day && !day.disabled) this.choose(parseDate(day.dataset.date));
      const nav = event.target.closest('[data-month]');
      if (nav) {
        this.focused = monthShift(this.focused, Number(nav.dataset.month));
        this.render();
        this.popup.querySelector(`[data-month="${nav.dataset.month}"]`)?.focus();
      }
    }, signal);
    listen(this.popup, 'keydown', (event) => this.calendarKeydown(event), signal);
    listen(document, 'pointerdown', (event) => { if (!this.contains(event.target)) this.close(); }, signal);
    listen(this, 'focusout', () => queueMicrotask(() => {
      if (!signal.aborted && !this.contains(document.activeElement)) this.close();
    }), signal);
    this.onReset(input, () => { this.close(); this.validate(); }, signal);
    this.observe(input, this.validate);
    this.validate();
    this.close();
  }
  allowed(date) {
    const min = parseDate(this.input.getAttribute('min') || '');
    const max = parseDate(this.input.getAttribute('max') || '');
    return date.getFullYear() >= 100 && date.getFullYear() <= 9999 && (!min || date >= min) && (!max || date <= max);
  }
  open() {
    if (this.input.disabled || this.input.readOnly) return;
    this.focused = parseDate(this.input.value) || new Date();
    this.focused.setHours(12, 0, 0, 0);
    const min = parseDate(this.input.getAttribute('min') || '');
    const max = parseDate(this.input.getAttribute('max') || '');
    if (min && this.focused < min) this.focused = min;
    if (max && this.focused > max) this.focused = max;
    this.popup.hidden = false;
    this.button.setAttribute('aria-expanded', 'true');
    this.render();
    this.focusDay();
  }
  close() { if (this.popup) { this.popup.hidden = true; this.button.setAttribute('aria-expanded', 'false'); } }
  focusDay() {
    const focused = this.popup.querySelector(`[data-date="${dateString(this.focused)}"]`);
    if (focused && !focused.disabled) focused.focus();
    else this.popup.querySelector('.xp-calendar-nav')?.focus();
  }
  choose(date) {
    if (!date || !this.allowed(date) || this.input.disabled || this.input.readOnly) return;
    const changed = this.input.value !== dateString(date);
    this.input.value = dateString(date);
    this.validate();
    this.close();
    this.input.focus();
    if (changed) {
      this.input.dispatchEvent(new Event('input', { bubbles: true }));
      this.input.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
  render() {
    const year = this.focused.getFullYear(), month = this.focused.getMonth();
    const header = node('div', 'xp-calendar-header');
    const previous = node('button', 'xp-calendar-nav', '◂');
    const next = node('button', 'xp-calendar-nav', '▸');
    for (const [button, amount, label] of [[previous, -1, 'Previous month'], [next, 1, 'Next month']]) {
      button.type = 'button'; button.dataset.month = String(amount); button.setAttribute('aria-label', label);
      const target = monthShift(this.focused, amount);
      button.disabled = target.getFullYear() < 100 || target.getFullYear() > 9999;
    }
    const heading = node('span', '', this.focused.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }));
    heading.setAttribute('aria-live', 'polite');
    header.append(previous, heading, next);
    const table = node('table');
    table.setAttribute('aria-label', heading.textContent);
    const thead = node('thead'), headings = node('tr');
    ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].forEach((day) => {
      const th = node('th', '', day.slice(0, 2)); th.scope = 'col'; th.setAttribute('abbr', day); headings.append(th);
    });
    thead.append(headings); table.append(thead);
    const body = node('tbody');
    const first = new Date(year, month, 1, 12).getDay();
    const days = new Date(year, month + 1, 0).getDate();
    const today = dateString(new Date());
    for (let offset = 0; offset < Math.ceil((first + days) / 7) * 7; offset += 7) {
      const row = node('tr');
      for (let column = 0; column < 7; column++) {
        const cell = node('td');
        const day = offset + column - first + 1;
        if (day > 0 && day <= days) {
          const date = new Date(year, month, day, 12);
          const value = dateString(date);
          const button = node('button', 'xp-calendar-day', String(day));
          button.type = 'button'; button.dataset.date = value;
          button.setAttribute('aria-label', date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }));
          button.setAttribute('aria-pressed', String(value === this.input.value));
          button.dataset.selected = String(value === this.input.value);
          if (value === today) button.setAttribute('aria-current', 'date');
          button.disabled = !this.allowed(date);
          button.tabIndex = day === this.focused.getDate() ? 0 : -1;
          cell.append(button);
        }
        row.append(cell);
      }
      body.append(row);
    }
    table.append(body);
    const todayButton = node('button', 'xp-calendar-today', `Today: ${today}`);
    todayButton.type = 'button'; todayButton.dataset.date = today;
    todayButton.disabled = !this.allowed(parseDate(today));
    this.popup.replaceChildren(header, table, todayButton);
  }
  calendarKeydown(event) {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); this.close(); this.input.focus(); return; }
    const day = event.target.closest('.xp-calendar-day');
    if (!day) return;
    let next = parseDate(day.dataset.date);
    const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (offset) next.setDate(next.getDate() + offset);
    else if (event.key === 'Home') next.setDate(next.getDate() - next.getDay());
    else if (event.key === 'End') next.setDate(next.getDate() + 6 - next.getDay());
    else if (event.key === 'PageUp' || event.key === 'PageDown') next = monthShift(next, (event.key === 'PageUp' ? -1 : 1) * (event.shiftKey ? 12 : 1));
    else return;
    event.preventDefault();
    if (!this.allowed(next)) return;
    this.focused = next;
    this.render();
    this.focusDay();
  }
  disconnectedCallback() { this.close(); super.disconnectedCallback(); }
}

export class XPTooltip extends NativeControl {
  get controlSelector() { return '[role="tooltip"]'; }
  connect(signal) {
    const tooltip = this.querySelector('[role="tooltip"]');
    const trigger = this.querySelector('button, a[href], input, select, textarea, [tabindex]');
    if (!trigger) return;
    if (!tooltip.id) tooltip.id = uid('tooltip');
    const descriptions = new Set((trigger.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
    descriptions.add(tooltip.id);
    trigger.setAttribute('aria-describedby', [...descriptions].join(' '));
    tooltip.hidden = true;
    this.tooltip = tooltip;
    let pointer = false, focused = false, dismissed = false;
    const sync = () => { tooltip.hidden = dismissed || (!pointer && !focused); };
    listen(this, 'pointerenter', () => { pointer = true; dismissed = false; sync(); }, signal);
    listen(this, 'pointerleave', () => { pointer = false; sync(); }, signal);
    listen(trigger, 'focus', () => { focused = true; dismissed = false; sync(); }, signal);
    listen(trigger, 'blur', () => { focused = false; sync(); }, signal);
    listen(document, 'keydown', (event) => {
      if (event.key === 'Escape' && !tooltip.hidden) { dismissed = true; sync(); }
    }, signal);
  }
  disconnectedCallback() { if (this.tooltip) this.tooltip.hidden = true; super.disconnectedCallback(); }
}

for (const [name, component] of [
  ['xp-checkbox', XPCheckbox], ['xp-toggle-button', XPToggleButton], ['xp-spinbox', XPSpinbox],
  ['xp-combobox', XPCombobox], ['xp-date-picker', XPDatePicker], ['xp-tooltip', XPTooltip],
]) {
  if (!customElements.get(name)) customElements.define(name, component);
}
