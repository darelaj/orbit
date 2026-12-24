import { demoRelics, slots, slotNames, type DemoRelic, type Slot } from './demo';
import { CharacterLoadout, type RelicView } from './Equipment';
import { Button, Field, Icon, Input, Select } from './ui';

export type LockFilter = 'all' | 'locked' | 'unlocked';
export type SortOrder = 'equipped' | 'slot' | 'slot-reverse';

export function demoView(relic: DemoRelic): RelicView {
  return { ...relic, slot: slotNames[relic.slot], rarity: 5, level: 15, owner: relic.equipped ? 'Acheron' : '', ownerId: '1308' };
}

export function CharacterEquipment({ selectedId, onSelect }: { selectedId: string; onSelect: (id: string) => void }) {
  return <CharacterLoadout characterId="1308" name="Acheron" alt="Acheron artwork for the demo equipment" caption="Demo loadout, 6 relics equipped" onSelect={onSelect}
    slots={slots.map(slot => {
      const relic = demoView(demoRelics.find(item => item.slot === slot && item.equipped)!);
      return { slot: slotNames[slot], relic, selected: relic.id === selectedId };
    })} />;
}

export const filterGrid = 'mb-5 grid grid-cols-2 items-end gap-3 lg:grid-cols-[1.6fr_1fr_1fr_1fr_auto]';

type FiltersProps = {
  query: string; onQuery: (value: string) => void;
  slot: Slot | 'all'; onSlot: (value: Slot | 'all') => void;
  lockFilter: LockFilter; onLock: (value: LockFilter) => void;
  sortOrder: SortOrder; onSort: (value: SortOrder) => void;
  onReset: () => void; hasFilters: boolean;
};

export function InventoryFilters(props: FiltersProps) {
  return <div className={filterGrid}>
    <Field className="col-span-full lg:col-auto"><span>Search relics</span><span className="relative flex items-center"><Icon name="search" className="absolute left-4 size-4.5" /><Input className="pl-11!" type="search" placeholder="Name, set, or main stat" value={props.query} onChange={event => props.onQuery(event.target.value)} /></span></Field>
    <Field><span>Slot</span><Select value={props.slot} onChange={event => props.onSlot(event.target.value as Slot | 'all')}><option value="all">All slots</option>{slots.map(slot => <option key={slot} value={slot}>{slotNames[slot]}</option>)}</Select></Field>
    <Field><span>Lock status</span><Select value={props.lockFilter} onChange={event => props.onLock(event.target.value as LockFilter)}><option value="all">All statuses</option><option value="locked">Locked</option><option value="unlocked">Unlocked</option></Select></Field>
    <Field><span>Sort by</span><Select value={props.sortOrder} onChange={event => props.onSort(event.target.value as SortOrder)}><option value="equipped">Equipped first</option><option value="slot">Slot: Head to Rope</option><option value="slot-reverse">Slot: Rope to Head</option></Select></Field>
    <Button onClick={props.onReset} disabled={!props.hasFilters}>Reset filters</Button>
  </div>;
}

export function ScannerGuide() {
  const card = 'grid gap-1 rounded-2xl bg-soft p-4 no-underline hover:bg-line';
  return <div className="grid gap-3 text-muted">
    <h2 className="text-2xl font-bold text-ink">Read your full inventory</h2>
    <ol className="grid list-decimal gap-1.5 pl-5"><li>On your Windows PC, open HSR and stay on Click to Start.</li><li>In Inventory, open the scan panel at the top and follow its steps.</li><li>Approve the Windows prompt, then enter the game.</li></ol>
    <p>Already in the game? Keep Reliquary Archiver open from login and choose Get from Reliquary in the scan panel. You do not need to log out again.</p>
    <p>Orbit gets the scanner for you and uses the newest compatible version. Already have an export? Import the JSON file from either scanner below. A UID alone only shows a public showcase, not your full inventory.</p>
    <div className="grid gap-3 sm:grid-cols-2"><a className={card} href="https://github.com/IceDynamix/reliquary-archiver" target="_blank" rel="noreferrer"><strong className="text-ink">Reliquary Archiver</strong><span className="text-sm">Reads game traffic, exact decimals</span></a><a className={card} href="https://github.com/kel-z/HSR-Scanner" target="_blank" rel="noreferrer"><strong className="text-ink">Kel-Z HSR Scanner</strong><span className="text-sm">Reads the screen</span></a></div>
    <p>Your inventory stays in this browser. Download a backup before you clear browser data.</p>
    <p className="text-sm">Kel-Z reads the screen, so its exports lack hidden SPD decimals. Reliquary exports keep them.</p>
  </div>;
}
