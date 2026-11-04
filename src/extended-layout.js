// SPDX-License-Identifier: GPL-3.0-or-later
const emit = (node, name, detail) => node.dispatchEvent(new CustomEvent(name, { bubbles: true, detail }));
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
let serial = 0;
class LayoutElement extends HTMLElement {
  connectedCallback() {
    this.controller?.abort();
    this.controller = new AbortController();
    const { signal } = this.controller;
    queueMicrotask(() => { if (this.isConnected && !signal.aborted) this.setup(); });
  }
  disconnectedCallback() { this.controller?.abort(); this.dragController?.abort(); this.observer?.disconnect(); }
  listen(target, name, fn, options = {}) { target.addEventListener(name, fn, { ...options, signal: this.controller.signal }); }
  drag(event, move, end) {
    if (event.button !== 0) return;
    this.dragController?.abort();
    this.dragController = new AbortController();
    const { signal } = this.dragController;
    const finish = (next) => { this.dragController.abort(); end?.(next); };
    window.addEventListener('pointermove', (next) => { if (next.pointerId === event.pointerId) move(next); }, { signal });
    window.addEventListener('pointerup', (next) => { if (next.pointerId === event.pointerId) finish(next); }, { signal });
    window.addEventListener('pointercancel', finish, { signal });
    window.addEventListener('blur', finish, { signal });
  }
}

export class XPRebar extends LayoutElement {
  get bands() { return [...this.children].filter((item) => item.hasAttribute('data-band')); }
  setup() {
    this.setAttribute('role', 'group');
    this.bands.forEach((band, index) => {
      band.id ||= `xp-band-${++serial}`;
      let grip = band.querySelector(':scope > .xp-rebar-grip');
      if (!grip) {
        grip = document.createElement('button'); grip.type = 'button'; grip.className = 'xp-rebar-grip';
        band.prepend(grip);
      }
      grip.setAttribute('aria-label', `Move ${band.getAttribute('aria-label') || `toolbar ${index + 1}`} (Left or Right arrow)`);
      this.listen(grip, 'keydown', (event) => {
        const index = this.bands.indexOf(band);
        const destination = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: this.bands.length - 1 }[event.key];
        if (destination !== undefined) { event.preventDefault(); this.moveBand(index, destination); grip.focus(); }
      });
      this.listen(grip, 'pointerdown', (event) => {
        if (this.hasAttribute('disabled')) return;
        this.drag(event, (next) => {
          const target = this.bands.find((item) => { const rect = item.getBoundingClientRect(); return next.clientX >= rect.left && next.clientX <= rect.right && next.clientY >= rect.top && next.clientY <= rect.bottom; });
          if (target && target !== band) this.moveBand(this.bands.indexOf(band), this.bands.indexOf(target));
        });
      });
    });
  }
  moveBand(from, to) {
    const bands = this.bands;
    if (this.hasAttribute('disabled') || !Number.isInteger(from) || !Number.isInteger(to) || !bands[from]) return;
    to = clamp(to, 0, bands.length - 1);
    if (from === to) return;
    this.insertBefore(bands[from], from < to ? bands[to].nextSibling : bands[to]);
    emit(this, 'xp-rebar-change', { from, to, order: this.bands.map((band) => band.id) });
  }
}

