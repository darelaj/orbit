import InventoryWorkspace from '../features/inventory/InventoryWorkspace';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { applyTheme, initialTheme, persistTheme } from './theme';
import { demoRelics, slots, type Slot } from './demo';
import { FigmaIcon, RelicCard, RelicDetails, RelicIcon } from './Equipment';
import { CharacterEquipment, InventoryFilters, ScannerGuide, demoView, type LockFilter, type SortOrder } from './Workspace';

type View = 'inventory' | 'comparison' | 'optimizer' | 'speed';
const views: { id: View; label: string; title: string }[] = [
  { id: 'inventory', label: 'Inventory', title: 'Relic inventory' },
  { id: 'comparison', label: 'Comparison', title: 'Build comparison' },
  { id: 'optimizer', label: 'Optimizer', title: 'Relic optimizer' },
  { id: 'speed', label: 'Speed tuning', title: 'Speed tuning' },
];
function viewFromHash(): View { return views.find(v => `#${v.id}` === location.hash)?.id ?? 'inventory'; }

export default function App() {
  const [theme, setTheme] = useState(initialTheme);
  const [themeStored, setThemeStored] = useState(true);
  const [demo, setDemo] = useState(true);
  const [hasInventory, setHasInventory] = useState(false);
  const [view, setView] = useState(viewFromHash);
  const shownView = useRef(view);
  useEffect(() => { const syncView = () => { if (location.hash !== '#main') setView(viewFromHash()); }; window.addEventListener('hashchange', syncView); return () => window.removeEventListener('hashchange', syncView); }, []);
  useLayoutEffect(() => { if (shownView.current !== view) document.documentElement.scrollTop = 0; shownView.current = view; }, [view]);
  const [slot, setSlot] = useState<Slot | 'all'>('all');
  const [query, setQuery] = useState('');
  const [lockFilter, setLockFilter] = useState<LockFilter>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('equipped');
  const [selectedId, setSelectedId] = useState('demo-body-01');
  const guide = useRef<HTMLDialogElement>(null);
  const detail = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => { applyTheme(theme); }, [theme]);

  const selected = demo ? demoRelics.find(relic => relic.id === selectedId) : undefined;
  const search = query.trim().toLowerCase();
  const visibleRelics = demo ? demoRelics.filter(relic =>
    (slot === 'all' || relic.slot === slot) &&
    (lockFilter === 'all' || relic.locked === (lockFilter === 'locked')) &&
    `${relic.name} ${relic.set} ${relic.main[0]}`.toLowerCase().includes(search)
  ).sort((a, b) => sortOrder === 'equipped' ? Number(b.equipped) - Number(a.equipped) :
    (slots.indexOf(a.slot) - slots.indexOf(b.slot)) * (sortOrder === 'slot' ? 1 : -1)) : [];
  const hasFilters = slot !== 'all' || query !== '' || lockFilter !== 'all' || sortOrder !== 'equipped';
  const selectedHidden = !!selected && !visibleRelics.some(relic => relic.id === selectedId);
  const selectedIndex = visibleRelics.findIndex(relic => relic.id === selectedId);
  const selectedPosition = selectedIndex >= 0 ? `${String(selectedIndex + 1).padStart(2, '0')} / ${String(visibleRelics.length).padStart(2, '0')}` : 'Outside results';

  const details = <RelicDetails relic={selected && demoView(selected)} position={selectedPosition} source={<><p>These synthetic relics are demo data, not your inventory. Their values are not used to calculate build stats or damage.</p><p className="item-id">Demo ID: {selected?.id}</p></>} />;

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next); setThemeStored(persistTheme(next));
  }
  function resetFilters() { setSlot('all'); setQuery(''); setLockFilter('all'); setSortOrder('equipped'); }
  function selectRelic(id: string) {
    setSelectedId(id);
    if (globalThis.matchMedia?.('(max-width: 1099px)').matches) detail.current?.showModal();
  }
  function toggleDemo() { setView('inventory'); location.hash = 'inventory'; setDemo(!demo); resetFilters(); setSelectedId('demo-body-01'); }

  return <div className="app">
    <a className="skip-link" href="#main" onClick={event => { event.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
    <header className="app-header">
      <a className="wordmark" href="#inventory" aria-label="Orbit, relic inventory">ORBIT</a>
      <nav className="main-nav" aria-label="Workspace">{views.map(v => <a key={v.id} href={`#${v.id}`} onClick={() => setView(v.id)} aria-current={view === v.id ? 'page' : undefined}>{v.label}</a>)}</nav>
      <div className="header-actions"><button className="quiet-button" onClick={() => guide.current?.showModal()}>Scanner guide</button><button className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}><FigmaIcon name="theme" /></button></div>
    </header>
    <main id="main" tabIndex={-1}>
      {!themeStored ? <p className="notice" role="status">Theme changed for this session. Your browser could not save the preference.</p> : null}
      <div className="page-heading"><h1>{view === 'inventory' && !demo && !hasInventory ? 'Your inventory is empty' : views.find(v => v.id === view)!.title}</h1>{view === 'inventory' ? <div className="page-actions">{demo ? <span className="demo-label">Demo with 8 synthetic relics</span> : null}<button className="quiet-button" onClick={toggleDemo}>{demo ? 'Exit demo' : 'Open demo'}</button></div> : null}</div>
      <InventoryWorkspace speedVisible={view === 'speed'} optimizerVisible={view === 'optimizer'} comparisonVisible={view === 'comparison'} visible={!demo && view === 'inventory'} onInventory={() => { setHasInventory(true); setDemo(false); }} />
      {view !== 'inventory' ? null : demo ? <div className="equipment-workspace">
        <div className="collection-workspace">
          <CharacterEquipment selectedId={selectedId} onSelect={selectRelic} />
          <section className="inventory-panel" aria-labelledby="collection-heading">
            <div className="collection-heading"><h2 id="collection-heading">Relic collection</h2><span className="numeric" aria-live="polite" role="status">{visibleRelics.length} of {demoRelics.length} relics</span></div>
            <InventoryFilters query={query} onQuery={setQuery} slot={slot} onSlot={setSlot} lockFilter={lockFilter} onLock={setLockFilter} sortOrder={sortOrder} onSort={setSortOrder} onReset={resetFilters} hasFilters={hasFilters} />
            {selectedHidden && visibleRelics.length > 0 ? <div className="selection-notice"><p>Your selected relic is hidden by the filters.</p><button onClick={resetFilters}>Show selected relic</button></div> : null}
            {visibleRelics.length ? <div className="relic-grid" aria-label="Relic results">{visibleRelics.map(relic => <RelicCard key={relic.id} relic={demoView(relic)} selected={selectedId === relic.id} onSelect={() => selectRelic(relic.id)} />)}</div> : <div className="no-results"><h3>No matching relics</h3><p>Try another search or reset the filters to view the collection.</p><button onClick={resetFilters}>Show all relics</button></div>}
          </section>
        </div>
        <aside className="detail-panel" aria-label="Selected relic">{details}</aside>
      </div> : !hasInventory ? <div className="empty-workspace">
        <section className="empty-demo" aria-labelledby="empty-heading"><div className="empty-art" aria-hidden="true">{['117_0.png','117_2.png','314_0.png'].map(file => <RelicIcon key={file} image={file} rarity={5} />)}</div><h2 id="empty-heading">Start with the demo</h2><p>Explore Acheron's equipment with eight synthetic relics. The demo is not connected to a game account.</p><button className="primary" onClick={toggleDemo}>Explore demo</button><p className="fineprint">Scan from HSR or import a scanner JSON above to open your own inventory.</p></section>
        <section className="preparation-panel" aria-label="Prepare your inventory"><ScannerGuide /></section>
      </div> : null}
    </main>
    <footer className="app-footer"><span>Inventory data stays in this browser. No account needed.</span><div><a href="https://github.com/darelaj/orbit" target="_blank" rel="noreferrer">Source Orbit</a><a href="https://github.com/darelaj/orbit/blob/main/docs/SOURCES.md#asset-and-font-sources" target="_blank" rel="noreferrer">Asset &amp; font credits</a></div></footer>
    <dialog ref={guide} className="guide-dialog" aria-labelledby="guide-heading"><div className="dialog-header"><h2 id="guide-heading">Scanner guide</h2><button onClick={() => guide.current?.close()} aria-label="Close guide">Close</button></div><ScannerGuide /></dialog>
    <dialog ref={detail} className="detail-dialog" aria-label="Selected relic details"><div className="dialog-header"><button onClick={() => detail.current?.close()}>Back to collection</button><span className="demo-label">Synthetic demo</span></div>{details}</dialog>
  </div>;
}
