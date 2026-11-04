// SPDX-License-Identifier: GPL-3.0-or-later
let sequence = 0;
const emit = (element, type, detail) => element.dispatchEvent(new CustomEvent(type, { bubbles: true, detail }));
const make = (tag, className) => Object.assign(document.createElement(tag), { className });
const label = (element, fallback) => element.getAttribute('label') || element.getAttribute('aria-label') || fallback;

class FormControl extends HTMLElement {
  static observedAttributes = ['name', 'value', 'disabled', 'required', 'label', 'multiple', 'size'];
  connectedCallback() {
    this.controller?.abort();
    this.controller = new AbortController();
    const controller = this.controller;
    queueMicrotask(() => {
      if (!this.isConnected || controller.signal.aborted) return;
      if (!this.ready) {
        this.build();
        this.ready = true;
        this.initialValue = this.value;
        // Native reset runs after the reset event, including its microtasks.
        // Keep generated fields' defaults separate from later value assignments.
        [this.field, ...(this.parts || []), this.hiddenField].forEach((control) => {
          if (control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement) control.defaultValue = control.value;
          if (control instanceof HTMLSelectElement && this.hasAttribute('value')) {
            const options = [...control.options];
            const selected = options.map((option) => option.selected);
            options.forEach((option, index) => { option.defaultSelected = selected[index]; });
            this.value = this.initialValue;
          }
        });
      }
      this.sync();
      this.bind();
      const form = this.closest('form');
      if (form) this.listen(form, 'reset', (event) => {
        setTimeout(() => {
          if (!event.defaultPrevented && !controller.signal.aborted) this.formReset();
        }, 0);
      });
    });
  }
  disconnectedCallback() { this.controller?.abort(); }
  formReset() { this.reset(); }
  attributeChangedCallback(name) {
    if (!this.ready) return;
    if (name === 'value') this.value = this.getAttribute('value') || '';
    this.sync();
  }
  listen(target, type, handler) { target.addEventListener(type, handler, { signal: this.controller.signal }); }
  sync() {
    const disabled = this.hasAttribute('disabled');
    this.setAttribute('aria-disabled', String(disabled));
    this.querySelectorAll('input, select, textarea, button').forEach((control) => { control.disabled = disabled; });
    if (this.field) {
      this.field.name = this.getAttribute('name') || '';
      this.field.required = this.hasAttribute('required');
      this.field.setAttribute('aria-label', label(this, this.localName.slice(3).replaceAll('-', ' ')));
    }
  }
  notify() { emit(this, 'xp-change', { value: this.value }); }
  reset() { this.value = this.initialValue; }
  focus(options) { (this.field || this.parts?.[0] || this.editor)?.focus(options); }
}

export class XPHotkey extends FormControl {
  build() {
    this.field = make('input', 'xp-hotkey-input');
    this.field.type = 'text';
    this.field.autocomplete = 'off';
    this.field.spellcheck = false;
    this.field.placeholder = 'None';
    this.append(this.field);
    this.value = this.getAttribute('value') || '';
  }
  bind() {
    this.listen(this.field, 'keydown', (event) => {
      if (event.key === 'Tab' || this.hasAttribute('disabled')) return;
      event.preventDefault();
      if (['Control', 'Alt', 'Shift', 'Meta'].includes(event.key)) return;
      if (event.key === 'Backspace' || event.key === 'Delete') this.value = '';
      else this.value = [...(event.ctrlKey ? ['Ctrl'] : []), ...(event.altKey ? ['Alt'] : []), ...(event.shiftKey ? ['Shift'] : []), ...(event.metaKey ? ['Meta'] : []), event.key === ' ' ? 'Space' : event.key.length === 1 ? event.key.toUpperCase() : event.key].join('+');
      this.notify();
    });
    this.listen(this.field, 'beforeinput', (event) => event.preventDefault());
    this.listen(this.field, 'paste', (event) => event.preventDefault());
  }
  get value() { return this.field?.value || ''; }
  set value(value) { if (this.field) this.field.value = String(value); }
}