export class XPPager extends LayoutElement {
  static get observedAttributes() { return ['disabled']; }
  attributeChangedCallback() { if (this.before && this.after) this.update(); }
  get vertical() { return this.getAttribute('orientation') === 'vertical'; }
  setup() {
    this.viewport = this.querySelector(':scope > [data-pager-viewport]');
    if (!this.viewport) return;
    this.viewport.id ||= `xp-pager-${++serial}`;
    this.viewport.tabIndex = 0;
    this.viewport.setAttribute('role', 'region');
    if (!this.viewport.hasAttribute('aria-label')) this.viewport.setAttribute('aria-label', this.getAttribute('aria-label') || 'Scrollable toolbar');
    this.before = this.querySelector(':scope > [data-pager-back]') || document.createElement('button');
    this.after = this.querySelector(':scope > [data-pager-forward]') || document.createElement('button');
    [[this.before, 'back', this.vertical ? '▲' : '◀'], [this.after, 'forward', this.vertical ? '▼' : '▶']].forEach(([button, direction, label]) => {
      button.type = 'button'; button.setAttribute(`data-pager-${direction}`, ''); button.textContent = label;
      button.setAttribute('aria-label', `Scroll ${direction}`); button.setAttribute('aria-controls', this.viewport.id);
    });
    this.prepend(this.before); this.append(this.after);
    this.listen(this.before, 'click', () => this.scroll(-1)); this.listen(this.after, 'click', () => this.scroll(1));
    this.listen(this.viewport, 'scroll', () => this.update());
    this.listen(this.viewport, 'keydown', (event) => {
      if (event.target !== this.viewport) return;
      const direction = { [this.vertical ? 'ArrowUp' : 'ArrowLeft']: -1, [this.vertical ? 'ArrowDown' : 'ArrowRight']: 1, PageUp: -1, PageDown: 1 }[event.key];
      if (direction) { event.preventDefault(); this.scroll(direction); }
      if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); this.setPosition(event.key === 'Home' ? 0 : this.maximum); }
    });
    this.observer = new ResizeObserver(() => this.update());
    this.observer.observe(this.viewport);
    [...this.viewport.children].forEach((child) => this.observer.observe(child));
    this.listen(this.viewport, 'load', () => this.update(), { capture: true });
    this.update();
  }
  get maximum() { return this.viewport ? Math.max(0, this.vertical ? this.viewport.scrollHeight - this.viewport.clientHeight : this.viewport.scrollWidth - this.viewport.clientWidth) : 0; }
  get position() { return this.viewport ? (this.vertical ? this.viewport.scrollTop : this.viewport.scrollLeft) : 0; }
  setPosition(value) {
    if (!this.viewport || this.hasAttribute('disabled') || !Number.isFinite(value)) return;
    this.viewport[this.vertical ? 'scrollTop' : 'scrollLeft'] = clamp(value, 0, this.maximum);
    this.update();
  }
  scroll(direction) {
    if (!this.viewport || !Number.isFinite(direction)) return;
    const configured = Number(this.getAttribute('step'));
    const step = Number.isFinite(configured) && configured > 0 ? configured : (this.vertical ? this.viewport.clientHeight : this.viewport.clientWidth) * 0.75;
    this.setPosition(this.position + direction * step);
  }
  update() {
    this.before.disabled = this.hasAttribute('disabled') || this.position <= 1;
    this.after.disabled = this.hasAttribute('disabled') || this.position >= this.maximum - 1;
    if (this.lastPosition !== this.position) { this.lastPosition = this.position; emit(this, 'xp-pager-scroll', { position: this.position, maximum: this.maximum }); }
  }
}

