import { useEffect, useRef, useState } from 'react';
import { Alert, Button, More } from '../../app/ui';
import LiveScan from './LiveScan';
import PowerShellScan from './PowerShellScan';
import { parseInventory, type Inventory } from '../../domain/inventory';
import { decodeScannerStatus, scanIsBusy, scannerRequest, scannerSession, type ScannerStatus } from './scanner-api';

function updateText({ update }: ScannerStatus) {
  const next = update.version ? `Scanner ${update.version}` : 'A newer scanner';
  return {
    idle: '', off: 'Automatic updates are turned off.', checking: 'Checking for updates…', downloading: `Downloading scanner ${update.version}…`,
    current: 'Up to date.', updated: 'Just updated.', failed: 'Could not check for updates. The installed version still works.',
    incompatible: `${next} needs a newer Orbit. Update Orbit to use it.`, rejected: `${next} did not work here. Choose Check for updates to try it again.`,
  }[update.state];
}

export default function ScannerPanel({ disabled, onPreview, onBusy }: { disabled: boolean; onPreview: (inventory: Inventory) => void; onBusy: (busy: boolean) => void }) {
  const [runtime, setRuntime] = useState<ScannerStatus | null>(null);
  const [connection, setConnection] = useState<'connecting' | 'connected' | 'offline'>('connecting');
  const [reconnect, setReconnect] = useState(0);
  const [acting, setActing] = useState(false);
  const [error, setError] = useState('');
  const [reviewedId, setReviewedId] = useState('');
  const callbacks = useRef({ onPreview, onBusy }); callbacks.current = { onPreview, onBusy };
  const controller = useRef<AbortController | null>(null);
  const token = useRef('');
  const revision = useRef(0);
  const actionPending = useRef(false);
  const pollAfterAction = useRef(() => {});
  const requestedScan = useRef(false);
  const act = useRef(run); act.current = run;
  const updating = runtime?.update.state === 'checking' || runtime?.update.state === 'downloading';
  const busy = acting || scanIsBusy(runtime?.job?.state);
  useEffect(() => { callbacks.current.onBusy(busy); }, [busy]);
  useEffect(() => () => callbacks.current.onBusy(false), []);
  useEffect(() => {
    const abort = new AbortController(); controller.current = abort; token.current = ''; revision.current++;
    let timer: ReturnType<typeof setTimeout>;
    setConnection('connecting'); setRuntime(null); setError(''); setReviewedId('');
    async function refresh() {
      if (actionPending.current) { timer = setTimeout(() => void refresh(), 1000); return; }
      const current = revision.current;
      try {
        if (!token.current) token.current = await scannerSession(abort.signal);
        const next = decodeScannerStatus(await (await scannerRequest('status', abort.signal, token.current)).json());
        if (abort.signal.aborted) return;
        if (current !== revision.current) return;
        setRuntime(next); setConnection('connected');
        timer = setTimeout(() => void refresh(), scanIsBusy(next.job?.state) || next.job?.state === 'ready' || next.update.state === 'checking' || next.update.state === 'downloading' ? 1000 : 5000);
      } catch {
        if (!abort.signal.aborted) { setRuntime(null); setConnection('offline'); token.current = ''; }
      }
    }
    pollAfterAction.current = () => { clearTimeout(timer); timer = setTimeout(() => void refresh(), 1000); };
    void refresh();
    return () => { abort.abort(); clearTimeout(timer); };
  }, [reconnect]);
  // A scan started here opens its preview by itself. Saving still needs a confirmation.
  const ready = runtime?.job?.state === 'ready' && !acting && !disabled;
  useEffect(() => { if (ready && requestedScan.current) { requestedScan.current = false; void act.current('review'); } }, [ready]);
  async function run(kind: 'start' | 'cancel' | 'review' | 'update' | 'rollback') {
    const abort = controller.current;
    if (!abort || abort.signal.aborted || !token.current || actionPending.current) return;
    actionPending.current = true; revision.current++; setActing(true); setError(''); setReviewedId('');
    try {
      if (kind === 'start') { await scannerRequest('scan', abort.signal, token.current, 'POST'); requestedScan.current = true; }
      else if (kind === 'update' || kind === 'rollback') await scannerRequest(kind, abort.signal, token.current, 'POST');
      else if (runtime?.job) {
        const path = `scan/${runtime.job.id}`;
        if (kind === 'review') {
          const result = parseInventory(await (await scannerRequest(`${path}/result`, abort.signal, token.current)).text());
          await scannerRequest(path, abort.signal, token.current, 'DELETE');
          if (!abort.signal.aborted) { callbacks.current.onPreview(result); setReviewedId(runtime.job.id); }
        } else await scannerRequest(path, abort.signal, token.current, 'DELETE');
      }
      const next = decodeScannerStatus(await (await scannerRequest('status', abort.signal, token.current)).json());
      if (!abort.signal.aborted) setRuntime(next);
    } catch (reason) {
      if (!abort.signal.aborted) setError(reason instanceof Error ? reason.message : 'Scanner request failed. Reconnect and retry.');
    } finally { actionPending.current = false; if (!abort.signal.aborted) { setActing(false); pollAfterAction.current(); } }
  }
  const powershell = <PowerShellScan disabled={disabled || busy} onPreview={inventory => callbacks.current.onPreview(inventory)} />;
  const local = ['127.0.0.1', 'localhost'].includes(location.hostname);
  return <div className="grid max-w-3xl gap-4 wrap-anywhere">
    <LiveScan disabled={disabled || busy} onPreview={inventory => callbacks.current.onPreview(inventory)} />
    <h3 className="border-t border-line pt-4 text-lg font-bold">Scan at login</h3>
    {connection === 'connecting' ? <p role="status">Connecting to the scanner…</p> : connection === 'offline' ? <>{powershell}{local && <div className="grid justify-items-start gap-3 border-t border-line pt-4"><p>For one-click scans, close this Orbit server, run <code>npm.cmd start</code> in the Orbit folder, then reconnect.</p><Button onClick={() => setReconnect(value => value + 1)}>Reconnect scanner</Button></div>}</> : runtime && <>
      {!runtime.supported ? <p>Scanning needs Windows x64. You can still import a JSON file on this device.</p> : !runtime.installed ? <p>The scanner is not installed. Check your internet connection, then choose Check for updates or restart Orbit.</p> : null}
      <ol className="grid list-decimal gap-1.5 pl-5"><li>Open HSR and stay on <strong>Click to Start</strong>. Already in the game? You can log out after step 2.</li><li>Choose <strong>Scan inventory</strong> and approve the Windows prompt.</li><li>When Orbit says it is listening, enter the game. You have 5 minutes.</li></ol>
      <p className="rounded-2xl bg-soft px-5 py-3.5 text-lg font-medium" role={runtime.job?.state === 'failed' ? 'alert' : 'status'}>{reviewedId === runtime.job?.id && runtime.job?.state === 'cancelled' ? disabled ? 'Scan received. Check the summary below, then replace your inventory.' : 'Ready to scan.' : runtime.job?.message || 'Ready to scan.'}</p>
      <div className="flex flex-wrap gap-3">
        <Button variant="primary" disabled={disabled || busy || !runtime.supported || !runtime.installed} onClick={() => void run('start')}>Scan inventory</Button>
        {runtime.job?.state === 'ready' && <Button disabled={disabled || acting} onClick={() => void run('review')}>Review scan</Button>}
        {runtime.job && (scanIsBusy(runtime.job.state) || runtime.job.state === 'ready') && <Button disabled={acting || runtime.job.state === 'discarding'} onClick={() => void run('cancel')}>Discard scan</Button>}
      </div>
      {scanIsBusy(runtime.job?.state) && <p className="text-sm text-muted">Closing this panel does not stop the scan. Discarding drops the result once the scanner finishes.</p>}
      {runtime.supported && <div className="flex flex-wrap items-center gap-3 text-muted"><p>Reliquary scanner {runtime.engineVersion}. {updateText(runtime)}</p>
        {runtime.update.state !== 'off' && <Button disabled={busy || updating} onClick={() => void run('update')}>Check for updates</Button>}
        {runtime.update.canRollBack && <Button disabled={busy || updating} onClick={() => void run('rollback')}>Use previous version</Button>}
      </div>}
      <p className="text-sm text-muted">Nothing is saved until you confirm. Only the scanner itself runs as Administrator, and only during a scan.</p>
      <More title="Scan with PowerShell instead">{powershell}</More>
    </>}
    {disabled && !reviewedId && <p>Finish the current import first.</p>}
    {error && <Alert>{error}</Alert>}
  </div>;
}