export class XPIPAddress extends FormControl {
  build() {
    this.parts = [];
    this.hiddenField = document.createElement('input');
    this.hiddenField.type = 'hidden';
    for (let index = 0; index < 4; index++) {
      if (index) { const dot = make('span', 'xp-ip-dot'); dot.textContent = '.'; dot.setAttribute('aria-hidden', 'true'); this.append(dot); }
      const input = make('input', 'xp-ip-part');
      input.type = 'text'; input.inputMode = 'numeric'; input.maxLength = 3; input.pattern = '[0-9]{1,3}';
      this.parts.push(input); this.append(input);
    }
    this.append(this.hiddenField);
    this.value = this.getAttribute('value') || '';
  }
  sync() {
    super.sync();
    this.hiddenField.name = this.getAttribute('name') || '';
    this.parts.forEach((part, index) => {
      part.required = this.hasAttribute('required');
      part.setAttribute('aria-label', `${label(this, 'IP address')}, octet ${index + 1}`);
    });
    this.update();
  }
  update() {
    const empty = this.parts.every((part) => part.value === '');
    this.parts.forEach((part) => part.setCustomValidity((empty && !this.hasAttribute('required')) || (/^\d{1,3}$/.test(part.value) && Number(part.value) <= 255) ? '' : 'Enter a number from 0 to 255 in every octet.'));
    this.hiddenField.value = this.value;
  }
  bind() {
    this.parts.forEach((part, index) => {
      this.listen(part, 'input', () => { this.update(); this.notify(); });
      this.listen(part, 'keydown', (event) => {
        let target;
        if ((event.key === '.' || event.key === 'ArrowRight' && part.selectionStart === part.value.length) && index < 3) target = this.parts[index + 1];
        if ((event.key === 'ArrowLeft' && part.selectionStart === 0 || event.key === 'Backspace' && !part.value) && index > 0) target = this.parts[index - 1];
        if (target) { event.preventDefault(); target.focus(); target.select(); }
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
          event.preventDefault(); part.value = String(Math.min(255, Math.max(0, (Number(part.value) || 0) + (event.key === 'ArrowUp' ? 1 : -1)))); this.update(); this.notify();
        }
      });
      this.listen(part, 'paste', (event) => {
        const text = event.clipboardData?.getData('text').trim() || '';
        if (!text.includes('.')) return;
        event.preventDefault();
        if (XPIPAddress.valid(text)) { this.value = text; this.parts[3].focus(); this.notify(); }
        else emit(this, 'xp-invalid', { value: text, reason: 'Expected four octets from 0 to 255.' });
      });
    });
  }
  static valid(value) { const parts = value.split('.'); return parts.length === 4 && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255); }
  get value() { return this.parts?.every((part) => /^\d{1,3}$/.test(part.value) && Number(part.value) <= 255) ? this.parts.map((part) => String(Number(part.value))).join('.') : ''; }
  set value(value) {
    value = String(value);
    if (value && !XPIPAddress.valid(value)) throw new TypeError('Expected an IPv4 address with four octets from 0 to 255.');
    this.parts?.forEach((part, index) => { part.value = value ? String(Number(value.split('.')[index])) : ''; });
    if (this.hiddenField) this.update();
  }
}

