import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile, rename, unlink, stat } from 'node:fs/promises';
import { join } from 'node:path';
import pin from './scanner-pin.json' with { type: 'json' };

export const ENGINE = Object.freeze({
  ...pin,
  name: 'reliquary-archiver-pktmon-x64.exe',
  url: engineUrl(pin.version),
});
export function engineUrl(version) { return `https://github.com/IceDynamix/reliquary-archiver/releases/download/v${version}/reliquary-archiver-pktmon-x64.exe`; }
export function enginePath(root, engine = ENGINE) { return join(root, '.cache', 'scanner', engine.version, ENGINE.name); }
export function verifyEngineBytes(bytes, engine = ENGINE) {
  if (bytes.length !== engine.bytes || createHash('sha256').update(bytes).digest('hex') !== engine.sha256) {
    throw new Error('Scanner checksum mismatch. Run npm run scanner:setup to restore the pinned engine.');
  }
}
export async function verifyEngine(path, engine = ENGINE) {
  if ((await stat(path)).size !== engine.bytes) throw new Error('Scanner checksum mismatch. Run npm run scanner:setup to restore the pinned engine.');
  verifyEngineBytes(await readFile(path), engine);
}
export async function installEngine(root, fetcher = fetch, { engine = ENGINE, signal, inspect = () => {} } = {}) {
  const path = enginePath(root, engine);
  try { await verifyEngine(path, engine); return path; } catch (error) {
    if (error.code && error.code !== 'ENOENT') throw error;
  }
  const response = await fetcher(engineUrl(engine.version), { signal: AbortSignal.any([AbortSignal.timeout(300000), ...(signal ? [signal] : [])]) });
  if (!response.ok || !response.body) throw new Error('Could not download the scanner. Check your GitHub connection and retry.');
  const chunks = []; let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > engine.bytes) throw new Error('Scanner download exceeds its expected size.');
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  verifyEngineBytes(bytes, engine);
  inspect(bytes);
  await mkdir(join(root, '.cache', 'scanner', engine.version), { recursive: true });
  const temporary = `${path}.${process.pid}.download`;
  try { await writeFile(temporary, bytes, { flag: 'wx' }); await rename(temporary, path); }
  finally { await unlink(temporary).catch(error => { if (error.code !== 'ENOENT') throw error; }); }
  return path;
}
