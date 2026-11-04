// SPDX-License-Identifier: GPL-3.0-or-later
// Light-DOM controls. Wrap instances in an element with class="xp".
let serial = 0;
const uid = (prefix) => `xp-${prefix}-${++serial}`;
const disabled = (element) => !element || element.hasAttribute('disabled') || element.getAttribute('aria-disabled') === 'true';
const emit = (element, name, detail) => element.dispatchEvent(new CustomEvent(name, { bubbles: true, detail }));
const visible = (element) => !element.closest('[hidden]');
const move = (items, current, delta) => items[(items.indexOf(current) + delta + items.length) % items.length];

class NavigationElement extends HTMLElement {
  connectedCallback() {
    this.controller?.abort();
    this.controller = new AbortController();
    const controller = this.controller;
    queueMicrotask(() => {
      if (this.isConnected && !controller.signal.aborted) this.setup();
    });
  }
  disconnectedCallback() { this.controller?.abort(); }
  listen(target, name, handler, options = {}) {
    target.addEventListener(name, handler, { ...options, signal: this.controller.signal });
  }
  own(selector) { return [...this.querySelectorAll(selector)].filter((item) => item.closest(this.localName) === this); }
}

export class XPTabs extends NavigationElement {
  setup() {
    this.tabs = this.own('[role="tab"]');
    this.tabs.forEach((tab) => {
      tab.id ||= uid('tab');
      const panel = this.panel(tab);
      if (panel) {
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', tab.id);
        if (!panel.hasAttribute('tabindex')) panel.tabIndex = 0;
      }
    });
    const selected = this.tabs.find((tab) => tab.getAttribute('aria-selected') === 'true' && !disabled(tab)) || this.tabs.find((tab) => !disabled(tab));
    if (selected) this.select(selected, false, false);
    this.listen(this, 'click', (event) => {
      const tab = event.target.closest('[role="tab"]');
      if (this.tabs.includes(tab)) this.select(tab);
    });
    this.listen(this, 'keydown', (event) => {
      const tab = event.target.closest('[role="tab"]');
      if (!this.tabs.includes(tab) || disabled(this)) return;
      const items = this.tabs.filter((item) => !disabled(item));
      const vertical = tab.closest('[role="tablist"]')?.getAttribute('aria-orientation') === 'vertical';
      let next;
      if (event.key === 'Home') next = items[0];
      if (event.key === 'End') next = items.at(-1);
      if (event.key === (vertical ? 'ArrowDown' : 'ArrowRight')) next = move(items, tab, 1);
      if (event.key === (vertical ? 'ArrowUp' : 'ArrowLeft')) next = move(items, tab, -1);
      if (next) { event.preventDefault(); this.select(next); }
    });
  }
  panel(tab) { return this.own('[role="tabpanel"]').find((panel) => panel.id === tab.getAttribute('aria-controls')); }
  select(value, focus = true, notify = true) {
    const tab = typeof value === 'string' ? this.tabs.find((item) => item.id === value || item.getAttribute('aria-controls') === value) : value;
    if (!this.tabs.includes(tab) || disabled(tab) || (notify && disabled(this))) return;
    const changed = tab.getAttribute('aria-selected') !== 'true';
    this.tabs.forEach((item) => {
      item.setAttribute('aria-selected', String(item === tab));
      item.tabIndex = item === tab ? 0 : -1;
      const panel = this.panel(item);
      if (panel) panel.hidden = item !== tab;
    });
    if (focus) tab.focus();
    if (changed && notify) emit(this, 'xp-tab-change', { tab: tab.id, panel: tab.getAttribute('aria-controls') });
  }
}

