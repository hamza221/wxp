// SPDX-License-Identifier: GPL-3.0-or-later
import '../src/index.js';
import '../src/styles.css';
import nativeCatalog from './native-catalog.js';
import navigationCatalog from './navigation-catalog.js';
import shellCatalog from './shell-catalog.js';
import extendedLayoutCatalog from './extended-layout-catalog.js';
import extendedFormsCatalog from './extended-forms-catalog.js';
import copyingText from '../COPYING?raw';
import licenseText from '../LICENSE?raw';

const groups = [
  { title: 'Forms & controls', catalog: [...nativeCatalog, ...extendedFormsCatalog], symbol: '☑', description: 'Native inputs, specialized editors, selectors, and property sheets.' },
  { title: 'Navigation & layout', catalog: [...navigationCatalog, ...extendedLayoutCatalog], symbol: '▤', description: 'Navigate, arrange toolbars, organize data, and control animated feedback.' },
  { title: 'Windows & shell', catalog: shellCatalog, symbol: '▣', description: 'Window chrome, dialogs, and the familiar desktop interface.' },
];
const catalog = groups.flatMap((group) => group.catalog);
const page = document.querySelector('#page');
const main = document.querySelector('#main-content');
const sidebar = document.querySelector('#sidebar');
const componentNav = document.querySelector('#component-nav');
const search = document.querySelector('#component-search');
const searchStatus = document.querySelector('.search-status');
const drawerToggle = document.querySelector('.sidebar-toggle');
const backdrop = document.querySelector('.drawer-backdrop');
const narrowViewport = matchMedia('(max-width: 760px)');
const licenseUrl = URL.createObjectURL(new Blob([licenseText], { type: 'text/plain;charset=utf-8' }));
const copyingUrl = URL.createObjectURL(new Blob([copyingText], { type: 'text/plain;charset=utf-8' }));
let currentRoute = 'home';
let drawerOpen = false;

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function link(label, href, className) {
  const element = node('a', className, label);
  element.href = href;
  return element;
}

function setDrawer(open, restoreFocus = false) {
  drawerOpen = open && narrowViewport.matches;
  document.body.classList.toggle('drawer-open', drawerOpen);
  drawerToggle.setAttribute('aria-expanded', String(narrowViewport.matches ? drawerOpen : !document.body.classList.contains('favorites-hidden')));
  backdrop.hidden = !drawerOpen;
  if (narrowViewport.matches) main.inert = drawerOpen;
  else main.inert = false;
  if (drawerOpen) search.focus();
  else if (restoreFocus) drawerToggle.focus();
}

