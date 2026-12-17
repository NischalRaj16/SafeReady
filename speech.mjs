import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { unlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
const GROQ_TRANSCRIBE_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';
const AUDIO_TYPES = {
  'audio/wav': 'wav', 'audio/wave': 'wav', 'audio/x-wav': 'wav',
  'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'mp4',
  'audio/m4a': 'm4a', 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3'
};
const psScript = [
  'param([string]$WavPath,[string]$Lang)',
  'Add-Type -AssemblyName System.Speech',
  '$installed=[System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers()',
  '$culture=if($Lang -eq "zh"){"zh-TW"}else{"en-US"}',
  '$match=$installed|Where-Object{$_.Culture.Name -eq $culture}|Select-Object -First 1',
  'if(-not $match){$match=$installed|Where-Object{$_.Culture.TwoLetterISOLanguageName -eq "en"}|Select-Object -First 1}',
  'if(-not $match){$match=$installed|Select-Object -First 1}',
  'if(-not $match){Write-Error "No recognizer";exit 2}',
  '$engine=New-Object System.Speech.Recognition.SpeechRecognitionEngine($match.Culture)',
  'try{',
  '  $engine.LoadGrammar((New-Object System.Speech.Recognition.DictationGrammar))',
  '  $engine.SetInputToWaveFile($WavPath)',
  '  $parts=New-Object System.Collections.Generic.List[string]',
  '  while($true){',
  '    $res=$engine.Recognize()',
  '    if($null -eq $res){break}',
  '    if($res.Text){$parts.Add($res.Text)}',
  '  }',
  '  [Console]::OutputEncoding=[System.Text.Encoding]::UTF8',
  '  Write-Output ($parts -join " ")',
  '}finally{$engine.Dispose()}'
].join('\n');

function transcribeWav(wavPath, lang) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', psScript, '-WavPath', wavPath, '-Lang', lang],
      { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }
    );
    let stdout = '', stderr = '';
    const timer = setTimeout(() => { child.kill(); reject(Error('Transcription timed out')); }, 20000);
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', chunk => { stdout += chunk; });
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.on('error', err => { clearTimeout(timer); reject(err); });
    child.on('close', code => {
      clearTimeout(timer);
      if (code !== 0) reject(Error(stderr.trim() || 'Transcription failed'));
      else resolve(stdout.trim());
    });
  });
}

async function transcribeGroq(audio, mimeType, lang) {
  const key = process.env.GROQ_API_KEY || process.env.SAFEREADY_GROQ_API_KEY;
  if (!key) return null;
  const model = process.env.GROQ_WHISPER_MODEL || 'whisper-large-v3-turbo';
  const ext = AUDIO_TYPES[mimeType] || 'webm';
  const form = new FormData();
  form.append('file', new Blob([audio], { type: mimeType || 'audio/webm' }), `audio.${ext}`);
  form.append('model', model);
  form.append('language', lang === 'zh' ? 'zh' : 'en');
  form.append('response_format', 'json');
  const response = await fetch(GROQ_TRANSCRIBE_URL, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key },
    body: form,
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw Error(`Groq Whisper HTTP ${response.status}`);
  const data = await response.json();
  return { text: String(data?.text || '').trim(), model, provider: 'groq-whisper' };
}

export async function handleSpeech(req, res) {
  if (new URL(req.url, 'http://localhost').pathname !== '/api/transcribe') return false;
  const reply = (code, data) => {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
    return true;
  };
  if (req.method !== 'POST') {
    res.writeHead(405, { Allow: 'POST', 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }).end(JSON.stringify({ error: 'Method not allowed' }));
    return true;
  }
  const fullHost = req.headers.host || '';
  const host = fullHost.split(':')[0];
  let publicHost = '';
  try { const u = new URL(process.env.SAFEREADY_PUBLIC_ORIGIN || ''); if (u.protocol === 'https:') publicHost = u.host; } catch {}
  const origin = req.headers.origin;
  if ((!['127.0.0.1', 'localhost'].includes(host) && !(publicHost && fullHost === publicHost)) || (origin && origin !== `http://${fullHost}` && origin !== `https://${fullHost}`)) {
    return reply(403, { error: 'Forbidden' });
  }
  const chunks = [];
  let total = 0;
  try {
    for await (const chunk of req) {
      total += chunk.length;
      if (total > MAX_AUDIO_BYTES) return reply(413, { error: 'Audio too large' });
      chunks.push(chunk);
    }
    const audio = Buffer.concat(chunks);
    const contentType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    const isWav = audio.length >= 44 && audio.toString('ascii', 0, 4) === 'RIFF';
    const mimeType = AUDIO_TYPES[contentType] ? contentType : isWav ? 'audio/wav' : '';
    if (!audio.length || (!isWav && !mimeType)) {
      return reply(400, { error: 'Invalid audio' });
    }
    const langHeader = String(req.headers['x-speech-lang'] || 'en').toLowerCase();
    const lang = langHeader.startsWith('zh') ? 'zh' : 'en';
    const forceLocal = String(req.headers['x-speech-provider'] || '').toLowerCase() === 'local';
    if (!forceLocal && (process.env.GROQ_API_KEY || process.env.SAFEREADY_GROQ_API_KEY)) {
      try {
        const groqResult = await transcribeGroq(audio, mimeType || 'audio/wav', lang);
        if (groqResult) return reply(200, groqResult);
      } catch (err) {
        if (!isWav) throw err;
      }
    }
    if (!isWav) return reply(400, { error: 'Invalid WAV audio' });
    const tmpFile = path.join(os.tmpdir(), `safeready-${randomUUID()}.wav`);
    try {
      await writeFile(tmpFile, audio);
      const text = await transcribeWav(tmpFile, lang);
      return reply(200, { text, provider: 'windows-speech' });
    } finally {
      await unlink(tmpFile).catch(() => {});
    }
  } catch {
    return reply(503, { error: 'Speech recognition unavailable' });
  }
}