export class XPImageCombobox extends FormControl {
  build() {
    this.image = make('img', 'xp-combobox-image'); this.image.alt = '';
    this.field = document.createElement('select');
    this.field.append(...[...this.children].filter((child) => child.matches('option, optgroup')));
    this.field.className = 'xp-combobox-native'; this.field.tabIndex = -1; this.field.setAttribute('aria-hidden', 'true');
    this.button = make('button', 'xp-combobox-button'); this.button.type = 'button'; this.button.setAttribute('role', 'combobox');
    this.button.setAttribute('aria-haspopup', 'listbox'); this.button.setAttribute('aria-expanded', 'false');
    this.caption = document.createElement('span'); this.button.append(this.image, this.caption);
    this.popup = make('div', 'xp-combobox-popup'); this.popup.id = `xp-image-options-${++sequence}`; this.popup.setAttribute('role', 'listbox'); this.popup.hidden = true;
    this.button.setAttribute('aria-controls', this.popup.id);
    [...this.field.options].forEach((option, index) => {
      const item = make('div', 'xp-combobox-option'); item.id = `${this.popup.id}-${index}`; item.dataset.index = String(index); item.setAttribute('role', 'option');
      item.setAttribute('aria-disabled', String(option.disabled || option.parentElement.disabled === true));
      if (option.dataset.image) { const image = make('img', 'xp-combobox-image'); image.src = option.dataset.image; image.alt = ''; item.append(image); }
      item.append(document.createTextNode(option.text)); this.popup.append(item);
    });
    this.append(this.field, this.button, this.popup);
    if (this.hasAttribute('value')) this.value = this.getAttribute('value');
    this.updateImage();
  }
  sync() { super.sync(); this.button.setAttribute('aria-label', `${label(this, 'Image choice')}: ${this.field.selectedOptions[0]?.text || ''}`); if (this.hasAttribute('disabled')) this.open(false); }
  bind() {
    this.listen(this.button, 'click', () => this.open(this.popup.hidden));
    this.listen(this.popup, 'mousedown', (event) => event.preventDefault());
    this.listen(this.popup, 'click', (event) => { const item = event.target.closest('[data-index]'); if (item && item.getAttribute('aria-disabled') !== 'true') { this.choose(Number(item.dataset.index)); this.open(false); } });
    this.listen(this, 'focusout', (event) => { if (!this.contains(event.relatedTarget)) this.open(false); });
    this.listen(document, 'pointerdown', (event) => { if (!this.contains(event.target)) this.open(false); });
    this.listen(this.field, 'invalid', (event) => { event.preventDefault(); this.button.setAttribute('aria-invalid', 'true'); this.button.focus(); });
    this.listen(this.button, 'keydown', (event) => {
      const available = [...this.popup.children].filter((item) => item.getAttribute('aria-disabled') !== 'true').map((item) => Number(item.dataset.index));
      const position = available.indexOf(this.field.selectedIndex);
      let next;
      if (event.key === 'ArrowDown') next = available[Math.min(available.length - 1, position + 1)];
      if (event.key === 'ArrowUp') next = available[Math.max(0, position - 1)];
      if (event.key === 'Home') next = available[0];
      if (event.key === 'End') next = available.at(-1);
      if (event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey) next = available.find((index) => this.field.options[index].text.toLowerCase().startsWith(event.key.toLowerCase()));
      if (next !== undefined) { event.preventDefault(); this.open(true); this.choose(next); }
      if (event.key === 'Escape') { event.preventDefault(); this.open(false); }
      if (event.key === 'Tab') this.open(false);
    });
  }
  open(open) {
    this.popup.hidden = !open; this.button.setAttribute('aria-expanded', String(open));
    if (open && this.field.selectedIndex >= 0) this.button.setAttribute('aria-activedescendant', `${this.popup.id}-${this.field.selectedIndex}`);
    else this.button.removeAttribute('aria-activedescendant');
  }
  choose(index) { this.field.selectedIndex = index; this.updateImage(); this.notify(); }
  updateImage() {
    const option = this.field.selectedOptions[0]; const source = option?.dataset.image;
    this.image.hidden = !source;
    if (source) this.image.src = source; else this.image.removeAttribute('src');
    this.caption.textContent = option?.text || '';
    this.button.setAttribute('aria-label', `${label(this, 'Image choice')}: ${option?.text || ''}`);
    this.button.removeAttribute('aria-invalid');
    [...this.popup.children].forEach((item, index) => item.setAttribute('aria-selected', String(index === this.field.selectedIndex)));
    if (!this.popup.hidden) { this.button.setAttribute('aria-activedescendant', `${this.popup.id}-${this.field.selectedIndex}`); this.popup.children[this.field.selectedIndex]?.scrollIntoView({ block: 'nearest' }); }
  }
  focus(options) { this.button?.focus(options); }
  get value() { return this.field?.value || ''; }
  set value(value) { if (this.field) { this.field.value = String(value); this.updateImage(); } }
}

export class XPListbox extends FormControl {
  build() {
    this.field = document.createElement('select');
    this.field.append(...[...this.children].filter((child) => child.matches('option, optgroup')));
    this.append(this.field);
    this.field.multiple = this.hasAttribute('multiple');
    if (this.hasAttribute('value')) this.value = this.getAttribute('value');
  }
  sync() { super.sync(); this.field.multiple = this.hasAttribute('multiple'); this.field.size = Math.max(2, Number(this.getAttribute('size')) || 5); }
  bind() { this.listen(this.field, 'change', () => this.notify()); }
  get value() { return this.field?.multiple ? [...this.field.selectedOptions].map((option) => option.value) : this.field?.value || ''; }
  set value(value) {
    if (!this.field) return;
    if (this.field.multiple) { const values = Array.isArray(value) ? value.map(String) : [String(value)]; [...this.field.options].forEach((option) => { option.selected = values.includes(option.value); }); }
    else this.field.value = String(value);
  }
}

