import { openView } from '../../app/view';
import ScannerPanel from './ScannerPanel';
import { PortraitRow } from '../../app/CharacterArtwork';
import { detailBar, detailDialog, emptyState, relicGrid, sidePanel } from '../../app/layout';
import { Alert, Button, Field, FileButton, Input, More, Notice, PillPanel, Select } from '../../app/ui';
import { catalogueItem, formatMainStat } from '../../domain/catalogue';
import { CharacterLoadout, RelicCard, RelicDetails, StatLedger, type RelicView } from '../../app/Equipment';
import { Component, lazy, Suspense, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { backupInventory, formatStat, referenceWarnings, inventorySlots, MAX_BYTES, parseInventory, type Inventory, type InventoryRelic, type Stat } from '../../domain/inventory';
import { loadInventory, saveInventory } from '../../storage/inventory';

// Build tools carry the character data and the optimizer, so they load on first use.
const ComparisonWorkspace = lazy(() => import('../comparison/ComparisonWorkspace'));
class LoadBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <div role="alert"><p>Build tools stopped working. Check that Orbit is still running, then reload. Unsaved builds are lost; saved data is not affected.</p><Button className="mt-3" onClick={() => location.reload()}>Reload Orbit</Button></div> : this.props.children; }
}

function relicView(relic: InventoryRelic, names: Map<string, string>): RelicView {
  const item = catalogueItem(relic);
  return { ...relic, name: item?.name ?? relic.setName, set: relic.setName, image: item ? `relic/${item.icon}` : null,
    main: [relic.mainStat, formatMainStat(relic)], substats: relic.substats.map(formatStat),
    owner: relic.location && (names.get(relic.location) ?? `Character ${relic.location}`), ownerId: relic.location };
}
function InactiveStats({ title, stats }: { title: string; stats: Stat[] }) {
  return stats.length ? <><h4 className="mt-5 mb-1 font-semibold">{title}</h4><StatLedger stats={stats.map(formatStat)} /></> : null;
}
function Details({ relic, names }: { relic: InventoryRelic | undefined; names: Map<string, string> }) {
  return <RelicDetails relic={relic && relicView(relic, names)}
    alternatives={relic && <><InactiveStats title="Preview substats (inactive)" stats={relic.preview} /><InactiveStats title="Reroll alternative (inactive)" stats={relic.reroll} /></>}
    source={relic && <><p>The main stat comes from the relic catalogue. Substats are shown to three decimals; calculations use the exact imported values:</p><p>{relic.substats.map(s => `${formatStat(s)[0]} ${s.value}`).join(', ') || 'none'}</p><p>Scanner ID: {relic.id}. Set ID: {relic.setId}</p></>} />;
}
type Sort = '' | 'level' | 'speed' | 'crit';
const substat = (relic: InventoryRelic, key: string) => relic.substats.find(s => s.key === key)?.value ?? 0;
const sortValue: Record<Exclude<Sort, ''>, (relic: InventoryRelic) => number> = {
  level: relic => relic.level, speed: relic => substat(relic, 'SPD'),
  crit: relic => 2 * substat(relic, 'CRIT Rate_') + substat(relic, 'CRIT DMG_'),
};
/** Packet scans keep the game's item IDs, so two of them can be compared. OCR IDs change with every scan. */
function importChanges(saved: Inventory | null, next: Inventory) {
  if (!saved || saved.precision !== 'packet' || next.precision !== 'packet') return '';
  const before = new Set(saved.relics.map(r => r.id)); const after = new Set(next.relics.map(r => r.id));
  return ` Compared with your saved inventory: ${next.relics.filter(r => !before.has(r.id)).length} new, ${saved.relics.filter(r => !after.has(r.id)).length} gone.`;
}
const noExtra = { set: '', main: '', rarity: '', level: '', owner: '' };

