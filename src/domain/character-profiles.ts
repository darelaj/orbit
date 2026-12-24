import data from '../data/stat-profiles.json';
import { characterDataStatus, type CharacterTraces, type Inventory } from './inventory';
import { propertyKeys, validateProfile, type BuildProfile } from './comparison';

type Growth = Record<string, { base: number; step: number }>;
type Trace = { id: string; field: string; promotion: number; level: number; parents: string[]; properties: { type: string; value: number }[] };
type CharacterData = { name: string; path: string; values: Growth[]; traces: Trace[] };
type ConeData = { name: string; path: string; values: Growth[] };
const characters: Record<string, CharacterData> = data.characters;
const cones: Record<string, ConeData> = data.lightCones;
export const PROFILE_PIN = data.pin;
export function hasCharacterProfile(id: string) { return Object.hasOwn(characters, id); }
export function characterBaseSPD(id: string): number | undefined { return hasCharacterProfile(id) ? characters[id].values[0].spd.base : undefined; }

function growth(values: Growth[], level: number | undefined, ascension: number | undefined, label: string) {
  const lower = [1, 20, 30, 40, 50, 60, 70]; const upper = [20, 30, 40, 50, 60, 70, 80];
  if (level === undefined || ascension === undefined || !Number.isInteger(level) || !Number.isInteger(ascension) || ascension < 0 || ascension > 6 || level < lower[ascension] || level > upper[ascension]) throw new Error(`${label}: level and ascension are missing or do not match. Scan again or enter the stats manually.`);
  const row = values[ascension];
  function stat(key: string) {
    const property = row?.[key];
    if (!property || !Number.isFinite(property.base) || !Number.isFinite(property.step)) throw new Error(`${label}: catalogue stat ${key} unavailable.`);
    return property.base + (level! - 1) * property.step;
  }
  return stat;
}

export function resolveCharacterProfile(inventory: Inventory, owner: string, options: { baselineKit: boolean; lightCone: string }): { profile: BuildProfile | null; issues: string[] } {
  try {
    const character = inventory.characters.find(c => c.id === owner);
    if (!character) throw new Error('This character is not in your import. Choose another one or enter the stats manually.');
    if (!hasCharacterProfile(character.id)) throw new Error('Orbit has no stat data for this character yet. Enter the stats manually.');
    const info = characters[character.id];
    if (characterDataStatus(character) !== 'unverified') throw new Error('Level, ascension or Trace data is missing for this character. Scan again or enter the stats manually.');
    const p = character.progression!;
    if (p.path !== info.path) throw new Error('This character’s Path does not match Orbit’s data. Enter the stats manually.');
    if (!options.baselineKit) throw new Error('Confirm that you want to use Orbit’s character data first.');
    if (p.traces?.special || Object.values(p.skills ?? {}).every(v => v === 0)) throw new Error('This character’s kit data could not be read. Enter the stats manually.');
    const stat = growth(info.values, p.level, p.ascension, 'Character');
    const profile: BuildProfile = { name: info.name, base: { HP: stat('hp'), ATK: stat('atk'), DEF: stat('def'), SPD: stat('spd') }, cone: { HP: 0, ATK: 0, DEF: 0 }, corrections: { 'CRIT Rate_': stat('crit_rate') * 100, 'CRIT DMG_': stat('crit_dmg') * 100, 'Energy Regeneration Rate_': 100 } };
    for (const node of info.traces) {
      if (!p.traces?.[node.field as keyof CharacterTraces]) continue;
      if (p.level! < node.level || p.ascension! < node.promotion || node.parents.some(id => !p.traces?.[info.traces.find(n => n.id === id)!.field as keyof CharacterTraces])) throw new Error(`Trace ${node.field} does not match this character’s progression. Enter the stats manually.`);
      for (const property of node.properties) {
        if (property.type === 'SpeedDelta') { profile.corrections.SPD = (profile.corrections.SPD ?? 0) + property.value; continue; }
        const key = propertyKeys[property.type];
        if (!key) throw new Error(`Trace property ${property.type} is not modeled.`);
        profile.corrections[key] = (profile.corrections[key] ?? 0) + property.value * 100;
      }
    }
    const notes = ['Stats come from Orbit’s character data at your level, ascension and unlocked Traces. An enhanced kit changes abilities, which are not modeled.', 'Major Traces, Eidolons, Light Cone passives, combat buffs and stat conversions are not included.'];
    if (!['equipped', 'none'].includes(options.lightCone) && !options.lightCone.startsWith('owned:')) throw new Error('Choose an equipped, owned or explicit No Light Cone option.');
    const equipped = inventory.lightCones.filter(c => c.location === owner);
    const cone = options.lightCone === 'none' ? undefined : options.lightCone === 'equipped' ? equipped.length === 1 ? equipped[0] : undefined : inventory.lightCones.find(c => c.uid === options.lightCone.slice(6));
    if (options.lightCone !== 'none') {
      if (!cone) throw new Error('The equipped Light Cone is missing or ambiguous. Choose one you own, or No Light Cone.');
      const coneData = cones[cone.id];
      if (!coneData || cone.superimposition === undefined) throw new Error('Orbit has no complete data for this Light Cone. Choose another one or enter the stats manually.');
      const coneStat = growth(coneData.values, cone.level, cone.ascension, 'Light Cone');
      profile.cone = { HP: coneStat('hp'), ATK: coneStat('atk'), DEF: coneStat('def') };
      if (coneData.path !== info.path) notes.push('Light Cone Path mismatch: its base stats count, its passive does not.');
      if (options.lightCone !== 'equipped') notes.push('This Light Cone is a what-if choice. Nothing changes in game.');
    } else notes.push('Calculated without a Light Cone.');
    profile.origin = { characterId: character.id, cataloguePin: PROFILE_PIN, key: JSON.stringify([character.id, p, options.lightCone, cone ?? null]), mode: 'baseline', notes };
    validateProfile(profile);
    return { profile, issues: [] };
  } catch (error) {
    return { profile: null, issues: [error instanceof Error ? error.message : 'Profile unavailable. Use a manual profile.'] };
  }
}