export class XPMenu extends NavigationElement {
  setup() {
    this.menus = this.own('[role="menu"]');
    this.bar = this.querySelector('[role="menubar"]');
    this.triggers = this.own('[aria-haspopup="menu"]');
    this.menus.forEach((menu) => { menu.id ||= uid('menu'); menu.hidden = true; });
    this.triggers.forEach((trigger) => {
      const menu = this.submenu(trigger);
      trigger.setAttribute('aria-expanded', 'false');
      if (menu) trigger.setAttribute('aria-controls', menu.id);
    });
    this.own('[role="menuitem"]').forEach((item) => { item.tabIndex = -1; });
    const first = this.items(this.bar)[0];
    if (first) first.tabIndex = 0;
    if (this.bar) this.listen(this.bar, 'focusin', (event) => {
      const items = this.items(this.bar);
      if (items.includes(event.target)) items.forEach((item) => { item.tabIndex = item === event.target ? 0 : -1; });
    });
    this.listen(this, 'click', (event) => {
      const item = event.target.closest('[role="menuitem"], [data-xp-menu]');
      if (!item || item.closest('xp-menu') !== this || disabled(item) || disabled(this)) return;
      const menu = this.submenu(item);
      if (menu) {
        if (!menu.hidden) this.hideMenu(menu, true);
        else this.showMenu(menu, item);
      } else if (item.matches('[role="menuitem"]')) {
        emit(this, 'xp-menu-select', { value: item.dataset.value || item.id || item.textContent.trim(), item });
        this.close();
      }
    });
    this.listen(this, 'keydown', (event) => this.onKey(event));
    this.listen(this.ownerDocument, 'pointerdown', (event) => { if (!this.contains(event.target)) this.close(false); });
    const context = this.getAttribute('context');
    if (context) {
      const target = this.ownerDocument.getElementById(context);
      if (target) {
        this.listen(target, 'contextmenu', (event) => {
          if (disabled(this)) return;
          event.preventDefault();
          this.returnFocus = target;
          this.open(event.clientX, event.clientY);
        });
        this.listen(target, 'keydown', (event) => {
          if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return;
          if (disabled(this)) return;
          event.preventDefault();
          const bounds = target.getBoundingClientRect();
          this.returnFocus = target;
          this.open(bounds.left + 8, bounds.top + 8);
        });
      }
    }
  }
  items(menu) {
    if (!menu) return [];
    return [...menu.querySelectorAll('[role="menuitem"]')].filter((item) => item.closest('[role="menu"], [role="menubar"]') === menu && !disabled(item));
  }
  submenu(trigger) {
    const id = trigger.getAttribute('aria-controls');
    return this.menus.find((menu) => id ? menu.id === id : menu.parentElement === trigger.parentElement && menu.previousElementSibling === trigger);
  }
  parentTrigger(menu) { return this.triggers.find((trigger) => this.submenu(trigger) === menu); }
  hideMenu(menu, focus = false) {
    this.menus.filter((child) => menu.contains(child)).forEach((child) => { child.hidden = true; });
    this.triggers.filter((trigger) => menu.contains(trigger)).forEach((trigger) => trigger.setAttribute('aria-expanded', 'false'));
    menu.hidden = true;
    const trigger = this.parentTrigger(menu);
    trigger?.setAttribute('aria-expanded', 'false');
    if (focus) trigger?.focus();
  }
  showMenu(menu, trigger, last = false) {
    this.menus.filter((other) => other !== menu && !other.contains(menu) && !menu.contains(other)).forEach((other) => this.hideMenu(other));
    if (!this.menus.some((other) => !other.hidden)) this.returnFocus = trigger || this.ownerDocument.activeElement;
    menu.hidden = false;
    trigger?.setAttribute('aria-expanded', 'true');
    const items = this.items(menu);
    (last ? items.at(-1) : items[0])?.focus();
  }
  open(x, y) {
    if (disabled(this)) return;
    const menu = this.menus.find((item) => !item.parentElement.closest('[role="menu"]'));
    if (!menu) return;
    const previous = this.returnFocus || this.ownerDocument.activeElement;
    this.showMenu(menu, this.parentTrigger(menu));
    if (this.hasAttribute('context')) {
      this.returnFocus = previous;
      menu.style.position = 'fixed';
      const bounds = menu.getBoundingClientRect();
      const view = this.ownerDocument.defaultView;
      menu.style.left = `${Math.max(0, Math.min(x ?? 0, view.innerWidth - bounds.width))}px`;
      menu.style.top = `${Math.max(0, Math.min(y ?? 0, view.innerHeight - bounds.height))}px`;
    }
  }
  close(restoreFocus = true) {
    const wasOpen = this.menus?.some((menu) => !menu.hidden);
    this.menus?.forEach((menu) => this.hideMenu(menu));
    if (restoreFocus && wasOpen && this.returnFocus?.isConnected) this.returnFocus.focus();
  }
  onKey(event) {
    const item = event.target.closest('[role="menuitem"], [data-xp-menu]');
    if (!item || item.closest('xp-menu') !== this || disabled(this)) return;
    if (event.key === 'Tab') { this.close(false); return; }
    const container = item.closest('[role="menu"], [role="menubar"]');
    const isBar = container === this.bar && !!this.bar;
    const items = this.items(container);
    const submenu = this.submenu(item);
    let next;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (container?.matches('[role="menu"]') && this.parentTrigger(container)?.closest('[role="menu"]')) this.hideMenu(container, true);
      else this.close();
      return;
    }
    if (submenu && (event.key === 'ArrowDown' && (isBar || !container) || event.key === 'ArrowRight' && !isBar || event.key === 'ArrowUp' && !container)) {
      event.preventDefault(); this.showMenu(submenu, item, event.key === 'ArrowUp'); return;
    }
    if (event.key === 'ArrowLeft' && !isBar && container?.matches('[role="menu"]')) {
      const trigger = this.parentTrigger(container);
      if (trigger?.closest('[role="menu"]')) { event.preventDefault(); this.hideMenu(container, true); return; }
    }
    if (event.key === 'Home') next = items[0];
    if (event.key === 'End') next = items.at(-1);
    if (event.key === (isBar ? 'ArrowRight' : 'ArrowDown')) next = move(items, item, 1);
    if (event.key === (isBar ? 'ArrowLeft' : 'ArrowUp')) next = move(items, item, -1);
    if (!isBar && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      const rootTrigger = this.triggers.find((trigger) => trigger.closest('[role="menubar"]') === this.bar && this.submenu(trigger)?.contains(item));
      if (rootTrigger && this.bar) {
        const adjacent = move(this.items(this.bar), rootTrigger, event.key === 'ArrowRight' ? 1 : -1);
        const adjacentMenu = this.submenu(adjacent);
        if (adjacentMenu) { event.preventDefault(); this.showMenu(adjacentMenu, adjacent); return; }
      }
    }
    if (next) {
      event.preventDefault();
      items.forEach((entry) => { entry.tabIndex = isBar && entry === next ? 0 : -1; });
      if (isBar && this.menus.some((menu) => !menu.hidden)) {
        const menu = this.submenu(next);
        if (menu) this.showMenu(menu, next);
      } else next.focus();
    } else if ((event.key === 'Enter' || event.key === ' ') && !item.matches('button, a[href]')) {
      event.preventDefault(); item.click();
    }
  }
  disconnectedCallback() { this.close(false); super.disconnectedCallback(); }
}

