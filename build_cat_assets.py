"""Rebuild Captain Cat expression assets from the generated 2 by 3 sheet."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent / "dist" / "assets"
SOURCE = ROOT / "captain-cat-emotion-sheet.png"
NAMES = ("calm", "happy", "sadness", "anxiety", "panic", "anger")

sheet = Image.open(SOURCE).convert("RGBA")
if sheet.size != (1024, 1536):
    raise SystemExit(f"Unexpected sprite sheet size: {sheet.size}")

frames = []
for index, name in enumerate(NAMES):
    left, top = (index % 2) * 512, (index // 2) * 512
    frame = sheet.crop((left, top, left + 512, top + 512))
    frame.save(ROOT / f"captain-cat-{name}.png", optimize=True)
    # A white background makes the GIF readable in viewers without alpha support.
    white = Image.new("RGB", frame.size, "#f7fbf9")
    white.paste(frame, mask=frame.getchannel("A"))
    frames.append(white.quantize(colors=128))

frames[0].save(ROOT / "captain-cat-emotions.gif", save_all=True,
               append_images=frames[1:], duration=[850] * len(frames),
               loop=0, optimize=True, disposal=2)
print("Built Captain Cat calm, happy, sadness, anxiety, panic, anger and GIF")
