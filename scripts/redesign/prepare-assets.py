"""Usage: python scripts/redesign/prepare-assets.py /path/to/vianoor.zip"""
from pathlib import Path
from zipfile import ZipFile
from tempfile import TemporaryDirectory
from PIL import Image
import json, shutil, sys

if len(sys.argv) != 2:
    raise SystemExit(__doc__)
root = Path('apps/web/public/vianoor-design')
root.mkdir(parents=True, exist_ok=True)
for name in ['icons', 'portraits', 'patterns', 'images']:
    (root / name).mkdir(exist_ok=True)
with TemporaryDirectory(prefix='vianoor-artwork-') as temporary:
    raw = Path(temporary)
    with ZipFile(sys.argv[1]) as archive:
        for entry in archive.infolist():
            if not entry.is_dir() and entry.filename.endswith('.webp'):
                path = Path(entry.filename)
                if path.is_absolute() or '..' in path.parts:
                    raise ValueError('Unsafe archive path')
                target = raw / path
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(archive.read(entry))
    icons = sorted((raw / 'vianoor_100_icons_webp').glob('*.webp'))
    if len(icons) != 100:
        raise ValueError('Expected exactly 100 supplied icons')
    for path in icons:
        shutil.copy2(path, root / 'icons' / path.name)
    images = {
        'hero.webp': 'ChatGPT Image Oct 6, 2026, 06_00_53 PM-1.webp',
        'host.webp': 'ChatGPT Image Oct 6, 2026, 06_01_02 PM-5.webp',
        'expert-black.webp': 'ChatGPT Image Oct 6, 2026, 06_00_55 PM-2.webp',
        'expert-woman.webp': 'ChatGPT Image Oct 6, 2026, 06_00_57 PM-3.webp',
        'expert-white.webp': 'ChatGPT Image Oct 6, 2026, 06_00_59 PM-4.webp',
    }
    for destination, source in images.items():
        shutil.copy2(raw / source, root / 'images' / destination)
    # Crop inside each tile: no baked-in role labels or badge fragments.
    image = Image.open(raw / 'Vianoor Community Expert Directory.webp')
    columns = [(30, 309), (335, 615), (641, 920), (946, 1224)]
    rows = [(20, 217), (281, 479), (537, 736), (795, 991)]
    for row, (top, bottom) in enumerate(rows):
        for col, (left, right) in enumerate(columns):
            tile = image.crop((left + 18, top, right - 63, bottom))
            tile.resize((320, 320), Image.Resampling.LANCZOS).save(
                root / 'portraits' / f'person-{row * 4 + col + 1:02}.webp', quality=88)
    image = Image.open(raw / '7c6dc953-ecd6-4eb9-b8d7-963e3d9fd1aa.webp')
    columns = [(25, 286), (308, 557), (581, 868), (891, 1141), (1165, 1423)]
    rows = [(26, 252), (281, 511), (537, 759), (786, 1047)]
    for row, (top, bottom) in enumerate(rows):
        for col, (left, right) in enumerate(columns):
            tile = image.crop((left + 3, top + 3, right - 3, bottom - 3))
            tile.save(root / 'patterns' / f'pattern-{row * 5 + col + 1:02}.webp', quality=90)
manifest = {
    'icons': 100, 'portraits': 16, 'patterns': 20, 'images': list(images),
    'source': 'user-supplied vianoor.zip',
    'portrait_usage': 'preset illustrations; never substitute for an uploaded identity photograph',
}
(root / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
shutil.copytree(root, Path('apps/admin/public/vianoor-design'), dirs_exist_ok=True)
print(manifest)
