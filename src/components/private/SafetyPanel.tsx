import React, { FormEvent, useState } from 'react';
import { PrivateSpace } from '../../hooks/usePrivateSpace';
import { showDate, today } from '../../data/private-space';
import { WrongPassword } from '../../lib/vault';
import { MIN_PASSWORD } from './PrivateGate';

/** Backup file and password change */
function SafetyPanel({ space }: { space: PrivateSpace }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const download = async () => {
    const file = await space.backup().catch(() => null);
    if (!file) { setMessage('The backup could not be made because this browser could not read or save everything.'); return; }
    const url = URL.createObjectURL(new Blob([file.text], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `private-space-${today()}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    space.update((data) => ({ ...data, backupOn: today() }));
    setMessage(`Backup downloaded. It opens with the password you use now.${file.missing ? ` Missing pictures: ${file.missing}, because they are not stored in this browser.` : ''}`);
  };

  const change = async (event: FormEvent) => {
    event.preventDefault();
    if (next.length < MIN_PASSWORD) { setMessage(`Use at least ${MIN_PASSWORD} characters for the new password.`); return; }
    setBusy(true);
    try {
      await space.changePassword(current, next);
      setCurrent('');
      setNext('');
      setMessage('Password changed. Older backups still open with the old password.');
    } catch (problem) {
      setMessage(problem instanceof WrongPassword ? 'The current password is wrong.' : 'The password could not be changed.');
    }
    setBusy(false);
  };

  return (
    <details className="safety">
      <summary>Backup and password</summary>
      <p>Everything here lives only in this browser. Clearing the browser data deletes it, so download a backup now and then. The file is encrypted and includes your pictures, and you can restore it on another computer or phone.</p>
      <p className="meta">Last backup: {space.data?.backupOn ? showDate(space.data.backupOn) : 'never'}</p>
      <button type="button" className="button" onClick={download}>Download backup</button>
      <form onSubmit={change}>
        <label htmlFor="current-password">Current password</label>
        <input id="current-password" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        <label htmlFor="next-password">New password</label>
        <input id="next-password" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
        <button type="submit" className="text-button" disabled={busy}>Change password</button>
      </form>
      <p role="status">{message}</p>
    </details>
  );
}

export default SafetyPanel;
