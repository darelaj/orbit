import { useState, type ReactNode } from 'react';
import { CharacterArtwork, CharacterIcon } from './CharacterArtwork';

type IconName = 'theme' | 'search' | 'lock' | 'unlock' | 'detail-lock';
const iconFiles: Record<IconName, { dark: string; light: string; size: number }> = {
  theme: { dark: 'dark-imgMoon.svg', light: 'light-imgSun.svg', size: 18 },
  search: { dark: 'dark-imgSearch.svg', light: 'light-imgSearch.svg', size: 18 },
  lock: { dark: 'dark-imgLockKeyhole.svg', light: 'light-imgLockKeyhole.svg', size: 13 },
  unlock: { dark: 'dark-imgLockOpen.svg', light: 'light-imgLockOpen.svg', size: 13 },
  'detail-lock': { dark: 'dark-imgLockKeyhole1.svg', light: 'light-imgLockKeyhole1.svg', size: 16 },
};

export function FigmaIcon({ name }: { name: IconName }) {
  const icon = iconFiles[name];
  return <span className="figma-icon" aria-hidden="true">
    <img className="icon-dark" src={`/assets/figma/${icon.dark}`} width={icon.size} height={icon.size} alt="" />
    <img className="icon-light" src={`/assets/figma/${icon.light}`} width={icon.size} height={icon.size} alt="" />
  </span>;
}

export function GameImage({ file, alt, character = false }: { file: string; alt: string; character?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="image-fallback" role={alt ? 'img' : 'presentation'} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>{character ? 'Artwork unavailable' : 'Image unavailable'}</span>;
  return <img src={`/assets/hsr/${file}`} alt={alt} width={character ? 2048 : 128} height={character ? 2048 : 128} fetchPriority={character ? 'high' : 'auto'} onError={() => setFailed(true)} />;
}

export type RelicView = {
  id: string; slot: string; name: string; shortName?: string; set: string; shortSet?: string;
  image: string | null; rarity: number; level: number; main: [string, string]; substats: [string, string][];
  owner: string; ownerId?: string; locked: boolean; discarded?: boolean;
};

export function RelicIcon({ image, rarity, alt = '' }: { image: string | null; rarity: number; alt?: string }) {
  return <span className="relic-icon" data-rarity={rarity}>{image ? <GameImage key={image} file={image} alt={alt} /> : <span className="image-fallback">No artwork</span>}</span>;
}

export function StatLedger({ stats }: { stats: [string, string][] }) {
  return <dl className="stat-ledger">{stats.map(([stat, value], i) => <div key={i}><dt>{stat}</dt><dd>{value}</dd></div>)}</dl>;
}

export function RelicDetails({ relic, position, alternatives, source }: { relic: RelicView | undefined; position?: string; alternatives?: ReactNode; source: ReactNode }) {
  if (!relic) return <div className="detail-empty"><h2>Relic details</h2><p>Select a relic from the collection to inspect its stats.</p></div>;
  return (
    <div className="relic-details" key={relic.id}>
      <div className="detail-heading"><h2>Relic details</h2>{position ? <span className="numeric">{position}</span> : null}</div>
      <div className="detail-identity">
        <RelicIcon image={relic.image} rarity={relic.rarity} alt={relic.name} />
        <div><h3>{relic.name}</h3><p className="set-name">{relic.set}</p><p className="detail-status">{relic.slot} · {relic.rarity}★ · +{relic.level}</p></div>
      </div>
      <div className="detail-main"><span>{relic.main[0]}</span><strong>{relic.main[1]}</strong></div>
      <StatLedger stats={relic.substats} />
      {alternatives}
      <dl className="item-meta"><div><dt>Equipped by</dt><dd>{relic.owner ? <><CharacterIcon id={relic.ownerId} name={relic.owner} />{relic.owner}</> : 'Not equipped'}</dd></div>{relic.discarded ? <div><dt>Discard</dt><dd>Marked for discard</dd></div> : null}</dl>
      <p className="lock-status"><FigmaIcon name={relic.locked ? 'detail-lock' : 'unlock'} />{relic.locked ? 'Locked' : 'Unlocked'}</p>
      <details className="source-info"><summary>Source &amp; precision</summary>{source}</details>
    </div>
  );
}

export function RelicCard({ relic, selected, onSelect }: { relic: RelicView; selected: boolean; onSelect: () => void }) {
  return (
    <button className="relic-card" aria-pressed={selected} onClick={onSelect} aria-label={`${relic.slot}: ${relic.name}, +${relic.level}, ${relic.main.join(' ')}, ${relic.owner ? `equipped by ${relic.owner}` : 'stored'}, ${relic.locked ? 'locked' : 'unlocked'}${relic.discarded ? ', marked for discard' : ''}. ${relic.substats.map(s => s.join(' ')).join(', ')}`}>
      <span className="card-identity">
        <RelicIcon image={relic.image} rarity={relic.rarity} />
        <span className="card-names"><span className="card-slot">{relic.slot}<span className="card-level">+{relic.level}</span></span><strong>{relic.shortName ?? relic.name}</strong><span>{relic.shortSet ?? relic.set}</span></span>
      </span>
      <span className="card-primary"><span>{relic.main[0]}</span><strong>{relic.main[1]}</strong></span>
      <span className="card-substats">{relic.substats.map(([stat, value], i) => <span key={i}><span>{stat}</span><b>{value}</b></span>)}</span>
      <span className="card-footer"><span>{relic.owner ? <CharacterIcon id={relic.ownerId} name={relic.owner} /> : null}{relic.owner || 'Not equipped'}</span><span><FigmaIcon name={relic.locked ? 'lock' : 'unlock'} />{relic.discarded ? 'Discard' : relic.locked ? 'Locked' : 'Unlocked'}</span></span>
    </button>
  );
}

export type LoadoutSlot = { slot: string; relic: RelicView | undefined; selected: boolean };

// The six slots sit on one orbit around the character, as on the in-game relic screen.
export function LoadoutOrbit({ characterId, name, alt, caption, slots, onSelect, children }: {
  characterId: string; name: string; alt: string; caption: string; slots: LoadoutSlot[]; onSelect: (id: string) => void; children?: ReactNode;
}) {
  return <section className="loadout-orbit" aria-label={`${name} loadout`}>
    <div className="orbit-identity"><h2>{name}</h2><p>{caption}</p>{children}</div>
    <div className="orbit-stage">
      <svg className="orbit-path" viewBox="0 0 640 280" aria-hidden="true"><ellipse cx="320" cy="140" rx="190" ry="136" /></svg>
      <div className="orbit-art"><CharacterArtwork id={characterId} alt={alt} /></div>
      <div className="orbit-slots" role="group" aria-label={`${name} equipment`}>{slots.map(({ slot, relic, selected }) =>
        <button key={slot} disabled={!relic} onClick={() => relic && onSelect(relic.id)} aria-label={relic ? `View ${slot} equipment` : `${slot}: empty slot`} aria-current={selected || undefined}>
          {relic ? <RelicIcon image={relic.image} rarity={relic.rarity} /> : <span className="relic-icon" />}
          <span className="orbit-label"><strong>{slot}</strong><small>{relic ? `${relic.main[0]} ${relic.main[1]}` : 'Empty'}</small></span>
        </button>)}</div>
    </div>
  </section>;
}
