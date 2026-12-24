import { writeFile } from 'node:fs/promises';
import { pin } from './pin.mjs';
const response = await fetch(`https://raw.githubusercontent.com/Mar-7th/StarRailRes/${pin}/index_new/en/relic_sets.json`);
if (!response.ok) throw new Error(`Set catalogue: ${response.status}`);
await writeFile('src/data/relic-sets.json', JSON.stringify(await response.json(), null, 2) + '\n');