export class XPToolbar extends NavigationElement {
  setup() {
    const bar = this.querySelector('[role="toolbar"]') || this;
    bar.setAttribute('role', 'toolbar');
    const items = () => [...bar.querySelectorAll('button')].filter((button) => !disabled(button));
    items().forEach((item, index) => { item.tabIndex = index === 0 ? 0 : -1; });
    this.listen(bar, 'click', (event) => {
      const button = event.target.closest('button');
      if (!items().includes(button) || disabled(this)) return;
      items().forEach((item) => { item.tabIndex = item === button ? 0 : -1; });
      if (button.hasAttribute('aria-pressed')) {
        const pressed = button.getAttribute('aria-pressed') !== 'true';
        button.setAttribute('aria-pressed', String(pressed));
        emit(this, 'xp-toolbar-toggle', { value: button.dataset.value || button.textContent.trim(), pressed, button });
      }
    });
    this.listen(bar, 'keydown', (event) => {
      const buttons = items();
      if (!buttons.includes(event.target) || disabled(this)) return;
      const vertical = bar.getAttribute('aria-orientation') === 'vertical';
      let next;
      if (event.key === 'Home') next = buttons[0];
      if (event.key === 'End') next = buttons.at(-1);
      if (event.key === (vertical ? 'ArrowDown' : 'ArrowRight')) next = move(buttons, event.target, 1);
      if (event.key === (vertical ? 'ArrowUp' : 'ArrowLeft')) next = move(buttons, event.target, -1);
      if (next) { event.preventDefault(); buttons.forEach((item) => { item.tabIndex = item === next ? 0 : -1; }); next.focus(); }
    });
  }
}

