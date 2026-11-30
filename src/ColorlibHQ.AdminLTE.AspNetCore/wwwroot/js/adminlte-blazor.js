// AdminLTE <-> Blazor glue.
//
// AdminLTE wires its per-page behaviour (the sidebar overlay that closes the
// sidebar on phones, the push-menu state, open treeview groups, colour mode,
// the accessibility helpers) once, on DOMContentLoaded. Blazor can replace that
// DOM afterwards:
//   - the first interactive render swaps out the prerendered layout, and
//   - enhanced navigation on statically rendered pages patches the document.
// initAdminLte() re-runs AdminLTE's setup with adminlte.initialize(), which
// removes the listeners of the previous run first, so calling it again never
// stacks handlers. It also (re)creates the sidebar's OverlayScrollbars instance.
//
// <AdminLteScripts /> loads this file as a module, so it also hooks Blazor's
// `enhancedload` event for apps whose pages are rendered statically. The
// DashboardLayout component imports the same module for interactive apps.

const SCROLL_OPTIONS = {
  scrollbars: { theme: 'os-theme-light', autoHide: 'leave', clickScroll: true },
};

/** Re-run AdminLTE's per-page setup on the current DOM. Safe to call repeatedly. */
export function initAdminLte() {
  window.adminlte?.initialize?.();
  initSidebarScroll();
}

/** Cheap follow-up for later renders: restores the sidebar scrollbar if its DOM was removed. */
export function refreshAdminLte() {
  initSidebarScroll();
}

/**
 * Close the sidebar on phone widths. Interactive navigation keeps the layout, so a
 * sidebar the user opened to pick a page would otherwise stay over the new page.
 */
export function closeSidebarOnMobile() {
  const sidebar = document.querySelector('.app-sidebar');
  const PushMenu = window.adminlte?.PushMenu;
  if (!sidebar || !PushMenu || !document.body.classList.contains('sidebar-open')) return;
  const menu = PushMenu.getOrCreateInstance(sidebar);
  if (menu.isMobileSize()) menu.collapse();
}

function initSidebarScroll() {
  const wrapper = document.querySelector('.app-sidebar .sidebar-wrapper');
  const OS = window.OverlayScrollbarsGlobal?.OverlayScrollbars;
  if (!wrapper || !OS) return;
  const current = OS(wrapper);
  // OverlayScrollbars keeps its instance on the element. If a DOM patch removed
  // the elements it injected, that instance is stale: destroy it and start clean.
  if (current && wrapper.querySelector(':scope > [data-overlayscrollbars-viewport]')) return;
  try { current?.destroy(); } catch { /* already detached */ }
  OS(wrapper, SCROLL_OPTIONS);
}

// Statically rendered Blazor pages: run the setup again after every enhanced navigation.
// Modules run after the document is parsed, so blazor.web.js has defined `Blazor` by now
// even when <AdminLteScripts /> comes before it.
if (!window.__adminLteBlazorHooked && window.Blazor?.addEventListener) {
  window.__adminLteBlazorHooked = true;
  window.Blazor.addEventListener('enhancedload', initAdminLte);
}
initSidebarScroll();

let paletteRef = null;

// Registers the ⌘K / Ctrl+K shortcut. `dotnetRef` must expose `OpenPalette`.
export function registerCommandPalette(dotnetRef) {
  paletteRef = dotnetRef;
  document.addEventListener('keydown', onKeydown);
}

export function unregisterCommandPalette() {
  paletteRef = null;
  document.removeEventListener('keydown', onKeydown);
}

function onKeydown(e) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    paletteRef?.invokeMethodAsync('OpenPalette');
  }
}

export function focusElement(el) {
  el?.focus?.();
}
