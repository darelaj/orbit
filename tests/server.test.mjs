import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, open, utimes } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { ENGINE, installEngine, verifyEngineBytes, enginePath } from '../server/engine.mjs';
import { Scanner, MAX_EXPORT_BYTES, RESULT_TTL, projectExport, launchNative } from '../server/scanner.mjs';
import { createOrbitServer } from '../server/http.mjs';
import { EngineUpdater, newer, readRelease } from '../server/updater.mjs';
import { request } from 'node:http';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';

const record = { _uid: '1', set_id: '102', name: 'Musketeer of Wild Wheat', slot: 'Head', rarity: 5, level: 15, mainstat: 'HP', substats: [{ key: 'SPD', value: 2.032, count: 1, secret: 'drop' }], preview_substats: [{ key: 'ATK', value: 16.9 }], location: '', lock: true, discard: false };
const fixture = { source: 'reliquary_archiver', version: 4, relics: [record], characters: [{ id: '1308', name: 'Acheron', skills: { secret: true } }], light_cones: [{ id: '23024', name: 'Synthetic', _uid: '2', location: '' }], metadata: { uid: 'private' }, gacha: { private: true }, materials: [{ private: true }] };
test('Windows PowerShell 5.1 parses both helpers without executing them', { skip: process.platform !== 'win32' }, () => {
  for (const file of ['launch-scan.ps1', 'scan-worker.ps1']) {
    const path = fileURLToPath(new URL(`../server/${file}`, import.meta.url)).replaceAll("'", "''");
    const command = `$errors = $null; [System.Management.Automation.Language.Parser]::ParseFile('${path}', [ref]$null, [ref]$errors) | Out-Null; if ($errors.Count -gt 0) { $errors | Out-String | Write-Error; exit 1 }`;
    const parsed = spawnSync(join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-NonInteractive', '-Command', command], { windowsHide: true, encoding: 'utf8' });
    assert.equal(parsed.status, 0, parsed.stderr);
  }
});
async function workspace(t) {
  const root = await mkdtemp(join(tmpdir(), 'orbit-scanner-test-'));
  t.after(async () => {
    assert.ok(resolve(root).startsWith(resolve(tmpdir()) + sep) && root.includes('orbit-scanner-test-'));
    await rm(root, { recursive: true, force: true });
  });
  return root;
}
async function windowsHelperFixture(root) {
  const server = join(root, 'server'); await mkdir(server, { recursive: true });
  const worker = await readFile(new URL('../server/scan-worker.ps1', import.meta.url), 'utf8');
  assert.ok(worker.includes('Local\\OrbitReliquaryCapture'));
  // Test processes must not contend with the owner's live capture mutex.
  await writeFile(join(server, 'scan-worker.ps1'), worker.replace('Local\\OrbitReliquaryCapture', `Local\\OrbitTest-${randomUUID()}`));
  for (const file of ['scanner-pin.json', 'launch-scan.ps1']) await writeFile(join(server, file), await readFile(new URL(`../server/${file}`, import.meta.url)));
  return server;
}
test('actual Node launcher executes a harmless PowerShell fixture with hidden stdio', { skip: process.platform !== 'win32' }, async t => {
  const parent = await workspace(t); const root = join(parent, "fixture space's root");
  await mkdir(join(root, 'server'), { recursive: true });
  const marker = join(root, 'called.json');
  await writeFile(join(root, 'server', 'launch-scan.ps1'), `param([string]$Payload)\n[IO.File]::WriteAllText('${marker.replaceAll("'", "''")}', [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($Payload)))\nexit 0\n`);
  await launchNative(root, root, ENGINE);
  const recorded = JSON.parse(await readFile(marker, 'utf8'));
  assert.equal(recorded.directory, root); assert.equal(recorded.engine, enginePath(root));
  assert.equal(recorded.sha256, ENGINE.sha256); assert.equal(recorded.bytes, ENGINE.bytes);
});
test('Windows worker bootstrap writes failure status without elevation or a real engine', { skip: process.platform !== 'win32' }, async t => {
  const root = await workspace(t);
  const directory = join(root, "scan space's directory"); await mkdir(directory);
  const engine = join(root, 'invalid-engine.exe'); await writeFile(engine, 'synthetic non-executable');
  const payload = Buffer.from(JSON.stringify({ directory, engine })).toString('base64');
  const helper = join(await windowsHelperFixture(root), 'scan-worker.ps1');
  // An invalid engine cannot pass the pinned checksum even if the test host is already elevated.
  const parsed = spawnSync(join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', helper, '-Payload', payload], { windowsHide: true, encoding: 'utf8', timeout: 10000 });
  assert.equal(parsed.status, 0, parsed.stderr);
  assert.equal(JSON.parse(await readFile(join(directory, 'status.json'), 'utf8')).state, 'failed');
});
test('Windows launcher reaches the elevation boundary without calling RunAs', { skip: process.platform !== 'win32' }, async t => {
  const root = await workspace(t); const captured = join(root, 'arguments.json');
  const helper = fileURLToPath(new URL('../server/launch-scan.ps1', import.meta.url));
  const literal = value => value.replaceAll("'", "''");
  const payload = Buffer.from(JSON.stringify({ directory: root, engine: join(root, 'not-executed.exe') })).toString('base64');
  const command = `function Start-Process { param($FilePath,$Verb,$WindowStyle,$ArgumentList,[switch]$Wait,[switch]$PassThru); [IO.File]::WriteAllText('${literal(captured)}', (ConvertTo-Json -InputObject @{verb=$Verb;style=$WindowStyle;args=@($ArgumentList)} -Compress)); $fake = [pscustomobject]@{ExitCode=0;Handle=0}; $fake | Add-Member ScriptMethod WaitForExit {}; $fake | Add-Member ScriptMethod Refresh {}; $fake }; & '${literal(helper)}' -Payload '${payload}'; exit $LASTEXITCODE`;
  const parsed = spawnSync(join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(command, 'utf16le').toString('base64')], { windowsHide: true, encoding: 'utf8', timeout: 10000 });
  assert.equal(parsed.status, 0, parsed.stderr);
  const capturedLaunch = JSON.parse(await readFile(captured, 'utf8'));
  assert.equal(capturedLaunch.verb, 'RunAs'); assert.equal(capturedLaunch.style, 'Hidden');
  const args = capturedLaunch.args;
  assert.equal(args.at(-2), '-Payload');
  assert.equal(args.at(-1), payload);
  assert.ok(args[args.indexOf('-File') + 1].includes('scan-worker.ps1'));
});
test('Windows launcher waits for an asynchronous child and propagates its failure', { skip: process.platform !== 'win32' }, async t => {
  const root = await workspace(t);
  const helper = fileURLToPath(new URL('../server/launch-scan.ps1', import.meta.url)).replaceAll("'", "''");
  const payload = Buffer.from(JSON.stringify({ directory: root, engine: join(root, 'never-executed.exe') })).toString('base64');
  const command = `function Start-Process { param($FilePath,$Verb,$WindowStyle,$ArgumentList,[switch]$Wait,[switch]$PassThru); Microsoft.PowerShell.Management\\Start-Process -FilePath $FilePath -WindowStyle Hidden -ArgumentList @('-NoProfile','-NonInteractive','-Command','Start-Sleep -Milliseconds 100; exit 7') -PassThru }; & '${helper}' -Payload '${payload}'; exit $LASTEXITCODE`;
  const parsed = spawnSync(join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(command, 'utf16le').toString('base64')], { windowsHide: true, encoding: 'utf8', timeout: 10000 });
  assert.equal(parsed.status, 23, parsed.stderr);
});
test('Windows helper chain forwards paths with spaces through a real unelevated child', { skip: process.platform !== 'win32' }, async t => {
  const root = await workspace(t); const directory = join(root, "scan space's directory"); await mkdir(directory);
  const engine = join(root, 'invalid-engine.exe'); await writeFile(engine, 'synthetic non-executable');
  const payload = Buffer.from(JSON.stringify({ directory, engine })).toString('base64');
  const helper = join(await windowsHelperFixture(root), 'launch-scan.ps1').replaceAll("'", "''");
  const command = `function Start-Process { param($FilePath,$Verb,$WindowStyle,$ArgumentList,[switch]$Wait,[switch]$PassThru); Microsoft.PowerShell.Management\\Start-Process -FilePath $FilePath -WindowStyle Hidden -ArgumentList $ArgumentList -PassThru }; & '${helper}' -Payload '${payload}'; exit $LASTEXITCODE`;
  const parsed = spawnSync(join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(command, 'utf16le').toString('base64')], { windowsHide: true, encoding: 'utf8', timeout: 10000 });
  assert.equal(parsed.status, 0, parsed.stderr);
  assert.equal(JSON.parse(await readFile(join(directory, 'status.json'), 'utf8')).state, 'failed');
});
test('scan failures identify engine, folder, helper status and reader setup without exposing paths', async t => {
  const engine = await makeScanner(t);
  engine.verify = async () => { throw Object.assign(new Error('private local path'), { code: 'ENOENT' }); };
  engine.start(); await engine.operation;
  const missing = await engine.status(); assert.equal(missing.installed, false);
  assert.match(missing.job.message, /\[engine:ENOENT\]/); assert.ok(!missing.job.message.includes('private local path'));
  const folder = await makeScanner(t); await rm(folder.runs, { recursive: true });
  folder.start(); await folder.operation;
  assert.match((await folder.status()).job.message, /\[directory:ENOENT\]/);
  const status = await makeScanner(t, { launch: async () => {} }); status.start(); await status.operation;
  assert.match((await status.status()).job.message, /\[status:ENOENT\]/);
  const native = await makeScanner(t, { launch: async (_, directory) => { await writeFile(join(directory, 'status.json'), JSON.stringify({ state: 'failed', reason: 'native' })); } });
  native.start(); await native.operation;
  assert.match((await native.status()).job.message, /Windows could not start the scanner engine/);
});
test('incomplete native runs expose only recognized diagnostic reasons', async t => {
  for (const reason of ['exit_unknown','native_exit','crash','unsupported_version','capture_setup','initialization_missing','export_missing','private_unknown_reason']) {
    const scanner = await makeScanner(t, { launch: async (_, directory) => { await writeFile(join(directory,'status.json'), JSON.stringify({state:'incomplete',reason})); } });
    scanner.start(); await scanner.operation;
    const message = (await scanner.status()).job.message;
    if (reason === 'private_unknown_reason') { assert.ok(!message.includes(reason)); assert.match(message,/No complete inventory/); }
    else assert.ok(message.includes(`[reader:${reason}]`));
  }
});
async function output(directory, state = 'complete', value = fixture) {
  await writeFile(join(directory, 'status.json'), JSON.stringify({ state }));
  await writeFile(join(directory, 'output.json'), JSON.stringify(value));
  await writeFile(join(directory, 'stdout.txt'), 'synthetic process output');
}
async function makeScanner(t, options = {}) {
  const scanner = new Scanner(await workspace(t), { supported: true, verify: async () => {}, launch: async (_, directory) => output(directory), ...options });
  await scanner.initialize();
  t.after(() => scanner.close());
  return scanner;
}
test('pin verifies size/digest, failed download never publishes an executable', async t => {
  const root = await workspace(t);
  assert.ok(ENGINE.url.includes(`/v${ENGINE.version}/`));
  assert.throws(() => verifyEngineBytes(Buffer.alloc(ENGINE.bytes)), /checksum/);
  await assert.rejects(installEngine(root, async url => {
    assert.equal(url, ENGINE.url);
    return new Response('not an executable');
  }), /checksum/);
  await assert.rejects(readFile(enginePath(root)), /ENOENT/);
  await assert.rejects(installEngine(root, async () => new Response(null, { status: 503 })), /download/);
});
const engineText = 'exit-after-capture no-update headless listening with a timeout finished initialization not supported yet';
function release(version, content = engineText, change = {}) {
  const bytes = Buffer.from(`${content} ${version}`);
  const asset = { name: ENGINE.name, size: bytes.length, digest: `sha256:${createHash('sha256').update(bytes).digest('hex')}`, browser_download_url: 'https://evil.test/engine.exe', ...change };
  const urls = [];
  return { urls, bytes, fetcher: async url => {
    urls.push(url);
    return url.startsWith('https://api.github.com/') ? new Response(JSON.stringify({ tag_name: `v${version}`, draft: false, prerelease: false, assets: [asset] })) : new Response(bytes);
  } };
}
async function makeUpdater(t, source, root) {
  root ??= await workspace(t);
  const updater = new EngineUpdater(root, { fetcher: source.fetcher, enabled: true });
  // Stands in for the engine that ships with Orbit, which these tests must not download.
  await mkdir(join(enginePath(root), '..'), { recursive: true });
  t.after(() => updater.close());
  return updater;
}
// The real pinned digest cannot be met by synthetic bytes.
async function useBaseline(updater) {
  await writeFile(enginePath(updater.root), 'baseline');
  updater.engine = { version: ENGINE.version, bytes: 8, sha256: createHash('sha256').update('baseline').digest('hex') };
}
test('an engine missing at startup becomes available after a check without a restart', async t => {
  const content = Buffer.from('baseline');
  const source = release('0.1.0'); const updater = await makeUpdater(t, source); await useBaseline(updater); await rm(enginePath(updater.root));
  updater.fetcher = async url => url.startsWith('https://api') ? source.fetcher(url) : new Response(content);
  const scanner = new Scanner(updater.root, { supported: true, updater }); await scanner.initialize(); t.after(() => scanner.close());
  assert.equal((await scanner.status()).installed, false);
  scanner.update(); await updater.operation;
  assert.equal((await scanner.status()).installed, true); assert.equal(updater.status().state, 'current');
});
test('updater installs a newer verified release from the official URL and restores it after a restart', async t => {
  assert.ok(newer('0.21.0', '0.20.9') && newer('1.0.0', '0.99.99') && !newer('0.9.0', '0.10.0') && !newer('0.20.0', '0.20.0'));
  const source = release('9.1.0'); const updater = await makeUpdater(t, source);
  await updater.check();
  assert.equal(updater.status().state, 'updated'); assert.equal(updater.engine.version, '9.1.0'); assert.equal(updater.status().canRollBack, true);
  assert.equal(source.urls[1], ENGINE.url.replace(`v${ENGINE.version}`, 'v9.1.0'));
  assert.deepEqual(await readFile(enginePath(updater.root, updater.engine)), source.bytes);
  const restarted = await makeUpdater(t, source, updater.root); await restarted.load();
  assert.equal(restarted.engine.version, '9.1.0'); assert.equal(restarted.previous.version, ENGINE.version);
  await restarted.check(); assert.equal(restarted.status().state, 'current');
  await writeFile(enginePath(updater.root, updater.engine), 'tampered');
  const tampered = await makeUpdater(t, source, updater.root); await tampered.load();
  assert.equal(tampered.engine.version, ENGINE.version);
});
test('updater refuses older, unverifiable, altered or incompatible releases and keeps the working engine', async t => {
  const cases = [
    [release('0.1.0'), 'current'], [release('9.0.0', 'different program'), 'incompatible'],
    [release('9.0.0', engineText, { digest: null }), 'incompatible'], [release('9.0.0', engineText, { name: 'renamed.exe' }), 'incompatible'],
    [release('9.0.0', engineText, { size: 200 * 1024 * 1024 }), 'incompatible'], [release('9.0.0', engineText, { digest: `sha256:${'0'.repeat(64)}` }), 'failed'],
    [release('../../9'), 'failed'], [{ fetcher: async () => { throw new Error('offline'); } }, 'failed'], [{ fetcher: async () => new Response(null, { status: 403 }) }, 'failed'],
  ];
  for (const [source, state] of cases) {
    const updater = await makeUpdater(t, source); await useBaseline(updater); await updater.check();
    assert.equal(updater.status().state, state); assert.equal(updater.engine.version, ENGINE.version);
    assert.deepEqual((await readdir(join(updater.root, '.cache', 'scanner'))), [ENGINE.version]);
  }
  assert.throws(() => readRelease({ tag_name: 'v9.0.0', prerelease: true, assets: [] }), /Unrecognized/);
});
test('a new engine that breaks is rolled back and only reinstalled on request; a completed scan proves it', async t => {
  let mode = 'native_exit'; let used;
  const launch = async (_, directory, engine) => { used = engine.version; if (mode === 'ok') await output(directory); else await writeFile(join(directory, 'status.json'), JSON.stringify({ state: 'incomplete', reason: mode })); };
  const broken = await makeUpdater(t, release('9.0.0')); await useBaseline(broken);
  await broken.check();
  const scanner = await makeScanner(t, { launch, updater: broken });
  for (mode of ['initialization_missing', 'capture_setup', 'exit_unknown']) {
    scanner.start(); await scanner.operation;
    assert.equal(used, '9.0.0'); assert.equal(broken.engine.version, '9.0.0', mode);
  }
  mode = 'native_exit'; scanner.start(); await scanner.operation;
  assert.equal(broken.engine.version, ENGINE.version); assert.match((await scanner.status()).job.message, /went back to scanner/);
  await broken.check(); assert.equal(broken.status().state, 'rejected'); assert.equal(broken.engine.version, ENGINE.version);
  mode = 'ok'; scanner.start(); await scanner.operation; assert.equal(used, ENGINE.version);
  await assert.rejects(scanner.rollBack(), /No earlier/);
  scanner.update(); await broken.operation;
  assert.equal(broken.engine.version, '9.0.0'); assert.deepEqual(broken.rejected, []); assert.equal(broken.status().state, 'updated');

  const good = await makeUpdater(t, release('9.0.0')); await good.check();
  const working = await makeScanner(t, { launch, updater: good });
  working.start(); await working.operation; assert.equal(good.status().canRollBack, false);
  mode = 'native_exit'; working.start(); await working.operation; assert.equal(good.engine.version, '9.0.0');
});
test('projection preserves fractional active/preview values and strips unrelated metadata at every level', () => {
  const result = JSON.parse(projectExport(JSON.stringify(fixture)));
  assert.deepEqual(Object.keys(result).sort(), ['characters', 'light_cones', 'relics', 'source', 'version']);
  assert.deepEqual(result.relics[0].substats, [{ key: 'SPD', value: 2.032 }]);
  assert.deepEqual(result.relics[0].preview_substats, [{ key: 'ATK', value: 16.9 }]);
  assert.deepEqual(result.characters, [{ id: '1308', name: 'Acheron', skills: {} }]);
  assert.ok(!JSON.stringify(result).includes('private'));
  assert.throws(() => projectExport(JSON.stringify({ ...fixture, version: 5 })), /Unsupported/);
  assert.throws(() => projectExport('private_account_data'), error => /not valid JSON/.test(error.message) && !error.message.includes('private_account_data'));
  assert.throws(() => projectExport(JSON.stringify({ ...fixture, characters: [{ id: { private: 1 } }] })), /Invalid/);
  assert.throws(() => projectExport(JSON.stringify({ ...fixture, relics: Array(10001).fill(record) })), /limit/);
});

