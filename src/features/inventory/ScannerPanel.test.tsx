import { afterEach, expect, test, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import InventoryWorkspace from './InventoryWorkspace';
import ScannerPanel from './ScannerPanel';
import { decodeScannerStatus, type ScannerStatus } from './scanner-api';
import { parseInventory } from '../../domain/inventory';
import { loadInventory, saveInventory } from '../../storage/inventory';

vi.mock('../../storage/inventory', () => ({ loadInventory: vi.fn(), saveInventory: vi.fn() }));
vi.mock('../../storage/comparison', async original => ({ ...await original<typeof import('../../storage/comparison')>(), loadComparisons: vi.fn(async () => []) }));
vi.mock('../../storage/speed', async original => ({ ...await original<typeof import('../../storage/speed')>(), loadTeam: vi.fn(async () => null) }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const fixture = { source: 'reliquary_archiver', version: 4, relics: [{ _uid: 'new', set_id: '102', name: 'Musketeer of Wild Wheat', slot: 'Head', rarity: 5, level: 15, mainstat: 'HP', substats: [{ key: 'SPD', value: 2.032 }], preview_substats: [{ key: 'ATK', value: 16.9 }], location: '', lock: true, discard: false }] };
const prior = parseInventory(JSON.stringify({ ...fixture, relics: [{ ...fixture.relics[0], _uid: 'prior' }, { ...fixture.relics[0], _uid: 'prior-2' }] }));
const id = '11111111-1111-1111-1111-111111111111';
function api(options: { supported?: boolean; installed?: boolean; running?: boolean; result?: unknown; update?: ScannerStatus['update'] } = {}) {
  let job: ScannerStatus['job'] = null;
  const fetcher = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const path = String(input);
    expect(new Headers(init?.headers).get('X-Orbit-Client')).toBe('1');
    if (path.endsWith('/session')) return new Response(JSON.stringify({ token: 'a'.repeat(64) }));
    expect(new Headers(init?.headers).get('X-Orbit-Session')).toBe('a'.repeat(64));
    if (path.endsWith('/status')) return new Response(JSON.stringify({ supported: options.supported ?? true, installed: options.installed ?? true, engineVersion: '0.20.0', update: options.update ?? { state: 'current', version: null, canRollBack: false }, job }));
    if (path.endsWith('/scan') && init?.method === 'POST') { job = { id, state: options.running ? 'capturing' : 'ready', message: options.running ? 'Synthetic scanner listening.' : 'Synthetic scan received.' }; return new Response(JSON.stringify({ id }), { status: 202 }); }
    if (path.endsWith('/update') || path.endsWith('/rollback')) return new Response('{}');
    if (path.endsWith('/result')) return new Response(JSON.stringify(options.result ?? fixture));
    if (init?.method === 'DELETE') { job = { id, state: options.running ? 'discarding' : 'cancelled', message: options.running ? 'Waiting for native completion.' : 'Scan discarded.' }; return new Response('{}'); }
    throw new Error(`Unexpected test request ${path}`);
  });
  vi.stubGlobal('fetch', fetcher);
  return { fetcher, finish: () => { job = { id, state: 'cancelled', message: 'Scan discarded.' }; } };
}
async function openWorkspace() {
  vi.mocked(loadInventory).mockResolvedValue(prior); vi.mocked(saveInventory).mockReset();
  const activated = vi.fn(); const user = userEvent.setup();
  render(<InventoryWorkspace visible onInventory={activated} />);
  await screen.findByText('2 of 2 imported relics'); activated.mockClear();
  await user.click(screen.getByText('Scan inventory from HSR'));
  await screen.findByText(/Reliquary scanner 0\.20\.0/);
  return { user, activated };
}
test('a closed scan panel makes no scanner request; preview/cancel/failing-save retain the prior inventory', async () => {
  const { fetcher } = api();
  vi.mocked(loadInventory).mockResolvedValue(prior); vi.mocked(saveInventory).mockReset();
  const activated = vi.fn(); const user = userEvent.setup();
  render(<InventoryWorkspace visible onInventory={activated} />);
  await screen.findByText('2 of 2 imported relics'); activated.mockClear();
  expect(fetcher).not.toHaveBeenCalled();
  await user.click(screen.getByText('Scan inventory from HSR'));
  await screen.findByText(/Reliquary scanner 0\.20\.0/);
  await user.click(screen.getByRole('button', { name: 'Scan inventory' }));
  await screen.findByText(/1 relic from Reliquary/);
  // The saved relics are prior and prior-2, the scan holds one other relic.
  expect(screen.getByText(/1 new, 2 gone/)).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Replace inventory' }).closest('[tabindex="-1"]'));
  expect(saveInventory).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Cancel import' }));
  expect(screen.getByText('2 of 2 imported relics')).toBeTruthy();
  await screen.findByText('Ready to scan.');
  await user.click(screen.getByRole('button', { name: 'Scan inventory' }));
  await screen.findByText(/1 relic from Reliquary/);
  vi.mocked(saveInventory).mockRejectedValueOnce(new Error('Storage full')).mockResolvedValueOnce();
  await user.click(screen.getByRole('button', { name: 'Replace inventory' }));
  expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Storage full');
  expect(screen.getByText('2 of 2 imported relics')).toBeTruthy(); expect(activated).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Replace inventory' }));
  await screen.findByText('1 of 1 imported relics'); expect(activated).toHaveBeenCalledTimes(1);
  const saved = vi.mocked(saveInventory).mock.calls.at(-1)![0];
  expect(saved.precision).toBe('packet'); expect(saved.relics[0].substats[0].value).toBe(2.032);
  expect(saved.relics[0].preview).toEqual([{ key: 'ATK', value: 16.9 }]);
});
test('an invalid scanned schema never reaches inventory preview or persistence', async () => {
  api({ result: { ...fixture, version: 5 } });
  const { user } = await openWorkspace();
  await user.click(screen.getByRole('button', { name: 'Scan inventory' }));
  expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'version: only scanner schema 4 is supported');
  expect(screen.queryByRole('button', { name: 'Replace inventory' })).toBeNull();
  expect(screen.getByText('2 of 2 imported relics')).toBeTruthy(); expect(saveInventory).not.toHaveBeenCalled();
});
test('discard waits for native exit, disables re-scan and keeps the saved inventory', async () => {
  const fake = api({ running: true }); const { user } = await openWorkspace();
  await user.click(screen.getByRole('button', { name: 'Scan inventory' }));
  await screen.findByText('Synthetic scanner listening.');
  expect(screen.getByLabelText('Import scanner JSON or Orbit backup')).toHaveProperty('disabled', true);
  await user.click(screen.getByRole('button', { name: 'Discard scan' }));
  await screen.findByText('Waiting for native completion.');
  expect(screen.getByRole('button', { name: 'Scan inventory' })).toHaveProperty('disabled', true);
  expect(screen.getByRole('button', { name: 'Discard scan' })).toHaveProperty('disabled', true);
  fake.finish();
  await screen.findByText('Scan discarded.', {}, { timeout: 3000 });
  await waitFor(() => expect(screen.getByRole('button', { name: 'Scan inventory' })).toHaveProperty('disabled', false));
  expect(screen.getByText('2 of 2 imported relics')).toBeTruthy(); expect(saveInventory).not.toHaveBeenCalled();
});
test('frontend-only runtime failure offers reconnect without starting native work', async () => {
  const fetcher = vi.fn().mockRejectedValue(new Error('Unavailable')); vi.stubGlobal('fetch', fetcher);
  const preview = vi.fn(); const user = userEvent.setup();
  const { unmount } = render(<ScannerPanel disabled={false} onPreview={preview} onBusy={() => {}} />);
  await screen.findByText(/For one-click scans/);
  await user.click(screen.getByRole('button', { name: 'Reconnect scanner' }));
  await screen.findByText(/For one-click scans/);
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(fetcher.mock.calls.every(([, init]) => init.method === 'GET')).toBe(true);
  unmount(); expect(fetcher.mock.calls.every(([, init]) => init.signal.aborted)).toBe(true);
  expect(preview).not.toHaveBeenCalled();
});
test.each([{ supported: false, installed: false, copy: /Scanning needs Windows x64/ }, { supported: true, installed: false, copy: /The scanner is not installed/ }])('unavailable scanner capability prevents Scan ($supported/$installed)', async ({ supported, installed, copy }) => {
  api({ supported, installed });
  render(<ScannerPanel disabled={false} onPreview={() => {}} onBusy={() => {}} />);
  await screen.findByText(copy);
  expect(screen.getByRole('button', { name: 'Scan inventory' })).toHaveProperty('disabled', true);
});
test('engine updates and the return to a previous version are requested by name and shown', async () => {
  const { fetcher } = api({ update: { state: 'updated', version: '0.21.0', canRollBack: true } });
  const user = userEvent.setup(); render(<ScannerPanel disabled={false} onPreview={() => {}} onBusy={() => {}} />);
  await screen.findByText(/Just updated/);
  const posts = () => fetcher.mock.calls.filter(([, init]) => init?.method === 'POST').map(([path]) => String(path));
  await user.click(screen.getByRole('button', { name: 'Check for updates' }));
  await waitFor(() => expect(posts()).toEqual(['/api/scanner/update']));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Use previous version' })).toHaveProperty('disabled', false), { timeout: 3000 });
  await user.click(screen.getByRole('button', { name: 'Use previous version' }));
  await waitFor(() => expect(posts()).toEqual(['/api/scanner/update', '/api/scanner/rollback']));
});
test('status decoder rejects unknown states and malformed job IDs', () => {
  const valid = { supported: true, installed: true, engineVersion: '0.20.0', update: { state: 'current', version: null, canRollBack: false }, job: { id, state: 'ready', message: 'Synthetic' } };
  expect(decodeScannerStatus(valid).job?.id).toBe(id);
  expect(() => decodeScannerStatus({ ...valid, job: { ...valid.job, state: 'complete' } })).toThrow('Invalid scan state');
  expect(() => decodeScannerStatus({ ...valid, job: { ...valid.job, id: '../secret' } })).toThrow('Invalid scan state');
});
test('without a local server, the PowerShell result is pasted, checked and previewed before anything is saved', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
  vi.mocked(loadInventory).mockResolvedValue(prior); vi.mocked(saveInventory).mockReset();
  const user = userEvent.setup();
  render(<InventoryWorkspace visible onInventory={() => {}} />);
  await screen.findByText('2 of 2 imported relics');
  await user.click(screen.getByText('Scan inventory from HSR'));
  await user.click(await screen.findByRole('button', { name: 'Copy command' }));
  expect(await navigator.clipboard.readText()).toBe(`irm ${location.origin}/scan.ps1 | iex`);
  // Pasting the command itself is the likely mistake.
  await user.click(screen.getByRole('button', { name: 'Paste scan' }));
  expect((await screen.findByRole('alert')).textContent).toContain('no scan in it');
  await navigator.clipboard.writeText(JSON.stringify({ ...fixture, version: 3 }));
  await user.click(screen.getByRole('button', { name: 'Paste scan' }));
  await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('schema 4'));
  await navigator.clipboard.writeText(JSON.stringify(fixture));
  await user.click(screen.getByRole('button', { name: 'Paste scan' }));
  await screen.findByText(/1 relic from Reliquary/);
  expect(screen.queryByRole('alert')).toBeNull(); expect(saveInventory).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Paste scan' })).toHaveProperty('disabled', true);
  await user.click(screen.getByRole('button', { name: 'Replace inventory' }));
  await screen.findByText('1 of 1 imported relics');
  expect(vi.mocked(saveInventory).mock.calls[0][0].relics[0].substats[0].value).toBe(2.032);
});
test('a blocked clipboard button falls back to Ctrl+V', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
  const user = userEvent.setup(); const preview = vi.fn();
  render(<ScannerPanel disabled={false} onPreview={preview} onBusy={() => {}} />);
  vi.spyOn(navigator.clipboard, 'readText').mockRejectedValueOnce(new Error('denied'));
  await user.click(await screen.findByRole('button', { name: 'Paste scan' }));
  await user.click(screen.getByLabelText(/press Ctrl\+V/));
  await user.paste(JSON.stringify(fixture));
  expect(preview).toHaveBeenCalledTimes(1);
  expect(screen.queryByLabelText(/press Ctrl\+V/)).toBeNull();
});
class FakeSocket {
  static last: FakeSocket;
  onopen = () => {}; onclose = () => {}; onmessage = (_: { data: unknown }) => {}; close = vi.fn();
  constructor(readonly url: string) { FakeSocket.last = this; }
}
async function openLive() {
  vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); })); vi.stubGlobal('WebSocket', FakeSocket);
  const preview = vi.fn(); const user = userEvent.setup();
  const view = render(<ScannerPanel disabled={false} onPreview={preview} onBusy={() => {}} />);
  await user.click(await screen.findByRole('button', { name: 'Get from Reliquary' }));
  return { preview, user, socket: FakeSocket.last, view };
}
test('a running Reliquary hands over one exact inventory and the connection closes', async () => {
  const { preview, socket } = await openLive();
  expect(socket.url).toBe('ws://127.0.0.1:23313/ws');
  act(() => socket.onopen());
  expect(screen.getByText(/waiting for your account/)).toBeTruthy();
  act(() => socket.onmessage({ data: JSON.stringify({ event: 'UpdateRelics', data: [] }) }));
  expect(preview).not.toHaveBeenCalled();
  act(() => socket.onmessage({ data: JSON.stringify({ event: 'InitialScan', data: fixture }) }));
  expect(preview).toHaveBeenCalledTimes(1);
  expect(preview.mock.calls[0][0].relics[0].substats[0].value).toBe(2.032);
  expect(preview.mock.calls[0][0].precision).toBe('packet');
  expect(socket.close).toHaveBeenCalledTimes(1);
  act(() => { socket.onmessage({ data: JSON.stringify({ event: 'InitialScan', data: fixture }) }); socket.onclose(); });
  expect(preview).toHaveBeenCalledTimes(1); expect(screen.queryByRole('alert')).toBeNull();
});
test('live import explains a missing Reliquary, a lost connection and unsupported data', async () => {
  const { preview, user, socket } = await openLive();
  act(() => socket.onclose());
  expect(screen.getByRole('alert').textContent).toContain('Could not reach Reliquary');
  await user.click(screen.getByRole('button', { name: 'Get from Reliquary' }));
  expect(screen.queryByRole('alert')).toBeNull();
  act(() => { FakeSocket.last.onopen(); FakeSocket.last.onclose(); });
  expect(screen.getByRole('alert').textContent).toContain('closed the connection');
  await user.click(screen.getByRole('button', { name: 'Get from Reliquary' }));
  act(() => { FakeSocket.last.onopen(); FakeSocket.last.onmessage({ data: JSON.stringify({ event: 'InitialScan', data: { ...fixture, version: 5 } }) }); });
  expect(screen.getByRole('alert').textContent).toContain('schema 4');
  expect(preview).not.toHaveBeenCalled();
});
test('stopping, another import or closing the panel ends the live connection', async () => {
  const { preview, user, socket, view } = await openLive();
  await user.click(screen.getByRole('button', { name: 'Stop waiting' }));
  expect(socket.close).toHaveBeenCalledTimes(1);
  await user.click(screen.getByRole('button', { name: 'Get from Reliquary' }));
  const second = FakeSocket.last;
  view.rerender(<ScannerPanel disabled onPreview={preview} onBusy={() => {}} />);
  expect(second.close).toHaveBeenCalledTimes(1);
  act(() => second.onmessage({ data: JSON.stringify({ event: 'InitialScan', data: fixture }) }));
  expect(preview).not.toHaveBeenCalled();
  view.rerender(<ScannerPanel disabled={false} onPreview={preview} onBusy={() => {}} />);
  await user.click(screen.getByRole('button', { name: 'Get from Reliquary' }));
  view.unmount(); expect(FakeSocket.last.close).toHaveBeenCalledTimes(1);
});
