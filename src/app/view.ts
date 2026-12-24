export type View = 'inventory' | 'comparison' | 'optimizer' | 'speed';
// Each id is also a page address. server/http.mjs and deploy/nginx.conf must answer the same list.
export const views: { id: View; label: string; title: string }[] = [
  { id: 'inventory', label: 'Inventory', title: 'Relic inventory' },
  { id: 'comparison', label: 'Comparison', title: 'Build comparison' },
  { id: 'optimizer', label: 'Optimizer', title: 'Relic optimizer' },
  { id: 'speed', label: 'Speed tuning', title: 'Speed tuning' },
];

export function viewAt(path: string) { return views.find(v => `/${v.id}` === path.replace(/\/$/, ''))?.id; }

/** Also moves bookmarks from the old /#comparison form to /comparison. */
export function currentView(): View {
  const old = viewAt(location.hash.replace('#', '/'));
  if (old) history.replaceState(null, '', `/${old}`);
  return viewAt(location.pathname) ?? 'inventory';
}

export function openView(id: View) {
  if (viewAt(location.pathname) !== id) history.pushState(null, '', `/${id}`);
  dispatchEvent(new PopStateEvent('popstate'));
}
