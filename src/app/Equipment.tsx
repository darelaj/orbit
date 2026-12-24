import { useState, type ReactNode } from 'react';
import { CharacterHero, CharacterIcon } from './CharacterArtwork';
import { Icon, More } from './ui';

export function GameImage({ file, alt }: { file: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="p-1 text-center text-xs leading-tight" role={alt ? 'img' : 'presentation'} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>Image unavailable</span>;
  return <img className="size-[92%] object-contain" src={`/assets/hsr/${file}`} alt={alt} width={128} height={128} loading="lazy" onError={() => setFailed(true)} />;
}

export type RelicView = {
  id: string; slot: string; name: string; shortName?: string; set: string; shortSet?: string;
  image: string | null; rarity: number; level: number; main: [string, string]; substats: [string, string][];
  owner: string; ownerId?: string; locked: boolean; discarded?: boolean;
};

const tileSizes = { md: 'size-16 rounded-[18px]', lg: 'size-26 rounded-[26px]' };
export function RelicIcon({ image, rarity, alt = '', size = 'md' }: { image: string | null; rarity: number; alt?: string; size?: keyof typeof tileSizes }) {
  return <span data-rarity={rarity} className={`grid flex-none place-items-center overflow-hidden bg-soft data-[rarity=2]:bg-rarity-2 data-[rarity=3]:bg-rarity-3 data-[rarity=4]:bg-rarity-4 data-[rarity=5]:bg-rarity-5 ${tileSizes[size]}`}>{image ? <GameImage key={image} file={image} alt={alt} /> : <span className="p-1 text-center text-xs leading-tight">No artwork</span>}</span>;
}
export function EmptyTile() { return <span className="size-16 flex-none rounded-[18px] border-2 border-dashed border-current opacity-40" />; }

export function StatLedger({ stats }: { stats: [string, string][] }) {
  return <dl>{stats.map(([stat, value], i) => <div key={i} className="flex min-h-9 items-center justify-between gap-4 border-b border-line"><dt className="text-muted">{stat}</dt><dd className="font-semibold tabular-nums">{value}</dd></div>)}</dl>;
}

export function RelicDetails({ relic, position, alternatives, source }: { relic: RelicView | undefined; position?: string; alternatives?: ReactNode; source: ReactNode }) {
  if (!relic) return <div className="p-7"><h2 className="text-2xl font-bold">Relic details</h2><p className="mt-2 text-muted">Select a relic from the collection to inspect its stats.</p></div>;
  return (
    <div className="p-6 wrap-anywhere" key={relic.id}>
      <div className="mb-4 flex items-baseline justify-between gap-3"><h2 className="text-xl font-bold">Relic details</h2>{position ? <span className="text-sm text-muted tabular-nums">{position}</span> : null}</div>
      <RelicIcon image={relic.image} rarity={relic.rarity} alt={relic.name} size="lg" />
      <h3 className="mt-4 text-xl leading-tight font-bold">{relic.name}</h3>
      <p className="mt-1 text-muted">{relic.set}</p>
      <p className="mt-1 font-medium">{relic.slot}, {relic.rarity} stars, +{relic.level}</p>
      <div className="mt-5 mb-3"><strong className="block text-5xl leading-none font-extrabold tabular-nums">{relic.main[1]}</strong><span className="mt-1 block text-muted">{relic.main[0]}</span></div>
      <StatLedger stats={relic.substats} />
      {alternatives}
      <dl className="mt-4 grid gap-1"><div className="flex min-h-9 items-center justify-between gap-4"><dt className="text-muted">Equipped by</dt><dd className="flex items-center gap-2 text-right font-semibold">{relic.owner ? <><CharacterIcon id={relic.ownerId} name={relic.owner} />{relic.owner}</> : 'Not equipped'}</dd></div>{relic.discarded ? <div className="flex min-h-9 items-center justify-between gap-4"><dt className="text-muted">Discard</dt><dd className="font-semibold">Marked for discard</dd></div> : null}</dl>
      <p className="flex min-h-9 items-center gap-2 text-muted"><Icon name={relic.locked ? 'lock' : 'unlock'} />{relic.locked ? 'Locked' : 'Unlocked'}</p>
      <More title={<>Source &amp; precision</>}><div className="grid gap-2 text-sm text-muted">{source}</div></More>
    </div>
  );
}

function CardStats({ relic }: { relic: RelicView }) {
  return <><span className="mt-2 text-[28px] leading-none font-bold tabular-nums">{relic.main[1]}</span><span className="text-sm text-muted">{relic.main[0]}</span>
    <span className="mt-3 grid w-full gap-1 text-sm">{relic.substats.map(([stat, value], i) => <span key={i} className="flex justify-between gap-2"><span className="text-muted">{stat}</span><b className="font-semibold tabular-nums">{value}</b></span>)}</span></>;
}

export function RelicCard({ relic, selected, onSelect }: { relic: RelicView; selected: boolean; onSelect: () => void }) {
  return (
    <button className="flex min-w-0 flex-col items-start rounded-3xl bg-card p-4 text-left transition-colors hover:bg-soft aria-pressed:bg-pop aria-pressed:text-on-pop aria-pressed:**:text-on-pop aria-pressed:**:data-icon:bg-pop-deep aria-pressed:**:data-rarity:bg-pop-deep" aria-pressed={selected} onClick={onSelect} aria-label={`${relic.slot}: ${relic.name}, +${relic.level}, ${relic.main.join(' ')}, ${relic.owner ? `equipped by ${relic.owner}` : 'stored'}, ${relic.locked ? 'locked' : 'unlocked'}${relic.discarded ? ', marked for discard' : ''}. ${relic.substats.map(s => s.join(' ')).join(', ')}`}>
      <span className="flex w-full items-start justify-between gap-3"><RelicIcon image={relic.image} rarity={relic.rarity} size="lg" /><span className="grid justify-items-end text-right text-sm text-muted"><b className="text-lg font-bold text-ink">+{relic.level}</b>{relic.slot}</span></span>
      <strong className="mt-3 line-clamp-2 leading-tight font-bold">{relic.shortName ?? relic.name}</strong>
      <span className="line-clamp-1 text-sm text-muted">{relic.shortSet ?? relic.set}</span>
      <CardStats relic={relic} />
      <span className="mt-auto flex w-full items-center justify-between gap-2 pt-3 text-sm text-muted"><span className="flex min-w-0 items-center gap-2">{relic.owner ? <CharacterIcon id={relic.ownerId} name={relic.owner} /> : null}{relic.owner || 'Not equipped'}</span><span className="flex items-center gap-1.5"><Icon name={relic.locked ? 'lock' : 'unlock'} />{relic.discarded ? 'Discard' : relic.locked ? 'Locked' : 'Unlocked'}</span></span>
    </button>
  );
}

// shortcut: adds the displayed values (three decimals), enough for a one-decimal headline; use calculateBuild for thresholds.
function relicTotals(relics: RelicView[]) {
  const stats = relics.flatMap(relic => [relic.main, ...relic.substats]);
  return ([['SPD', false], ['CRIT Rate', true], ['CRIT DMG', true], ['ATK', true]] as const).map(([stat, percent]) => {
    const total = stats.reduce((sum, [name, value]) => name === stat && value.endsWith('%') === percent && Number.isFinite(parseFloat(value)) ? sum + parseFloat(value) : sum, 0);
    return [stat, `+${total.toFixed(1)}${percent ? '%' : ''}`] as const;
  });
}

const unknownMain = (relic: RelicView) => !/\d/.test(relic.main[1]);

export type LoadoutSlot = { slot: string; relic: RelicView | undefined; selected: boolean };

/** Banner, then six large cards: one for each slot this character wears. */
export function CharacterLoadout({ characterId, name, alt, caption, slots, onSelect, action, people }: {
  characterId: string; name: string; alt: string; caption: string; slots: LoadoutSlot[]; onSelect: (id: string) => void; action?: ReactNode; people?: ReactNode;
}) {
  return <section aria-label={`${name} loadout`}>
    <CharacterHero id={characterId} name={name} alt={alt} caption={caption}>
      <div><p className="mb-2 text-sm text-brand-muted">From relic stats alone{slots.some(s => s.relic && unknownMain(s.relic)) ? '. Partial: Orbit does not know every main stat here.' : ''}</p><dl className="flex flex-wrap gap-x-8 gap-y-3">{relicTotals(slots.flatMap(s => s.relic ?? [])).map(([stat, value]) => <div key={stat} className="flex flex-col-reverse"><dt className="text-sm text-brand-muted">{stat}</dt><dd className="text-3xl leading-none font-bold tabular-nums lg:text-4xl">{value}</dd></div>)}</dl></div>
      {action}
    </CharacterHero>
    {people}
    <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:gap-4 xl:grid-cols-6" role="group" aria-label={`${name} equipment`}>{slots.map(({ slot, relic, selected }) =>
      <button key={slot} disabled={!relic} onClick={() => relic && onSelect(relic.id)} aria-label={relic ? `View ${slot} equipment` : `${slot}: empty slot`} aria-current={selected || undefined} className="flex min-w-0 flex-col items-start rounded-3xl bg-card p-4 text-left transition-colors not-disabled:hover:bg-soft disabled:cursor-default disabled:border-2 disabled:border-dashed disabled:border-line disabled:bg-transparent aria-[current=true]:outline-4 aria-[current=true]:outline-ink">
        {relic ? <><span className="self-center"><RelicIcon image={relic.image} rarity={relic.rarity} size="lg" /></span><span className="mt-3 text-sm text-muted">{slot} +{relic.level}</span><strong className="line-clamp-2 min-h-[2.5em] leading-tight font-bold">{relic.shortName ?? relic.name}</strong><CardStats relic={relic} /></> : <><strong className="font-bold">{slot}</strong><span className="text-muted">Empty</span></>}
      </button>)}</div>
  </section>;
}