test('v0.20 additive export fields do not become active relics or supported progression', () => {
  const raw = { ...fixture, build: '0.19.0', recon_relics: [123], characters: [{ id: '1308', ability_version: 1, affinitive_eidolons: [2], traces: { stat_1: true, elation_debt: true } }] };
  const result = JSON.parse(projectExport(JSON.stringify(raw)));
  assert.deepEqual(result.relics, JSON.parse(projectExport(JSON.stringify(fixture))).relics);
  assert.deepEqual(result.characters, [{ id: '1308', ability_version: 1, traces: { stat_1: true } }]);
  assert.ok(!Object.hasOwn(result, 'recon_relics'));
});

test('projection forwards only supported progression and preserves roster omission', async () => {
  const raw = JSON.parse(await readFile(new URL('./fixtures/character-export.json', import.meta.url), 'utf8'));
  const result = JSON.parse(projectExport(JSON.stringify(raw)));
  assert.equal(result.characters.length, 2);
  assert.equal(result.characters[0].level, 80);
  assert.equal(result.characters[0].eidolon, 0);
  assert.equal(result.characters[0].skills.basic, 6);
  assert.equal(result.characters[0].traces.stat_2, false);
  assert.equal(result.characters[1].level, 0);
  assert.equal(result.light_cones[0].superimposition, 1);
  assert.ok(!JSON.stringify(result).includes('drop-me'));
  assert.ok(!Object.hasOwn(JSON.parse(projectExport(JSON.stringify({ source: 'reliquary_archiver', version: 4, relics: [] }))), 'characters'));
  assert.ok(!Object.hasOwn(JSON.parse(projectExport(JSON.stringify({ source: 'reliquary_archiver', version: 4, relics: [] }))), 'light_cones'));
  for (const field of ['skills', 'traces', 'memosprite']) assert.throws(() => projectExport(JSON.stringify({ ...raw, characters: [{ ...raw.characters[0], [field]: [] }] })), /Invalid/);
  assert.throws(() => projectExport(JSON.stringify({ ...raw, characters: [{ ...raw.characters[0], skills: { basic: {} } }] })), /Invalid/);
});
test('successful one-shot result expires, uses job identity and removes all run files', async t => {
  let now = 1000;
  const scanner = await makeScanner(t, { now: () => now, launch: async (_, directory) => { await output(directory); await mkdir(join(directory, 'data', 'nested'), { recursive: true }); await writeFile(join(directory, 'data', 'nested', 'unexpected.db'), 'private'); } });
  const { id } = scanner.start(); await scanner.operation;
  assert.equal((await scanner.status()).job.state, 'ready');
  assert.equal(JSON.parse(scanner.result(id)).relics[0].substats[0].value, 2.032);
  assert.deepEqual(await readdir(scanner.runs), []);
  assert.throws(() => scanner.result('old'), /unavailable/);
  now += RESULT_TTL;
  assert.throws(() => scanner.result(id), /expired/);
  assert.equal((await scanner.status()).job.state, 'expired');
});
test('partial, malformed, empty and oversized output never become a ready scan', async t => {
  for (const kind of ['partial', 'malformed', 'missing', 'oversized', 'crash']) {
    const scanner = await makeScanner(t, { launch: async (_, directory) => {
      await output(directory, kind === 'partial' ? 'incomplete' : 'complete');
      if (kind === 'malformed') await writeFile(join(directory, 'output.json'), '{');
      if (kind === 'crash') { await writeFile(join(directory, 'crashlog.txt'), 'private synthetic crash details'); await writeFile(join(directory, 'stdin.txt'), ''); }
      if (kind === 'missing') await rm(join(directory, 'output.json'));
      if (kind === 'oversized') { const file = await open(join(directory, 'output.json'), 'w'); await file.truncate(MAX_EXPORT_BYTES + 1); await file.close(); }
    } });
    const { id } = scanner.start(); await scanner.operation;
    assert.equal((await scanner.status()).job.state, 'failed', kind);
    assert.throws(() => scanner.result(id), /unavailable/);
    assert.deepEqual(await readdir(scanner.runs), []);
  }
});
test('cancel waits for native completion, blocks another scan, and stale IDs cannot touch a later result', async t => {
  let release; let started;
  const entered = new Promise(accept => { started = accept; });
  const native = new Promise(accept => { release = accept; });
  const scanner = await makeScanner(t, { launch: async (_, directory) => { started(); await native; await output(directory); } });
  const first = scanner.start(); await entered;
  scanner.cancel(first.id);
  assert.equal((await scanner.status()).job.state, 'discarding');
  assert.throws(() => scanner.start(), /finishing/);
  assert.throws(() => scanner.result(first.id), /unavailable/);
  release(); await scanner.operation;
  assert.equal((await scanner.status()).job.state, 'cancelled');
  const second = scanner.start(); await scanner.operation;
  assert.notEqual(first.id, second.id);
  assert.throws(() => scanner.cancel(first.id), /no longer/);
  assert.ok(scanner.result(second.id));
});
test('permission denial, checksum change, unsupported and missing engines expose actionable failures without raw output', async t => {
  const denied = await makeScanner(t, { launch: async () => { throw new Error('Permission denied.'); } });
  denied.start(); await denied.operation;
  assert.match((await denied.status()).job.message, /Permission denied/);
  const corrupt = await makeScanner(t);
  corrupt.verify = async () => { throw new Error('Scanner checksum mismatch.'); };
  corrupt.start(); await corrupt.operation;
  assert.match((await corrupt.status()).job.message, /checksum/);
  const unsupported = await makeScanner(t, { supported: false });
  assert.throws(() => unsupported.start(), /Windows x64/);
  const absent = await makeScanner(t, { verify: async () => { throw new Error('missing'); } });
  assert.throws(() => absent.start(), /scanner:setup/);
});
test('shutdown drains the owned native operation and forbids a new scan', async t => {
  let release; let started;
  const entered = new Promise(accept => { started = accept; });
  const native = new Promise(accept => { release = accept; });
  const scanner = await makeScanner(t, { launch: async (_, directory) => { started(); await native; await output(directory); } });
  scanner.start(); await entered;
  let closed = false; const closing = scanner.close().then(() => { closed = true; });
  await Promise.resolve(); assert.equal(closed, false);
  assert.throws(() => scanner.start(), /finishing/);
  release(); await closing;
  assert.equal((await scanner.status()).job.state, 'cancelled');
});
test('startup only cleans aged UUID run directories, preserving recent and unrelated files', async t => {
  const root = await workspace(t); const runs = join(root, '.cache', 'scanner', 'runs');
  const old = join(runs, '11111111-1111-1111-1111-111111111111');
  const recent = join(runs, '22222222-2222-2222-2222-222222222222');
  await mkdir(old, { recursive: true }); await output(old); await utimes(old, new Date(0), new Date(0));
  await mkdir(recent); await writeFile(join(runs, 'owner-file'), 'preserve');
  const scanner = new Scanner(root, { supported: false }); await scanner.initialize();
  assert.deepEqual((await readdir(runs)).sort(), ['22222222-2222-2222-2222-222222222222', 'owner-file']);
});
test('real loopback HTTP rejects foreign origins/hosts, unauthenticated commands, request bodies and path traversal', async t => {
  const scanner = await makeScanner(t);
  const dist = join(scanner.root, 'dist'); await mkdir(dist); await writeFile(join(dist, 'index.html'), '<title>Synthetic Orbit</title>');
  const server = createOrbitServer({ scanner, dist });
  await new Promise(accept => server.listen(0, '127.0.0.1', accept));
  t.after(() => new Promise(accept => server.close(accept)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = (path, options = {}) => fetch(base + path, options);
  assert.equal((await call('/')).status, 200);
  const pages = [...(await readFile(new URL('../src/app/view.ts', import.meta.url), 'utf8')).matchAll(/id: '(\w+)'/g)].map(match => match[1]);
  assert.ok((await readFile(new URL('../deploy/nginx.conf', import.meta.url), 'utf8')).includes(`^/(?:${pages.join('|')})/?$`));
  for (const page of pages) assert.match((await call(`/${page}`)).headers.get('Content-Type'), /text\/html/);
  assert.equal((await call('/unknown')).status, 404);
  assert.equal((await call('/.cache/scanner/runs')).status, 404);
  assert.equal((await call('/%2e%2e%2fpackage.json')).status, 403);
  const foreignHostStatus = await new Promise((accept, reject) => {
    const req = request(base, { headers: { Host: 'evil.test' } }, response => { response.resume(); accept(response.statusCode); });
    req.once('error', reject); req.end();
  });
  assert.equal(foreignHostStatus, 403);
  assert.equal((await call('/api/scanner/session')).status, 403);
  const headers = { 'X-Orbit-Client': '1' };
  assert.equal((await call('/api/scanner/session', { headers: { ...headers, Origin: 'https://evil.test' } })).status, 403);
  const response = await call('/api/scanner/session', { headers });
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), null);
  const policy=response.headers.get('Content-Security-Policy');
  const hosted=await readFile(new URL('../deploy/headers.conf',import.meta.url),'utf8');
  assert.equal(/Content-Security-Policy "([^"]+)"/.exec(hosted)?.[1],policy,'deploy/headers.conf must match server/http.mjs');
  const artwork=JSON.parse(await readFile(new URL('../src/data/character-art.json',import.meta.url),'utf8'));
  assert.ok(policy.includes(`img-src 'self' data: blob: https://raw.githubusercontent.com/Mar-7th/StarRailRes/${artwork.pin}/image/character_portrait/;`));
  assert.ok(policy.includes("connect-src 'self' ws://127.0.0.1:23313;"));
  assert.ok(!policy.includes('img-src *'));
  const { token } = await response.json(); assert.equal(token.length, 64);
  assert.equal((await call('/api/scanner/status', { headers })).status, 401);
  assert.equal((await call('/api/scanner/status', { headers: { ...headers, 'X-Orbit-Session': 'é'.repeat(64) } })).status, 401);
  headers['X-Orbit-Session'] = token;
  assert.equal((await call('/api/scanner/status', { headers })).status, 200);
  assert.equal((await call('/api/scanner/scan', { method: 'POST', headers, body: '{"command":"bad"}' })).status, 400);
  assert.equal((await call('/api/scanner/update', { method: 'POST' })).status, 403);
  assert.equal((await call('/api/scanner/rollback', { method: 'POST', headers })).status, 409);
  const { id } = await (await call('/api/scanner/scan', { method: 'POST', headers })).json();
  await scanner.operation;
  const result = await call(`/api/scanner/scan/${id}/result`, { headers }); assert.equal(result.status, 200);
  assert.equal((await result.json()).metadata, undefined);
  assert.equal((await call(`/api/scanner/scan/${id}`, { method: 'DELETE', headers })).status, 200);
  assert.equal((await call(`/api/scanner/scan/${id}/result`, { headers })).status, 409);
  assert.equal((await call('/api/scanner/scan', { method: 'OPTIONS', headers })).status, 404);
});
test('every catalogued character has a bundled icon', async () => {
  const { characters } = JSON.parse(await readFile(new URL('../src/data/character-art.json', import.meta.url), 'utf8'));
  const icons = await readdir(new URL('../public/assets/hsr/character/', import.meta.url));
  assert.deepEqual(icons.sort(), Object.keys(characters).map(id => `${id}.webp`).sort());
});

