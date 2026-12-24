import { mkdir, writeFile } from 'node:fs/promises';
import { pin } from './pin.mjs';
const response = await fetch(`https://raw.githubusercontent.com/Mar-7th/StarRailRes/${pin}/index_new/en/characters.json`);
if (!response.ok) throw new Error(`Character metadata: ${response.status}`);
const raw = await response.json();
const paths = { Knight: 'Preservation', Rogue: 'Hunt', Mage: 'Erudition', Warlock: 'Nihility', Warrior: 'Destruction', Shaman: 'Harmony', Priest: 'Abundance', Memory: 'Remembrance', Elation: 'Elation' };
const names = Object.values(raw).map(character => character.name);
const characters = Object.fromEntries(Object.entries(raw).map(([id, character]) => {
  if (!/^\d+$/.test(id) || typeof character.name !== 'string' || !/^image\/character_portrait\/\d+\.png$/.test(character.portrait)) throw new Error(`Unsupported character artwork record ${id}`);
  // Forms that share a name are told apart by Path.
  const base = character.name === '{NICKNAME}' ? 'Trailblazer' : character.name;
  const name = names.filter(other => other === character.name).length > 1 ? `${base} (${paths[character.path]})` : base;
  return [id, { name, portrait: character.portrait }];
}));
await mkdir('src/data', { recursive: true });
await writeFile('src/data/character-art.json', JSON.stringify({ pin, characters }) + '\n');
console.log(`Mapped ${Object.keys(characters).length} remote character portraits; no image files downloaded.`);
