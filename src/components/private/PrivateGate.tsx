import React, { ChangeEvent, FormEvent, useCallback, useEffect, useState } from 'react';
import { Backup, parseBackup, PrivateSpace } from '../../hooks/usePrivateSpace';
import { hasOnlineSpace, Unreachable } from '../../lib/online-space';
import { WrongPassword } from '../../lib/vault';

export const MIN_PASSWORD = 10;

const problemText = (problem: unknown) => {
  if (problem instanceof WrongPassword) return 'Wrong password. Please try again.';
  if (problem instanceof Unreachable) return 'The online space does not answer. Check your connection and try again.';
  return 'This browser could not open or save the space. Your backup file can still be restored.';
};

/** First visit: choose a password. Later visits, or a space that is already online: unlock. */
function PrivateGate({ space }: { space: PrivateSpace }) {
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [backup, setBackup] = useState<Backup | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const { look } = space;
  const [found, setFound] = useState<'looking' | 'none' | 'stored' | 'unreachable'>(hasOnlineSpace() ? 'looking' : 'none');
  const search = useCallback(() => {
    if (!hasOnlineSpace()) return () => undefined;
    let current = true;
    setFound('looking');
    look().then((result) => { if (current) setFound(result); });
    return () => { current = false; };
  }, [look]);
  useEffect(search, [search]);

  // Offering a new space is only right when there is certainly none yet
  const unsure = !space.exists && !backup && (found === 'looking' || found === 'unreachable');
  const creating = !space.exists && !backup && found === 'none';
  let title = 'Welcome back';
  if (creating || unsure) title = 'Your private space';
  if (backup) title = 'Restore your backup';

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (creating && password.length < MIN_PASSWORD) { setError(`Use at least ${MIN_PASSWORD} characters.`); return; }
    if (creating && password !== repeat) { setError('The two passwords are different.'); return; }
    setError('');
    setBusy(true);
    try {
      if (backup) await space.restore(backup, password);
      else if (creating) await space.create(password);
      else await space.open(password);
    } catch (problem) {
      setError(problemText(problem));
      setBusy(false);
    }
  };

  const chooseFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    const parsed = parseBackup(await file.text());
    input.value = '';
    setBackup(parsed);
    setPassword('');
    setError(parsed ? '' : 'This file is not a backup of the private space.');
  };

  const startOver = () => {
    if (window.confirm(found === 'none'
      ? 'Erase everything in this private space? This cannot be undone.'
      : 'Erase the private space from this browser? Anything that was not sent online yet is lost. The online space stays.')) {
      space.erase();
      setPassword('');
      setError('');
    }
  };

  return (
    <div className="gate">
      <h1 data-page-title tabIndex={-1}>{title}</h1>
      {creating && (
        <p>A journal, a to-do list and a bucket list, {hasOnlineSpace() ? 'encrypted with your password and there on every device you unlock' : 'kept in this browser and locked with your password'}. Nobody can recover the password for you, so write it down somewhere safe.</p>
      )}
      {backup && <p>Enter the password of this backup.{space.exists && ' It will replace what is saved in this browser now.'}</p>}

      {unsure && found === 'looking' && <p role="status">Looking for your space...</p>}
      {unsure && found === 'unreachable' && (
        <>
          <p role="alert">The online space does not answer, so nothing can be opened here yet. Check your connection.</p>
          <button type="button" className="button" onClick={search}>Try again</button>
        </>
      )}

      {!unsure && <form onSubmit={submit} noValidate>
        <label htmlFor="private-password">Password</label>
        <input id="private-password" type="password" autoComplete={creating ? 'new-password' : 'current-password'} value={password}
          onChange={(e) => setPassword(e.target.value)} aria-invalid={Boolean(error)} aria-describedby="gate-error" />
        {creating && (
          <>
            <label htmlFor="private-repeat">Password again</label>
            <input id="private-repeat" type="password" autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} />
          </>
        )}
        <p className="error" id="gate-error" role="alert">{error}</p>
        <button type="submit" className="button" disabled={busy}>
          {busy ? 'One moment...' : (creating ? 'Create my space' : 'Unlock')}
        </button>
      </form>}

      <div className="gate-more">
        {backup
          ? <button type="button" className="text-button" onClick={() => { setBackup(null); setError(''); }}>Cancel restore</button>
          : (found === 'none' || found === 'unreachable') && (
            <label className="text-button">
              Restore a backup file
              <input type="file" accept=".json,application/json" onChange={chooseFile} />
            </label>
          )}
        {space.exists && !backup && (
          <details>
            <summary>Forgot the password?</summary>
            <p>{found === 'none'
              ? 'It cannot be recovered. You can erase this space and start again, or restore a backup whose password you remember.'
              : 'It cannot be recovered. Erasing clears this browser only. The online space keeps its password.'}</p>
            <button type="button" className="text-button" onClick={startOver}>{found === 'none' ? 'Erase and start over' : 'Erase from this browser'}</button>
          </details>
        )}
      </div>
    </div>
  );
}

export default PrivateGate;