export default function InventoryWorkspace({ visible, onInventory, heading, comparisonVisible = false, optimizerVisible = false, speedVisible = false }: { visible: boolean; onInventory: () => void; heading?: ReactNode; comparisonVisible?: boolean; optimizerVisible?: boolean; speedVisible?: boolean }) {
  const [inventory, setInventory] = useState<Inventory | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [pending, setPending] = useState<Inventory | null>(null);
  const [scannerOpened, setScannerOpened] = useState(false);
  const [scanBusy, setScanBusy] = useState(false);
  const [query, setQuery] = useState('');
  const [slot, setSlot] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [extra, setExtra] = useState(noExtra);
  const [loadoutOwner, setLoadoutOwner] = useState('');
  const [sort, setSort] = useState<Sort>('');
  const [buildRequest, setBuildRequest] = useState<{ owner: string } | null>(null);
  const buildsVisible = comparisonVisible || optimizerVisible || speedVisible;
  const [buildsOpened, setBuildsOpened] = useState(buildsVisible);
  if (buildsVisible && !buildsOpened) setBuildsOpened(true);
  const results = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState('');
  const detail = useRef<HTMLDialogElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const focusPreview = useRef(false);
  const onInventoryRef = useRef(onInventory);
  onInventoryRef.current = onInventory;
  useEffect(() => {
    let active = true;
    loadInventory().then(value => { if (active && value) { setInventory(value); onInventoryRef.current(); } })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : 'Local storage is unavailable.'); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => { if (pending && focusPreview.current) { preview.current?.focus(); focusPreview.current = false; } }, [pending]);
  async function read(file: File | undefined) {
    if (!file) return;
    setBusy(true); setError(''); setPending(null);
    try {
      if (file.size > MAX_BYTES) throw new Error('File: maximum size is 20 MiB');
      setPending(parseInventory(await file.text()));
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not read this file.'); }
    finally { setBusy(false); }
  }
  async function commit() {
    if (!pending) return;
    setBusy(true); setError('');
    try {
      await saveInventory(pending);
      resetFilters(); setInventory(pending); setPending(null); setSelected(''); onInventory();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not save inventory.'); }
    finally { setBusy(false); }
  }
  function backup() {
    if (!inventory) return;
    const url = URL.createObjectURL(new Blob([backupInventory(inventory)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = 'orbit-inventory.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const names = useMemo(() => new Map(inventory?.characters.map(c => [c.id, c.name])), [inventory]);
  const searchText = useMemo(() => new Map(inventory?.relics.map(r => [r.id, `${r.setName} ${r.setId} ${r.id} ${r.mainStat} ${r.location} ${names.get(r.location) ?? ''} ${catalogueItem(r)?.name ?? ''}`.toLowerCase()])), [inventory, names]);
  const filtered = useMemo(() => { const text = query.trim().toLowerCase(); const found = inventory?.relics.filter(r => (!slot || r.slot === slot) &&
    (!status || (status === 'locked' ? r.locked : status === 'unlocked' ? !r.locked : status === 'kept' ? !r.discarded : status === 'discarded' ? r.discarded : status === 'equipped' ? !!r.location : !r.location)) &&
    (!extra.set || r.setId === extra.set) && (!extra.main || r.mainStat === extra.main) &&
    (!extra.rarity || r.rarity === Number(extra.rarity)) && (!extra.level || r.level >= Number(extra.level)) && (!extra.owner || r.location === extra.owner) &&
    searchText.get(r.id)!.includes(text)) ?? [];
    return sort ? found.sort((a, b) => sortValue[sort](b) - sortValue[sort](a)) : found;
  }, [inventory, searchText, query, slot, status, extra, sort]);
  const owners = useMemo(() => [...new Set(inventory?.relics.map(r => r.location).filter(Boolean))], [inventory]);
  const warnings = useMemo(() => inventory ? referenceWarnings(inventory) : [], [inventory]);
  const ownerName = (id: string) => names.get(id) ?? `Character ${id}`;
  const hero = owners.includes(loadoutOwner) ? loadoutOwner : owners[0];
  const moreFilters = [status, extra.rarity, extra.level, extra.owner].filter(Boolean).length;
  const hasFilters = moreFilters > 0 || !!(query || slot || extra.set || extra.main);
  function resetFilters() { setExtra(noExtra); setQuery(''); setSlot(''); setStatus(''); setPage(0); }
  // The side panel sits next to the collection, so equipped relics always open in the dialog.
  function select(id: string, openDialog = !!globalThis.matchMedia?.('(max-width: 1099px)').matches) { setSelected(id); if (openDialog) detail.current?.showModal?.(); }
  function turnPage(next: number) { setPage(next); results.current?.scrollIntoView?.(); }
  function extraSelect(key: keyof typeof extra, label: string, options: string[][]) {
    return <Field key={key}>{label}<Select value={extra[key]} onChange={e => { setExtra({ ...extra, [key]: e.target.value }); setPage(0); }}><option value="">All</option>{options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</Select></Field>;
  }
  const pages = Math.max(1, Math.ceil(filtered.length / 48));
  const currentPage = Math.min(page, pages - 1);
  const chosen = inventory?.relics.find(r => r.id === selected);
  const progression = inventory?.characters.find(c => c.id === hero)?.progression;
  const equippedCount = inventory?.relics.filter(r => r.location === hero).length ?? 0;
  return <section aria-label="Personal inventory">
    <div className="mb-5 flex flex-wrap items-center gap-3">{heading}
      <div className="contents" hidden={buildsVisible}>
        <PillPanel primary title="Scan inventory from HSR" onToggle={event => { if (event.currentTarget.open) setScannerOpened(true); }}>{scannerOpened && <ScannerPanel disabled={busy || pending !== null} onBusy={setScanBusy} onPreview={value => { focusPreview.current = true; setError(''); setPending(value); }} />}</PillPanel>
        <FileButton accept=".json,application/json" disabled={busy || scanBusy} onChange={event => { void read(event.target.files?.[0]); event.target.value = ''; }}>Import scanner JSON or Orbit backup</FileButton>
        <Button disabled={!inventory || busy} onClick={backup}>Download backup</Button>
      </div>
    </div>
    {busy && <p className="mb-4 text-muted" role="status">Opening your inventory…</p>}
    {error && <div className="mb-4"><Alert>{error}</Alert></div>}
    {pending && <Notice className="mb-5" ref={preview} tabIndex={-1}><p className="text-lg font-medium">{pending.relics.length} {pending.relics.length === 1 ? 'relic' : 'relics'} from {pending.source === 'reliquary_archiver' ? 'Reliquary' : pending.source}.{importChanges(inventory, pending)}{inventory ? ' Replacing removes the inventory saved now. Saved builds and teams stay.' : ''}{pending.relics.length ? '' : ' This file is empty.'}</p><div className="mt-4 flex flex-wrap gap-3 text-ink"><Button variant="primary" disabled={busy} onClick={() => void commit()}>Replace inventory</Button><Button disabled={busy} onClick={() => setPending(null)}>Cancel import</Button></div></Notice>}
    <div hidden={!buildsVisible}>{buildsOpened && <LoadBoundary><Suspense fallback={<p role="status">Opening build tools…</p>}><ComparisonWorkspace speedVisible={speedVisible} optimizerVisible={optimizerVisible} inventory={inventory} request={buildRequest} /></Suspense></LoadBoundary>}</div>
    {visible && inventory && <>
      {hero && <CharacterLoadout characterId={hero} name={ownerName(hero)} alt={`${ownerName(hero)} artwork`} onSelect={id => select(id, true)}
        caption={[progression?.level && `Level ${progression.level}`, progression?.path, `${equippedCount} of 6 relics equipped`].filter(Boolean).join(', ')}
        slots={inventorySlots.map(s => { const relic = inventory.relics.find(r => r.slot === s && r.location === hero); return { slot: s, relic: relic && relicView(relic, names), selected: !!relic && relic.id === selected }; })}
        action={names.has(hero) && <Button variant="pop" className="px-7 text-lg" onClick={() => { setBuildRequest({ owner: hero }); openView('comparison'); }}>Improve this build</Button>}
        people={owners.length > 1 && <div className="mt-4"><PortraitRow label="Characters wearing relics" people={owners.map(id => ({ id, name: ownerName(id) }))} selected={hero} onSelect={setLoadoutOwner} /></div>} />}
      <div className="mt-12 grid grid-cols-1 items-start gap-6 min-[1100px]:grid-cols-[minmax(0,1fr)_340px]"><div className="min-w-0">
        <div className="mb-4 flex scroll-mt-4 items-baseline justify-between gap-4" ref={results}><h2 className="text-3xl font-extrabold tracking-tight">Relic collection</h2><p className="text-muted tabular-nums" aria-live="polite">{filtered.length} of {inventory.relics.length} imported relics</p></div>
        <div className="grid grid-cols-2 items-end gap-3 md:grid-cols-3">
          <Field className="col-span-full md:col-auto">Search inventory<Input type="search" placeholder="Name, set, stat or character" value={query} onChange={e => { setQuery(e.target.value); setPage(0); }} /></Field>
          <Field>Inventory slot<Select value={slot} onChange={e => { setSlot(e.target.value); setPage(0); }}><option value="">All slots</option>{inventorySlots.map(s => <option key={s}>{s}</option>)}</Select></Field>
          {extraSelect('set', 'Relic set', [...new Map(inventory.relics.map(r => [r.setId, r.setName])).entries()])}
          {extraSelect('main', 'Main stat', [...new Set(inventory.relics.map(r => r.mainStat))].sort().map(s => [s, s]))}
          <Field>Sort by<Select value={sort} onChange={e => { setSort(e.target.value as Sort); setPage(0); }}><option value="">Import order</option><option value="level">Highest level</option><option value="speed">Highest SPD substat</option><option value="crit">Highest CRIT substats</option></Select></Field>
          <Button disabled={!hasFilters} onClick={resetFilters}>Reset filters</Button>
        </div>
        <More className="mt-2 mb-5" title={`More filters${moreFilters ? ` (${moreFilters} active)` : ''}`}><div className="grid grid-cols-2 gap-3 pt-1 md:grid-cols-4">
          <Field>Inventory status<Select value={status} onChange={e => { setStatus(e.target.value); setPage(0); }}><option value="">All items</option><option value="locked">Locked</option><option value="unlocked">Unlocked</option><option value="kept">Not marked for discard</option><option value="discarded">Marked for discard</option><option value="equipped">Equipped</option><option value="stored">Not equipped</option></Select></Field>
          {extraSelect('rarity', 'Rarity', ['2', '3', '4', '5'].map(s => [s, `${s} stars`]))}
          {extraSelect('level', 'Minimum level', Array.from({ length: 16 }, (_, i) => [String(i), `+${i}`]))}
          {extraSelect('owner', 'Equipped character', owners.map(id => [id, ownerName(id)]))}
        </div></More>
        {!filtered.length && <div className={emptyState}><h3 className="text-2xl font-bold">{inventory.relics.length ? 'No matching relics' : 'This inventory has no relics'}</h3><p className="text-muted">{inventory.relics.length ? 'Reset the filters to see the whole collection.' : 'Scan again or import another file.'}</p></div>}
        <div className={relicGrid}>{filtered.slice(currentPage * 48, (currentPage + 1) * 48).map(r => <RelicCard key={r.id} relic={relicView(r, names)} selected={r.id === selected} onSelect={() => select(r.id)} />)}</div>
        <div className="my-6 flex flex-wrap items-center gap-4"><Button disabled={currentPage === 0} onClick={() => turnPage(currentPage - 1)}>Previous page</Button><span className="tabular-nums">Page {currentPage + 1} of {pages}</span><Button disabled={currentPage + 1 >= pages} onClick={() => turnPage(currentPage + 1)}>Next page</Button></div>
        <p className="text-sm text-muted">Imported {inventory.importedAt ? new Date(inventory.importedAt).toLocaleString() : 'at an unknown time (legacy backup)'} from {inventory.source}, schema {inventory.version}. {inventory.precision === 'ocr' ? 'This source has no hidden SPD decimals.' : 'Values keep their exact decimals.'}</p>
        {warnings.length > 0 && <More title={`Relics with an unknown owner (${warnings.length})`}>{warnings.map(w => <p key={w}>{w}</p>)}</More>}
      </div><aside className={sidePanel} aria-label="Imported relic details"><Details relic={chosen} names={names} /></aside></div>
      <dialog ref={detail} className={detailDialog} aria-label="Imported relic details"><div className={detailBar}><Button onClick={() => detail.current?.close()}>Back to inventory</Button></div><Details relic={chosen} names={names} /></dialog>
    </>}
  </section>;
}