export class XPTree extends NavigationElement {
  setup() {
    this.setAttribute('role', 'tree');
    this.items = this.own('[role="treeitem"]');
    this.items.forEach((item) => {
      item.id ||= uid('treeitem');
      const group = this.group(item);
      if (group) {
        item.setAttribute('aria-expanded', String(item.getAttribute('aria-expanded') === 'true'));
        group.hidden = item.getAttribute('aria-expanded') !== 'true';
      }
      item.tabIndex = -1;
      item.setAttribute('aria-selected', String(item.getAttribute('aria-selected') === 'true'));
    });
    const initial = this.available().find((item) => item.getAttribute('aria-selected') === 'true') || this.available()[0];
    if (initial) this.select(initial, false, false);
    this.listen(this, 'click', (event) => {
      const item = event.target.closest('[role="treeitem"]');
      if (!this.items.includes(item) || disabled(item) || disabled(this)) return;
      this.select(item);
      if (event.target.closest('.xp-tree-toggle')) this.toggle(item);
    });
    this.listen(this, 'dblclick', (event) => {
      const item = event.target.closest('[role="treeitem"]');
      if (this.items.includes(item) && !event.target.closest('.xp-tree-toggle')) this.toggle(item);
    });
    this.listen(this, 'keydown', (event) => {
      const item = event.target.closest('[role="treeitem"]');
      if (!this.items.includes(item) || disabled(this) || disabled(item)) return;
      const items = this.available();
      let next;
      if (event.key === 'ArrowDown') next = items[Math.min(items.indexOf(item) + 1, items.length - 1)];
      if (event.key === 'ArrowUp') next = items[Math.max(items.indexOf(item) - 1, 0)];
      if (event.key === 'Home') next = items[0];
      if (event.key === 'End') next = items.at(-1);
      if (event.key === 'ArrowRight') {
        if (this.group(item) && item.getAttribute('aria-expanded') !== 'true') this.toggle(item, true);
        else next = this.group(item)?.querySelector('[role="treeitem"]:not([aria-disabled="true"])');
      }
      if (event.key === 'ArrowLeft') {
        if (item.getAttribute('aria-expanded') === 'true') this.toggle(item, false);
        else next = item.parentElement.closest('[role="treeitem"]');
      }
      if (event.key === 'Enter' || event.key === ' ') { this.select(item); if (event.key === 'Enter') this.toggle(item); }
      if (next) this.select(next);
      if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter', ' '].includes(event.key)) event.preventDefault();
    });
  }
  group(item) { return item.querySelector(':scope > [role="group"]'); }
  available() { return this.items.filter((item) => visible(item) && !disabled(item)); }
  select(value, focus = true, notify = true) {
    const item = typeof value === 'string' ? this.items.find((entry) => entry.id === value) : value;
    if (!this.items.includes(item) || disabled(item) || !visible(item) || (notify && disabled(this))) return;
    const changed = item.getAttribute('aria-selected') !== 'true';
    this.items.forEach((entry) => { entry.tabIndex = entry === item ? 0 : -1; entry.setAttribute('aria-selected', String(entry === item)); });
    if (focus) item.focus();
    if (changed && notify) emit(this, 'xp-tree-select', { value: item.dataset.value || item.id, item });
  }
  toggle(item, expanded = item.getAttribute('aria-expanded') !== 'true') {
    const group = this.group(item);
    if (!group || disabled(this) || disabled(item)) return;
    if (!expanded && group.contains(this.querySelector('[aria-selected="true"]'))) this.select(item);
    item.setAttribute('aria-expanded', String(expanded));
    group.hidden = !expanded;
    emit(this, 'xp-tree-toggle', { value: item.dataset.value || item.id, expanded, item });
  }
}

