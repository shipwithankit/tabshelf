import { useEffect, useState } from 'react';
import * as S from './store.js';

const MIME = 'application/x-tabshelf';
const fav = (url) => `/_favicon/?pageUrl=${encodeURIComponent(url)}&size=32`;
const host = (url) => { try { const u = new URL(url); return (u.host + u.pathname).replace(/^www\./, '').replace(/\/$/, ''); } catch { return url; } };
const ICONS = ['📁', '💼', '🏠', '⭐', '📚', '🛠️', '🎨', '💡', '🎯', '🧥', '🛒', '🎬'];
const allow = (e) => e.preventDefault();
const PAGE = Math.random().toString(36).slice(2); // tags this page's own saves

export default function App() {
  const [d, setD] = useState(null);
  const [tabs, setTabs] = useState([]);
  const [q, setQ] = useState('');
  const [over, setOver] = useState(null); // column being dragged over, for the highlight
  const [pinned, setPinned] = useState(false); // keeps the open-tabs drawer out

  useEffect(() => {
    S.load().then(setD);
    // Apply saves from the background or other tabs; skip our own echoes, which arrive late and
    // would overwrite newer keystrokes.
    const onStore = (ch) => { const v = ch.data?.newValue; if (v && v.by !== PAGE) setD(v); };
    const refresh = () => chrome.tabs.query({ currentWindow: true }).then((t) => setTabs(t.filter(S.saveable)));
    const evs = [chrome.tabs.onCreated, chrome.tabs.onRemoved, chrome.tabs.onUpdated];
    const endDrag = () => setOver(null);
    chrome.storage.onChanged.addListener(onStore);
    evs.forEach((e) => e.addListener(refresh));
    document.addEventListener('dragend', endDrag);
    refresh();
    return () => {
      chrome.storage.onChanged.removeListener(onStore);
      evs.forEach((e) => e.removeListener(refresh));
      document.removeEventListener('dragend', endDrag);
    };
  }, []);

  if (!d) return null;
  const commit = (n) => { n = { ...n, by: PAGE }; setD(n); S.save(n); };
  const edit = (fn) => commit(S.update(d, fn));
  const sp = S.space(d);
  const match = (it) => !q || [it.title, it.url, it.text].join(' ').toLowerCase().includes(q.toLowerCase());

  const drop = (catId, index) => (e) => {
    e.preventDefault(); e.stopPropagation(); setOver(null);
    const p = JSON.parse(e.dataTransfer.getData(MIME) || 'null');
    if (p?.tab) commit(S.addItems(d, catId, [S.tabItem(p.tab)], index));
    else if (p) commit(S.moveItem(d, p.cat, p.id, catId, index));
  };

  const saveAll = async (close) => {
    commit(S.saveToInbox(d, tabs));
    if (close) {
      const me = await chrome.tabs.getCurrent();
      chrome.tabs.remove(tabs.filter((t) => t.id !== me?.id && !t.pinned).map((t) => t.id));
    }
  };

  const addSpace = () => {
    const name = prompt('Name your new space');
    if (name) { const s = S.newSpace(name); edit((n) => { n.spaces.push(s); n.active = s.id; }); }
  };

  const exportData = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }));
    a.download = `tabshelf-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  const importData = async (e) => {
    try {
      const n = JSON.parse(await e.target.files[0].text());
      const ok = Array.isArray(n.spaces) && n.spaces.length
        && n.spaces.every((s) => Array.isArray(s.cats) && s.cats.every((c) => Array.isArray(c.items)));
      if (!ok) throw 0;
      if (confirm('Replace all current data with this backup?')) commit(n);
    } catch { alert('Not a valid TabShelf backup file.'); }
    e.target.value = '';
  };

  const closeMenu = (e) => { e.currentTarget.closest('details').open = false; };

  return (
    <div className={`app ${d.theme}`}>
      {/* Slim rail; hovering (or focusing) it slides the open-tabs drawer out. */}
      <div className={`rail-wrap ${pinned ? 'pinned' : ''}`}>
        <nav className="rail" aria-label="Sidebar">
          <img className="logo" src="/icons/logo.svg" alt="TabShelf" />
          <div className="rail-tabs">
            {tabs.map((t) => (
              <button key={t.id} className={`rail-fav ${t.active ? 'on' : ''}`} title={t.title} aria-label={t.title} draggable
                onClick={() => chrome.tabs.update(t.id, { active: true })}
                onDragStart={(e) => e.dataTransfer.setData(MIME, JSON.stringify({ tab: { title: t.title, url: t.url } }))}>
                <img src={fav(t.url)} alt="" width="20" height="20" />
              </button>
            ))}
          </div>
          <label className="rail-btn bottom" htmlFor="q" title="Search" aria-label="Search">⌕</label>
        </nav>
        <aside className="drawer" aria-label="Open tabs">
          <div className="drawer-head">
            <b>Open tabs</b><span className="badge">{tabs.length}</span>
            <button className="pin" onClick={() => setPinned(!pinned)} aria-pressed={pinned} title={pinned ? 'Unpin' : 'Pin open'}>{pinned ? '◂' : '📌'}</button>
          </div>
          <div className="open-acts">
            <button className="primary" onClick={() => saveAll(false)}>Save all</button>
            <button className="soft" onClick={() => saveAll(true)}>Save &amp; close</button>
          </div>
          <div className="list">
            {tabs.map((t) => (
              <div key={t.id} className="row tab" draggable title="Drag into a category"
                onDragStart={(e) => e.dataTransfer.setData(MIME, JSON.stringify({ tab: { title: t.title, url: t.url } }))}>
                <a href="#" onClick={(e) => { e.preventDefault(); chrome.tabs.update(t.id, { active: true }); }}>
                  <img className="fav" src={fav(t.url)} alt="" width="22" height="22" />
                  <span className="txt"><span className="title">{t.title}</span><span className="host">{host(t.url)}</span></span>
                </a>
              </div>
            ))}
            {!tabs.length && <p className="empty">No other tabs open.</p>}
          </div>
        </aside>
      </div>

      <div className="main">
        <header className="top">
          <nav className="seg" aria-label="Spaces">
            {d.spaces.map((s) => (
              <span key={s.id} className={`seg-item ${s.id === sp.id ? 'on' : ''}`}>
                <button title="Double-click to rename" aria-current={s.id === sp.id} onClick={() => edit((n) => { n.active = s.id; })}
                  onDoubleClick={() => { const name = prompt('Rename space', s.name); if (name) edit((n) => { n.spaces.find((x) => x.id === s.id).name = name; }); }}>
                  {s.name}
                </button>
                {d.spaces.length > 1 && (
                  <button className="x" aria-label={`Delete space ${s.name}`}
                    onClick={() => confirm(`Delete space "${s.name}" and everything in it?`) && edit((n) => { n.spaces = n.spaces.filter((x) => x.id !== s.id); if (n.active === s.id) n.active = n.spaces[0].id; })}>×</button>
                )}
              </span>
            ))}
            <button className="seg-add" onClick={addSpace} aria-label="New space" title="New space">+</button>
          </nav>
          <div className="tools">
            <input id="q" className="search" type="search" placeholder="Search everything…" value={q} onChange={(e) => setQ(e.target.value)} />
            <label className="icon" htmlFor="q" title="Search" aria-label="Search">⌕</label>
            <button className="icon" title="Toggle dark mode" aria-label="Toggle dark mode" onClick={() => edit((n) => { n.theme = n.theme === 'dark' ? 'light' : 'dark'; })}>{d.theme === 'dark' ? '☀︎' : '☾'}</button>
            <details className="menu">
              <summary className="icon" aria-label="More options" title="More">⋮</summary>
              <div className="menu-pop">
                <button onClick={(e) => { closeMenu(e); exportData(); }}>Export backup</button>
                <label>Import backup<input type="file" accept=".json" hidden onChange={(e) => { e.target.closest('details').open = false; importData(e); }} /></label>
                <button onClick={(e) => { closeMenu(e); edit((n) => { S.space(n).cats.push(S.newCat('New category')); }); }}>Add category</button>
              </div>
            </details>
          </div>
        </header>

        <main className="board">
          {sp.cats.map((c, ci) => {
            const color = c.color || S.COLORS[ci % S.COLORS.length];
            const icon = c.icon || ICONS[ci % ICONS.length];
            const shown = c.items.filter(match);
            const sites = c.items.filter((i) => i.type === 'tab');
            return (
              <section key={c.id} className={`col ${over === c.id ? 'over' : ''}`} style={{ '--c': color }}
                onDragOver={(e) => { allow(e); if (over !== c.id) setOver(c.id); }} onDrop={drop(c.id)}>
                <div className="head">
                  <button className="emoji" title="Change icon" aria-label="Change icon"
                    onClick={() => edit((n) => { S.findCat(n, c.id).icon = ICONS[(ICONS.indexOf(icon) + 1) % ICONS.length]; })}>{icon}</button>
                  <div className="head-txt">
                    <input value={c.name} aria-label="Category name" onChange={(e) => edit((n) => { S.findCat(n, c.id).name = e.target.value; })} />
                    <button className="sites" title="Open all sites" disabled={!sites.length}
                      onClick={() => sites.forEach((i) => chrome.tabs.create({ url: i.url, active: false }))}>
                      {sites.length} {sites.length === 1 ? 'site' : 'sites'} ›
                    </button>
                  </div>
                  <div className="head-acts">
                    <button title="Add note" aria-label="Add note" onClick={() => commit(S.addItems(d, c.id, [{ id: S.uid(), type: 'note', text: '' }]))}>✎</button>
                    <button title="Add to-do" aria-label="Add to-do" onClick={() => commit(S.addItems(d, c.id, [{ id: S.uid(), type: 'todo', text: '', done: false }]))}>☑</button>
                    <button className="dot" title="Change colour" aria-label="Change colour"
                      onClick={() => edit((n) => { S.findCat(n, c.id).color = S.COLORS[(S.COLORS.indexOf(color) + 1) % S.COLORS.length]; })} />
                    <button className="x" aria-label={`Delete ${c.name}`} title="Delete category"
                      onClick={() => (!c.items.length || confirm(`Delete "${c.name}" and its ${c.items.length} items?`)) && edit((n) => { S.space(n).cats = S.space(n).cats.filter((x) => x.id !== c.id); })}>×</button>
                  </div>
                </div>
                <div className="list">
                  {shown.map((it) => (
                    <Item key={it.id} it={it} catId={c.id} edit={edit} onDrop={drop(c.id, c.items.indexOf(it))} />
                  ))}
                  {!shown.length && <div className="empty drop">{q ? 'No matches' : 'Drag tabs here from the left'}</div>}
                </div>
              </section>
            );
          })}
          <button className="col add" onClick={() => edit((n) => { S.space(n).cats.push(S.newCat('New category')); })}>+ Add category</button>
        </main>
      </div>
    </div>
  );
}

function Item({ it, catId, edit, onDrop }) {
  const set = (k, v) => edit((n) => { S.findCat(n, catId).items.find((x) => x.id === it.id)[k] = v; });
  const drag = { draggable: true, onDragStart: (e) => e.dataTransfer.setData(MIME, JSON.stringify({ cat: catId, id: it.id })) };
  const isTab = it.type === 'tab';
  return (
    // Tabs drag by the whole row; notes/to-dos by a grip so text inside stays selectable.
    <div className={`row ${it.type}`} onDragOver={allow} onDrop={onDrop} {...(isTab ? drag : {})}>
      {!isTab && <span className="grip" aria-hidden {...drag}>⠿</span>}
      {isTab && (
        <a href={it.url} title={it.url}>
          <img className="fav" src={fav(it.url)} alt="" width="22" height="22" />
          <span className="txt"><span className="title">{it.title}</span><span className="host">{host(it.url)}</span></span>
        </a>
      )}
      {it.type === 'note' && <textarea value={it.text} placeholder="Write a note…" aria-label="Note" onChange={(e) => set('text', e.target.value)} />}
      {it.type === 'todo' && (
        <label className={it.done ? 'done' : ''}>
          <input type="checkbox" checked={it.done} onChange={(e) => set('done', e.target.checked)} />
          <input value={it.text} placeholder="Something to do…" aria-label="To-do" onChange={(e) => set('text', e.target.value)} />
        </label>
      )}
      <button className="x" aria-label="Remove" onClick={() => edit((n) => { const c = S.findCat(n, catId); c.items = c.items.filter((x) => x.id !== it.id); })}>×</button>
    </div>
  );
}
