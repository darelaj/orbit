"""Resize the pinned character icons to local 128px WebP files. Needs Pillow."""
import io, json, re, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
art = json.loads((root / 'src/data/character-art.json').read_text('utf8'))
target = root / 'public/assets/hsr/character'
target.mkdir(parents=True, exist_ok=True)

def fetch(character):
    assert re.fullmatch(r'\d+', character)
    url = f"https://raw.githubusercontent.com/Mar-7th/StarRailRes/{art['pin']}/icon/character/{character}.png"
    with urllib.request.urlopen(url, timeout=30) as response:
        image = Image.open(io.BytesIO(response.read())).convert('RGBA')
    image.resize((128, 128), Image.LANCZOS).save(target / f'{character}.webp', quality=85, method=6)

with ThreadPoolExecutor(8) as pool:
    list(pool.map(fetch, art['characters']))
print(f"Saved {len(art['characters'])} character icons")
