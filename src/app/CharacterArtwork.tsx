import { useState, type ReactNode } from 'react';
import { characterArtwork } from '../domain/character-art';

const smallTile = 'grid size-32 place-items-center rounded-4xl bg-white/15 object-contain p-2 text-center text-sm';
function Unavailable({ alt }: { alt: string }) {
  return <span className={smallTile} role="img" aria-label={alt}>Artwork unavailable</span>;
}
function Portrait({ src, icon, alt }: { src: string; icon: string; alt: string }) {
  const [failures, setFailures] = useState(0);
  if (failures > 1) return <Unavailable alt={alt} />;
  // Offline or blocked: the local icon still shows who this is.
  if (failures === 1) return <img key="icon" className={smallTile} src={icon} alt={alt} width={128} height={128} onError={() => setFailures(2)} />;
  return <img className="absolute -top-3 left-1/2 size-96 max-w-none -translate-x-1/2 object-contain sm:-top-6 sm:size-auto sm:w-full xl:-top-30" src={src} alt={alt} width={2048} height={2048} fetchPriority="high" decoding="async" referrerPolicy="no-referrer" crossOrigin="anonymous" onError={() => setFailures(1)} />;
}
export function CharacterArtwork({ id, alt }: { id: string; alt?: string }) {
  const artwork = characterArtwork(id);
  const label = alt ?? `${artwork?.name ?? `Character ${id}`} artwork`;
  return artwork ? <Portrait key={artwork.url} src={artwork.url} icon={artwork.icon} alt={label} /> : <Unavailable alt={label} />;
}
const iconSizes = { sm: 'size-7 rounded-[10px] text-xs', md: 'size-14 rounded-[18px] text-xl', lg: 'size-17 rounded-[22px] text-2xl' };
/** Decorative: always place it next to the character's name. */
export function CharacterIcon({ id, name, size = 'sm' }: { id: string | undefined; name: string; size?: keyof typeof iconSizes }) {
  const [failed, setFailed] = useState('');
  const icon = id && id !== failed ? characterArtwork(id)?.icon : undefined;
  return <span className={`inline-grid flex-none place-items-center overflow-hidden bg-soft font-bold text-muted ${iconSizes[size]}`} data-icon aria-hidden="true">{icon ? <img className="size-full object-cover" src={icon} alt="" width={128} height={128} loading="lazy" onError={() => setFailed(id!)} /> : name.trim().charAt(0).toUpperCase()}</span>;
}

/** Wide violet banner: who this is, a few facts, and the main action. */
export function CharacterHero({ id, name, alt, caption, children, compact = false }: { id?: string; name: string; alt?: string; caption: ReactNode; children?: ReactNode; compact?: boolean }) {
  return <section className={`relative flex flex-col overflow-hidden sm:flex-row rounded-[32px] bg-brand text-on-brand [--focus:#fff] ${compact ? 'min-h-56' : 'min-h-80 lg:min-h-98'}`}>
    {id && <div className="pointer-events-none relative grid h-44 flex-none place-items-center mask-b-from-60% sm:absolute sm:inset-y-0 sm:right-0 sm:h-auto sm:w-1/2 sm:mask-none sm:mask-l-from-70% sm:mask-l-to-100% xl:right-5 xl:w-180 xl:mask-l-from-65% xl:mask-l-to-95%"><CharacterArtwork id={id} alt={alt} /></div>}
    <div className={`relative flex w-full flex-col items-start justify-center p-6 sm:w-1/2 xl:w-[56%] ${compact ? 'gap-4 sm:p-8' : 'gap-6 sm:p-10'} ${id ? 'max-sm:pt-2' : ''}`}>
      <div><h2 className={`leading-[.92] font-extrabold tracking-tight text-balance ${compact || name.length > 14 ? 'text-[clamp(34px,5vw,64px)]' : 'text-[clamp(48px,7vw,92px)]'}`}>{name}</h2><div className="mt-3 text-lg text-brand-muted">{caption}</div></div>
      {children}
    </div>
  </section>;
}
/** Horizontal row of portraits. The selected one turns yellow. */
export function PortraitRow({ label, people, selected, onSelect, pressed = false }: { label: string; people: { id: string; name: string }[]; selected: string; onSelect: (id: string) => void; pressed?: boolean }) {
  return <div role="group" aria-label={label} className="-mx-2 flex gap-1 overflow-x-auto px-2 py-2 [scrollbar-color:var(--line)_transparent] [scrollbar-width:thin]">{people.map(person => {
    const active = person.id === selected;
    return <button key={person.id} aria-pressed={pressed ? active : undefined} aria-current={!pressed && active ? 'true' : undefined} onClick={() => onSelect(person.id)} className={`flex w-21 flex-none flex-col items-center gap-1.5 rounded-3xl p-2 text-center text-[13px] leading-tight wrap-break-word ${active ? 'font-bold text-ink [&>span:first-child]:bg-pop [&>span:first-child]:outline-4 [&>span:first-child]:outline-ink' : 'font-medium text-muted hover:text-ink [&>span:first-child]:hover:bg-line'}`}><CharacterIcon id={person.id} name={person.name} size="lg" /><span className="line-clamp-2 w-full">{person.name}</span></button>;
  })}</div>;
}
