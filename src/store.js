// All data lives in chrome.storage.local: no account, no server, nothing to log you out.
export const uid = () => Math.random().toString(36).slice(2, 10);
export const newCat = (name = 'Inbox') => ({ id: uid(), name, items: [] });
export const COLORS = ['#D97757', '#6A9BCC', '#788C5D', '#CC9B5A', '#9B87B5', '#C46B6B', '#5F9EA0', '#B0AEA5'];
export const newSpace = (name) => ({ id: uid(), name, cats: [newCat()] });
export const blank = () => { const s = newSpace('Home'); return { spaces: [s], active: s.id, theme: 'light' }; };

export const load = async () => (await chrome.storage.local.get('data')).data || blank();
// shortcut: last write wins if two new-tab pages edit at the same instant; fine for one user.
export const save = (data) => chrome.storage.local.set({ data });

export const saveable = (t) => /^(https?|file):/.test(t.url || '');
export const tabItem = (t) => ({ id: uid(), type: 'tab', title: t.title || t.url, url: t.url });
export const space = (d) => d.spaces.find((s) => s.id === d.active) || d.spaces[0];
export const findCat = (d, id) => d.spaces.flatMap((s) => s.cats).find((c) => c.id === id);

export function update(d, fn) { const n = structuredClone(d); fn(n); return n; }

export const addItems = (d, catId, items, index = Infinity) => update(d, (n) => {
  const c = findCat(n, catId);
  c.items.splice(Math.min(index, c.items.length), 0, ...items);
});

export const moveItem = (d, fromId, itemId, toId, index = Infinity) => update(d, (n) => {
  const from = findCat(n, fromId), to = findCat(n, toId);
  const i = from?.items.findIndex((x) => x.id === itemId) ?? -1;
  if (i < 0 || !to) return;
  const [it] = from.items.splice(i, 1);
  if (from === to && index > i) index--; // list shrank before the drop point
  to.items.splice(Math.min(index, to.items.length), 0, it);
});

// Adds tabs to the first category of the active space, creating one if the space is empty.
export const saveToInbox = (d, tabs) => {
  const n = update(d, (x) => { const s = space(x); if (!s.cats.length) s.cats.push(newCat()); });
  return addItems(n, space(n).cats[0].id, tabs.filter(saveable).map(tabItem), 0);
};