export class XPTimePicker extends FormControl {
  build() {
    this.parts = [];
    ['hours', 'minutes', 'seconds'].forEach((name, index) => {
      if (index) { const colon = document.createElement('span'); colon.textContent = ':'; colon.setAttribute('aria-hidden', 'true'); this.append(colon); }
      const input = document.createElement('input');
      input.type = 'number'; input.min = '0'; input.max = index ? '59' : '23'; input.step = '1';
      this.parts.push(input); this.append(input);
    });
    this.hiddenField = document.createElement('input'); this.hiddenField.type = 'hidden'; this.append(this.hiddenField);
    this.value = this.getAttribute('value') || '00:00:00';
  }
  sync() {
    super.sync(); this.hiddenField.name = this.getAttribute('name') || ''; this.hiddenField.value = this.value;
    this.parts.forEach((part, index) => { part.required = true; part.setAttribute('aria-label', `${label(this, 'Time')}, ${['hours', 'minutes', 'seconds'][index]}`); });
  }
  bind() {
    this.parts.forEach((part, index) => {
      this.listen(part, 'input', () => { this.hiddenField.value = this.value; this.notify(); });
      this.listen(part, 'change', () => {
        part.value = String(Math.min(Number(part.max), Math.max(0, Math.trunc(Number(part.value) || 0)))).padStart(2, '0');
        this.hiddenField.value = this.value; this.notify();
      });
      this.listen(part, 'keydown', (event) => {
        const next = event.key === 'ArrowLeft' ? index - 1 : event.key === 'ArrowRight' || event.key === ':' ? index + 1 : -1;
        if (this.parts[next]) { event.preventDefault(); this.parts[next].focus(); this.parts[next].select(); }
      });
    });
  }
  get value() { return this.parts?.every((part) => part.value !== '' && part.validity.valid) ? this.parts.map((part) => part.value.padStart(2, '0')).join(':') : ''; }
  set value(value) {
    const match = /^(\d{1,2}):(\d{2}):(\d{2})$/.exec(String(value));
    if (!match || Number(match[1]) > 23 || Number(match[2]) > 59 || Number(match[3]) > 59) throw new TypeError('Expected a time in HH:MM:SS format.');
    this.parts?.forEach((part, index) => { part.value = match[index + 1].padStart(2, '0'); });
    if (this.hiddenField) this.hiddenField.value = this.value;
  }
}

