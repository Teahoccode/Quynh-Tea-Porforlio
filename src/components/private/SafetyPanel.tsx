import React, { ChangeEvent, FormEvent, useState } from 'react';
import { Backup, parseBackup, PrivateSpace, Unconfirmed } from '../../hooks/usePrivateSpace';
import { showDate, today } from '../../data/private-space';
import { hasOnlineSpace, Unreachable } from '../../lib/online-space';
import { WrongPassword } from '../../lib/vault';
import { MIN_PASSWORD } from './PrivateGate';

/** Adds another space to the open one. The other space has its own password. */
function AddSpace({ label, onAdd }: { label: string; onAdd: (password: string) => Promise<void> }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    await onAdd(password);
    setBusy(false);
  };
  return (
    <form onSubmit={submit}>
      <label htmlFor="other-password">{label}</label>
      <input id="other-password" type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} />
      <button type="submit" className="button" disabled={busy || !password}>Add to this space</button>
    </form>
  );
}

/** Backups, the copy on the owner's computer, and the password */
function SafetyPanel({ space }: { space: PrivateSpace }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<Backup | null>(null);
  const online = hasOnlineSpace();

  const download = async () => {
    const backup = await space.backup().catch(() => null);
    if (!backup) { setMessage('The backup could not be made because this browser could not read or save everything.'); return; }
    const url = URL.createObjectURL(new Blob([backup.text], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `private-space-${today()}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    space.update((data) => ({ ...data, backupOn: today() }));
    setMessage(`Backup downloaded. It opens with the password you use now.${backup.missing ? ` Missing pictures: ${backup.missing}, because they could not be read.` : ''}`);
  };

  const change = async (event: FormEvent) => {
    event.preventDefault();
    if (next.length < MIN_PASSWORD) { setMessage(`Use at least ${MIN_PASSWORD} characters for the new password.`); return; }
    setBusy(true);
    try {
      await space.changePassword(current, next);
      setCurrent('');
      setNext('');
      setMessage(`Password changed${online ? ' on every device' : ''}. Older backups still open with the old password.`);
    } catch (problem) {
      if (problem instanceof WrongPassword) setMessage('The current password is wrong.');
      else if (problem instanceof Unreachable) setMessage('The password was not changed, because the online space must be up to date first. Check your connection and try again.');
      else if (problem instanceof Unconfirmed) setMessage('The connection broke, so it is not certain which password counts now. Download a backup, then lock and try the new password first.');
      else setMessage('The password could not be changed.');
    }
    setBusy(false);
  };

  const chooseFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const chosen = input.files?.[0];
    if (!chosen) return;
    const parsed = parseBackup(await chosen.text());
    input.value = '';
    setFile(parsed);
    setMessage(parsed ? '' : 'This file is not a backup of the private space.');
  };

  const addingFailed = (problem: unknown) => setMessage(problem instanceof WrongPassword
    ? 'That password does not open it.'
    : 'It could not be added. Nothing was changed.');

  const addFile = async (password: string) => {
    try {
      await space.add(file!, password);
      setFile(null);
      setMessage('Added. Everything that was already here is still here.');
    } catch (problem) { addingFailed(problem); }
  };

  const addWaiting = async (password: string) => {
    try {
      const left = await space.addWaiting(password);
      setMessage(left ? 'That password does not open all of it.' : 'Added. Everything that was already here is still here.');
    } catch (problem) { addingFailed(problem); }
  };

  const copyLine = async () => {
    try {
      await navigator.clipboard.writeText(space.getCopyLine());
      setMessage('Code copied. Paste it when tools/keep-copy.mjs asks for it.');
    } catch {
      setMessage('This browser did not allow copying. Click the button again.');
    }
  };

  return (
    <>
      {space.waiting > 0 && (
        <section className="waiting-space" aria-label="More writing found">
          <p>This browser also has writing that is locked with another password. Enter that password to add it here.</p>
          <AddSpace label="The other password" onAdd={addWaiting} />
          <p role="status">{message}</p>
        </section>
      )}
      <details className="safety">
        <summary>Backup and password</summary>
        <p>{online
          ? 'Everything here is encrypted in this browser and then kept online, so you can unlock it on any device. A backup file is an extra copy with your pictures, and opens with your password.'
          : 'Everything here lives only in this browser. Clearing the browser data deletes it, so download a backup now and then. The file is encrypted and includes your pictures, and you can restore it on another computer or phone.'}</p>
        <p className="meta">Last backup: {space.data?.backupOn ? showDate(space.data.backupOn) : 'never'}</p>
        <div className="safety-actions">
          <button type="button" className="button" onClick={download}>Download backup</button>
          <label className="text-button">
            Add a backup file
            <input type="file" accept=".json,application/json" onChange={chooseFile} />
          </label>
        </div>
        {file && <AddSpace label="Password of that backup" onAdd={addFile} />}
        {online && (
          <>
            <p className="meta">Last copy to your computer: {space.copiedAt ? new Date(space.copiedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : 'never'}</p>
            <button type="button" className="text-button" onClick={copyLine}>Copy the code for your computer</button>
          </>
        )}
        <form onSubmit={change}>
          <label htmlFor="current-password">Current password</label>
          <input id="current-password" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          <label htmlFor="next-password">New password</label>
          <input id="next-password" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
          <button type="submit" className="text-button" disabled={busy}>Change password</button>
        </form>
        {!space.waiting && <p role="status">{message}</p>}
      </details>
    </>
  );
}

export default SafetyPanel;
