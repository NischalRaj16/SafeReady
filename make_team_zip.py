"""Create a shareable ZIP with the complete project and model, excluding local settings."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
import hashlib
import re
from datetime import datetime
from zoneinfo import ZoneInfo

root = Path(__file__).resolve().parent
match = re.search(r"const VERSION='safeready-tw-(v\d+)'", (root / 'dist/sw.js').read_text(encoding='utf-8'))
if not match:
    raise RuntimeError('Cannot determine app version from dist/sw.js')
version = match.group(1)
target = root.parent / f'SafeReady-Taiwan-{version}-Complete-{datetime.now(ZoneInfo("Asia/Taipei")).date().isoformat()}.zip'
files = [
    'SafeReady.exe', 'app.ico', 'launcher.cs', 'Start-SafeReady-With-AI.ps1', 'server.mjs', 'feed.mjs',
    'assist.mjs', 'auth.mjs', 'emotion.mjs', 'emotion_worker.py', 'speech.mjs', '.env.example', '.gitignore', 'render.yaml',
    'emotion-requirements.txt', 'evaluate_emotion.py', 'map-tiles.mjs',
    'package.json', 'README.md', 'SOURCES.md', 'TEAM_HANDOFF.md', 'FIGMA_DESIGN.md', 'DESIGN_SYSTEM_V28.md', 'weather.mjs',
    'chat-guard.mjs', 'chat-mcp-client.mjs', 'chat-mcp-server.mjs',
    'chat-memory.mjs', 'chat-proxy.mjs', 'GROQ_MEM0_MCP.md',
    'make_team_zip.py', 'refresh_official_data.py', 'build_cat_assets.py', 'build_hello_gif.py',
]
dirs = ['dist', 'models', '.python-packages', 'integration', 'mobile-expo', 'demo-recording', 'tests']
for dirname in dirs:
    files.extend(str(p.relative_to(root)) for p in (root / dirname).rglob('*') if p.is_file())
files.extend(str(p.relative_to(root)) for p in (root / 'tools').iterdir() if p.is_file() and p.suffix in {'.mjs', '.png'})

files = sorted(set(f for f in files if '__pycache__' not in Path(f).parts and not f.endswith(('.pyc', '.pyo'))))
for name in files:
    if not (root / name).is_file():
        raise FileNotFoundError(name)

with ZipFile(target, 'w', allowZip64=True) as archive:
    for name in files:
        source = root / name
        method = ZIP_STORED if source.suffix == '.safetensors' else ZIP_DEFLATED
        archive.write(source, arcname='safeready/' + name.replace('\\', '/'), compress_type=method, compresslevel=3)
    demo = root.parent / 'SafeReady-Taiwan-Demo-2026-12-09.mp4'
    if demo.is_file():
        archive.write(demo, arcname='SafeReady-Taiwan-Demo.mp4', compress_type=ZIP_STORED)

with ZipFile(target) as archive:
    bad = archive.testzip()
    if bad:
        raise RuntimeError('ZIP integrity check failed: ' + bad)
    names = set(archive.namelist())
    assert 'safeready/models/emotion_roberta_base_v2/model.safetensors' in names
    assert 'safeready/SafeReady.exe' in names
    assert 'safeready/chat-proxy.mjs' in names
    assert 'safeready/chat-mcp-server.mjs' in names
    assert 'safeready/mobile-expo/App.tsx' in names
    assert 'safeready/dist/ai-stream.mjs' in names
    assert not any('account-config' in name or name.endswith(('.tgz', '.osm.pbf')) or '/.map-build-deps/' in name for name in names)

sha = hashlib.sha256()
with target.open('rb') as source:
    for block in iter(lambda: source.read(1024 * 1024), b''):
        sha.update(block)
print(f'{target}\n{target.stat().st_size:,} bytes\n{len(files)} files\nSHA256 {sha.hexdigest()}')
