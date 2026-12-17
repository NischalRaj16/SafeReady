# Run locally after creating fresh Groq and optional Mem0 keys. Secrets stay in
# this process and the SafeReady server process; this script writes no key file.
$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $MyInvocation.MyCommand.Path
$launcher = Join-Path $project 'SafeReady.exe'
if (-not (Test-Path -LiteralPath $launcher)) { throw 'SafeReady.exe is missing from this folder.' }

function Reveal-ForProcess([Security.SecureString]$secret) {
  $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
}

Write-Host 'SafeReady AI setup. Use a newly generated Groq key; do not reuse a key pasted into chat.'
$groq = Read-Host 'New Groq API key' -AsSecureString
$mem0 = Read-Host 'Mem0 API key (optional; press Enter to skip)' -AsSecureString
$env:SAFEREADY_GROQ_API_KEY = Reveal-ForProcess $groq
if (-not $env:SAFEREADY_GROQ_API_KEY) { throw 'A Groq key is required to start AI mode.' }
$mem0Value = Reveal-ForProcess $mem0
if ($mem0Value) { $env:SAFEREADY_MEM0_API_KEY = $mem0Value }
$env:SAFEREADY_FORCE_NEW_INSTANCE = '1'
try {
  Start-Process -FilePath $launcher -WorkingDirectory $project -WindowStyle Hidden
  Write-Host 'Opening SafeReady. Sign in with a verified email in Account before using Groq.'
} finally {
  Remove-Item Env:SAFEREADY_GROQ_API_KEY -ErrorAction SilentlyContinue
  Remove-Item Env:SAFEREADY_MEM0_API_KEY -ErrorAction SilentlyContinue
  Remove-Item Env:SAFEREADY_FORCE_NEW_INSTANCE -ErrorAction SilentlyContinue
  $mem0Value = $null
}
