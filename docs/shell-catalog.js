// SPDX-License-Identifier: GPL-3.0-or-later
const windowExample = `<div class="xp">
  <xp-desktop aria-label="Window demonstration">
    <div class="xp-desktop-icons">
      <button type="button" class="xp-desktop-icon" data-window="shell-window-demo">
        <span class="xp-icon-document" aria-hidden="true"></span>
        Example window
      </button>
    </div>
    <xp-window id="shell-window-demo" title="My Documents">
      <p>Drag the blue title bar to move this window. Resize from its lower-right corner.</p>
      <p>Focus the title bar and use arrow keys to move, Control + arrows to resize, and Shift for larger steps.</p>
      <p>Minimize, maximize, restore, and close all work. Reopen from the desktop icon or Start menu.</p>
    </xp-window>
    <xp-taskbar user="Window demo"></xp-taskbar>
  </xp-desktop>
</div>`;
const dialogExample = `<div class="xp">
  <xp-dialog title="Confirm your choice" trigger="Show message box" buttons="OK,Cancel">
    <p>Continue with these settings?</p>
    <p>This native modal traps focus, closes with Escape, and returns focus to its opener.</p>
  </xp-dialog>
</div>`;
const wizardExample = `<div class="xp">
  <xp-wizard>
    <section data-step data-title="Welcome">
      <h3>Welcome to the setup wizard</h3>
      <p>This example changes only its own steps. It does not install software.</p>
    </section>
    <section data-step data-title="Your preferences">
      <p><label for="shell-wizard-name">Display name</label></p>
      <input id="shell-wizard-name" name="displayName" required value="Guest">
      <p>Required fields are checked before advancing.</p>
    </section>
    <section data-step data-title="Ready to finish">
      <h3>Everything is ready</h3>
      <p>Finish completes this demonstration. Cancel stops it. Either action offers a fresh start.</p>
    </section>
  </xp-wizard>
</div>`;
const desktopExample = `<div class="xp">
  <xp-desktop aria-label="Document desktop">
    <div class="xp-desktop-icons">
      <button type="button" class="xp-desktop-icon" data-window="shell-desktop-notes">
        <span class="xp-icon-document" aria-hidden="true"></span>
        Notes
      </button>
    </div>
    <xp-window id="shell-desktop-notes" title="Notes" hidden data-state="closed">
      <p>This window belongs to this desktop. Its position, size, and maximized bounds stay inside the surface.</p>
      <label for="shell-desktop-note">Your note</label>
      <textarea id="shell-desktop-note" rows="3">A small desktop, without pretending to be an operating system.</textarea>
    </xp-window>
    <xp-taskbar user="Guest"></xp-taskbar>
  </xp-desktop>
</div>`;
const taskbarExample = `<div class="xp">
  <xp-desktop aria-label="Taskbar demonstration">
    <xp-window id="shell-taskbar-first" title="First document" style="left: 12px; top: 16px; width: 280px; height: 180px">
      <p>Click my task button to minimize me, then again to restore me.</p>
      <p>Start lists every window, including closed ones.</p>
    </xp-window>
    <xp-window id="shell-taskbar-second" title="Second document" inactive hidden data-state="minimized" style="left: 50px; top: 54px; width: 280px; height: 180px">
      <p>Switching tasks raises the selected window and updates the active title bar.</p>
    </xp-window>
    <xp-taskbar user="Your applications"></xp-taskbar>
  </xp-desktop>
</div>`;
const balloonExample = `<div class="xp">
  <xp-balloon title="Your changes are ready">
    A dismissible notification with a polite live region. No files or system settings were changed.
  </xp-balloon>
</div>`;