drawerToggle.addEventListener('click', () => {
  if (narrowViewport.matches) setDrawer(!drawerOpen, drawerOpen);
  else {
    const hidden = document.body.classList.toggle('favorites-hidden');
    drawerToggle.setAttribute('aria-expanded', String(!hidden));
  }
});
document.querySelector('.favorites-close').addEventListener('click', () => {
  if (narrowViewport.matches) setDrawer(false, true);
  else {
    document.body.classList.add('favorites-hidden');
    drawerToggle.setAttribute('aria-expanded', 'false');
    drawerToggle.focus();
  }
});
backdrop.addEventListener('click', () => setDrawer(false, true));
narrowViewport.addEventListener('change', () => setDrawer(false));
sidebar.addEventListener('click', (event) => {
  const target = event.target.closest('a[href^="#"]');
  if (!target) return;
  setDrawer(false);
  if (target.hash === location.hash || (target.hash === '#home' && !location.hash)) main.focus();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && drawerOpen) {
    event.preventDefault();
    setDrawer(false, true);
    return;
  }
  if (event.key === 'Tab' && drawerOpen) {
    const items = [drawerToggle, ...sidebar.querySelectorAll('a[href], input, button')].filter((item) => !item.disabled && item.getClientRects().length);
    const first = items[0];
    const last = items.at(-1);
    if (event.shiftKey && (document.activeElement === first || !items.includes(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !items.includes(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  }
  if (event.key === '/' && !event.altKey && !event.ctrlKey && !event.metaKey && !event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) {
    event.preventDefault();
    if (narrowViewport.matches) setDrawer(true);
    else {
      document.body.classList.remove('favorites-hidden');
      drawerToggle.setAttribute('aria-expanded', 'true');
    }
    search.focus();
  }
});

function renderNavigation() {
  const query = search.value.trim().toLocaleLowerCase();
  componentNav.replaceChildren();
  let matches = 0;
  groups.forEach((group) => {
    const entries = group.catalog.filter((entry) => `${entry.title} ${entry.description} ${entry.id}`.toLocaleLowerCase().includes(query));
    if (!entries.length) return;
    matches += entries.length;
    const section = node('div', 'nav-group');
    const heading = node('h2', 'nav-group-heading', group.title);
    heading.append(node('span', '', String(entries.length)));
    section.append(heading);
    entries.forEach((entry) => {
      const item = link(entry.title, `#${entry.id}`);
      if (currentRoute === entry.id) item.setAttribute('aria-current', 'page');
      section.append(item);
    });
    componentNav.append(section);
  });
  searchStatus.textContent = query ? (matches ? `${matches} component${matches === 1 ? '' : 's'} found.` : 'No matching components. Try “button”, “tab”, or clear your search.') : '';
}
search.addEventListener('input', renderNavigation);

function heading(title, description, category = 'Documentation') {
  const header = node('header', 'page-heading');
  header.append(node('p', 'eyebrow', category), node('h1', '', title), node('p', '', description));
  page.append(header);
}

function section(title, html) {
  const element = node('section', 'doc-section');
  element.append(node('h2', '', title));
  if (html) {
    const body = node('div');
    body.innerHTML = html;
    element.append(body);
  }
  page.append(element);
  return element;
}

function selectCode(code) {
  code.focus();
  const range = document.createRange();
  range.selectNodeContents(code);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

function copyButton(text, code, status, reveal = () => {}) {
  const button = node('button', 'copy-button', 'Copy HTML');
  button.type = 'button';
  button.addEventListener('click', async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(text);
      status.textContent = 'Copied to clipboard.';
    } catch {
      if (!code.isConnected) return;
      reveal();
      selectCode(code);
      status.textContent = 'Clipboard unavailable. Code is selected; press Ctrl+C or ⌘C to copy.';
    }
  });
  return button;
}

function codeBlock(parent, text, label = 'HTML', buttonLabel = 'Copy HTML') {
  const block = node('div', 'code-block');
  const toolbar = node('div', 'code-block-header');
  const pre = node('pre', 'source-code');
  pre.tabIndex = 0;
  pre.setAttribute('aria-label', `${label} source`);
  pre.append(node('code', '', text));
  const status = node('p', 'copy-status');
  status.setAttribute('role', 'status');
  const button = copyButton(text, pre, status);
  button.textContent = buttonLabel;
  toolbar.append(node('span', '', label), button);
  block.append(toolbar, pre);
  parent.append(block, status);
}

function renderHome() {
  page.innerHTML = `<header class="page-heading"><p class="eyebrow">wxp documentation / Home</p><h1>wxp: Windows XP components for the web</h1><p>Native HTML controls, light-DOM custom elements and CSS inspired by the default blue Luna theme. Browse working examples and copy the markup into your own application.</p></header>
  <nav class="home-links" aria-label="Getting started"><strong>Start here:</strong> <a href="#installation">Installation guide</a> | <a id="browse-components">Component reference</a> | <a href="#research">Design notes</a> | <a href="#licensing">License</a></nav>
  <div class="notice-box warning"><p><strong>Package information:</strong> <code>@hamza221/wxp</code> is configured for npm but not yet published; <a href="#installation">install from a local archive</a> for now. The unscoped <code>wxp</code> package is unrelated. This project is free software under <a href="#licensing">GPL-3.0-or-later</a>.</p></div>
  <section class="home-example"><h2>Try it: appearance settings</h2><p>Edit the display name, then choose Apply. Reset restores the form defaults.</p>
  <section class="hero-stage" aria-label="Interactive Luna appearance example">
    <div class="demo-window xp">
      <div class="demo-titlebar"><span aria-hidden="true"></span><span>Display Properties</span></div>
      <div class="demo-content">
        <div class="demo-side"><strong>Display settings</strong><span>Appearance</span><span>Windows and buttons</span><span>Default blue Luna theme</span></div>
        <form class="demo-form" id="home-appearance-form">
          <h2>Appearance settings</h2><p>A live example using native form controls.</p>
          <label for="home-display-name">Display name</label>
          <input class="xp-input" type="text" id="home-display-name" name="displayName" value="My Windows XP" maxlength="60">
          <label for="home-color-scheme">Color scheme</label>
          <select class="xp-select" id="home-color-scheme" name="colorScheme"><option>Default (blue)</option></select>
          <label class="demo-check xp-check"><input type="checkbox" name="showWelcome" checked> Show a welcome message</label>
          <div class="demo-actions"><button class="xp-button" type="reset">Reset</button><button class="xp-button xp-default" type="submit">Apply</button></div>
          <p class="demo-feedback" role="status" id="home-demo-feedback"></p>
        </form>
      </div>
      <div class="demo-status"><span>Appearance preview</span><span>Built with HTML + CSS</span></div>
    </div>
    <p class="stage-caption">Live HTML and CSS example; settings apply only to this preview.</p>
  </section></section>`;
  page.querySelector('#browse-components').href = `#${catalog[0].id}`;
  const form = page.querySelector('#home-appearance-form');
  const feedback = page.querySelector('#home-demo-feedback');
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const name = String(data.get('displayName')).trim() || 'My Windows XP';
    feedback.textContent = data.has('showWelcome') ? `Welcome to ${name}. Settings applied.` : 'Settings applied. Welcome message off.';
  });
  form.addEventListener('reset', () => { feedback.textContent = 'Default settings restored.'; });
  const collections = section('Component reference', `<p>${catalog.length} documented components. Each page includes a live example, copyable source and an API reference.</p>`);
  const index = node('div', 'catalog-index');
  groups.forEach((group) => {
    const category = node('section', 'catalog-group');
    category.append(node('h3', '', group.title), node('p', '', group.description));
    const list = node('ul');
    group.catalog.forEach((entry) => {
      const item = node('li');
      item.append(link(entry.title, `#${entry.id}`));
      list.append(item);
    });
    category.append(list);
    index.append(category);
  });
  collections.append(index);
  section('Using this documentation', '<p>Use the Favorites pane to search components (press <kbd>/</kbd>), or choose a link above. Examples use native keyboard and form behavior. The library has no runtime framework dependencies.</p><p>The blue browser frame is an IE6-inspired presentation for modern browsers, not an emulator or a requirement to run Internet Explorer. <a href="#research">Read about the design references and asset rights</a>.</p>');
}

