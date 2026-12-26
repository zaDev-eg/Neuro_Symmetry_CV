"""Download a stratified subset of the Kaggle YFP facial-palsy dataset.

Dataset: dohaeid/yfp-dataset-updated (6,000 BMP full-face crops, ~12.5 GB)
  Eye/Eye/        : Mild eye | Moderate eye | Moderate severe eye | Severe eye
  Eyebrow/Eyebrow : Mild eyebrow | Moderate eyebrow

Downloading the whole archive takes hours on a normal connection, so this helper
pulls a subject-stratified subset through Kaggle's per-file endpoint (each file
is returned as a small zip containing one BMP) and organizes it into:

  data/yfp/<Region>/<Grade>/<subject>__<stem>.bmp
  data/yfp/labels.csv   (name,patient,region,grade,label)

Usage:
  python download_yfp.py --per-class 30 --workers 8
  python download_yfp.py --full      # use kagglehub to download all 12.5 GB
"""
import argparse
import csv
import io
import re
import time
import zipfile
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent
DATASET = 'dohaeid/yfp-dataset-updated'
API = f'https://www.kaggle.com/api/v1/datasets'
LIST_URL = f'{API}/list/{DATASET}'
FILE_URL = f'{API}/download/{DATASET}'

# Folder -> (region, grade, severity label used by the web app)
CATEGORIES = {
    'Eye/Eye/Mild eye': ('Eye', 'Mild eye', 'Mild'),
    'Eye/Eye/Moderate eye': ('Eye', 'Moderate eye', 'Mild'),
    'Eye/Eye/Moderate severe eye': ('Eye', 'Moderate severe eye', 'Severe'),
    'Eye/Eye/Severe eye': ('Eye', 'Severe eye', 'Severe'),
    'Eyebrow/Eyebrow/Mild eyebrow': ('Eyebrow', 'Mild eyebrow', 'Mild'),
    'Eyebrow/Eyebrow/Moderate eyebrow': ('Eyebrow', 'Moderate eyebrow', 'Mild'),
}


CATALOG_CACHE = ROOT / 'data/yfp_catalog.txt'


def list_files(use_cache=True):
    if use_cache and CATALOG_CACHE.exists():
        cached = [l for l in CATALOG_CACHE.read_text(encoding='utf-8').splitlines() if l.strip()]
        if len(cached) > 7000:
            return cached
    files, token = [], None
    while True:
        params = {'pageSize': 1000}
        if token:
            params['pageToken'] = token
        payload = None
        for attempt in range(6):
            try:
                r = requests.get(LIST_URL, params=params, timeout=60)
                r.raise_for_status()
                payload = r.json()
                break
            except Exception:
                time.sleep(1.5 * (attempt + 1))
        if payload is None:
            raise RuntimeError('Kaggle list API unavailable after retries')
        files.extend(payload.get('datasetFiles', []))
        token = payload.get('nextPageTokenNullable')
        if not token:
            break
    names = [f['name'] for f in files if f['name'].startswith(tuple(CATEGORIES))]
    CATALOG_CACHE.parent.mkdir(parents=True, exist_ok=True)
    CATALOG_CACHE.write_text('\n'.join(names), encoding='utf-8')
    return names


def subject_of(path):
    stem = Path(path).stem
    m = re.match(r'(\d+)', stem)
    return m.group(1) if m else stem.split('_')[0]


def pick_subset(names, per_class):
    """Round-robin over distinct subjects first, then fill up each category."""
    by_cat = {}
    for name in names:
        cat = '/'.join(name.split('/')[:3])
        by_cat.setdefault(cat, []).append(name)
    chosen = []
    for cat, items in by_cat.items():
        by_subj = {}
        for it in items:
            by_subj.setdefault(subject_of(it), []).append(it)
        # round-robin across subjects for maximum patient diversity
        buckets = [sorted(v) for v in by_subj.values()]
        picked = []
        for i in range(per_class):
            added = False
            for b in buckets:
                if i < len(b):
                    picked.append(b[i])
                    added = True
                    if len(picked) >= per_class:
                        break
            if not added or len(picked) >= per_class:
                break
        chosen.extend(picked)
    return chosen


def fetch_one(remote, dest_root):
    cat = '/'.join(remote.split('/')[:3])
    region, grade, label = CATEGORIES[cat]
    stem = Path(remote).stem
    name = f'{subject_of(remote)}__{stem}'
    dest = dest_root / region / grade / f'{name}.bmp'
    if dest.exists() and dest.stat().st_size > 1000:
        return (name, subject_of(remote), region, grade, label, False)
    r = requests.get(FILE_URL, params={'fileName': remote}, timeout=120)
    r.raise_for_status()
    if r.content.startswith(b'BM') or 'image/' in (r.headers.get('content-type') or ''):
        data = r.content
    else:
        with zipfile.ZipFile(io.BytesIO(r.content)) as z:
            inner = [n for n in z.namelist() if n.lower().endswith(('.bmp', '.jpg', '.png'))]
            if not inner:
                raise ValueError(f'No image inside {remote}: {z.namelist()}')
            data = z.read(inner[0])
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(data)
    return (name, subject_of(remote), region, grade, label, True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--per-class', type=int, default=30, help='Images per category (default 30)')
    ap.add_argument('--workers', type=int, default=8)
    ap.add_argument('--full', action='store_true', help='Download whole 12.5GB dataset via kagglehub')
    ap.add_argument('--list-only', action='store_true')
    args = ap.parse_args()

    dest_root = ROOT / 'data/yfp'
    if args.list_only:
        for f in list_files():
            print(f)
        return
    if args.full:
        import kagglehub
        path = kagglehub.dataset_download(DATASET)
        print('Full dataset at:', path)
        return

    names = list_files()
    print(f'Catalogued {len(names)} YFP files across {len(CATEGORIES)} categories')
    chosen = pick_subset(names, args.per_class)
    print(f'Downloading {len(chosen)} files (~{args.per_class} per category) with {args.workers} workers...')
    rows, done = [], 0
    with ThreadPoolExecutor(max_workers=args.workers) as ex:
        futs = {ex.submit(fetch_one, n, dest_root): n for n in chosen}
        for fut in as_completed(futs):
            n = futs[fut]
            try:
                rows.append(fut.result()[:5])
            except Exception as e:
                print('  skip', n, str(e)[:120])
            done += 1
            if done % 25 == 0 or done == len(chosen):
                print(f'  {done}/{len(chosen)} ({len(rows)} ok)', flush=True)
    rows.sort()
    labels = dest_root / 'labels.csv'
    with open(labels, 'w', encoding='utf-8', newline='') as fh:
        w = csv.writer(fh)
        w.writerow(['name', 'patient', 'region', 'grade', 'label'])
        w.writerows(rows)
    print(f'Saved {len(rows)} rows to {labels}')


if __name__ == '__main__':
    main()
