"""Refresh bounded public snapshots from Taiwan NFA and MOFA official files.

Run: python refresh_official_data.py
Review changes and rerun tests before distributing a new ZIP.
"""
import csv
import io
import json
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SHELTERS = 'https://opdadm.moi.gov.tw/api/v1/no-auth/resource/api/dataset/ED6CF735-6C03-4573-A882-72C1BEC799CB/resource/54550E2F-4567-4C8F-BD2E-E54E9D0386B8/download'
MISSIONS = 'https://www.mofa.gov.tw/OpenDataForm.aspx?s=9519DAD70A2D794A'

def download(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'SafeReady-Taiwan data refresh'}), timeout=30) as response:
        return response.read()

def shelter_rows(raw):
    rows = csv.DictReader(io.StringIO(raw.decode('utf-8-sig')))
    expected = {'縣市及鄉鎮市區', '避難收容處所地址', '經度', '緯度', '避難收容處所名稱', '適用災害類別'}
    if not expected.issubset(rows.fieldnames or []):
        raise ValueError('Official shelter schema changed')
    result = []
    for row in rows:
        try:
            lat, lon = float(row['緯度']), float(row['經度'])
        except (ValueError, TypeError):
            continue
        if not (21.5 <= lat <= 26.6 and 117.8 <= lon <= 123.3 and '震災' in row['適用災害類別']):
            continue
        name = row['避難收容處所名稱'].strip()
        if not name:
            continue
        result.append([name, row['縣市及鄉鎮市區'].strip(), row['避難收容處所地址'].strip(), lat, lon])
    if not 3000 <= len(result) <= 6000:
        raise ValueError(f'Unexpected shelter count: {len(result)}')
    return result

def main():
    shelters = shelter_rows(download(SHELTERS))
    missions = json.loads(download(MISSIONS).decode('utf-8-sig'))
    path = ROOT / 'dist/assets/missions.json'
    current = json.loads(path.read_text(encoding='utf-8'))
    by_name = {row['EnName'].strip(): row for row in missions}
    if len(by_name) != len(missions) or {x['en'] for x in current['offices']} != set(by_name):
        raise ValueError('MOFA office roster changed; review mapping manually')
    changes = []
    for office in current['offices']:
        official = by_name[office['en']]
        for field, source in [('phone', 'Tel'), ('addressEn', 'EnAddress'), ('addressZh', 'Address')]:
            value = official[source].strip()
            if office[field].strip() != value:
                changes.append((office['en'], field, office[field], value))
    if changes:
        raise ValueError('MOFA contacts changed; review before publishing: ' + repr(changes[:10]))
    (ROOT / 'dist/assets/shelters.json').write_text(json.dumps(shelters, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    current['checked'] = date.today().isoformat()
    path.write_text(json.dumps(current, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'Updated {len(shelters)} earthquake shelter entries; checked {len(missions)} MOFA offices (no contact changes).')

if __name__ == '__main__':
    main()