export class XPListView extends NavigationElement {
  setup() {
    this.setAttribute('role', 'listbox');
    this.items = this.own('[role="option"]');
    this.items.forEach((item) => { item.id ||= uid('option'); item.tabIndex = -1; });
    const initial = this.items.find((item) => item.getAttribute('aria-selected') === 'true' && !disabled(item)) || this.items.find((item) => !disabled(item));
    if (initial) this.select(initial, false, false);
    this.listen(this, 'click', (event) => { const item = event.target.closest('[role="option"]'); if (this.items.includes(item)) this.select(item); });
    this.listen(this, 'keydown', (event) => {
      const item = event.target.closest('[role="option"]');
      if (!this.items.includes(item) || disabled(this)) return;
      const items = this.items.filter((entry) => !disabled(entry));
      const index = items.indexOf(item);
      let next;
      let step = 1;
      if (this.getAttribute('view') !== 'details' && ['ArrowUp', 'ArrowDown'].includes(event.key)) {
        const top = items[0]?.offsetTop;
        step = Math.max(1, items.filter((entry) => entry.offsetTop === top).length);
      }
      if (event.key === 'Home') next = items[0];
      if (event.key === 'End') next = items.at(-1);
      if (['ArrowRight', 'ArrowDown'].includes(event.key)) next = items[Math.min(items.length - 1, index + step)];
      if (['ArrowLeft', 'ArrowUp'].includes(event.key)) next = items[Math.max(0, index - step)];
      if (event.key === ' ' || event.key === 'Enter') next = item;
      if (next) { event.preventDefault(); this.select(next); }
    });
  }
  select(value, focus = true, notify = true) {
    const item = typeof value === 'string' ? this.items.find((entry) => entry.id === value || entry.dataset.value === value) : value;
    if (!this.items.includes(item) || disabled(item) || (notify && disabled(this))) return;
    const changed = item.getAttribute('aria-selected') !== 'true';
    this.items.forEach((entry) => { entry.tabIndex = entry === item ? 0 : -1; entry.setAttribute('aria-selected', String(entry === item)); });
    if (focus) item.focus();
    if (changed && notify) emit(this, 'xp-list-select', { value: item.dataset.value || item.id, item });
  }
}

