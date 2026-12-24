import { mkdir, readFile, rename, rmdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { ENGINE, enginePath, installEngine, verifyEngine } from './engine.mjs';

const LATEST = 'https://api.github.com/repos/IceDynamix/reliquary-archiver/releases/latest';
const MAX_ENGINE_BYTES = 150 * 1024 * 1024;
export const CHECK_INTERVAL = 6 * 60 * 60 * 1000;
// Text the Windows helper depends on: the flags it passes and the log lines it reads.
const contract = ['exit-after-capture', 'no-update', 'headless', 'listening with a timeout', 'finished initialization', 'not supported yet'];

const versionPattern = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/;
export function newer(a, b) {
  const [x, y] = [a, b].map(version => version.split('.').map(Number));
  const index = x.findIndex((part, i) => part !== y[i]);
  return index >= 0 && x[index] > y[index];
}
function engineRecord(value) {
  if (!value || !versionPattern.test(value.version) || !Number.isInteger(value.bytes) || value.bytes < 1 || value.bytes > MAX_ENGINE_BYTES || !/^[0-9a-f]{64}$/.test(value.sha256)) throw new Error('Invalid scanner engine record.');
  return { version: value.version, bytes: value.bytes, sha256: value.sha256 };
}
export function readRelease(release) {
  const version = /^v(.+)$/.exec(release?.tag_name)?.[1];
  if (!version || !versionPattern.test(version) || release.draft || release.prerelease) throw new Error('Unrecognized scanner release.');
  const asset = Array.isArray(release.assets) ? release.assets.find(item => item?.name === ENGINE.name) : undefined;
  const sha256 = /^sha256:([0-9a-f]{64})$/.exec(asset?.digest)?.[1];
  return { version, engine: sha256 && asset.size <= MAX_ENGINE_BYTES ? engineRecord({ version, bytes: asset.size, sha256 }) : null };
}

/** Keeps the scanner engine on the newest compatible official release, with the last working one as a fallback. */
export class EngineUpdater {
  constructor(root, { fetcher = fetch, enabled = process.env.ORBIT_SCANNER_AUTO_UPDATE !== 'off' } = {}) {
    this.root = root; this.fetcher = fetcher; this.enabled = enabled;
    this.file = join(root, '.cache', 'scanner', 'engine.json');
    this.engine = engineRecord(ENGINE); this.previous = null; this.proven = true; this.rejected = [];
    this.state = enabled ? 'idle' : 'off'; this.version = null; this.operation = null; this.abort = new AbortController();
  }
  async load() {
    try {
      const saved = JSON.parse(await readFile(this.file, 'utf8'));
      const rejected = Array.isArray(saved.rejected) ? saved.rejected.filter(version => typeof version === 'string' && versionPattern.test(version)).slice(-20) : [];
      const engine = engineRecord(saved.engine);
      const previous = saved.previous ? engineRecord(saved.previous) : null;
      this.rejected = rejected;
      if (!newer(engine.version, ENGINE.version)) return;
      await verifyEngine(enginePath(this.root, engine), engine);
      this.engine = engine; this.previous = previous; this.proven = saved.proven === true;
    } catch { /* A missing or damaged record falls back to the engine reviewed with this Orbit version. */ }
  }
  async save() {
    await mkdir(dirname(this.file), { recursive: true });
    const temporary = `${this.file}.${process.pid}.tmp`;
    await writeFile(temporary, JSON.stringify({ engine: this.engine, previous: this.previous, proven: this.proven, rejected: this.rejected }));
    await rename(temporary, this.file);
  }
  /** A check the user asks for may retry a version that failed here before. */
  check(retryRejected = false) {
    this.operation ??= this.update(retryRejected).catch(() => { this.state = 'failed'; }).finally(() => { this.operation = null; });
    return this.operation;
  }
  async update(retryRejected) {
    if (this.abort.signal.aborted) return;
    this.state = 'checking'; this.version = null;
    const response = await this.fetcher(LATEST, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'scanner-update-check' }, signal: AbortSignal.any([this.abort.signal, AbortSignal.timeout(20000)]) });
    if (!response.ok) throw new Error('Release check failed.');
    const { version, engine } = readRelease(await response.json());
    if (!newer(version, this.engine.version)) {
      // Restores the active engine when its first download failed or its file went missing.
      await installEngine(this.root, this.fetcher, { engine: this.engine, signal: this.abort.signal });
      this.state = 'current'; return;
    }
    this.version = version;
    if (this.rejected.includes(version) && !retryRejected) { this.state = 'rejected'; return; }
    if (!engine) { this.state = 'incompatible'; return; }
    this.state = 'downloading';
    let compatible = true;
    try {
      await installEngine(this.root, this.fetcher, { engine, signal: this.abort.signal, inspect: bytes => {
        compatible = contract.every(text => bytes.includes(text));
        if (!compatible) throw new Error('Incompatible scanner release.');
      } });
    } catch (error) { if (compatible) throw error; this.state = 'incompatible'; return; }
    // Keep one fallback: the running engine if it has completed a scan, otherwise the one before it.
    const [before, active] = [this.previous, this.engine];
    const previous = this.proven || !before ? active : before;
    this.rejected = this.rejected.filter(old => old !== version);
    await this.swap(engine, previous, false);
    for (const old of [before, active]) if (old && old.version !== previous.version) await this.remove(old);
    this.state = 'updated';
  }
  async swap(engine, previous, proven) {
    const old = [this.engine, this.previous, this.proven];
    [this.engine, this.previous, this.proven] = [engine, previous, proven];
    try { await this.save(); } catch (error) { [this.engine, this.previous, this.proven] = old; throw error; }
  }
  async remove(engine) {
    if (engine.version === ENGINE.version) return;
    // An unused file left behind is harmless and is overwritten by a later download.
    try { const path = enginePath(this.root, engine); await unlink(path); await rmdir(dirname(path)); } catch { /* ignored */ }
  }
  /** A completed scan proves the engine it ran with. */
  async confirm(version) {
    if (this.proven || version !== this.engine.version) return;
    this.proven = true;
    await this.save().catch(() => {});
  }
  get canRollBack() { return !this.proven && this.previous !== null; }
  /** Returns to the last working engine. Automatic checks then skip the failed version. */
  async rollBack(version = this.engine.version) {
    if (!this.canRollBack || version !== this.engine.version) return false;
    await verifyEngine(enginePath(this.root, this.previous), this.previous);
    const failed = this.engine;
    this.rejected = [...this.rejected, failed.version].slice(-20);
    await this.swap(this.previous, null, true);
    this.state = 'rejected'; this.version = failed.version;
    await this.remove(failed);
    return true;
  }
  status() { return { state: this.state, version: this.version, canRollBack: this.canRollBack }; }
  async close() { this.abort.abort(); clearInterval(this.timer); await this.operation; }
  schedule() {
    if (!this.enabled) return;
    void this.check();
    this.timer = setInterval(() => void this.check(), CHECK_INTERVAL); this.timer.unref();
  }
}