export class XPRichEdit extends FormControl {
  build() {
    const initial = this.getAttribute('value') ?? this.textContent.trim();
    this.replaceChildren();
    this.toolbar = make('div', 'xp-rich-toolbar'); this.toolbar.setAttribute('role', 'group'); this.toolbar.setAttribute('aria-label', 'Text formatting');
    ['bold', 'italic', 'underline'].forEach((command) => {
      const button = document.createElement('button'); button.type = 'button'; button.dataset.command = command;
      button.textContent = { bold: 'B', italic: 'I', underline: 'U' }[command]; button.setAttribute('aria-label', command); button.setAttribute('aria-pressed', 'false');
      this.toolbar.append(button);
    });
    this.editor = make('div', 'xp-rich-content'); this.editor.setAttribute('role', 'textbox'); this.editor.setAttribute('aria-multiline', 'true');
    this.hiddenField = document.createElement('textarea'); this.hiddenField.hidden = true;
    this.append(this.toolbar, this.editor, this.hiddenField); this.value = initial;
  }
  sync() {
    super.sync(); this.editor.contentEditable = String(!this.hasAttribute('disabled'));
    this.editor.tabIndex = this.hasAttribute('disabled') ? -1 : 0;
    this.editor.setAttribute('aria-label', label(this, 'Rich text'));
    this.hiddenField.name = this.getAttribute('name') || '';
  }
  bind() {
    this.listen(this.editor, 'input', () => { this.hiddenField.value = this.value; this.notify(); this.updateToolbar(); });
    this.listen(document, 'selectionchange', () => {
      const selection = document.getSelection();
      if (selection?.rangeCount && this.editor.contains(selection.anchorNode) && this.editor.contains(selection.focusNode)) this.savedRange = selection.getRangeAt(0).cloneRange();
    });
    this.listen(this.editor, 'keyup', () => this.updateToolbar());
    this.listen(this.editor, 'mouseup', () => this.updateToolbar());
    this.listen(this.toolbar, 'mousedown', (event) => { if (event.target.closest('button')) event.preventDefault(); });
    this.listen(this.toolbar, 'click', (event) => { const button = event.target.closest('[data-command]'); if (button) this.format(button.dataset.command); });
    this.listen(this.editor, 'paste', (event) => { event.preventDefault(); this.insertText(event.clipboardData?.getData('text/plain') || ''); });
    this.listen(this.editor, 'drop', (event) => { event.preventDefault(); this.insertText(event.dataTransfer?.getData('text/plain') || ''); });
  }
  insertText(text) { if (this.hasAttribute('disabled')) return; this.editor.focus(); document.execCommand('insertText', false, text); this.hiddenField.value = this.value; }
  format(command) {
    if (this.hasAttribute('disabled') || !['bold', 'italic', 'underline'].includes(command)) return;
    this.editor.focus();
    if (this.savedRange && this.editor.contains(this.savedRange.commonAncestorContainer)) {
      const selection = document.getSelection(); selection.removeAllRanges(); selection.addRange(this.savedRange);
    }
    document.execCommand(command, false); this.updateToolbar(); this.hiddenField.value = this.value; this.notify();
  }
  updateToolbar() { this.toolbar.querySelectorAll('button').forEach((button) => button.setAttribute('aria-pressed', String(document.queryCommandState(button.dataset.command)))); }
  get value() { return this.editor?.innerText || ''; }
  set value(value) { if (this.editor) { this.editor.textContent = String(value); this.hiddenField.value = String(value); } }
  reset() {
    super.reset();
    this.savedRange = null;
    this.toolbar.querySelectorAll('button').forEach((button) => button.setAttribute('aria-pressed', 'false'));
  }
  get html() { return this.editor?.innerHTML || ''; }
}

