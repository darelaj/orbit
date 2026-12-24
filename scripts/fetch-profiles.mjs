import { mkdir, writeFile } from 'node:fs/promises';
import { pin } from './pin.mjs';

const names = ['characters', 'character_promotions', 'character_skill_trees', 'light_cones', 'light_cone_promotions'];
const sources = await Promise.all(names.map(async name => {
  const response = await fetch(`https://raw.githubusercontent.com/Mar-7th/StarRailRes/${pin}/index_new/en/${name}.json`);
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return response.json();
}));
const [characters, promotions, trees, cones, conePromotions] = sources;
const fields = { Point06: 'ability_1', Point07: 'ability_2', Point08: 'ability_3', Point09: 'stat_1', Point10: 'stat_2', Point11: 'stat_3', Point12: 'stat_4', Point13: 'stat_5', Point14: 'stat_6', Point15: 'stat_7', Point16: 'stat_8', Point17: 'stat_9', Point18: 'stat_10' };
const paths = { Knight: 'Preservation', Rogue: 'Hunt', Mage: 'Erudition', Warlock: 'Nihility', Warrior: 'Destruction', Shaman: 'Harmony', Priest: 'Abundance', Memory: 'Remembrance', Elation: 'Elation' };
const trailblazerPaths = { Warrior: 'Destruction', Knight: 'Preservation', Shaman: 'Harmony', Memory: 'Remembrance', Elation: 'Elation' };
// The layout reviewed for the first three profiles: anchor, promotion and level of every Trace.
const layout = 'Point06:2:0 Point07:4:0 Point08:6:0 Point09:0:1 Point10:2:0 Point11:3:0 Point12:3:0 Point13:4:0 Point14:5:0 Point15:5:0 Point16:6:0 Point17:0:75 Point18:0:80';
const skipped = [];
const selected = Object.fromEntries(Object.keys(characters).flatMap(id => {
  const character = characters[id];
  const all = character.skill_trees.map(key => trees[key]).filter(node => fields[node.anchor]);
  // Enhanced kits repeat every anchor. Keep the first set only when both sets grant the same stats.
  const nodes = Object.keys(fields).map(anchor => all.find(node => node.anchor === anchor));
  const stats = node => JSON.stringify([node.levels[0].promotion, node.levels[0].level, node.levels[0].properties]);
  if (all.some(node => stats(node) !== stats(nodes.find(kept => kept.anchor === node.anchor)))) { skipped.push(`${id} ${character.name}`); return []; }
  if (nodes.map(node => `${node?.anchor}:${node?.levels[0].promotion}:${node?.levels[0].level}`).join(' ') !== layout) throw new Error(`Unreviewed Trace layout ${id}`);
  const traces = nodes.map(node => ({ id: node.id, field: fields[node.anchor], promotion: node.levels[0].promotion, level: node.levels[0].level, parents: node.pre_points, properties: node.levels[0].properties }));
  if (traces.some(node => node.parents.some(parent => !traces.some(p => p.id === parent)))) throw new Error(`Unmapped prerequisite ${id}`);
  const name = character.name === '{NICKNAME}' ? `Trailblazer (${trailblazerPaths[character.path]})` : character.name;
  return [[id, { name, path: paths[character.path], values: promotions[id].values, traces }]];
}));
const lightCones = Object.fromEntries(Object.entries(cones).map(([id, cone]) => [id, { name: cone.name, path: paths[cone.path], values: conePromotions[id].values }]));
await mkdir('src/data', { recursive: true });
await writeFile('src/data/stat-profiles.json', JSON.stringify({ pin, sources: names, characters: selected, lightCones }) + '\n');
console.log(`Pinned ${Object.keys(selected).length} baseline characters (manual only: ${skipped.join(', ')}) and ${Object.keys(lightCones).length} Light Cone base progressions at ${pin}`);
