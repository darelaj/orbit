import data from '../data/character-art.json';

export const CHARACTER_ART_PIN = data.pin;
const characters: Record<string, { name: string; portrait: string }> = data.characters;
export function characterArtwork(id: string) {
  if (!Object.hasOwn(characters, id)) return null;
  const character = characters[id];
  return { name: character.name, icon: `/assets/hsr/character/${id}.webp`, url: `https://raw.githubusercontent.com/Mar-7th/StarRailRes/${CHARACTER_ART_PIN}/${character.portrait}` };
}
/** One entry per name: the two Trailblazers of a Path share theirs. */
export const characterList = [...new Map(Object.entries(characters).map(([id, c]) => [c.name, { id, name: c.name }])).values()].sort((a, b) => a.name.localeCompare(b.name));
export function characterIdByName(name: string) { return characterList.find(c => c.name.toLowerCase() === name.trim().toLowerCase())?.id; }