const scanScript = await readFile(new URL('../public/scan.ps1', import.meta.url), 'utf8');
test('the scan command carries the reviewed engine and the same Administrator helper as the local server', async () => {
  const [, version, bytes, sha256] = /version = '([^']+)'; bytes = (\d+); sha256 = '([0-9a-f]{64})'/.exec(scanScript);
  assert.deepEqual({ version, bytes: Number(bytes), sha256 }, { version: ENGINE.version, bytes: ENGINE.bytes, sha256: ENGINE.sha256 });
  const worker = await readFile(new URL('../server/scan-worker.ps1', import.meta.url), 'utf8');
  assert.equal(/\$worker = @'\n([\s\S]*?)\n'@\n/.exec(scanScript)[1], worker.trimEnd());
  assert.match(scanScript, /^[\x00-\x7f]*$/);
});
// Runs the real script text the way the copied command does. Network, elevation and clipboard are replaced.
async function runScanCommand(t, { state, denied = false, latest = null, tamper = false, clipboard = true, live = false, updates = '' }) {
  const root = await workspace(t);
  await mkdir(join(root, 'Downloads')); await mkdir(join(root, 'temp'));
  const baseline = Buffer.from('baseline engine');
  const digest = bytes => createHash('sha256').update(bytes).digest('hex');
  const script = scanScript.replace(ENGINE.sha256, digest(baseline)).replace(`bytes = ${ENGINE.bytes}`, `bytes = ${baseline.length}`)
    .replace('[Windows.Forms.Clipboard]::SetDataObject($data, $true, 10, 200)', clipboard ? "[IO.File]::WriteAllText((Join-Path $env:USERPROFILE 'clipboard.txt'), $data.GetData('UnicodeText')); [IO.File]::WriteAllText((Join-Path $env:USERPROFILE 'formats.txt'), ($data.GetFormats() -join ','))" : "throw 'blocked'");
  assert.ok(!script.includes('Clipboard]::SetDataObject'));
  const export4 = JSON.stringify({ ...fixture, relics: [{ ...record, name: 'Caf\u00e9 \u2605', substats: [{ key: 'SPD', value: 2.0320000001 }] }] });
  await writeFile(join(root, 'script.ps1'), script); await writeFile(join(root, 'export.json'), export4);
  await writeFile(join(root, 'baseline.bin'), tamper ? 'baseline-engine' : baseline); await writeFile(join(root, 'latest.bin'), latest?.bytes ?? '');
  await writeFile(join(root, 'release.json'), JSON.stringify({ tag_name: 'v99.0.0', draft: false, prerelease: false, assets: latest ? [{ name: ENGINE.name, size: latest.bytes.length, digest: `sha256:${latest.digest ?? digest(latest.bytes)}` }] : [] }));
  // Reports its stages the way the real helper does: a temporary file moved over the old one.
  await writeFile(join(root, 'helper.ps1'), `param($run)
$ErrorActionPreference = 'Stop'
function Write-State($state) { [IO.File]::WriteAllText("$run\\status.tmp", '{"state":"' + $state + '","reason":""}'); Move-Item -LiteralPath "$run\\status.tmp" -Destination "$run\\status.json" -Force }
Write-State 'starting'; Start-Sleep -Milliseconds 700
Write-State 'capturing'; Start-Sleep -Milliseconds 1200
Copy-Item (Join-Path $PSScriptRoot 'export.json') "$run\\output.json"; Write-State 'complete'`);
  const harness = `
$root = '${root.replaceAll("'", "''")}'
$env:USERPROFILE = $root; $env:TEMP = Join-Path $root 'temp'; $env:TMP = $env:TEMP; $env:ORBIT_SCANNER_AUTO_UPDATE = '${updates}'
function Invoke-RestMethod { ${latest ? "[IO.File]::ReadAllText((Join-Path $root 'release.json')) | ConvertFrom-Json" : "throw 'offline'"} }
function Invoke-WebRequest { param([switch]$UseBasicParsing, $Uri, $OutFile) Write-Host "GET $Uri"; Copy-Item (Join-Path $root $(if ($Uri -like '*v99.0.0*') { 'latest.bin' } else { 'baseline.bin' })) $OutFile }
function Start-Process { param($FilePath, $Verb, $WindowStyle, [switch]$PassThru, $ArgumentList)
  Write-Host "ELEVATE $Verb"
  ${denied ? "throw 'cancelled'" : ''}
  $settings = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($ArgumentList[-1])) | ConvertFrom-Json
  Write-Host "ENGINE $([IO.File]::ReadAllText($settings.engine).Substring(0, 8))"
  if (-not (Test-Path -LiteralPath $ArgumentList[5].Trim('"'))) { throw 'worker missing' }
  ${live ? "return Microsoft.PowerShell.Management\\Start-Process -FilePath $FilePath -WindowStyle Hidden -PassThru -ArgumentList @('-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', ('\"' + (Join-Path $root 'helper.ps1') + '\"'), ('\"' + $settings.directory + '\"'))" : ''}
  Copy-Item (Join-Path $root 'export.json') (Join-Path $settings.directory 'output.json')
  [IO.File]::WriteAllText((Join-Path $settings.directory 'status.json'), '${JSON.stringify(state ?? {})}')
  [pscustomobject]@{ Handle = 1; HasExited = $true } }
$before = $ErrorActionPreference
[IO.File]::ReadAllText((Join-Path $root 'script.ps1')) | Invoke-Expression
Write-Host "SESSION $($before -eq $ErrorActionPreference)"`;
  const result = spawnSync(join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(harness, 'utf16le').toString('base64')], { windowsHide: true, encoding: 'utf8', timeout: 60000 });
  const read = name => readFile(join(root, name), 'utf8').catch(() => null);
  assert.match(result.stdout, /SESSION True/, result.stderr);
  assert.deepEqual(await readdir(join(root, 'temp')), [], 'temporary files are removed');
  return { out: result.stdout, export4, copied: await read('clipboard.txt'), formats: await read('formats.txt'), saved: await read('Downloads/orbit-scan.json') };
}
const windowsOnly = { skip: process.platform !== 'win32' };
const markers = Buffer.from('newer engine exit-after-capture no-update headless listening with a timeout finished initialization not supported yet');
test('scan command copies and saves the exact export, and stays out of clipboard history', windowsOnly, async t => {
  const run = await runScanCommand(t, { state: { state: 'complete', reason: '' } });
  assert.equal(run.copied, run.export4); assert.equal(run.saved, run.export4);
  assert.match(run.formats, /ExcludeClipboardContentFromMonitorProcessing/);
  assert.match(run.out, /ENGINE baseline/); assert.match(run.out, /choose Paste scan/);
});
test('scan command uses a newer verified engine, and falls back when it is altered or incompatible', windowsOnly, async t => {
  const state = { state: 'complete', reason: '' };
  assert.match((await runScanCommand(t, { state, latest: { bytes: markers } })).out, /ENGINE newer en/);
  assert.match((await runScanCommand(t, { state, latest: { bytes: markers, digest: '0'.repeat(64) } })).out, /ENGINE baseline/);
  assert.match((await runScanCommand(t, { state, latest: { bytes: Buffer.from('newer engine without markers') } })).out, /ENGINE baseline/);
});
test('scan command never elevates an altered engine and copies nothing after a failed scan', windowsOnly, async t => {
  const altered = await runScanCommand(t, { state: { state: 'complete' }, tamper: true });
  assert.match(altered.out, /did not pass its check/); assert.doesNotMatch(altered.out, /ELEVATE/);
  const partial = await runScanCommand(t, { state: { state: 'incomplete', reason: 'initialization_missing' } });
  assert.match(partial.out, /No complete inventory arrived/);
  const denied = await runScanCommand(t, { denied: true });
  assert.match(denied.out, /approve the prompt/);
  for (const run of [altered, partial, denied]) { assert.equal(run.copied, null); assert.equal(run.saved, null); }
});
test('scan command points to the saved file when the clipboard is blocked', windowsOnly, async t => {
  const run = await runScanCommand(t, { state: { state: 'complete' }, clipboard: false });
  assert.match(run.out, /Import the file below/); assert.equal(run.saved, run.export4);
});
test('scan command follows a running helper and says when to enter the game', windowsOnly, async t => {
  const run = await runScanCommand(t, { live: true });
  assert.match(run.out, /approve the Windows prompt[\s\S]*Listening\. Enter the game now[\s\S]*choose Paste scan/, run.out);
  assert.equal(run.copied, run.export4);
});
test('scan command keeps the reviewed engine when updates are off', windowsOnly, async t => {
  assert.match((await runScanCommand(t, { state: { state: 'complete' }, latest: { bytes: markers }, updates: 'off' })).out, /ENGINE baseline/);
});