export class XPPropertySheet extends FormControl {
  static observedAttributes = ['label', 'disabled'];
  formReset() {
    const controller = this.controller;
    // Child controls finish their own deferred resets before rollback wins.
    setTimeout(() => { if (!controller.signal.aborted) this.cancel(); }, 0);
  }
  build() {
    this.panels = [...this.children].filter((child) => child.hasAttribute('data-title'));
    this.tabs = make('div', 'xp-property-tabs'); this.tabs.setAttribute('role', 'tablist'); this.tabs.setAttribute('aria-label', label(this, 'Properties'));
    this.panels.forEach((panel, index) => {
      const id = `xp-property-${++sequence}`;
      const tab = document.createElement('button'); tab.type = 'button'; tab.textContent = panel.dataset.title; tab.id = `${id}-tab`; tab.setAttribute('role', 'tab');
      panel.id ||= `${id}-panel`; panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', tab.id); panel.tabIndex = 0;
      tab.setAttribute('aria-controls', panel.id); tab.dataset.index = String(index); this.tabs.append(tab);
    });
    this.actions = make('div', 'xp-property-actions');
    ['ok', 'cancel', 'apply'].forEach((action) => { const button = document.createElement('button'); button.type = 'button'; button.dataset.action = action; button.textContent = { ok: 'OK', cancel: 'Cancel', apply: 'Apply' }[action]; this.actions.append(button); });
    this.prepend(this.tabs); this.append(this.actions); this.select(0); this.capture();
    // Child custom elements initialize in their own connection microtasks.
    queueMicrotask(() => { if (this.isConnected && !this.dirty) this.capture(); });
  }
  sync() {
    const disabled = this.hasAttribute('disabled');
    this.setAttribute('aria-disabled', String(disabled));
    this.tabs.querySelectorAll('button').forEach((button) => { button.disabled = disabled; });
    this.panels.forEach((panel) => { panel.inert = disabled; });
    this.updateActions();
  }
  bind() {
    this.listen(this.tabs, 'click', (event) => { const tab = event.target.closest('[data-index]'); if (tab) this.select(Number(tab.dataset.index), true); });
    this.listen(this.tabs, 'keydown', (event) => {
      const current = Number(event.target.dataset.index); const count = this.panels.length;
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : event.key === 'ArrowRight' ? (current + 1) % count : event.key === 'ArrowLeft' ? (current + count - 1) % count : null;
      if (next !== null) { event.preventDefault(); this.select(next, true); }
    });
    this.listen(this.actions, 'click', (event) => { const action = event.target.closest('[data-action]')?.dataset.action; if (action) this[action](); });
    ['input', 'change', 'xp-change'].forEach((type) => this.listen(this, type, () => { this.dirty = true; this.updateActions(); }));
  }
  select(index, focus = false) {
    if (!this.panels[index] || this.hasAttribute('disabled')) return;
    [...this.tabs.children].forEach((tab, position) => { tab.setAttribute('aria-selected', String(position === index)); tab.tabIndex = position === index ? 0 : -1; this.panels[position].hidden = position !== index; });
    if (focus) this.tabs.children[index].focus();
  }
  controls() { return this.panels.flatMap((panel) => [...panel.querySelectorAll('input, select, textarea, xp-hotkey, xp-ip-address, xp-time-picker, xp-image-combobox, xp-listbox, xp-rich-edit')]).filter((control) => !control.parentElement.closest('xp-hotkey, xp-ip-address, xp-time-picker, xp-image-combobox, xp-listbox, xp-rich-edit')); }
  capture() {
    this.snapshot = this.controls().map((control) => ({ control, value: control.value, checked: control.checked, files: control.type === 'file' ? control.files : null, selected: control instanceof HTMLSelectElement ? [...control.options].map((option) => option.selected) : null, html: control instanceof XPRichEdit ? control.html : null }));
    this.dirty = false; this.updateActions();
  }
  updateActions() { this.actions?.querySelectorAll('button').forEach((button) => { button.disabled = this.hasAttribute('disabled') || button.dataset.action === 'apply' && !this.dirty; }); }
  get value() {
    const result = {};
    this.controls().forEach((control) => {
      const name = control.getAttribute('name');
      if (!name || control.disabled || control.hasAttribute('disabled') || ['checkbox', 'radio'].includes(control.type) && !control.checked) return;
      const value = control instanceof HTMLSelectElement && control.multiple ? [...control.selectedOptions].map((option) => option.value) : control.value;
      if (Object.hasOwn(result, name)) result[name] = [result[name], value].flat(); else Object.defineProperty(result, name, { value, enumerable: true, writable: true, configurable: true });
    });
    return result;
  }
  reset() { this.cancel(); }
  apply() {
    if (this.hasAttribute('disabled')) return false;
    const invalid = this.panels.flatMap((panel) => [...panel.querySelectorAll('input, select, textarea')]).find((control) => !control.disabled && !control.checkValidity());
    if (invalid) { this.select(this.panels.findIndex((panel) => panel.contains(invalid))); invalid.reportValidity(); return false; }
    this.capture(); emit(this, 'xp-apply', { values: this.value }); return true;
  }
  ok() { if (this.apply()) emit(this, 'xp-ok', { values: this.value }); }
  cancel() {
    if (this.hasAttribute('disabled')) return;
    this.snapshot?.forEach(({ control, value, checked, files, selected, html }) => {
      if (files) control.files = files; else control.value = value;
      if (checked !== undefined) control.checked = checked;
      if (selected) [...control.options].forEach((option, index) => { option.selected = selected[index]; });
      // This is an internal snapshot, never an external HTML import.
      if (html !== null) { control.editor.innerHTML = html; control.hiddenField.value = control.value; }
    });
    this.dirty = false; this.updateActions(); emit(this, 'xp-cancel', { values: this.value });
  }
}

for (const [name, constructor] of Object.entries({ 'xp-hotkey': XPHotkey, 'xp-ip-address': XPIPAddress, 'xp-image-combobox': XPImageCombobox, 'xp-listbox': XPListbox, 'xp-rich-edit': XPRichEdit, 'xp-time-picker': XPTimePicker, 'xp-property-sheet': XPPropertySheet })) {
  if (!customElements.get(name)) customElements.define(name, constructor);
}
