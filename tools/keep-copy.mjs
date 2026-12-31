/*
 * Keeps a copy of the online private space on this computer. The copy stays encrypted: it opens only with
 * your password, through "Restore a backup file" or "Add a backup file" on the site.
 *
 *   node tools/keep-copy.mjs            set it up, or copy right now when it is set up already
 *   node tools/keep-copy.mjs --remove   stop the hourly copy (the copies stay)
 *
 * Setting up asks for the code from My space > Backup and password > "Copy the code for your computer".
 * After that Windows runs it every hour while you are signed in. It needs no administrator rights.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const FOLDER = process.env.SPACE_COPIES || path.join(os.homedir(), 'My space copies');
const TASK = process.env.SPACE_COPIES_TASK || 'My space copy';
const KEEP_DAYS = 60;
const WARN_AFTER = 3 * 24 * 3600 * 1000; // a laptop is often offline, so one failed hour is not worth a warning

const inFolder = (...parts) => path.join(FOLDER, ...parts);
const CONFIG = inFolder('settings', 'config.json');
const COPY = inFolder('private-space.json');
const WARNING = inFolder('COPYING STOPPED - read me.txt');

const readJson = (file) => {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
};
/** Never leaves a half-written file, even when the computer shuts down in the middle */
const write = (file, text) => {
  const temporary = `${file}.part`;
  const handle = fs.openSync(temporary, 'w');
  fs.writeSync(handle, text);
  fs.fsyncSync(handle);
  fs.closeSync(handle);
  fs.renameSync(temporary, file);
};
const localDay = (date = new Date()) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-');

function readLine(line) {
  try {
    const { url, key, code } = JSON.parse(Buffer.from(line.trim(), 'base64').toString('utf8'));
    const { protocol, hostname } = new URL(url);
    const safe = protocol === 'https:' || hostname === 'localhost' || hostname === '127.0.0.1';
    return safe && key && code ? { url, key, code } : null;
  } catch {
    return null;
  }
}

async function ask({ url, key }, name, args) {
  const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(120000),
  });
  if (response.status === 403) throw new Error('The code is not accepted. Copy a new one from My space and set this up again.');
  if (!response.ok) throw new Error(`The online space answered with error ${response.status}.`);
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

/** Throws before touching the old copy when anything is missing */
async function copy(config) {
  const { version, file, images: list } = await ask(config, 'space_copy', { p_code: config.code });
  if (!file?.salt || !file.iv || !file.data) throw new Error('The online space sent something that is not a private space.');

  const old = readJson(COPY);
  const had = new Map((old?.images || []).map((image) => [`${image.id} ${image.iv}`, image]));
  const images = [];
  let downloaded = 0;
  for (const { id, iv } of list) {
    let image = had.get(`${id} ${iv}`);
    if (!image) {
      image = await ask(config, 'space_copy_image', { p_code: config.code, p_id: id });
      if (!image?.data) throw new Error('A picture could not be downloaded.');
      downloaded += 1;
    }
    images.push(image);
  }

  if (!old || old.iv !== file.iv || downloaded || images.length !== old.images?.length) {
    write(COPY, JSON.stringify({ ...file, images }));
  }
  // One small file per day with the words only, to go back to an earlier day
  write(inFolder('older', `${localDay()}.json`), JSON.stringify(file));
  const oldest = `${localDay(new Date(Date.now() - KEEP_DAYS * 24 * 3600 * 1000))}.json`;
  fs.readdirSync(inFolder('older'))
    .filter((name) => /^\d{4}-\d{2}-\d{2}\.json$/.test(name) && name < oldest)
    .forEach((name) => fs.unlinkSync(inFolder('older', name)));

  write(CONFIG, JSON.stringify({ ...config, copiedAt: Date.now() }));
  fs.rmSync(WARNING, { force: true });
  await ask(config, 'space_copy_done', { p_code: config.code });
  return { version, pictures: images.length };
}

function powershell(script) {
  const encoded = Buffer.from(`$ProgressPreference='SilentlyContinue'; $ErrorActionPreference='Stop'; ${script}`, 'utf16le').toString('base64');
  return spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded], { encoding: 'utf8' });
}
const quoted = (text) => `'${text.replace(/'/g, "''")}'`;

function schedule() {
  // Windows runs its own copy of this file, so moving the website folder does not stop it
  const script = inFolder('settings', 'keep-copy.mjs');
  const self = fileURLToPath(import.meta.url);
  if (path.resolve(self) !== path.resolve(script)) fs.copyFileSync(self, script);
  // Started through a small script, because node on its own would flash a black window every hour
  const starter = inFolder('settings', 'run-hidden.vbs');
  const command = `"${process.execPath}" "${script}" --hourly`.replace(/"/g, '""');
  const lines = [
    'Set shell = CreateObject("WScript.Shell")',
    `shell.Environment("Process")("SPACE_COPIES") = "${FOLDER}"`,
    `shell.Run "${command}", 0, True`,
  ];
  fs.writeFileSync(starter, `\uFEFF${lines.join('\r\n')}\r\n`, 'utf16le');
  const result = powershell(`
    $action = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument ${quoted(`"${starter}"`)}
    $trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(60) -RepetitionInterval (New-TimeSpan -Hours 1)
    $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
    Register-ScheduledTask -TaskName ${quoted(TASK)} -Action $action -Trigger $trigger -Settings $settings -Force | Out-Null`);
  return result.status === 0;
}

async function main() {
  const hourly = process.argv.includes('--hourly');
  if (process.argv.includes('--remove')) {
    const result = powershell(`Unregister-ScheduledTask -TaskName ${quoted(TASK)} -Confirm:$false`);
    console.log(result.status === 0 ? `The hourly copy is off. Your copies stay in ${FOLDER}` : 'There was no hourly copy to turn off.');
    return;
  }

  let config = readJson(CONFIG);
  if (hourly) {
    if (!config) return;
    try {
      await copy(config);
    } catch (problem) {
      if (Date.now() - (config.copiedAt || 0) > WARN_AFTER) {
        write(WARNING, `Nothing was copied since ${config.copiedAt ? new Date(config.copiedAt).toLocaleString('en-GB') : 'the start'}.\r\n\r\nReason: ${problem.message}\r\n\r\nThe copies you already have are fine. This file disappears when copying works again.\r\n`);
      }
      process.exitCode = 1;
    }
    return;
  }

  fs.mkdirSync(inFolder('older'), { recursive: true });
  fs.mkdirSync(inFolder('settings'), { recursive: true });
  if (config) {
    try {
      const { pictures } = await copy(config);
      console.log(`Copied, with ${pictures} pictures, to ${COPY}`);
      return;
    } catch (problem) {
      console.log(problem.message);
      console.log('Press Enter to leave it as it is, or paste a new code.');
    }
  }
  const input = readline.createInterface({ input: process.stdin, output: process.stdout });
  const line = await input.question('Code from My space: ');
  input.close();
  if (config && !line.trim()) return;
  config = readLine(line);
  if (!config) throw new Error('That is not the code. On the site: My space > Backup and password > Copy the code for your computer.');
  const { pictures } = await copy(config);
  console.log(`Copied, with ${pictures} pictures, to ${COPY}`);
  console.log(schedule()
    ? 'From now on Windows copies it every hour while you are signed in.'
    : 'The copy is there, but Windows did not accept the hourly task. Run this command again now and then.');
}

main().catch((problem) => {
  console.error(problem.message);
  process.exitCode = 1;
});
