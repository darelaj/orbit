import { demoRelics, slots, slotNames, type DemoRelic, type Slot } from './demo';
import { FigmaIcon, LoadoutOrbit, type RelicView } from './Equipment';

export type LockFilter = 'all' | 'locked' | 'unlocked';
export type SortOrder = 'equipped' | 'slot' | 'slot-reverse';

export function demoView(relic: DemoRelic): RelicView {
  return { ...relic, slot: slotNames[relic.slot], rarity: 5, level: 15, owner: relic.equipped ? 'Acheron' : '', ownerId: '1308' };
}

export function CharacterEquipment({ selectedId, onSelect }: { selectedId: string; onSelect: (id: string) => void }) {
  return <LoadoutOrbit characterId="1308" name="Acheron" alt="Acheron artwork for the demo equipment" caption="Demo loadout, 6 relics equipped" onSelect={onSelect}
    slots={slots.map(slot => {
      const relic = demoView(demoRelics.find(item => item.slot === slot && item.equipped)!);
      return { slot: slotNames[slot], relic, selected: relic.id === selectedId };
    })} />;
}

type FiltersProps = {
  query: string; onQuery: (value: string) => void;
  slot: Slot | 'all'; onSlot: (value: Slot | 'all') => void;
  lockFilter: LockFilter; onLock: (value: LockFilter) => void;
  sortOrder: SortOrder; onSort: (value: SortOrder) => void;
  onReset: () => void; hasFilters: boolean;
};

export function InventoryFilters(props: FiltersProps) {
  return <div className="filter-fields">
    <label className="search-field"><span>Search relics</span><span className="search-control"><FigmaIcon name="search" /><input type="search" placeholder="Name, set, or main stat" value={props.query} onChange={event => props.onQuery(event.target.value)} /></span></label>
    <label className="slot-field"><span>Slot</span><select value={props.slot} onChange={event => props.onSlot(event.target.value as Slot | 'all')}><option value="all">All slots</option>{slots.map(slot => <option key={slot} value={slot}>{slotNames[slot]}</option>)}</select></label>
    <label className="lock-field"><span>Lock status</span><select value={props.lockFilter} onChange={event => props.onLock(event.target.value as LockFilter)}><option value="all">All statuses</option><option value="locked">Locked</option><option value="unlocked">Unlocked</option></select></label>
    <label className="sort-field"><span>Sort by</span><select value={props.sortOrder} onChange={event => props.onSort(event.target.value as SortOrder)}><option value="equipped">Equipped first</option><option value="slot">Slot: Head to Rope</option><option value="slot-reverse">Slot: Rope to Head</option></select></label>
    <button className="reset-button" onClick={props.onReset} disabled={!props.hasFilters}>Reset filters</button>
  </div>;
}

export function ScannerGuide() {
  return <div className="scanner-guide">
    <h2>Read your full inventory</h2>
    <ol><li>Start Orbit with <code>npm.cmd start</code>.</li><li>Open HSR and stay on Click to Start.</li><li>In Inventory, open the scan panel at the top and choose Scan inventory.</li><li>Approve the Windows prompt, then enter the game.</li></ol>
    <p>Orbit installs the scanner and keeps it up to date. Already have an export? Import the JSON file from either scanner below. A UID alone only shows a public showcase, not your full inventory.</p>
    <div className="scanner-links"><a href="https://github.com/IceDynamix/reliquary-archiver" target="_blank" rel="noreferrer"><strong>Reliquary Archiver</strong><span>Reads game traffic, exact decimals</span></a><a href="https://github.com/kel-z/HSR-Scanner" target="_blank" rel="noreferrer"><strong>Kel-Z HSR Scanner</strong><span>Reads the screen</span></a></div>
    <p className="guide-limitation">Your inventory stays in this browser. Download a backup before you clear browser data.</p>
    <p className="fineprint">Kel-Z reads the screen, so its exports lack hidden SPD decimals. Reliquary exports keep them.</p>
  </div>;
}
