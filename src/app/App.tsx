import InventoryWorkspace from '../features/inventory/InventoryWorkspace';
import { detailBar, detailDialog, emptyState, relicGrid, sidePanel } from './layout';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { applyTheme, initialTheme, persistTheme } from './theme';
import { demoRelics, slots, type Slot } from './demo';
import { RelicCard, RelicDetails, RelicIcon } from './Equipment';
import { Button, Icon, Notice } from './ui';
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

  const details = <RelicDetails relic={selected && demoView(selected)} position={selectedPosition} source={<><p>This is an example relic, not one of yours. It is not used in any calculation.</p><p>Demo ID: {selected?.id}</p></>} />;

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next); setThemeStored(persistTheme(next));
  }
  function resetFilters() { setSlot('all'); setQuery(''); setLockFilter('all'); setSortOrder('equipped'); }
  // The side panel sits next to the collection, so equipped relics always open in the dialog.
  function selectRelic(id: string, openDialog = !!globalThis.matchMedia?.('(max-width: 1099px)').matches) {
    setSelectedId(id);
    if (openDialog) detail.current?.showModal?.();
  }
  function toggleDemo() { setView('inventory'); location.hash = 'inventory'; setDemo(!demo); resetFilters(); setSelectedId('demo-body-01'); }

  const heading = <><h1 className="mr-auto text-3xl font-extrabold tracking-tight sm:text-4xl">{view === 'inventory' && !demo && !hasInventory ? 'Your inventory is empty' : views.find(v => v.id === view)!.title}</h1>{view === 'inventory' ? <>{demo ? <span className="text-sm font-semibold text-link">Demo, 8 example relics</span> : null}<Button onClick={toggleDemo}>{demo ? 'Exit demo' : 'Open demo'}</Button></> : null}</>;

  return <div className="mx-auto flex min-h-dvh max-w-[1680px] flex-col px-4 sm:px-6 lg:px-10">
    <a className="fixed -top-20 left-4 z-50 rounded-full bg-pop px-5 py-3 font-semibold text-on-pop focus:top-3" href="#main" onClick={event => { event.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
    <header className="flex min-h-20 flex-wrap items-center gap-x-6 gap-y-2 py-3">
      <a className="inline-flex min-h-11 items-center text-[28px] font-extrabold tracking-tight" href="#inventory" aria-label="Orbit, relic inventory">Orbit</a>
      <nav className="order-last flex basis-full gap-1 max-md:justify-between md:order-none md:basis-auto" aria-label="Workspace">{views.map(v => <a key={v.id} className="flex min-h-11 items-center rounded-full px-1.5 text-[13px] font-semibold min-[420px]:px-2 min-[420px]:text-sm whitespace-nowrap hover:bg-soft aria-[current=page]:bg-ink aria-[current=page]:text-page sm:px-4.5 sm:text-base" href={`#${v.id}`} onClick={() => setView(v.id)} aria-current={view === v.id ? 'page' : undefined}>{v.label}</a>)}</nav>
      <div className="ml-auto flex items-center gap-2"><Button onClick={() => guide.current?.showModal()}>Scanner guide</Button><button className="grid size-11 place-items-center rounded-full border border-line bg-card hover:bg-soft" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}><Icon name={theme === 'dark' ? 'sun' : 'moon'} className="size-5" /></button></div>
    </header>
    <main id="main" className="min-w-0 flex-1 pt-3 pb-14 outline-none" tabIndex={-1}>
      {!themeStored ? <Notice className="mb-5" role="status">Theme changed for this session. Your browser could not save the preference.</Notice> : null}
      <InventoryWorkspace heading={heading} speedVisible={view === 'speed'} optimizerVisible={view === 'optimizer'} comparisonVisible={view === 'comparison'} visible={!demo && view === 'inventory'} onInventory={() => { setHasInventory(true); setDemo(false); }} />
      {view !== 'inventory' ? null : demo ? <>
        <CharacterEquipment selectedId={selectedId} onSelect={id => selectRelic(id, true)} />
        <div className="mt-12 grid grid-cols-1 items-start gap-6 min-[1100px]:grid-cols-[minmax(0,1fr)_340px]">
          <section aria-labelledby="collection-heading">
            <div className="mb-4 flex items-baseline justify-between gap-4"><h2 className="text-3xl font-extrabold tracking-tight" id="collection-heading">Relic collection</h2><span className="text-muted tabular-nums" aria-live="polite" role="status">{visibleRelics.length} of {demoRelics.length} relics</span></div>
            <InventoryFilters query={query} onQuery={setQuery} slot={slot} onSlot={setSlot} lockFilter={lockFilter} onLock={setLockFilter} sortOrder={sortOrder} onSort={setSortOrder} onReset={resetFilters} hasFilters={hasFilters} />
            {selectedHidden && visibleRelics.length > 0 ? <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-soft py-2 pr-2 pl-5"><p>Your selected relic is hidden by the filters.</p><Button onClick={resetFilters}>Show selected relic</Button></div> : null}
            {visibleRelics.length ? <div className={relicGrid} aria-label="Relic results">{visibleRelics.map(relic => <RelicCard key={relic.id} relic={demoView(relic)} selected={selectedId === relic.id} onSelect={() => selectRelic(relic.id)} />)}</div> : <div className={emptyState}><h3 className="text-2xl font-bold">No matching relics</h3><p className="text-muted">Try another search or reset the filters to view the collection.</p><Button onClick={resetFilters}>Show all relics</Button></div>}
          </section>
          <aside className={sidePanel} aria-label="Selected relic">{details}</aside>
        </div>
      </> : !hasInventory ? <div className="grid gap-5 md:grid-cols-2">
        <section className="flex flex-col items-start justify-center gap-4 rounded-[32px] bg-brand p-7 text-on-brand [--focus:#fff] sm:p-10" aria-labelledby="empty-heading"><div className="mb-2 flex gap-3" aria-hidden="true">{['117_0.png','117_2.png','314_0.png'].map(file => <RelicIcon key={file} image={file} rarity={5} size="lg" />)}</div><h2 className="text-5xl leading-none font-extrabold tracking-tight" id="empty-heading">Start with the demo</h2><p className="max-w-[46ch] text-lg text-brand-muted">Look around with eight example relics on Acheron. Nothing here touches your account.</p><Button variant="pop" onClick={toggleDemo}>Explore demo</Button><p className="text-sm text-brand-muted">Ready for your own? Scan from HSR or import a file above.</p></section>
        <section className="rounded-[32px] bg-card p-7 sm:p-10" aria-label="Prepare your inventory"><ScannerGuide /></section>
      </div> : null}
    </main>
    <footer className="flex flex-wrap items-center justify-between gap-x-5 border-t border-line py-3 text-sm text-muted"><span>Inventory data stays in this browser. No account needed.</span><div className="flex gap-5">{[['https://github.com/darelaj/orbit', 'Source Orbit'], ['https://github.com/darelaj/orbit/blob/main/docs/SOURCES.md#asset-and-font-sources', 'Asset & font credits']].map(([href, text]) => <a key={href} className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-link" href={href} target="_blank" rel="noreferrer">{text}</a>)}</div></footer>
    <dialog ref={guide} className="m-auto max-h-[calc(100dvh-32px)] w-[600px] max-w-[calc(100vw-32px)] rounded-[32px] bg-card p-6 text-ink backdrop:bg-black/60 sm:p-8" aria-labelledby="guide-heading"><div className="mb-4 flex items-center justify-between gap-4"><h2 className="text-sm font-semibold text-muted" id="guide-heading">Scanner guide</h2><Button onClick={() => guide.current?.close()} aria-label="Close guide">Close</Button></div><ScannerGuide /></dialog>
    <dialog ref={detail} className={detailDialog} aria-label="Selected relic details"><div className={detailBar}><Button onClick={() => detail.current?.close()}>Back to collection</Button><span className="text-sm font-semibold text-link">Demo</span></div>{details}</dialog>
  </div>;
}
