import { useState } from 'react';
import { characterArtwork } from '../domain/character-art';

function Unavailable({ alt }: { alt: string }) {
  return <span className="image-fallback" role="img" aria-label={alt}>Artwork unavailable</span>;
}
function Portrait({ src, icon, alt }: { src: string; icon: string; alt: string }) {
  const [failures, setFailures] = useState(0);
  if (failures > 1) return <Unavailable alt={alt} />;
  // Offline or blocked: the local icon still shows who this is.
  if (failures === 1) return <img key="icon" className="portrait-icon" src={icon} alt={alt} width={128} height={128} onError={() => setFailures(2)} />;
  return <img src={src} alt={alt} width={2048} height={2048} fetchPriority="high" decoding="async" referrerPolicy="no-referrer" crossOrigin="anonymous" onError={() => setFailures(1)} />;
}
export function CharacterArtwork({ id, alt }: { id: string; alt?: string }) {
  const artwork = characterArtwork(id);
  const label = alt ?? `${artwork?.name ?? `Character ${id}`} artwork`;
  return artwork ? <Portrait key={artwork.url} src={artwork.url} icon={artwork.icon} alt={label} /> : <Unavailable alt={label} />;
}
/** Decorative: always place it next to the character's name. */
export function CharacterIcon({ id, name }: { id: string | undefined; name: string }) {
  const [failed, setFailed] = useState('');
  const icon = id && id !== failed ? characterArtwork(id)?.icon : undefined;
  return <span className="character-icon" aria-hidden="true">{icon ? <img src={icon} alt="" width={128} height={128} loading="lazy" onError={() => setFailed(id!)} /> : name.trim().charAt(0).toUpperCase()}</span>;
}