export class XPTable extends NavigationElement {
  setup() {
    this.table = this.querySelector('table');
    if (!this.table) return;
    this.listen(this.table, 'click', (event) => {
      const button = event.target.closest('th button[data-sort]');
      if (!button || disabled(button) || disabled(this)) return;
      const header = button.closest('th');
      this.sort(header.cellIndex, header.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending');
    });
  }
  sort(column, direction = 'ascending') {
    if (!this.table || disabled(this) || !['ascending', 'descending'].includes(direction)) return;
    const header = this.table.tHead?.rows[0]?.cells[column];
    const button = header?.querySelector('button[data-sort]');
    if (!button || disabled(button)) return;
    const numeric = button.dataset.sort === 'number';
    const sign = direction === 'descending' ? -1 : 1;
    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
    for (const body of this.table.tBodies) {
      const rows = [...body.rows];
      rows.sort((a, b) => {
        const value = (row) => row.cells[column]?.dataset.sortValue ?? row.cells[column]?.textContent.trim() ?? '';
        const av = value(a), bv = value(b);
        const an = Number(av), bn = Number(bv);
        return sign * (numeric && Number.isFinite(an) && Number.isFinite(bn) ? an - bn : collator.compare(av, bv));
      });
      body.append(...rows);
    }
    this.table.querySelectorAll('th[aria-sort]').forEach((cell) => cell.removeAttribute('aria-sort'));
    header.setAttribute('aria-sort', direction);
    emit(this, 'xp-table-sort', { column, direction });
  }
}

export class XPSplitter extends NavigationElement {
  setup() {
    this.setAttribute('role', 'separator');
    this.tabIndex = disabled(this) ? -1 : 0;
    this.vertical = this.getAttribute('orientation') !== 'horizontal';
    this.setAttribute('aria-orientation', this.vertical ? 'vertical' : 'horizontal');
    this.pane = this.previousElementSibling;
    this.other = this.nextElementSibling;
    if (!this.pane || !this.other) return;
    this.pane.id ||= uid('pane');
    this.setAttribute('aria-controls', this.pane.id);
    this.resize(this.size(), false);
    this.listen(this, 'pointerdown', (event) => {
      if (event.button !== 0 || disabled(this)) return;
      event.preventDefault();
      this.focus();
      this.drag = { id: event.pointerId, start: this.vertical ? event.clientX : event.clientY, size: this.size() };
      this.setPointerCapture(event.pointerId);
      this.setAttribute('data-dragging', '');
    });
    this.listen(this, 'pointermove', (event) => {
      if (!this.drag || this.drag.id !== event.pointerId) return;
      this.resize(this.drag.size + (this.vertical ? event.clientX : event.clientY) - this.drag.start);
    });
    const stop = () => { this.drag = null; this.removeAttribute('data-dragging'); };
    this.listen(this, 'pointerup', stop);
    this.listen(this, 'pointercancel', stop);
    this.listen(this, 'lostpointercapture', stop);
    this.listen(this, 'keydown', (event) => {
      if (disabled(this)) return;
      let size;
      const step = event.shiftKey ? 1 : 10;
      if (event.key === (this.vertical ? 'ArrowLeft' : 'ArrowUp')) size = this.size() - step;
      if (event.key === (this.vertical ? 'ArrowRight' : 'ArrowDown')) size = this.size() + step;
      if (event.key === 'Home') size = this.bounds().min;
      if (event.key === 'End') size = this.bounds().max;
      if (size !== undefined) { event.preventDefault(); this.resize(size); }
    });
    this.observer?.disconnect();
    this.observer = new ResizeObserver(() => this.resize(this.size(), false));
    this.observer.observe(this.parentElement);
  }
  size() { return this.pane?.getBoundingClientRect()[this.vertical ? 'width' : 'height'] || 0; }
  bounds() {
    const axis = this.vertical ? 'width' : 'height';
    const available = Math.max(0, (this.parentElement?.getBoundingClientRect()[axis] || 0) - this.getBoundingClientRect()[axis]);
    const number = (name, fallback) => { const value = this.getAttribute(name); return value !== null && Number.isFinite(Number(value)) ? Number(value) : fallback; };
    const max = Math.max(0, Math.min(number('max', available), available - number('min-secondary', 40)));
    return { min: Math.min(max, Math.max(0, number('min', 40))), max };
  }
  resize(value, notify = true) {
    if (!this.pane || !Number.isFinite(Number(value)) || (notify && disabled(this))) return;
    const { min, max } = this.bounds();
    const size = Math.round(Math.min(max, Math.max(min, Number(value))));
    const changed = this.getAttribute('aria-valuenow') !== String(size);
    this.pane.style.flex = `0 0 ${size}px`;
    this.setAttribute('aria-valuemin', String(Math.round(min)));
    this.setAttribute('aria-valuemax', String(Math.round(max)));
    this.setAttribute('aria-valuenow', String(size));
    this.setAttribute('aria-valuetext', `${size} pixels`);
    if (changed && notify) emit(this, 'xp-splitter-resize', { size });
  }
  disconnectedCallback() {
    if (this.drag && this.hasPointerCapture(this.drag.id)) this.releasePointerCapture(this.drag.id);
    this.drag = null;
    this.removeAttribute('data-dragging');
    this.observer?.disconnect();
    super.disconnectedCallback();
  }
}

for (const [name, constructor] of Object.entries({
  'xp-tabs': XPTabs, 'xp-menu': XPMenu, 'xp-toolbar': XPToolbar, 'xp-tree': XPTree,
  'xp-list-view': XPListView, 'xp-table': XPTable, 'xp-splitter': XPSplitter,
})) {
  if (!customElements.get(name)) customElements.define(name, constructor);
}