export default [
  {
    id: 'window', title: 'Window',
    description: 'Blue Luna title chrome, real window states, bounded dragging, resizing, and taskbar integration. Original CSS glyphs; no Microsoft artwork.',
    markup: windowExample, usage: windowExample,
    api: [
      { name: '<xp-window title="…">', description: 'Wraps authored light-DOM content in a labeled window region. Place inside xp-desktop to constrain movement and maximize to that surface; otherwise maximizes to the viewport.' },
      { name: 'disabled / inactive', description: 'disabled prevents state changes and title controls. inactive applies the pale-blue unfocused appearance; desktop activation manages it automatically.' },
      { name: 'minimize(), maximize(), restore(), close(), activate()', description: 'Change actual visibility, geometry, or stacking. maximize() toggles maximize/restore. restore() also reopens closed windows. A minimized maximized window restores its maximized state.' },
      { name: 'state / data-state', description: 'Read state as normal, minimized, maximized, or closed. Initial hidden data-state="closed" or hidden data-state="minimized" creates a dormant desktop window. Use methods for subsequent transitions.' },
      { name: 'Keyboard / pointer', description: 'Drag the title bar; double-click it to maximize. Focus the title bar and use arrows to move, Control + arrows to resize, Shift for 10px steps. The bottom-right native resize handle supports pointer resizing.' },
      { name: 'xp-window-statechange / xp-window-activate', description: 'Bubbling events: statechange detail {state, window}; activate detail {window}. title and disabled changes also notify the connected taskbar.' },
      { name: 'xp-window-beforeclose / xp-window-close', description: 'Bubbling events with detail {window}. Prevent the cancelable beforeclose event to retain the window. Closing keeps content in the DOM so desktop icons and Start can reopen it.' },
      { name: 'xp-window-move / xp-window-resize', description: 'Bubbling move event after dragging or keyboard movement, detail {left, top}. Keyboard resizing emits detail {width, height}; observe ResizeObserver for all native resize-handle changes.' },
    ],
  },
  {
    id: 'dialog', title: 'Dialog & message box',
    description: 'A native modal dialog wearing Luna chrome, with actual response buttons, Escape handling, browser focus containment, and opener focus restoration.',
    markup: dialogExample, usage: dialogExample,
    api: [
      { name: '<xp-dialog title="…" trigger="…" buttons="OK,Cancel">', description: 'Child content becomes the message body. trigger labels the generated opener. buttons is a comma-separated list of response labels, configured before connection.' },
      { name: 'open / no-trigger / disabled', description: 'open opens a modal; removing it requests cancellation. no-trigger omits the built-in opener from the layout. disabled blocks opening, but never traps a user inside an already-open modal.' },
      { name: 'showModal() / close(value = "cancel")', description: 'Open programmatically or close with an application-defined string. Close chrome and Escape return "cancel"; message buttons return their exact visible labels.' },
      { name: 'xp-dialog-open / xp-dialog-close', description: 'Bubbling lifecycle events. close detail is {value}, the selected result. No inline scripts are required for the provided message-box example.' },
      { name: 'xp-dialog-beforeclose', description: 'Cancelable bubbling event with detail {value}; preventDefault() keeps the modal open. Avoid blocking all dismissal routes.' },
    ],
  },
  {
    id: 'wizard', title: 'Wizard',
    description: 'A step-by-step flow with Back, Next, Finish, and Cancel, native field validation, completion states, and a restart control.',
    markup: wizardExample, usage: wizardExample,
    api: [
      { name: '<xp-wizard> / [data-step][data-title]', description: 'Direct children with data-step define the ordered steps. data-title names each step. Authored controls and their values remain in light DOM while inactive steps are hidden.' },
      { name: 'next(), back(), goTo(index), cancel(), reset()', description: 'Navigate zero-based steps, stop the wizard, or reset navigation to the first step. next() validates current input/select/textarea fields. reset() preserves authored field values.' },
      { name: 'disabled / completed / cancelled', description: 'disabled blocks navigation. completed and cancelled expose terminal states set by Finish and Cancel; use reset() to restart.' },
      { name: 'xp-wizard-beforechange / xp-wizard-change', description: 'Cancelable beforechange detail {from, to}; successful change detail {step}. All events bubble. Cancel beforechange to perform application-specific validation.' },
      { name: 'xp-wizard-beforefinish / xp-wizard-finish', description: 'Beforefinish is cancelable. Both events bubble with detail {step}; finishing shows a completed state instead of silently leaving Next active.' },
      { name: 'xp-wizard-beforecancel / xp-wizard-cancel', description: 'Beforecancel is cancelable. Both events bubble with detail {step}; cancellation displays a stopped state and Start again.' },
    ],
  },
  {
    id: 'desktop', title: 'Desktop & icons',
    description: 'An isolated application surface with keyboard-operable document icons, bounded windows, and scoped task selection—not a simulated operating system.',
    markup: desktopExample, usage: desktopExample,
    api: [
      { name: '<xp-desktop aria-label="…">', description: 'Creates a positioned, isolated desktop region. Set its height with CSS. Windows maximize within the desktop, leaving room for its taskbar.' },
      { name: 'button.xp-desktop-icon[data-window="id"]', description: 'A native button opens the xp-window with the matching id inside this desktop. Enter and Space work without custom keyboard handlers. Add disabled to disable an icon.' },
      { name: '.xp-desktop-icons / .xp-icon-document', description: 'Layout class for icon buttons and an optional original CSS-drawn generic document glyph. You can supply your own properly licensed image with an appropriate alt attribute instead.' },
      { name: 'xp-desktop-activate', description: 'Bubbling event detail {id, icon}. id is the data-window value or null. Icons without a target can be handled by the consumer; no OS actions are invented.' },
    ],
  },
  {
    id: 'taskbar', title: 'Taskbar & Start menu',
    description: 'A connected blue taskbar and green Start button that switch, minimize, restore, and reopen real windows within their desktop.',
    markup: taskbarExample, usage: taskbarExample,
    api: [
      { name: '<xp-taskbar user="…">', description: 'Place directly inside xp-desktop. user supplies the Start menu heading. Task buttons represent non-closed windows; Start lists all windows, including closed ones.' },
      { name: 'Authored menu actions', description: 'Optional child buttons or anchors become Start menu items. Use real href targets or listen for xp-start-action to implement application actions. No unsupported operating-system commands are supplied.' },
      { name: 'toggleStart(open?, returnFocus = true)', description: 'Opens or closes Start. Arrow keys, Home, End, Escape, Tab, outside clicks, and focus leaving the taskbar are supported. Opening focuses the first enabled menu item.' },
      { name: 'xp-start-toggle', description: 'Bubbling event with detail {open} whenever Start changes state.' },
      { name: 'xp-start-action', description: 'Bubbling event for authored menu items with detail {action, item}. action reads the item’s data-action attribute, or null.' },
      { name: 'Connection lifecycle', description: 'Window additions/removals and window state/title changes update the taskbar. Reconnecting the elements restores listeners without duplicate handlers.' },
    ],
  },
  {
    id: 'balloon', title: 'Balloon notification',
    description: 'A pale-yellow XP-style notification with a CSS pointer, accessible dismiss control, and polite announcement semantics.',
    markup: balloonExample, usage: balloonExample,
    api: [
      { name: '<xp-balloon title="…">', description: 'Child content is the message; optional title adds a bold heading. Defaults to role="status" and aria-live="polite". Set role="alert" aria-live="assertive" only for genuinely urgent messages.' },
      { name: 'dismiss() / show() / disabled', description: 'dismiss() hides the notification without destroying content; show() reveals it again. disabled prevents dismissal. The notification never auto-dismisses before users can read it.' },
      { name: 'xp-balloon-beforedismiss / xp-balloon-dismiss', description: 'Bubbling events with empty detail. Prevent the cancelable beforedismiss event to retain the notification.' },
    ],
  },
];
