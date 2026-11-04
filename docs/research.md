# Windows XP Luna research and fidelity requirements

This document records source observations and the implementation contract, not a passed visual audit. The target selected by the user is **Windows XP default blue Luna**, a framework-independent reusable library, and **GPL-3.0-or-later** licensing. The [Win95-style portfolio](https://web.hamzamahjoubi.com) is presentation inspiration, not the target theme. Its teal/gray Win95 appearance must not replace XP's visual language.

## Evidence and source limits

1. **Authoritative Microsoft architecture:** [Themes and Visual Styles](https://learn.microsoft.com/en-us/previous-versions/bb773194(v=vs.85)) distinguishes desktop themes (wallpaper, cursors, fonts, sounds, icons) from visual styles, introduced in XP to specify control appearance through UxTheme. A browser CSS recreation does not invoke UxTheme or reproduce the Windows theme engine.
2. **Historical visual guidance, third-party mirror:** [Windows XP Visual Guidelines](https://ofifacil.com/ideas-ejemplos/manuales-identidad-imagen-corporativa-corporative-manuals/243-217-Microsoft-Windows-XP-corporate-identity-manual-identidad-corporativa-brand-guidelines.pdf), attributed within the document to Microsoft's design team, last updated August 1, 2001. Pages 6–14 describe default Blue versus Olive Green/Silver, soft curves, rich gradients, title/taskbar plastic appearance, hover illumination, and typography. The document warns that some information concerns software still in development; the mirror is not a release-specific native screenshot baseline or a license to redistribute Microsoft artwork.
3. **Authoritative state vocabulary:** [Microsoft Parts and States](https://learn.microsoft.com/en-us/windows/win32/controls/parts-and-states) identifies separate parts and normal/hot/pressed/disabled/defaulted/selected states. It is a living, cross-version reference containing post-XP parts (for example command links and Aero wizard parts); it must not be treated as an XP-only feature list.
4. **Authoritative native sizing model:** [MapDialogRect](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-mapdialogrect) converts dialog units using font-dependent base units. With dialog fonts, those units depend on character metrics, not a universal pixel constant.
5. **Browser interaction guidance:** [WAI-ARIA APG keyboard interface](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/) explains focus versus selection, composite-widget arrow navigation, roving tabindex, disabled-item conventions, and why ARIA does not supply behavior. This is a web accessibility reference, not evidence of XP pixels.
6. **Secondary implementation reference:** [XP.css](https://github.com/botoxparty/XP.css) is an MIT-licensed recreation extending 98.css, not original Microsoft source or an authoritative measurement. Inspected local reference files: `README.md`, `LICENSE`, `themes/XP/_variables.scss`, `_window.scss`, `_buttons.scss`, `_global.scss`, and `gui/_fonts.scss` in `/tmp/ref/xpcss`.
7. **Asset provenance warning:** [trapd00r/win95-winxp_icons](https://github.com/trapd00r/win95-winxp_icons) was inspected through `/tmp/ref/icons` root listing and README. Its README describes default icons shipped with Windows 95/98/2000/XP. The inspected root contained icons and screenshots but no license file. This is not blanket rights verification, and repository access does not establish permission to redistribute Microsoft originals.
8. **Authoritative Internet Explorer toolbar structure:** [Microsoft: How to Create an Internet Explorer-Style Toolbar](https://learn.microsoft.com/en-us/windows/win32/controls/cc-faq-ietoolbar) describes the menu, standard toolbar, address and links bands. It informs the documentation shell's band hierarchy, not an exact IE6/Luna pixel specification or a redistribution license.

## Observed values versus implementation choices

| Evidence | Observed value | Interpretation |
| --- | --- | --- |
| Historical guidance, Fonts (pages 11–13) | Tahoma system text at 8, 9 or 11 pt; Trebuchet MS Bold 10 pt for window titles | Historical typography guidance; not proof of identical rasterization on modern browsers |
| Historical guidance, Colors (pages 14–15) | Example colors include `#7f9db9` and `#316ac5` | Palette examples, not a complete per-part/state specification; the document itself recommends inspecting the actual UI |
| XP.css `_variables.scss` | Surface `#ece9d8`; input border `#789dbc`; dialog blue `#2267cb` | Values observed in this secondary stylesheet, not native measurements |
| XP.css `_window.scss` | 8px upper frame radius; 28px title-bar height declaration; 13px Trebuchet MS; 21px minimum caption buttons | CSS declarations in that implementation; actual box dimensions also depend on its other styles |
| XP.css `_buttons.scss` | 11px button text; `#003c74` border; 3px radius; warm hover highlights and blue focus highlights | Useful reconstruction reference, not a reason to conflate native default and keyboard-focus states |
| XP.css `_global.scss` | 17px WebKit scrollbar width | Browser-specific implementation observation, not a universal cross-browser/native guarantee |
| XP.css `gui/_fonts.scss` | Bundled Pixelated MS Sans Serif and DOS font faces | These assets are not adopted: Win95/DOS fonts are not the XP target and original font rights are not established here |

**Implementation decisions / [INFERENCE]:** the shared CSS tokens use `--xp-face: #ece9d8`, `--xp-text: #000`, `--xp-blue: #0054e3`, `--xp-selection: #316ac5`, `--xp-border: #7f9db9`, and `--xp-font: Tahoma, Arial, sans-serif`. They are practical reusable theme choices, not an extraction of Luna's full native resource tables. Use locally installed Tahoma for controls and Trebuchet MS for captions, with fallback fonts; do not download or bundle Microsoft font files. At CSS's nominal 96px/in conversion, 8pt is approximately 10.67px and 10pt approximately 13.33px, but matching those numbers alone does not match glyph metrics or XP font smoothing.

### Spacing and scaling

Native dialog units convert horizontal coordinates by `baseunitX / 4` and vertical coordinates by `baseunitY / 8` (MapDialogRect). Therefore “one DLU equals one CSS pixel” is incorrect. Compact CSS gaps, one-pixel borders, and baseline alignment are reconstruction choices. Evaluate control height, text baseline, label spacing, button padding, group insets, menu gutters, and title-bar geometry together. Allow longer labels, font fallback, browser zoom, and content resizing without clipping; a fixed screenshot canvas must not dictate unusable responsive behavior.

### Frames and visual state requirements

Active Luna frames require saturated blue gradients, rounded upper corners, white caption text, and individually operable caption buttons, with the red close control distinguished from minimize/maximize/restore. Inactive frames need their own subdued treatment; “inactive window” is not the same as disabled contents. Maximized/restored geometry and caption-button identity must follow the actual component state.

For applicable parts, distinguish normal, hover/hot, pressed, keyboard focus, default action, disabled, checked/mixed, selected, expanded, and read-only states. Default action is not merely focus; selection persists when focus moves elsewhere. Disabled appearance must suppress activation, not just change color. Inputs need selection/caret behavior and disabled/read-only distinctions. Native platform state vocabularies inform this matrix, but exact colors/geometry still require native comparison.

## Reusable control-family contract

This is the intended public family scope, not evidence that every state has passed verification. Each component's showcase entry specifies its concrete markup and API.

| Family | Included requirements |
| --- | --- |
| Basic actions and text | Buttons: normal, default, disabled and pressed; labels and links |
| Form editing | Text/password input, textarea, select/combobox, spinbox, date picker/calendar |
| Choices and grouping | Checkboxes including indeterminate, radio groups, group boxes |
| Value and feedback | Slider, segmented and indeterminate progress, tooltip, status bar |
| Navigation and commands | Tabs, menubar, dropdown/context menus with nested submenu, toolbar toggles and separators |
| Data and layout | Tree view, icon/details list view, sortable table, draggable/keyboard splitter, scroll area |
| Windows and dialogs | Draggable window with minimize/maximize/restore/close and inactive state; modal/message box; wizard |
| Shell-style surfaces | Desktop icons, taskbar with window restore, Start menu, dismissible notification balloon |

Common controls and shell surfaces are related but not interchangeable. Buttons, edits, trees, tabs, and lists are reusable application controls; Start, taskbar, desktop, and notification surfaces are shell compositions with additional state/relationships. The library supplies browser-local interactions, not a real process manager, filesystem, system tray, or Windows session. This scope does not promise every arbitrary application-specific/owner-drawn control or every historical Win32 control variant. Office, browser chrome, and third-party skinned applications are not automatically Luna references.

### Completeness against native control families

Microsoft's [Control Library](https://learn.microsoft.com/en-us/windows/win32/controls/individual-control-info) is a broader inventory than the initial family list above. Its [Windows Controls overview](https://learn.microsoft.com/en-us/windows/win32/controls/window-controls) identifies User32 and Comctl32 as providers; [About Common Controls](https://learn.microsoft.com/en-us/windows/win32/controls/common-controls-intro) specifically identifies Comctl32 common controls. Do not label the initial list “all XP controls” without covering the following distinctions:

These supplementary families are part of the implementation scope, not permanently excluded controls. The two tables together define the family coverage requirements; neither substitutes for behavioral verification.

| Additional native family | Required browser-equivalent distinction |
| --- | --- |
| Hot key | Capture a key combination in a focused control; this does not register a system-global hotkey |
| IP address | Segmented IPv4 entry with octet bounds and keyboard traversal |
| ComboBoxEx | Image-bearing choices, beyond a plain select |
| List box | Persistent single/multiple selection list, distinct from a list view or dropdown |
| Date and time picker | Time editing as well as date/calendar selection |
| Header | Column sizing/interaction, not merely a sortable table heading |
| Rebar | Movable/sizable toolbar bands, distinct from a static toolbar |
| Pager | Direction-button viewport for overflowed child content, not just a scroll area |
| Animation | Controlled browser-local playback equivalent; no copied Windows AVI assets or promise of Win32 AVI-codec compatibility |
| Rich edit | Character/paragraph formatting, not merely textarea styling; Win32 COM embedding is not a browser primitive |
| Property sheet | Coordinated property pages with apply/cancel semantics, not merely decorative tabs |
| Static / SysLink | Semantic text/graphics and inline actionable links can cover these without unnecessary custom elements |
| Image list | Shared image collection infrastructure rather than an independently focusable control; image rights still require verification |

Trackbar maps to slider and up-down maps to spinbox. Scrollbar and flat-scrollbar APIs are distinct historical entries; native browser scrolling is an equivalence, not a claim to implement every Win32 scrollbar message. The modern inventory also includes post-XP Task Dialog; it must not be imported wholesale into the XP baseline. This comparison identifies requirements for a broad completion claim, not verified implementation status. Use the live component catalog to establish which equivalents are actually supplied, and verify behavior rather than counting names.

## Browser semantics and keyboard equivalences

Prefer real `button`, `input`, `select`, `textarea`, `fieldset`/`legend`, `label`, `progress`, and table markup. Native controls retain form submission/reset, names, value handling, and platform keyboard behavior. Use custom elements only for behavior that needs coordination; registration is idempotent, light-DOM based, and framework independent. Reconnection must not duplicate listeners or leak document handlers. Custom events bubble and document their `detail` payloads.

- **Tab / Shift+Tab:** move between controls. Composite widgets manage a sensible entry point and arrow navigation rather than placing every descendant in the page tab order.
- **Buttons/choices:** preserve native Enter/Space activation and radio-group arrow behavior. Mixed checkboxes expose the actual indeterminate state, not only a painted dash.
- **Tabs:** expose tablist/tab/tabpanel relationships, selected state, controlled panel visibility, arrow/Home/End movement, and a visible focus indicator.
- **Menus:** distinguish a navigation link list from a command menu. Command menus need keyboard opening, arrow movement, nested-submenu traversal, Escape dismissal, disabled-item handling, and focus return. Roles alone do not implement these.
- **Trees/lists/tables:** distinguish focus from selection; expose expanded nodes and selection where supported. Sort buttons must be keyboard reachable and table headers expose sort direction. A static table need not become an ARIA grid.
- **Dialogs:** supply an accessible title, intentional initial focus, modal focus containment, appropriate Escape handling, and focus restoration. Do not declare nonmodal windows `aria-modal`.
- **Ranges/splitters/calendar:** provide arrow-key operation and meaningful values/bounds; pointer dragging must not be the only interaction. Calendar dates need meaningful accessible labels.
- **Tooltip/balloon/status:** tooltips are available from keyboard focus and pointer hover, are associated with their trigger, and can be dismissed appropriately. Balloons with actions are not tooltips. Announce dynamic status only when useful, without repeatedly interrupting users.
- **Disabled states:** native `disabled` supplies native behavior; `aria-disabled` merely announces state and requires code to prevent activation. Follow each composite's documented focus policy consistently.

Do not capture browser/OS shortcuts globally to simulate XP. Forced colors, visible focus, zoom, reduced motion, and screen-reader semantics take precedence over decorative fidelity when they conflict. Native select/date popup UI, scrollbar styling, and text rendering vary by browser and operating system; replacing their paint is not sufficient reason to discard their accessibility.

## Documentation presentation

The showcase is styled as a documentation page viewed inside an Internet Explorer 6-inspired Windows XP window. The shell uses a blue Luna caption, warm `#ece9d8` toolbar surfaces, compact buttons, an address field, a Favorites pane, and a bottom status bar. The content uses Tahoma/Arial, navy section bars, ordinary underlined links, a grouped component index, and pale blue/yellow information panels rather than a modern marketing hero or decorative card grid.

These are authored reconstruction choices, not measurements from a verified native screenshot. Browser artwork and yellow folder shapes are CSS or original drawings; Microsoft icons, fonts, and theme bitmaps are not imported. The shell runs in modern browsers and does not emulate Internet Explorer's rendering engine or imply IE6 compatibility.

The page and Favorites pane scroll independently within the frame. Desktop Favorites can be hidden; narrow viewports use the existing keyboard-dismissable, focus-contained drawer. The home page keeps a working native form example, links every catalog entry, and identifies the local-package installation requirement and GPL license. Component implementations remain separate from this documentation presentation.

## Native screenshot verification limits

No native Windows XP screenshots or automated native-versus-browser pixel comparisons were available for this research. No claim of pixel identity, browser-matrix completion, or assistive-technology verification is made. Text extraction of historical guidance and inspection of XP.css cannot establish a pixel-perfect result.

A defensible visual comparison must record XP edition/service pack, default blue theme, font configuration and smoothing, DPI, application/control version, window activation state, control state, and screenshot scale. Capture equivalent native and browser examples with matching text and dimensions. Compare all relevant states—not just the default landing page—and separate geometry/color differences from font rasterization. Repeat browser checks across supported engines and zoom/DPR settings; test keyboard/pointer operation and focus return independently of screenshots. Publish actual comparison evidence before calling any component pixel-identical.

## Redistribution boundaries

New implementation code uses GPL-3.0-or-later; XP.css adaptations preserve its MIT copyright and permission notice in `THIRD_PARTY_NOTICES`. No original Windows icon, font, wallpaper, theme bitmap, or extracted `.msstyles` asset is included. CSS geometry and original drawings avoid treating a public reference repository as an asset license. The historical Microsoft documents are linked as research sources, not bundled as freely licensed artwork. Shipping JavaScript to browser clients entails GPL distribution considerations; see the README and license text.
