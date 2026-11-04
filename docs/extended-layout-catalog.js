// SPDX-License-Identifier: GPL-3.0-or-later
export default [
  {
    id: 'rebar', title: 'Rebar',
    description: 'A Luna toolbar-band container. Drag a dotted grip to rearrange bands, or focus its grip and use Left/Right, Home, or End. Native fields inside each band remain interactive.',
    markup: `<xp-rebar aria-label="Document toolbar bands">
  <div data-band id="rebar-format" aria-label="Formatting"><label>Font <select aria-label="Font family"><option>Tahoma</option><option>Arial</option><option>Georgia</option></select></label><label><input type="checkbox"> Bold</label></div>
  <div data-band id="rebar-search" aria-label="Search"><label>Find <input type="search" placeholder="Search text" size="12"></label></div>
  <div data-band id="rebar-view" aria-label="View"><label>Zoom <select aria-label="Zoom"><option>100%</option><option>125%</option><option>150%</option></select></label></div>
</xp-rebar>`,
    usage: 'Place direct children marked data-band inside xp-rebar. Give each band an id and aria-label. Grips are generated; toolbar fields are your native markup. Use moveBand(from, to) to reorder zero-based positions programmatically.',
    api: [
      { name: 'data-band / id / aria-label', description: 'Direct band-child contract: data-band opts in; id is returned in order events (generated if omitted); aria-label names its keyboard/pointer grip.' },
      { name: 'disabled', description: 'Boolean host attribute prevents band moves; it does not disable the native controls inside bands.' },
      { name: 'bands', description: 'Read-only getter returning current band elements in visual/DOM order.' },
      { name: 'moveBand(from, to)', description: 'Move a band by zero-based integer indices. Destination clamps to the available range; unchanged or invalid moves do not emit.' },
      { name: 'xp-rebar-change', description: 'Bubbling CustomEvent; detail: { from, to, order }, where order is the current array of band IDs. Pointer moves emit as each band position changes.' }
    ]
  },
  {
    id: 'pager', title: 'Pager',
    description: 'Direction buttons scroll a constrained viewport and disable at either end. Focus the viewport for arrow keys, Page Up/Down, Home, and End; wheel and touch scrolling remain native.',
    markup: `<xp-pager aria-label="Color choices" step="110" style="width: 290px">
  <div data-pager-viewport><div class="xp-pager-items">
    <label><input type="radio" name="pager-color" checked> Red</label>
    <label><input type="radio" name="pager-color"> Orange</label>
    <label><input type="radio" name="pager-color"> Yellow</label>
    <label><input type="radio" name="pager-color"> Green</label>
    <label><input type="radio" name="pager-color"> Blue</label>
    <label><input type="radio" name="pager-color"> Indigo</label>
    <label><input type="radio" name="pager-color"> Violet</label>
  </div></div>
</xp-pager>`,
    usage: 'Supply one direct data-pager-viewport child containing your overflowing content. The optional xp-pager-items class lays out a toolbar strip. Set an explicit width (horizontal) or height (vertical). Buttons are generated. Keyboard paging applies only while the viewport itself has focus, so nested fields keep their keys.',
    api: [
      { name: 'orientation="horizontal|vertical"', description: 'Initial layout and keyboard axis; defaults to horizontal. Horizontal scrolling uses left-to-right coordinates.' },
      { name: 'step', description: 'Positive pixel distance per button, arrow, or Page Up/Down action; defaults to 75% of viewport size.' },
      { name: 'disabled', description: 'Prevents programmatic and button/key paging. Native viewport scrolling remains available.' },
      { name: 'position / maximum', description: 'Read-only pixel offset and maximum scrollable offset.' },
      { name: 'scroll(direction) / setPosition(pixels)', description: 'Scroll by direction × step (use -1 or 1), or set an absolute position clamped to the viewport bounds.' },
      { name: 'update()', description: 'Refresh end-button states after changing content. ResizeObserver also tracks viewport and initial content-child resizing; observer is disconnected on removal.' },
      { name: 'xp-pager-scroll', description: 'Bubbling CustomEvent; detail: { position, maximum } in pixels, emitted on offset changes and initial setup.' }
    ]
  },
  {
    id: 'animation', title: 'Animation',
    description: 'An actual asset-free file-transfer animation with Play, Pause, and Stop controls. Supply your own image frames for a frame sequence instead. Reduced-motion preference prevents playback and pauses a running control.',
    markup: `<xp-animation aria-label="File transfer animation"></xp-animation>`,
    usage: 'The default scene is original CSS artwork, not a Microsoft asset or an AVI substitute. For your own sequence, place img elements with data-frame directly inside xp-animation, in playback order, each with a source, dimensions, and suitable alt text. Images must be yours or licensed for redistribution. Controls are always generated; no application script is needed.',
    api: [
      { name: 'img[data-frame]', description: 'Initial direct image children form the frame list. Exactly one is visible; no frame children selects the built-in CSS animation.' },
      { name: 'interval', description: 'Frame duration in milliseconds, default 120, clamped to 16–60000. Applies to image frames only.' },
      { name: 'loop / autoplay / disabled', description: 'Boolean attributes: loop repeats image frames (the CSS scene always loops); autoplay requests playback on connection unless reduced motion is enabled; disabled prevents Play.' },
      { name: 'play() / pause() / stop()', description: 'Play starts/resumes, Pause holds the current frame/scene position, and Stop resets to frame zero/the initial scene. Image playback without loop pauses on its last frame.' },
      { name: 'state / index', description: 'Current state string (playing, paused, stopped) and zero-based image frame index. Read these values; use methods to change playback.' },
      { name: 'xp-animation-change', description: 'Bubbling CustomEvent; detail: { state, frame }. Emitted for playback-state changes, including reduced-motion pauses. Timers are cleared on disconnect; reconnect starts stopped unless autoplay is set.' }
    ]
  },
  {
    id: 'header', title: 'Header control',
    description: 'Resizable, reorderable table column headers. Drag a header to move its whole column or its right edge to resize. Click to sort this demo’s actual rows.',
    markup: `<xp-header sort-rows min-width="70" max-width="320" aria-label="Files">
  <table><thead><tr>
    <th data-column="name" style="width: 180px">Name</th>
    <th data-column="type" style="width: 130px">Type</th>
    <th data-column="size" style="width: 90px">Size</th>
  </tr></thead><tbody>
    <tr><td>Readme.txt</td><td>Text document</td><td data-sort-value="12">12 KB</td></tr>
    <tr><td>Archive.zip</td><td>ZIP archive</td><td data-sort-value="240">240 KB</td></tr>
    <tr><td>Notes.txt</td><td>Text document</td><td data-sort-value="3">3 KB</td></tr>
  </tbody></table>
</xp-header>`,
    usage: 'Wrap a native table with a single thead row in xp-header. Header cells should contain labels, not interactive controls; sort buttons and focusable resize separators are generated. Focus a header button and press Alt+Left/Right to reorder. Focus its separator and press Left/Right to resize by 10px (Shift for 1px), or Home/End for the minimum/maximum. Column moving and automatic sorting require an unspanned rectangular table.',
    api: [
      { name: 'min-width / max-width', description: 'Host pixel limits, defaults 48 and 600. Per-header data-min-width/data-max-width override them. Minimum cannot fall below 24; maximum cannot fall below minimum.' },
      { name: 'data-column', description: 'Stable key on each th, generated as column-N if absent. Events preserve this identity when columns move.' },
      { name: 'sort-rows / data-sort-value', description: 'Boolean host sort-rows opts into sorting each tbody using locale-aware numeric text comparison. A cell data-sort-value overrides its text. Without sort-rows only aria-sort and the sort event change; the application owns its data.' },
      { name: 'disabled', description: 'Boolean host attribute prevents sorting, resizing, and reordering.' },
      { name: 'resizeColumn(index, pixels)', description: 'Resize a zero-based column to a clamped pixel width and update separator ARIA values and table width.' },
      { name: 'moveColumn(from, to)', description: 'Reorder corresponding cells in every table row, preserving their contents. Destination is clamped. Spanning or nonrectangular tables are left intact.' },
      { name: 'sortColumn(index)', description: 'Toggle ascending/descending aria-sort for a zero-based column, optionally sort tbody rows, and emit the sort request.' },
      { name: 'xp-header-resize', description: 'Bubbling CustomEvent; detail: { index, column, width }, width in pixels. Pointer resizing emits continuously.' },
      { name: 'xp-header-reorder', description: 'Bubbling CustomEvent; detail: { from, to, order }, where order contains current data-column keys.' },
      { name: 'xp-header-sort', description: 'Bubbling CustomEvent; detail: { index, column, direction }, direction is ascending or descending.' }
    ]
  }
].map((entry) => ({
  ...entry,
  usage: entry.markup,
  api: [{ name: 'Usage guidance', description: entry.usage }, ...entry.api]
}));
