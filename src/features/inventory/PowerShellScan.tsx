import { useState } from 'react';
import { Alert, Button, Field, TextArea } from '../../app/ui';
import { parseInventory, type Inventory } from '../../domain/inventory';

/** Scans without Orbit's local server: public/scan.ps1 reads the game, the clipboard brings the result back. */
export default function PowerShellScan({ disabled, onPreview }: { disabled: boolean; onPreview: (inventory: Inventory) => void }) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const [error, setError] = useState('');
  const command = `irm ${new URL('scan.ps1', document.baseURI).href} | iex`;
  function receive(text: string) {
    setError('');
    if (!text.trimStart().startsWith('{')) { setError('The clipboard has no scan in it. Run the command, wait for Done, then paste.'); return; }
    try { onPreview(parseInventory(text)); setManual(false); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not read this scan.'); }
  }
  async function paste() {
    let text: string;
    try { text = await navigator.clipboard.readText(); }
    catch { setError(''); setManual(true); return; }
    receive(text);
  }
  return <div className="grid gap-4">
    <ol className="grid list-decimal gap-3 pl-5">
      <li>On the Windows PC where you play, open HSR and stay on <strong>Click to Start</strong>. Already in the game? You can log out after step 3.</li>
      <li>Open <strong>Windows PowerShell</strong> from the Start menu, paste this command and press Enter.
        <div className="mt-2 flex flex-wrap items-center gap-3"><code className="min-w-0 rounded-2xl bg-soft px-4 py-3 select-all">{command}</code>
          <Button onClick={() => { navigator.clipboard.writeText(command).then(() => setCopied(true), () => setError('Could not copy. Select the command and press Ctrl+C.')); }}>{copied ? 'Command copied' : 'Copy command'}</Button></div></li>
      <li>Approve the Windows prompt. When PowerShell says it is listening, enter the game. You have 5 minutes.</li>
      <li>When PowerShell says Done, come back and choose <strong>Paste scan</strong>.</li>
    </ol>
    <div><Button variant="primary" disabled={disabled} onClick={() => void paste()}>Paste scan</Button></div>
    {manual && <Field>Your browser blocked the paste button. Click here and press Ctrl+V.<TextArea rows={2} value="" disabled={disabled} onChange={() => {}} onPaste={event => { event.preventDefault(); receive(event.clipboardData.getData('text')); }} /></Field>}
    {error && <Alert>{error}</Alert>}
    <p className="text-sm text-muted">The command runs <a className="font-medium text-link underline" href="scan.ps1" target="_blank" rel="noreferrer">this script</a>. It downloads the newest compatible release of the open-source Reliquary reader, checks the file, runs only the reader as Administrator, and deletes it after the scan. The copied result includes your UID, so do not share it. Orbit keeps only relics, characters and Light Cones, in this browser.</p>
    <p className="text-sm text-muted">If Windows Security blocks the command, leave your protection on. Run <a className="font-medium text-link underline" href="https://github.com/IceDynamix/reliquary-archiver/releases" target="_blank" rel="noreferrer">Reliquary Archiver</a> yourself, save its JSON file, and import that file here.</p>
  </div>;
}