export class XPAnimation extends LayoutElement {
  setup() {
    this.frames = [...this.querySelectorAll(':scope > img[data-frame]')];
    this.index = 0;
    this.state = 'stopped';
    this.motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (!this.frames.length && !this.querySelector(':scope > .xp-animation-scene')) {
      const scene = document.createElement('span'); scene.className = 'xp-animation-scene'; scene.setAttribute('aria-hidden', 'true');
      scene.innerHTML = '<span class="xp-animation-paper"></span><span class="xp-animation-folder"></span>';
      this.prepend(scene);
    }
    let controls = this.querySelector(':scope > .xp-animation-controls');
    if (!controls) {
      controls = document.createElement('div'); controls.className = 'xp-animation-controls';
      controls.innerHTML = '<button type="button" data-animation="play">Play</button><button type="button" data-animation="pause">Pause</button><button type="button" data-animation="stop">Stop</button><span role="status"></span>';
      this.append(controls);
    }
    this.controls = controls;
    this.listen(controls, 'click', (event) => {
      const action = event.target.closest('[data-animation]')?.dataset.animation;
      if (['play', 'pause', 'stop'].includes(action)) this[action]();
    });
    this.listen(this.motion, 'change', () => { if (this.motion.matches) this.pause(); this.render(); });
    this.render();
    if (this.hasAttribute('autoplay')) this.play();
  }
  disconnectedCallback() { super.disconnectedCallback(); clearTimeout(this.timer); this.state = 'paused'; this.dataset.state = 'paused'; }
  play() {
    if (!this.controls || this.motion.matches || this.hasAttribute('disabled') || this.state === 'playing') return;
    this.state = 'playing'; this.render(); this.schedule(); this.notify();
  }
  pause() { if (!this.controls) return; clearTimeout(this.timer); this.state = 'paused'; this.render(); this.notify(); }
  stop() { if (!this.controls) return; clearTimeout(this.timer); this.index = 0; this.state = 'stopped'; this.render(); this.notify(); }
  schedule() {
    clearTimeout(this.timer);
    if (!this.frames.length || this.state !== 'playing') return;
    this.timer = setTimeout(() => {
      if (this.index === this.frames.length - 1 && !this.hasAttribute('loop')) { this.pause(); return; }
      this.index = (this.index + 1) % this.frames.length; this.render(); this.schedule();
    }, clamp(Number(this.getAttribute('interval')) || 120, 16, 60000));
  }
  render() {
    this.dataset.state = this.state;
    this.frames.forEach((frame, index) => { frame.hidden = index !== this.index; });
    this.controls.querySelector('[data-animation="play"]').disabled = this.motion.matches || this.hasAttribute('disabled') || this.state === 'playing';
    this.controls.querySelector('[data-animation="pause"]').disabled = this.state !== 'playing';
    this.controls.querySelector('[data-animation="stop"]').disabled = this.state === 'stopped';
    this.controls.querySelector('[role="status"]').textContent = this.motion.matches ? 'Reduced motion enabled' : this.state[0].toUpperCase() + this.state.slice(1);
  }
  notify() { emit(this, 'xp-animation-change', { state: this.state, frame: this.index }); }
}