function renderComponent(entry) {
  const group = groups.find((item) => item.catalog.includes(entry));
  heading(entry.title, entry.description, group.title);
  const panel = node('section', 'example-panel');
  panel.setAttribute('aria-label', `${entry.title} example`);
  const toolbar = node('div', 'example-toolbar');
  const tabs = node('div', 'example-tabs');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'Example view');
  const previewTab = node('button', '', 'Preview');
  const codeTab = node('button', '', 'Code');
  const preview = node('div', 'preview-area');
  const previewScope = node('div', 'xp');
  previewScope.innerHTML = entry.markup;
  preview.append(previewScope);
  const code = node('pre', 'source-code');
  code.append(node('code', '', entry.usage));
  const status = node('p', 'copy-status');
  status.setAttribute('role', 'status');
  const tabItems = [previewTab, codeTab];
  const panels = [preview, code];
  tabItems.forEach((tab, index) => {
    tab.type = 'button';
    tab.id = `docs-${entry.id}-tab-${index}`;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', `docs-${entry.id}-panel-${index}`);
    panels[index].id = `docs-${entry.id}-panel-${index}`;
    panels[index].setAttribute('role', 'tabpanel');
    panels[index].setAttribute('aria-labelledby', tab.id);
    panels[index].tabIndex = 0;
    tab.addEventListener('click', () => activate(index));
    tab.addEventListener('keydown', (event) => {
      let target;
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') target = 1 - index;
      if (event.key === 'Home') target = 0;
      if (event.key === 'End') target = 1;
      if (target !== undefined) {
        event.preventDefault();
        activate(target);
        tabItems[target].focus();
      }
    });
    tabs.append(tab);
  });
  function activate(index) {
    tabItems.forEach((tab, tabIndex) => {
      tab.setAttribute('aria-selected', String(index === tabIndex));
      tab.tabIndex = index === tabIndex ? 0 : -1;
      panels[tabIndex].hidden = index !== tabIndex;
    });
  }
  activate(0);
  toolbar.append(tabs, copyButton(entry.usage, code, status, () => activate(1)));
  panel.append(toolbar, preview, code, node('div', 'example-caption', 'Live HTML example · use Tab to explore the controls'));
  page.append(panel, status);
  const usage = section('Usage', '<p>Load the library once, then add this markup inside a container with <code>class="xp"</code>. See <a href="#installation">installation</a> for imports and no-build usage.</p>');
  codeBlock(usage, entry.usage);
  const api = section('API reference');
  const scroll = node('div', 'api-scroll');
  const table = node('table', 'api-table');
  const caption = node('caption', '', `${entry.title} API`);
  caption.hidden = true;
  const thead = node('thead');
  const headerRow = node('tr');
  ['Name', 'Description'].forEach((title) => {
    const cell = node('th', '', title);
    cell.scope = 'col';
    headerRow.append(cell);
  });
  thead.append(headerRow);
  const tbody = node('tbody');
  entry.api.forEach((item) => {
    const row = node('tr');
    row.append(node('td', '', item.name), node('td', '', item.description));
    tbody.append(row);
  });
  table.append(caption, thead, tbody);
  scroll.append(table);
  api.append(scroll);
  const index = catalog.indexOf(entry);
  const navigation = node('nav', 'page-pagination');
  navigation.setAttribute('aria-label', 'Adjacent components');
  const previous = index > 0 ? catalog[index - 1] : { id: 'installation', title: 'Installation' };
  const next = index < catalog.length - 1 ? catalog[index + 1] : { id: 'home', title: 'Overview' };
  [[previous, '← Previous'], [next, 'Next →']].forEach(([item, label]) => {
    const itemLink = link('', `#${item.id}`);
    itemLink.append(node('span', '', label), node('strong', '', item.title));
    navigation.append(itemLink);
  });
  page.append(navigation);
}

