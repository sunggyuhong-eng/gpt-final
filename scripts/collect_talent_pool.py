"""Store public GameJob resume search counts; never collect resume details."""
from __future__ import annotations

import argparse
import html as html_entities
import json
import re
import urllib.request
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
SOURCE = 'https://www.gamejob.co.kr/Corp/Person/Find'
HEADERS = {'User-Agent': 'Mozilla/5.0 (compatible; GameJobMonthlyStats/1.0)', 'Referer': SOURCE}
CATEGORIES = ('게임제작', '사운드·영상제작', '플랫폼 제작', '기술지원', '게임운영·QA',
              '사업기획', '마케팅·미디어', '영업·영업관리', '경영지원', '교육·강의')


def collect():
    with urllib.request.urlopen(urllib.request.Request(SOURCE, headers=HEADERS), timeout=30) as response:
        html = response.read().decode('utf-8', errors='replace')
    categories = {}
    for label in re.findall(r'<label\b[^>]*>.*?</label\s*>', html, re.I | re.S):
        if not re.match(r'<label\b[^>]*\bname=["\']mduty["\']', label, re.I):
            continue
        match = re.search(r'([^<>]+?)\s*<span\s+class=["\']count["\']>\s*\(\s*([\d,]+)\s*\)', label, re.I)
        if match:
            name, value = html_entities.unescape(match.group(1).strip()), int(match.group(2).replace(',', ''))
            if name in categories and categories[name] != value:
                raise ValueError(f'Conflicting count for {name}')
            categories[name] = value
    if any(name not in categories for name in CATEGORIES) or any(value < 0 for value in categories.values()):
        raise ValueError('Public job category counts missing; preserving last snapshot')
    categories = {name: categories[name] for name in CATEGORIES}
    now = datetime.now(ZoneInfo('Asia/Seoul'))
    return {'period': now.strftime('%Y-%m'), 'collected_at': now.isoformat(), 'total': sum(categories.values()),
            'categories': categories, 'source': SOURCE, 'count_basis': 'sum_of_major_categories'}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--force', action='store_true', help='Replace the existing month')
    args = parser.parse_args()
    path = ROOT / 'data' / 'talent-history.json'
    history = json.loads(path.read_text(encoding='utf-8')) if path.exists() else {'schema_version': 1, 'snapshots': []}
    sample = collect()  # Fail before changing saved history.
    old = [entry for entry in history['snapshots'] if entry['period'] == sample['period']]
    if old and not args.force:
        print(f"{sample['period']} already recorded; use --force to replace")
        return
    history['snapshots'] = sorted([entry for entry in history['snapshots'] if entry['period'] != sample['period']] + [sample], key=lambda entry: entry['period'])
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(history, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f"Saved {sample['period']}: {sample['total']} public resumes, {len(sample['categories'])} categories")


if __name__ == '__main__':
    main()