export class XPHeader extends LayoutElement {
  setup() {
    this.table = this.querySelector('table');
    this.row = this.table?.tHead?.rows[0];
    if (!this.row) return;
    this.headers.forEach((cell, index) => {
      cell.scope = 'col'; cell.dataset.column ||= `column-${index + 1}`;
      let button = cell.querySelector(':scope > .xp-header-label');
      if (!button) {
        button = document.createElement('button'); button.type = 'button'; button.className = 'xp-header-label';
        while (cell.firstChild) button.append(cell.firstChild);
        cell.append(button);
      }
      button.title = 'Click to sort; Alt+Left/Right to move column';
      let handle = cell.querySelector(':scope > .xp-header-resize');
      if (!handle) { handle = document.createElement('span'); handle.className = 'xp-header-resize'; cell.append(handle); }
      handle.tabIndex = 0; handle.setAttribute('role', 'separator'); handle.setAttribute('aria-orientation', 'vertical'); handle.setAttribute('aria-label', `Resize ${button.textContent.trim()}`);
      this.resizeColumn(index, cell.getBoundingClientRect().width, false);
      this.listen(handle, 'keydown', (event) => {
        const width = cell.getBoundingClientRect().width;
        const { min, max } = this.limits(cell);
        const target = { ArrowLeft: width - (event.shiftKey ? 1 : 10), ArrowRight: width + (event.shiftKey ? 1 : 10), Home: min, End: max }[event.key];
        if (target !== undefined) { event.preventDefault(); this.resizeColumn(this.headers.indexOf(cell), target); }
      });
      this.listen(handle, 'pointerdown', (event) => {
        if (this.hasAttribute('disabled')) return;
        event.preventDefault(); handle.focus();
        const start = event.clientX, width = cell.getBoundingClientRect().width;
        this.drag(event, (next) => this.resizeColumn(this.headers.indexOf(cell), width + next.clientX - start));
      });
      this.listen(button, 'click', (event) => { if (!this.suppressSort || event.detail === 0) this.sortColumn(this.headers.indexOf(cell)); this.suppressSort = false; });
      this.listen(button, 'keydown', (event) => {
        if (event.altKey && ['ArrowLeft', 'ArrowRight'].includes(event.key)) { event.preventDefault(); const from = this.headers.indexOf(cell); this.moveColumn(from, from + (event.key === 'ArrowLeft' ? -1 : 1)); button.focus(); }
      });
      this.listen(button, 'pointerdown', (event) => {
        if (this.hasAttribute('disabled')) return;
        this.suppressSort = false;
        const start = event.clientX;
        this.drag(event, (next) => {
          if (Math.abs(next.clientX - start) < 5) return;
          this.suppressSort = true;
          const to = this.headers.findIndex((header) => { const rect = header.getBoundingClientRect(); return next.clientX >= rect.left && next.clientX <= rect.right; });
          if (to >= 0) this.moveColumn(this.headers.indexOf(cell), to);
        });
      });
    });
  }
  get headers() { return this.row ? [...this.row.cells] : []; }
  limits(cell) {
    const min = Math.max(24, Number(cell.getAttribute('data-min-width') || this.getAttribute('min-width')) || 48);
    return { min, max: Math.max(min, Number(cell.getAttribute('data-max-width') || this.getAttribute('max-width')) || 600) };
  }
  resizeColumn(index, value, notify = true) {
    const cell = this.headers[index];
    if (!cell || !Number.isFinite(value) || (notify && this.hasAttribute('disabled'))) return;
    const { min, max } = this.limits(cell), width = Math.round(clamp(value, min, max));
    cell.style.width = `${width}px`; cell.style.minWidth = `${width}px`; cell.style.maxWidth = `${width}px`;
    const handle = cell.querySelector('.xp-header-resize');
    handle.setAttribute('aria-valuemin', min); handle.setAttribute('aria-valuemax', max); handle.setAttribute('aria-valuenow', width);
    this.table.style.width = `${this.headers.reduce((sum, header) => sum + (parseFloat(header.style.width) || header.getBoundingClientRect().width), 0)}px`;
    if (notify) emit(this, 'xp-header-resize', { index, column: cell.dataset.column, width });
  }
  moveColumn(from, to) {
    const headers = this.headers;
    if (this.hasAttribute('disabled') || !Number.isInteger(from) || !Number.isInteger(to) || !headers[from]) return;
    to = clamp(to, 0, headers.length - 1);
    if (from === to) return;
    // Column-spanning tables have no one-to-one cell mapping; leave them intact.
    const rows = [...this.table.rows];
    if (rows.some((row) => row.cells.length !== headers.length || [...row.cells].some((cell) => cell.colSpan !== 1 || cell.rowSpan !== 1))) return;
    rows.forEach((row) => { const cells = [...row.cells]; row.insertBefore(cells[from], from < to ? cells[to].nextSibling : cells[to]); });
    emit(this, 'xp-header-reorder', { from, to, order: this.headers.map((cell) => cell.dataset.column) });
  }
  sortColumn(index) {
    const cell = this.headers[index];
    if (!cell || this.hasAttribute('disabled')) return;
    const direction = cell.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
    this.headers.forEach((header) => header.removeAttribute('aria-sort')); cell.setAttribute('aria-sort', direction);
    if (this.hasAttribute('sort-rows')) {
      const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
      [...this.table.tBodies].forEach((body) => {
        const rows = [...body.rows];
        if (rows.some((row) => row.cells.length !== this.headers.length || [...row.cells].some((entry) => entry.rowSpan !== 1 || entry.colSpan !== 1))) return;
        rows.sort((a, b) => collator.compare(a.cells[index].dataset.sortValue ?? a.cells[index].textContent, b.cells[index].dataset.sortValue ?? b.cells[index].textContent) * (direction === 'ascending' ? 1 : -1));
        body.append(...rows);
      });
    }
    emit(this, 'xp-header-sort', { index, column: cell.dataset.column, direction });
  }
}

for (const [name, component] of [['xp-rebar', XPRebar], ['xp-pager', XPPager], ['xp-animation', XPAnimation], ['xp-header', XPHeader]]) {
  if (!customElements.get(name)) customElements.define(name, component);
}