function renderInstallation() {
  heading('Installation', 'Plain CSS and browser-native JavaScript modules. Use the library with a framework, without one, or with server-rendered HTML.', 'Getting started');
  const availability = node('div', 'notice-box');
  availability.innerHTML = '<p><strong>Package: @hamza221/wxp.</strong> This scoped package is configured for public npm publication but has not been released yet. Use the local archive below until the first release; afterward, install with <code>npm install @hamza221/wxp</code>. The unscoped <code>wxp</code> registry package is unrelated.</p>';
  page.append(availability);
  const local = section('1. Install the local package', '<p>From the library checkout, create the distributable tarball. Install that file into your application. Replace the example paths with the paths on your machine.</p>');
  codeBlock(local, 'cd /path/to/wxp-checkout\nnpm pack\n\ncd /path/to/your-app\nnpm install /path/to/wxp-checkout/hamza221-wxp-0.1.0.tgz', 'Terminal · local package', 'Copy commands');
  const bundled = section('2. Import JavaScript and CSS', '<p>In a browser entry point processed by Vite or another bundler, import both package exports. The JavaScript import registers the <code>xp-*</code> custom elements; the stylesheet supplies the Luna appearance.</p>');
  codeBlock(bundled, "import '@hamza221/wxp';\nimport '@hamza221/wxp/styles.css';", 'JavaScript · bundler entry', 'Copy JavaScript');
  const markup = section('3. Wrap your markup', '<p>The <code>.xp</code> wrapper scopes control styling; explicit classes such as <code>.xp-button</code> and <code>.xp-input</code> select the native controls to theme. Keep the wrapper around the components you want to theme, not necessarily your entire app. Use native labels, form attributes, and HTML semantics as usual.</p>');
  codeBlock(markup, '<div class="xp">\n  <label for="account-name">Account name</label>\n  <input class="xp-input" id="account-name" name="accountName" type="text" value="Administrator">\n  <button class="xp-button" type="button">OK</button>\n</div>');
  const browser = section('Browser ESM without a build', '<p>Copy the complete <code>src/</code> directory from the repository or extracted npm tarball next to your HTML file. Keep the directory structure intact: the entry points import sibling modules and stylesheets. Serve the directory over HTTP with any static server; do not open it through <code>file://</code>.</p>');
  codeBlock(browser, '<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="utf-8">\n    <meta name="viewport" content="width=device-width, initial-scale=1">\n    <title>Luna example</title>\n    <link rel="stylesheet" href="./src/styles.css">\n    <script type="module" src="./src/index.js"></script>\n  </head>\n  <body>\n    <main class="xp">\n      <label for="display-name">Display name</label>\n      <input class="xp-input" id="display-name" type="text" value="My Windows XP">\n      <button class="xp-button" type="button">OK</button>\n    </main>\n  </body>\n</html>');
  section('Why no framework?', '<p>The browser is the common interface. CSS themes native controls, and custom elements add behavior where HTML alone is insufficient. There is no React, Vue, or runtime package dependency and no shadow DOM. Your application can query the markup, associate labels, and listen to documented bubbling custom events.</p><p>In a server-rendered application, import the JavaScript in a browser-only entry point. Do not evaluate it on the server: registration uses browser globals. Use your framework’s native custom-element support and register event listeners according to that framework’s documentation.</p>');
  section('Styling and accessibility', '<p>The default tokens are <code>--xp-face</code>, <code>--xp-text</code>, <code>--xp-blue</code>, <code>--xp-selection</code>, <code>--xp-border</code>, and <code>--xp-font</code>. Override them on your <code>.xp</code> wrapper when necessary. Tahoma is requested only if installed locally; Arial and the system sans-serif font are fallbacks.</p><p>Preserve labels, focus indicators, unique IDs, and the markup structure shown for each component. CSS-only controls work without JavaScript; interactive custom elements require it. Test the complete application with keyboard and assistive technology: a styled component does not by itself establish application accessibility.</p>');
  const license = node('div', 'notice-box warning');
  license.innerHTML = '<p><strong>Before distributing:</strong> the library is GPL-3.0-or-later, not a permissive-license component collection. Review the <a href="#licensing">license and source distribution requirements</a>.</p>';
  page.append(license);
}

