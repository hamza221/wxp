// SPDX-License-Identifier: GPL-3.0-or-later
const entry = (id, title, description, markup, api) => ({ id, title, description, markup, usage: markup, api });
const nativeEvents = { name: 'input / change', description: 'Standard bubbling native events. Read event.target.value (or checked); name, form, required, disabled, and form reset retain browser semantics.' };

export default [
  entry('button', 'Button', 'The rounded Luna push button: blue default rim, gold hover rim, dotted keyboard focus, and a recessed pressed state.', `<div class="xp xp-stack">
  <div class="xp-row">
    <button class="xp-button" type="button">Normal</button>
    <button class="xp-button xp-default" type="button">Default</button>
    <button class="xp-button" type="button" disabled>Disabled</button>
  </div>
  <xp-toggle-button>
    <button class="xp-button" type="button" aria-pressed="true">Pressed toggle</button>
  </xp-toggle-button>
</div>`, [
    { name: '.xp-button / .xp-default', description: 'Explicit styling classes; no global button override. xp-default changes appearance only: use type="submit" for a form’s actual default action.' },
    { name: '<xp-toggle-button>', description: 'Wrap one native button with type="button". Clicking or pressing Space/Enter toggles aria-pressed, including on reconnect. Native disabled prevents toggling.' },
    { name: 'xp-change', description: 'The toggle emits a bubbling CustomEvent with detail: { pressed: boolean }.' },
  ]),
  entry('text-input', 'Text input', 'A compact white edit control with the blue-gray XP border. Native editing, labels, autocomplete, validation, and form submission remain intact.', `<div class="xp xp-stack">
  <div class="xp-field"><label for="native-text-name">User name:</label><input class="xp-input" id="native-text-name" name="username" type="text" value="Administrator" autocomplete="username"></div>
  <div class="xp-field"><label for="native-text-disabled">Unavailable:</label><input class="xp-input" id="native-text-disabled" type="text" value="Not available" disabled></div>
</div>`, [
    { name: '.xp-input', description: 'Apply to a native input. The single-line edit control is 21px high. The same class supports email, URL, search, and other native text input types.' }, nativeEvents,
  ]),
  entry('password-input', 'Password input', 'Native password masking and password-manager support, without a custom text-field replacement.', `<div class="xp xp-field">
  <label for="native-password">Password:</label>
  <input class="xp-input" id="native-password" name="password" type="password" autocomplete="current-password" value="luna-demo">
</div>`, [
    { name: 'type="password"', description: 'A real password input. Use autocomplete="current-password" or "new-password" according to the form.' }, nativeEvents,
  ]),
  entry('textarea', 'Textarea', 'A multiline edit area with native selection, scrolling, resizing, and keyboard editing.', `<div class="xp xp-field">
  <label for="native-notes">Notes:</label>
  <textarea class="xp-input" id="native-notes" name="notes" rows="4" cols="36">Welcome to Windows XP.
You can edit this text.</textarea>
</div>`, [
    { name: 'rows / cols / readonly', description: 'Use standard textarea attributes for dimensions and read-only state. Resizing is enabled; constrain it with your own layout CSS when necessary.' }, nativeEvents,
  ]),
  entry('checkbox', 'Checkbox', 'Native square checkboxes with green Luna checkmarks, including a declarative mixed state.', `<div class="xp xp-stack">
  <label class="xp-check"><input type="checkbox" name="desktop-icons" checked> Show desktop icons</label>
  <xp-checkbox indeterminate><label class="xp-check"><input type="checkbox" name="selected-files"> Some files selected</label></xp-checkbox>
  <label class="xp-check"><input type="checkbox" checked disabled> Protected setting</label>
</div>`, [
    { name: '.xp-check', description: 'Apply to a label containing a native checkbox. The input remains focusable and supports Space, checked, disabled, name, value, and standard change events.' },
    { name: '<xp-checkbox indeterminate>', description: 'Optional wrapper maps the indeterminate boolean attribute/property to the native input.indeterminate property. Clicking clears mixed state using native behavior. For plain checkboxes, set input.indeterminate directly.' },
    { name: 'xp-change', description: 'The optional wrapper emits detail: { checked, indeterminate, value }. Native change also bubbles unchanged.' },
  ]),
  entry('radio', 'Radio button', 'Round Luna selection controls with native radio-group arrow-key navigation.', `<fieldset class="xp xp-group">
  <legend>Color quality</legend>
  <div class="xp-stack">
    <label class="xp-check"><input type="radio" name="native-color-quality" value="32" checked> Highest (32 bit)</label>
    <label class="xp-check"><input type="radio" name="native-color-quality" value="16"> Medium (16 bit)</label>
    <label class="xp-check"><input type="radio" name="native-color-quality" value="8" disabled> Low (8 bit)</label>
  </div>
</fieldset>`, [
    { name: 'name / value / checked', description: 'Give related radios the same name and a distinct value. Group with fieldset and legend. Tab enters the group; arrow keys change the selected native radio.' }, nativeEvents,
  ]),
  entry('group-box', 'Group box', 'A lightly rounded etched group border, with the blue legend used throughout XP property dialogs.', `<fieldset class="xp xp-group">
  <legend>Startup options</legend>
  <div class="xp-stack">
    <label class="xp-check"><input type="checkbox" name="native-launch" checked> Start when Windows starts</label>
    <label class="xp-check"><input type="checkbox" name="native-minimize"> Start minimized</label>
  </div>
</fieldset>`, [
    { name: 'fieldset.xp-group / legend', description: 'Native form grouping, not a decorative div. The legend supplies the accessible group name. Add disabled to the fieldset to disable its controls as a group.' },
  ]),
  entry('label-link', 'Label and link', 'Plain Tahoma labels and traditional blue underlined hyperlinks, retaining the browser’s visited and keyboard-focus states.', `<div class="xp xp-stack">
  <div class="xp-field"><label for="native-labeled-control">Display name:</label><input class="xp-input" id="native-labeled-control" type="text" value="My Computer"></div>
  <a class="xp-link" href="https://www.gnu.org/licenses/gpl-3.0.html">Read the GNU General Public License</a>
</div>`, [
    { name: 'label[for]', description: 'Associate a label with a unique input id, or wrap the input in its label. Clicking the label focuses or activates the control.' },
    { name: 'a.xp-link[href]', description: 'Use a real destination. Links keep native keyboard activation, visited styling, context menus, and opening in another tab.' },
  ]),
  entry('select', 'Native select', 'A styled native select for platform-integrated menus. Its opened menu is rendered by the operating system, not XP; choose Combobox for the custom Luna popup.', `<div class="xp xp-field">
  <label for="native-select-theme">Theme:</label>
  <select class="xp-select" id="native-select-theme" name="theme">
    <option>Windows XP</option><option>Windows Classic</option><option disabled>Unavailable theme</option>
  </select>
</div>`, [
    { name: 'select.xp-select', description: 'Native options, optgroups, keyboard navigation, and mobile picker integration. The closed control uses XP styling; the browser owns the popup.' }, nativeEvents,
  ]),
  entry('combobox', 'Combobox', 'A select-only combobox with a blue Luna arrow and an XP-styled option list, while the original select remains the form control.', `<div class="xp xp-field">
  <label for="native-combo-font">Font size:</label>
  <xp-combobox>
    <select id="native-combo-font" name="font-size">
      <option value="normal">Normal size</option><option value="large">Large fonts</option><option value="extra">Extra large fonts</option><option value="unavailable" disabled>Unavailable</option>
    </select>
  </xp-combobox>
</div>`, [
    { name: '<xp-combobox><select>…</select></xp-combobox>', description: 'Wrap a single-selection native select. Put name, disabled, required, and options on the select, with a real label. Disabled options and disabled optgroups are respected. Form submission/reset use the original select and authored selected defaults. After an uncanceled reset, the popup closes and the displayed label synchronizes on the next task; canceled resets leave the selection unchanged.' },
    { name: 'Keyboard', description: 'Space/Enter opens or commits. Up/Down moves through enabled options; Home/End reaches the edges; typing searches by prefix. Escape cancels; Tab commits and continues normal focus order. Outside click closes without committing.' },
    { name: 'value', description: 'Read/write the wrapper.value property to synchronize the native select and displayed label. Programmatic changes do not emit user events. When changing select.value directly, dispatch change to refresh the display.' },
    { name: 'xp-change', description: 'Selection emits native input/change plus bubbling CustomEvent detail: { value, selectedIndex }.' },
  ]),
  entry('spinbox', 'Spinbox', 'A native numeric edit field with compact blue increment/decrement arrows.', `<div class="xp xp-field">
  <label for="native-spin-copies">Number of copies:</label>
  <xp-spinbox><input id="native-spin-copies" name="copies" type="number" value="1" min="1" max="99" step="1"></xp-spinbox>
</div>`, [
    { name: '<xp-spinbox><input type="number"></xp-spinbox>', description: 'Retains native numeric input semantics and keyboard Up/Down. Arrow buttons use native stepUp/stepDown, respecting min, max, and step. step="any" uses increments of one. disabled and readonly disable the arrows.' },
    { name: 'value', description: 'Wrapper.value reads/writes the native input string. Use the native input.valueAsNumber for a number; an empty input returns NaN.' },
    { name: 'xp-change', description: 'Commits emit detail: { value, valueAsNumber }, in addition to native input/change events.' },
  ]),
  entry('date-picker', 'Date picker', 'An actual Luna calendar popup, not the browser’s native date menu. Type an ISO date or choose a day with the mouse or keyboard.', `<div class="xp xp-field">
  <label for="native-calendar-date">Appointment date:</label>
  <xp-date-picker>
    <input id="native-calendar-date" name="appointment" type="text" value="2001-10-25" min="2000-01-01" max="2099-12-31" required aria-describedby="native-calendar-format">
  </xp-date-picker>
  <span id="native-calendar-format">Format: YYYY-MM-DD</span>
</div>`, [
    { name: '<xp-date-picker><input type="text"></xp-date-picker>', description: 'Keep a labeled native input with name, value, required, disabled, or readonly. Dates are submitted as YYYY-MM-DD, with supported years 0100–9999. Invalid dates and values outside optional ISO min/max attributes set native custom validity. After an uncanceled form reset restores the input default value, the calendar closes and validity refreshes on the next task.' },
    { name: 'Calendar keyboard', description: 'Alt+Down from the input opens the popup. Arrow keys move by day/week; Home/End moves within the week; PageUp/PageDown changes month; Shift+PageUp/PageDown changes year. Enter/Space selects. Escape closes and returns focus. Tab uses normal focus order and closes when leaving the control.' },
    { name: 'value / open() / close()', description: 'Read/write wrapper.value without firing a user event. open() focuses the selected day; close() dismisses the calendar. Month arrows and Today are real buttons. Unavailable dates cannot be selected.' },
    { name: 'xp-change', description: 'Selection or committed typing emits bubbling detail: { value, valid }, plus native input/change events. Check the native input’s validity before using typed text.' },
  ]),
  entry('slider', 'Slider', 'A narrow recessed track and blue-tipped Luna thumb on a native range input.', `<div class="xp xp-field">
  <label for="native-slider-volume">Volume:</label>
  <input class="xp-slider" id="native-slider-volume" name="volume" type="range" min="0" max="100" step="5" value="65">
  <label for="native-slider-disabled">Unavailable level:</label>
  <input class="xp-slider" id="native-slider-disabled" type="range" value="30" disabled>
</div>`, [
    { name: 'input.xp-slider[type="range"]', description: 'Native min, max, step, value, disabled, pointer dragging, and keyboard arrows/Home/End. Give the range an associated label.' }, nativeEvents,
  ]),
  entry('progress', 'Progress bar', 'XP’s segmented green progress track, with a moving three-block indicator when the amount of work is unknown.', `<div class="xp xp-stack">
  <label class="xp-field">Copying files (60%)<progress class="xp-progress" value="60" max="100">60%</progress></label>
  <label class="xp-field">Searching for files…<progress class="xp-progress">Searching</progress></label>
</div>`, [
    { name: 'progress.xp-progress', description: 'A native progress element. Set value and max for determinate progress; omit value entirely for indeterminate progress. Update progress.value from application work. The accessible value is native, not inferred from CSS.' },
    { name: 'Reduced motion', description: 'prefers-reduced-motion freezes the indeterminate blocks. Progress remains indeterminate semantically; it never pretends an actual task is running.' },
  ]),
  entry('tooltip', 'Tooltip', 'The pale yellow XP tooltip appears on pointer hover or keyboard focus and dismisses with Escape.', `<div class="xp">
  <xp-tooltip>
    <button class="xp-button" type="button">Details</button>
    <span role="tooltip">Displays additional information about the selected item.</span>
  </xp-tooltip>
</div>`, [
    { name: '<xp-tooltip>', description: 'Wrap one focusable trigger and one element with role="tooltip". The component adds an id and aria-describedby without removing an existing description. Keep tooltip content non-interactive; use a dialog for actions.' },
    { name: 'Interaction', description: 'Pointer entry and focus show the tooltip; leaving both hides it. Escape dismisses it until the trigger is hovered or focused again. Event listeners are cleaned up when disconnected.' },
  ]),
  entry('status-bar', 'Status bar', 'Recessed information panels along the bottom of an XP window.', `<div class="xp xp-status-bar" role="status" aria-live="polite">
  <p class="xp-status-field">Ready</p>
  <p class="xp-status-field">3 objects</p>
  <p class="xp-status-field">1.44 MB</p>
</div>`, [
    { name: '.xp-status-bar / .xp-status-field', description: 'A flex row of inset panels. Each field shares the available width; apply layout-specific flex sizing as needed. No custom element or JavaScript is required.' },
    { name: 'role="status"', description: 'Use a polite live region for meaningful asynchronous updates. Replace field text with your application state; avoid announcing high-frequency progress updates.' },
  ]),
];
