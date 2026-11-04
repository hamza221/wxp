// SPDX-License-Identifier: GPL-3.0-or-later
const entry = (id, title, description, markup, api) => ({
  id, title, description, markup,
  usage: `<div class="xp">\n${markup}\n</div>`,
  api,
});
const menuApi = [
  { name: 'Structure', description: 'Use native buttons with role="menuitem" inside role="menu" or role="menubar". A submenu immediately follows its aria-haspopup="menu" button in the same wrapper. Start every popup with hidden. Nested popups can be arbitrarily deep.' },
  { name: 'disabled / aria-disabled', description: 'Native disabled or aria-disabled="true" items are skipped. A disabled attribute on xp-menu prevents opening and activation.' },
  { name: 'open(x?, y?) / close(restoreFocus = true)', description: 'Open the root popup; context coordinates are viewport pixels. Close all popups, restoring the opener by default. Outside pointer presses and Tab close without stealing focus.' },
  { name: 'Keyboard', description: 'Arrow keys navigate and open submenus. Home/End select the first/last enabled item. Enter/Space activate. Escape closes a nested submenu to its parent, or the root popup to its opener. Tab dismisses the popup.' },
  { name: 'xp-menu-select', description: 'Bubbles with detail { value, item }. value comes from data-value, then id, then the label; item is the selected button. Handle this event to perform application commands.' },
];
export default [
  entry('tabs', 'Tabs', 'Luna property-sheet tabs with automatic activation, linked panels and the characteristic amber selected-tab edge.', `<xp-tabs>
  <div role="tablist" aria-label="Display properties">
    <button type="button" role="tab" id="nav-tab-themes" aria-controls="nav-panel-themes" aria-selected="true">Themes</button>
    <button type="button" role="tab" id="nav-tab-desktop" aria-controls="nav-panel-desktop" aria-selected="false">Desktop</button>
    <button type="button" role="tab" id="nav-tab-appearance" aria-controls="nav-panel-appearance" aria-selected="false">Appearance</button>
    <button type="button" role="tab" id="nav-tab-settings" aria-controls="nav-panel-settings" aria-selected="false" disabled>Settings</button>
  </div>
  <section role="tabpanel" id="nav-panel-themes" aria-labelledby="nav-tab-themes">
    <p>A theme is a background plus a set of sounds, icons, and other elements to help you personalize your computer.</p>
    <label for="nav-theme">Theme:</label>
    <select id="nav-theme"><option>Windows XP</option><option>Windows Classic</option></select>
  </section>
  <section role="tabpanel" id="nav-panel-desktop" aria-labelledby="nav-tab-desktop" hidden><p>Choose a desktop color. No Microsoft wallpaper is included.</p><label for="nav-desktop-color">Color:</label> <input id="nav-desktop-color" type="color" value="#004e98"></section>
  <section role="tabpanel" id="nav-panel-appearance" aria-labelledby="nav-tab-appearance" hidden><p>Windows and buttons: Windows XP style</p><p>Color scheme: Default (blue)</p></section>
  <section role="tabpanel" id="nav-panel-settings" aria-labelledby="nav-tab-settings" hidden><p>Display settings are unavailable in this example.</p></section>
</xp-tabs>`, [
    { name: 'Structure', description: 'Provide role="tablist", native role="tab" buttons, and role="tabpanel" sections. Every tab aria-controls points to its panel id. Select the initial tab with aria-selected="true". IDs must be unique in the document.' },
    { name: 'aria-orientation="vertical"', description: 'Set on the tablist for vertical layout and Up/Down navigation. Horizontal tabs use Left/Right. Home/End move to the first/last enabled tab. Activation follows focus.' },
    { name: 'select(tabIdOrPanelId, focus = true)', description: 'Activate an enabled tab by its id or panel id. Native disabled and aria-disabled tabs are skipped; disabled on xp-tabs prevents user changes.' },
    { name: 'xp-tab-change', description: 'Bubbles after a changed selection with detail { tab, panel }, containing the tab and panel IDs.' },
  ]),
  entry('menu-bar', 'Menu bar', 'A real application menu bar with command popups, disabled commands and nested submenus.', `<xp-menu>
  <div role="menubar" aria-label="Application menu">
    <div class="xp-menu-anchor" role="none">
      <button type="button" role="menuitem" aria-haspopup="menu">File</button>
      <ul role="menu" aria-label="File" hidden>
        <li role="none"><button type="button" role="menuitem" data-value="new">New <span class="xp-menu-shortcut" aria-hidden="true">Ctrl+N</span></button></li>
        <li role="none"><button type="button" role="menuitem" data-value="open">Open…</button></li>
        <li role="none">
          <button type="button" role="menuitem" aria-haspopup="menu">Recent documents</button>
          <ul role="menu" aria-label="Recent documents" hidden>
            <li role="none"><button type="button" role="menuitem" data-value="readme">Read me.txt</button></li>
            <li role="none"><button type="button" role="menuitem" data-value="notes">Notes.txt</button></li>
          </ul>
        </li>
        <li role="separator"></li>
        <li role="none"><button type="button" role="menuitem" disabled>Print…</button></li>
      </ul>
    </div>
    <div class="xp-menu-anchor" role="none">
      <button type="button" role="menuitem" aria-haspopup="menu">Edit</button>
      <ul role="menu" aria-label="Edit" hidden>
        <li role="none"><button type="button" role="menuitem" data-value="undo">Undo</button></li>
        <li role="separator"></li>
        <li role="none"><button type="button" role="menuitem" data-value="select-all">Select All</button></li>
      </ul>
    </div>
    <div class="xp-menu-anchor" role="none">
      <button type="button" role="menuitem" aria-haspopup="menu">Help</button>
      <ul role="menu" aria-label="Help" hidden><li role="none"><button type="button" role="menuitem" data-value="about">About wxp</button></li></ul>
    </div>
  </div>
</xp-menu>`, [...menuApi, { name: 'Shortcut text', description: 'The displayed Ctrl+N hint is visual only. Application-level keyboard shortcuts belong to the consuming application.' }]),
  entry('dropdown-menu', 'Dropdown menu', 'A button-triggered command menu. Pointer, Enter, Space, and ArrowDown all open the popup.', `<xp-menu>
  <div class="xp-menu-anchor">
    <button type="button" data-xp-menu aria-haspopup="menu">Organize ▾</button>
    <ul role="menu" aria-label="Organize" hidden>
      <li role="none"><button type="button" role="menuitem" data-value="new-folder">New Folder</button></li>
      <li role="none"><button type="button" role="menuitem" data-value="rename">Rename</button></li>
      <li role="none"><button type="button" role="menuitem" aria-haspopup="menu">Send To</button>
        <ul role="menu" aria-label="Send To" hidden>
          <li role="none"><button type="button" role="menuitem" data-value="desktop-shortcut">Desktop (create shortcut)</button></li>
          <li role="none"><button type="button" role="menuitem" data-value="compressed-folder">Compressed folder</button></li>
        </ul>
      </li>
      <li role="separator"></li>
      <li role="none"><button type="button" role="menuitem" data-value="properties">Properties</button></li>
    </ul>
  </div>
</xp-menu>`, [...menuApi, { name: 'data-xp-menu', description: 'Mark the native dropdown trigger with data-xp-menu and aria-haspopup="menu". Its immediately following sibling is the root popup.' }]),
  entry('context-menu', 'Context menu', 'Right-click the target, or focus it and press Shift+F10 / the Context Menu key. The popup is positioned within the viewport.', `<div id="nav-context-target" class="xp-context-target" tabindex="0" role="region" aria-label="Context menu demonstration">Right-click here, or focus this area and press Shift+F10.</div>
<xp-menu context="nav-context-target">
  <ul role="menu" aria-label="Folder commands" hidden>
    <li role="none"><button type="button" role="menuitem" data-value="refresh">Refresh</button></li>
    <li role="none"><button type="button" role="menuitem" aria-haspopup="menu">New</button>
      <ul role="menu" aria-label="New item" hidden>
        <li role="none"><button type="button" role="menuitem" data-value="folder">Folder</button></li>
        <li role="none"><button type="button" role="menuitem" data-value="text-document">Text Document</button></li>
      </ul>
    </li>
    <li role="separator"></li>
    <li role="none"><button type="button" role="menuitem" disabled>Paste</button></li>
    <li role="none"><button type="button" role="menuitem" data-value="properties">Properties</button></li>
  </ul>
</xp-menu>`, [...menuApi, { name: 'context="target-id"', description: 'ID of an existing target in the same document. Give the target tabindex="0" for keyboard access. Native context menus are intercepted only on this target. Escape and command selection restore target focus.' }]),
  entry('toolbar', 'Toolbar', 'Native buttons in an accessible roving-tabindex toolbar, with pressed toggle states and separators.', `<xp-toolbar>
  <div role="toolbar" aria-label="Text formatting">
    <button type="button" aria-pressed="false" data-value="bold" aria-label="Bold"><strong>B</strong></button>
    <button type="button" aria-pressed="false" data-value="italic" aria-label="Italic"><em>I</em></button>
    <button type="button" aria-pressed="false" data-value="underline" aria-label="Underline"><span style="text-decoration: underline">U</span></button>
    <span role="separator" aria-orientation="vertical"></span>
    <button type="button" aria-pressed="true" data-value="word-wrap">Word wrap</button>
    <button type="button" aria-pressed="false" disabled>Read only</button>
  </div>
</xp-toolbar>`, [
    { name: 'Native structure', description: 'xp-toolbar enhances a native role="toolbar" container of buttons and role="separator" elements. Use .xp-toolbar without the wrapper for appearance only and normal native Tab navigation.' },
    { name: 'aria-pressed', description: 'Buttons carrying aria-pressed are toggled on activation. Other buttons retain normal native click behavior. Native disabled buttons are skipped.' },
    { name: 'Keyboard', description: 'Left/Right and Home/End move between enabled buttons. A toolbar with aria-orientation="vertical" uses Up/Down. Enter/Space activate the native button.' },
    { name: 'xp-toolbar-toggle', description: 'Bubbles with detail { value, pressed, button }. value is data-value or label text; pressed is a boolean. Application formatting is implemented by the consumer.' },
  ]),
  entry('tree-view', 'Tree view', 'A hierarchical, single-select tree with dotted connectors and plus/minus expanders.', `<xp-tree aria-label="Folders">
  <ul role="group">
    <li role="treeitem" id="nav-tree-documents" data-value="documents" aria-expanded="true" aria-selected="true">
      <button class="xp-tree-toggle" type="button" tabindex="-1" aria-hidden="true" aria-label="Toggle My Documents"></button><span class="xp-tree-label">My Documents</span>
      <ul role="group">
        <li role="treeitem" id="nav-tree-pictures" data-value="pictures" aria-expanded="false">
          <button class="xp-tree-toggle" type="button" tabindex="-1" aria-hidden="true" aria-label="Toggle My Pictures"></button><span class="xp-tree-label">My Pictures</span>
          <ul role="group" hidden><li role="treeitem" id="nav-tree-holiday" data-value="holiday"><span class="xp-tree-label">Holiday</span></li></ul>
        </li>
        <li role="treeitem" id="nav-tree-music" data-value="music"><span class="xp-tree-label">My Music</span></li>
        <li role="treeitem" id="nav-tree-work" data-value="work"><span class="xp-tree-label">Work</span></li>
      </ul>
    </li>
    <li role="treeitem" id="nav-tree-network" aria-disabled="true"><span class="xp-tree-label">Network (unavailable)</span></li>
  </ul>
</xp-tree>`, [
    { name: 'Structure', description: 'Use role="treeitem" list items, direct child .xp-tree-label labels, and nested role="group" lists. Branches carry aria-expanded and an optional .xp-tree-toggle button. Hide collapsed groups in source HTML.' },
    { name: 'select(id) / toggle(item, expanded?)', description: 'Select a visible enabled item by ID; toggle a branch element. data-value supplies event values, otherwise the item id is used. Disabled items are skipped.' },
    { name: 'Keyboard', description: 'Up/Down move through visible items. Right expands or enters a branch; Left collapses or moves to its parent. Home/End select first/last. Space selects, Enter toggles. Click an expander or double-click a label to toggle.' },
    { name: 'xp-tree-select / xp-tree-toggle', description: 'Selection bubbles detail { value, item }. Expansion bubbles detail { value, expanded, item }; expanded is a boolean. Collapsing an ancestor of the selected item moves selection to that ancestor.' },
  ]),
  entry('list-view', 'List view', 'Single-selection Explorer-style icon and details layouts. The small folder and file illustrations are original CSS shapes.', `<p id="nav-icons-label">Icons</p>
<xp-list-view view="icons" aria-labelledby="nav-icons-label">
  <div role="option" data-value="documents" aria-selected="true"><span class="xp-folder-icon" aria-hidden="true"></span><span class="xp-list-name">Documents</span><span class="xp-list-meta">File folder</span></div>
  <div role="option" data-value="pictures"><span class="xp-folder-icon" aria-hidden="true"></span><span class="xp-list-name">Pictures</span><span class="xp-list-meta">File folder</span></div>
  <div role="option" data-value="readme"><span class="xp-file-icon" aria-hidden="true"></span><span class="xp-list-name">Read me.txt</span><span class="xp-list-meta">2 KB</span></div>
  <div role="option" data-value="system" aria-disabled="true"><span class="xp-file-icon" aria-hidden="true"></span><span class="xp-list-name">System.dat</span><span class="xp-list-meta">Unavailable</span></div>
</xp-list-view>
<p id="nav-details-label">Details</p>
<xp-list-view view="details" aria-labelledby="nav-details-label">
  <div role="option" data-value="documents" aria-selected="true"><span class="xp-folder-icon" aria-hidden="true"></span><span class="xp-list-name">Documents</span><span class="xp-list-meta">File folder</span></div>
  <div role="option" data-value="pictures"><span class="xp-folder-icon" aria-hidden="true"></span><span class="xp-list-name">Pictures</span><span class="xp-list-meta">File folder</span></div>
  <div role="option" data-value="readme"><span class="xp-file-icon" aria-hidden="true"></span><span class="xp-list-name">Read me.txt</span><span class="xp-list-meta">2 KB</span></div>
</xp-list-view>`, [
    { name: 'view="icons" | "details"', description: 'Switch layouts at any time by changing view. Provide role="option" children with .xp-list-name, optional .xp-list-meta, and decorative icons hidden from assistive technology. Label the host; it receives role="listbox".' },
    { name: 'select(valueOrId)', description: 'Select an enabled item by data-value or id. Selection is single-value and follows keyboard focus. aria-disabled="true" options are skipped; disabled on the host prevents changes.' },
    { name: 'Keyboard', description: 'Arrow keys move selection, with Up/Down moving by the rendered column count in icon mode. Home/End move to first/last. Space/Enter select the focused option.' },
    { name: 'xp-list-select', description: 'Bubbles on changed selection with detail { value, item }. value is data-value or the generated/provided item id.' },
  ]),
  entry('table', 'Sortable table', 'A semantic native table with keyboard-operable header buttons and accessible ascending/descending state.', `<xp-table>
  <table>
    <caption>Files in My Documents</caption>
    <thead><tr>
      <th scope="col"><button type="button" data-sort="text">Name</button></th>
      <th scope="col"><button type="button" data-sort="text">Type</button></th>
      <th scope="col"><button type="button" data-sort="number">Size</button></th>
    </tr></thead>
    <tbody>
      <tr><td>Read me.txt</td><td>Text Document</td><td data-sort-value="2">2 KB</td></tr>
      <tr><td>Holiday.bmp</td><td>Bitmap Image</td><td data-sort-value="128">128 KB</td></tr>
      <tr><td>Notes.txt</td><td>Text Document</td><td data-sort-value="12">12 KB</td></tr>
      <tr><td>Budget.csv</td><td>CSV Document</td><td data-sort-value="8">8 KB</td></tr>
    </tbody>
  </table>
</xp-table>`, [
    { name: 'Structure', description: 'Wrap a native table in xp-table. Use a single header row, scope="col", and native button[data-sort] controls in sortable headers. Non-sortable headers may remain plain text. Native Enter/Space activates sorting.' },
    { name: 'data-sort="text" | "number"', description: 'Text uses locale-aware natural ordering; number sorts numeric values. A cell data-sort-value overrides its text, useful for formatted sizes or ISO dates. Rows are moved, preserving DOM state and attached listeners.' },
    { name: 'sort(column, direction = "ascending")', description: 'Sort a zero-based column index in ascending or descending order. Each tbody is sorted separately. Disabled headers and a disabled host cannot sort. aria-sort is maintained on the active header.' },
    { name: 'xp-table-sort', description: 'Bubbles with detail { column, direction } after rows are sorted.' },
  ]),
  entry('splitter', 'Splitter', 'A pointer-draggable, keyboard-resizable divider between two flexible panes.', `<div class="xp-split-layout">
  <section class="xp-split-pane" aria-label="Folders pane"><strong>Folders</strong><p>My Documents</p><p>My Pictures</p><p>My Music</p></section>
  <xp-splitter min="80" max="420" min-secondary="100" aria-label="Folders pane width"></xp-splitter>
  <section class="xp-split-pane" aria-label="Contents pane"><strong>Contents</strong><p>Drag the divider, or focus it and use Left/Right.</p><p>Home and End move to the minimum and maximum size.</p></section>
</div>`, [
    { name: 'Structure / orientation', description: 'Place xp-splitter between two .xp-split-pane siblings in .xp-split-layout. It sizes the preceding pane. orientation="vertical" (default) divides left/right panes; orientation="horizontal" divides top/bottom panes.' },
    { name: 'min / max / min-secondary', description: 'Pixel constraints on the preceding pane (default minimum 40), optional maximum, and remaining pane (default minimum 40). Constraints are clamped to the available container size; its ResizeObserver is cleaned up on disconnect.' },
    { name: 'resize(pixels)', description: 'Resize within the current bounds. Arrow keys change 10 pixels (Shift: 1 pixel); Home/End select the bounds. Pointer capture supports mouse, pen and touch. disabled prevents resizing.' },
    { name: 'xp-splitter-resize', description: 'Bubbles on user/API size changes with detail { size }, in pixels. role="separator", aria-controls, aria-orientation and value attributes are maintained automatically.' },
  ]),
  entry('scroll-area', 'Scroll area', 'A native, focusable scrolling region with Luna-inspired scrollbars and a platform-native fallback.', `<div class="xp-scroll-area" role="region" tabindex="0" aria-label="System information">
  <p><strong>System information</strong></p>
  <p>Operating system: Windows XP visual theme</p>
  <p>Library: wxp</p>
  <p>Rendering: native HTML and CSS</p>
  <p>Runtime: browser-native JavaScript modules</p>
  <p>Style: default blue Luna</p>
  <p>Typography: your installed Tahoma, Arial or sans-serif font</p>
  <p>Selection: single-selection navigation controls</p>
  <p>Input: keyboard, mouse, pen and touch where supported</p>
  <p>Assets: no Microsoft icons, fonts or wallpaper bundled</p>
  <p>License: GPL-3.0-or-later</p>
  <p>End of information.</p>
</div>`, [
    { name: '.xp-scroll-area', description: 'Native overflow:auto region, no custom element or JavaScript needed. Set height/max-height to suit your layout. tabindex="0" provides keyboard scrolling; role="region" needs an accessible label.' },
    { name: 'Keyboard / events', description: 'Uses browser-native arrows, PageUp/PageDown, Home/End and scroll events. Scrollbar appearance depends on engine and OS; overlay-scrollbar platforms may hide the track until scrolling.' },
  ]),
];