function renderResearch() {
  heading('Design & research', 'The reference is Windows XP’s default blue Luna theme, not the gray Windows 95 interface.', 'Project notes');
  section('Fidelity target', '<p>The goal is an identical recreation of the default blue XP interface using web standards. That is a design target, not a claim of proven native screenshot equality. Browser rendering, available fonts, operating-system form behavior, scaling, and accessibility settings all affect the result.</p><p>Blue gradient title bars, warm gray surfaces, fine blue borders, compact typography, and beveled states are deliberate. These examples are live web controls, not images of native Windows controls. Pixel equality would require documented comparisons against a specified Windows XP version, theme, font set, and display scale.</p>');
  section('Documentation browser presentation', '<p>The showcase uses an Internet Explorer 6-inspired frame: a blue Luna caption, warm toolbar bands, an address field, a Favorites pane and a status bar. Inside it, compact headings, linked component indexes and simple information panels recall early-2000s documentation sites. This is a modern web reconstruction, not Internet Explorer, and native pixel identity has not been established.</p><p>The toolbar structure follows Microsoft’s <a href="https://learn.microsoft.com/en-us/windows/win32/controls/cc-faq-ietoolbar">Internet Explorer toolbar reference</a>. Chrome and folder shapes are authored in CSS or original drawings, not extracted Microsoft artwork. Content and Favorites scroll independently; narrow screens use a dismissible Favorites drawer.</p>');
  const sources = section('Sources & reference material');
  const list = node('ul', 'resource-list');
  [
    ['XP.css', 'https://botoxparty.github.io/XP.css/', 'An independently maintained CSS recreation of Windows XP. Useful for studying Luna control shapes, borders, and state styling.'],
    ['XP.css source & MIT license', 'https://github.com/botoxparty/XP.css', 'Reference implementation and its upstream license. This project’s licensing does not override the rights of third-party material.'],
    ['Microsoft: Windows design guidelines', 'https://learn.microsoft.com/en-us/windows/win32/uxguide/guidelines', 'Historical Windows desktop interaction guidance. These guidelines span multiple Windows releases; they are not a pixel specification for XP.'],
    ['MDN: Using custom elements', 'https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_custom_elements', 'Browser-native registration, lifecycle callbacks, and custom-element behavior.'],
    ['WAI-ARIA Authoring Practices', 'https://www.w3.org/WAI/ARIA/apg/', 'Keyboard and accessibility patterns for composite widgets. Patterns inform implementation; they do not constitute a certification.'],
  ].forEach(([title, href, description]) => {
    const item = node('li');
    item.append(link(title, href), node('p', '', description));
    list.append(item);
  });
  sources.append(list);
  const warning = node('div', 'notice-box warning');
  warning.innerHTML = '<p><strong>Microsoft asset rights:</strong> no Microsoft icons, fonts, wallpaper, or other extracted artwork are bundled. Windows and Windows XP are Microsoft trademarks. This project is independent and is not affiliated with or endorsed by Microsoft. A GPL license for this code does not grant permission to redistribute Microsoft assets.</p>';
  page.append(warning);
  section('What is drawn here?', '<p>Appearance is authored with CSS, semantic HTML, and simple geometric or text glyphs. No icon font, downloaded font, screenshot texture, or Windows wallpaper is required. The <code>Tahoma</code> font-family declaration uses an existing local installation only. Font fallback may visibly change spacing and glyph shapes.</p>');
}

