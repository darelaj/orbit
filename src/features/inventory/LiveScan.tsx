import { useEffect, useRef, useState } from 'react';
import { Alert, Button, More } from '../../app/ui';
import { parseInventory, type Inventory } from '../../domain/inventory';

// Reliquary's default address. The local server's connect-src allows exactly this one.
const address = 'ws://127.0.0.1:23313/ws';

/** Takes one whole inventory from a Reliquary app that saw the last login, so the player can stay in the game. */
export default function LiveScan({ disabled, onPreview }: { disabled: boolean; onPreview: (inventory: Inventory) => void }) {
  const [state, setState] = useState<'idle' | 'connecting' | 'waiting'>('idle');
  const [error, setError] = useState('');
  const socket = useRef<WebSocket | null>(null);
  function stop() {
    const open = socket.current; socket.current = null;
    open?.close(); setState('idle');
  }
  // Another import takes over, or the panel goes away: a late inventory must not replace its preview.
  useEffect(() => { if (disabled) stop(); }, [disabled]);
  useEffect(() => () => { const open = socket.current; socket.current = null; open?.close(); }, []);
  function start() {
    setError(''); setState('connecting');
    const next = new WebSocket(address); socket.current = next;
    let opened = false;
    next.onopen = () => { if (socket.current === next) { opened = true; setState('waiting'); } };
    next.onmessage = ({ data }) => {
      if (socket.current !== next || typeof data !== 'string' || !/^\s*{\s*"event"\s*:\s*"InitialScan"/.test(data)) return;
      stop();
      try { onPreview(parseInventory(data)); }
      catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not read this inventory.'); }
    };
    next.onclose = () => {
      if (socket.current !== next) return;
      stop();
      setError(opened ? 'Reliquary closed the connection. Open it and try again.' : 'Could not reach Reliquary. Open it on this PC, keep its port at 23313, and allow local network access if your browser asks.');
    };
  }
  return <section className="grid justify-items-start gap-3" aria-labelledby="live-scan">
    <h3 id="live-scan" className="text-lg font-bold">Already in the game?</h3>
    <p>If Reliquary Archiver was open when you logged in, Orbit can read your current relics now. You stay in the game.</p>
    {state === 'idle' ? <Button disabled={disabled} onClick={start}>Get from Reliquary</Button> : <>
      <p role="status">{state === 'connecting' ? 'Connecting to Reliquary…' : 'Connected, waiting for your account. If nothing arrives, Reliquary missed your login: log out in HSR and log in again.'}</p>
      <Button onClick={stop}>Stop waiting</Button>
    </>}
    {error && <Alert>{error}</Alert>}
    <More title="Set up Reliquary once"><div className="grid gap-3">
      <ol className="grid list-decimal gap-1.5 pl-5">
        <li>Download <a className="font-medium text-link underline" href="https://github.com/IceDynamix/reliquary-archiver/releases" target="_blank" rel="noreferrer">Reliquary Archiver</a> and open it.</li>
        <li>In its settings, turn on <strong>Start with Windows</strong> and <strong>Close to tray</strong>, so it is ready before you play. Without Npcap, also turn on <strong>Start as administrator</strong> and approve the Windows prompt each time.</li>
        <li>Already in the game? Log out and log in once. After that, no more logging out while Reliquary stays open.</li>
      </ol>
      <p className="text-sm text-muted">While Reliquary is open, it shares your inventory without a password, so other programs, websites and devices on your network may be able to read it.</p>
    </div></More>
  </section>;
}