function renderLicensing() {
  heading('License & attribution', 'This project is free software, licensed under GPL-3.0-or-later.', 'Project notes');
  section('What the license means', '<p>You may use, study, modify, and redistribute the project under GNU GPL version 3 or, at your option, any later version. There is no warranty. The complete license below controls; this summary is not legal advice.</p><ul><li>When you convey covered software, retain copyright and license notices and provide a copy of the GPL. Clearly identify modifications as required by the license.</li><li>When conveying object code or other non-source forms, provide the corresponding source using a method permitted by the GPL, including the material necessary to build and install it.</li><li>Covered derivative or combined works must be licensed consistently with the GPL. Whether a specific application forms such a work is a legal question; do not assume that npm packaging or browser delivery removes copyleft obligations.</li><li>Merely running the software privately does not require publication. GPLv3 does not have the AGPL’s separate remote-network interaction provision; distributing browser code can still constitute conveying it.</li><li>Third-party materials keep their original licenses. Microsoft trademarks and artwork are not licensed by this project.</li></ul>');
  const downloads = section('License files', '<p>These are the actual repository license texts, embedded into the built documentation so they remain available without a source checkout.</p>');
  const actions = node('div', 'intro-actions');
  const licenseDownload = link('Download LICENSE', licenseUrl, 'site-button');
  licenseDownload.download = 'LICENSE';
  const noticeDownload = link('Download COPYING', copyingUrl, 'site-button');
  noticeDownload.download = 'COPYING';
  actions.append(licenseDownload, noticeDownload);
  downloads.append(actions);
  const notice = section('COPYING notice');
  const noticePre = node('pre', 'license-text', copyingText);
  noticePre.tabIndex = 0;
  notice.append(noticePre);
  const details = node('details', 'license-details');
  details.append(node('summary', '', 'Read the complete GNU General Public License v3'));
  const licensePre = node('pre', 'license-text', licenseText);
  licensePre.tabIndex = 0;
  details.append(licensePre);
  page.append(details);
  const further = section('Official guidance');
  const links = node('ul');
  [['GNU GPL v3', 'https://www.gnu.org/licenses/gpl-3.0.html'], ['GNU GPL frequently asked questions', 'https://www.gnu.org/licenses/gpl-faq.html'], ['SPDX: GPL-3.0-or-later', 'https://spdx.org/licenses/GPL-3.0-or-later.html']].forEach(([title, href]) => {
    const item = node('li');
    item.append(link(title, href));
    links.append(item);
  });
  further.append(links);
  section('Third-party references', '<p>XP.css is an MIT-licensed reference project by its respective contributors. See its <a href="https://github.com/botoxparty/XP.css/blob/main/LICENSE">upstream license</a>. No Microsoft assets are bundled. The repository’s third-party notices identify any applicable retained third-party attribution.</p>');
}

function routeFromHash() {
  try { return decodeURIComponent(location.hash.slice(1)) || 'home'; }
  catch { return 'invalid-route'; }
}

function renderRoute(moveFocus = false) {
  const route = routeFromHash();
  if (route === 'main-content') {
    main.focus();
    return;
  }
  currentRoute = route;
  setDrawer(false);
  page.replaceChildren();
  const entry = catalog.find((item) => item.id === route);
  let title;
  if (entry) {
    title = entry.title;
    renderComponent(entry);
  } else if (route === 'home') {
    title = 'Overview';
    renderHome();
  } else if (route === 'installation') {
    title = 'Installation';
    renderInstallation();
  } else if (route === 'research') {
    title = 'Design & research';
    renderResearch();
  } else if (route === 'licensing') {
    title = 'License & attribution';
    renderLicensing();
  } else {
    title = 'Page not found';
    heading(title, 'This documentation page does not exist. Choose a component from the navigation or return to the overview.');
    page.append(link('Back to overview →', '#home', 'site-button'));
  }
  document.title = `${title} — wxp · Windows XP Luna`;
  document.querySelector('#breadcrumb-current').textContent = title;
  document.querySelectorAll('.guide-nav a, .toolbar-links a').forEach((item) => {
    if (item.hash === `#${route}`) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  });
  renderNavigation();
  if (moveFocus) {
    main.focus({ preventScroll: true });
    main.scrollTo({ top: 0, behavior: 'instant' });
  }
}

window.addEventListener('hashchange', () => renderRoute(true));
document.querySelector('.skip-link').addEventListener('click', (event) => {
  event.preventDefault();
  setDrawer(false);
  main.focus();
});
renderRoute();
