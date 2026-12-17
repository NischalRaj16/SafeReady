"""Build the Captain Cat hello animation from the approved generated sprite sheet."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent / "dist" / "assets"
sheet = Image.open(root / "captain-cat-hello-sheet.png").convert("RGBA")
if sheet.size != (1230, 1278):
    raise SystemExit(f"Unexpected sheet dimensions: {sheet.size}")

width, height = sheet.width // 2, sheet.height // 2
frames = []
for index in range(4):
    x, y = (index % 2) * width, (index // 2) * height
    frame = sheet.crop((x, y, x + width, y + height))
    frame.thumbnail((300, 312), Image.Resampling.LANCZOS)
    frames.append(frame)

# Reserve palette index zero for transparency; share the same colors across frames.
atlas = Image.new("RGB", (frames[0].width * 4, frames[0].height), "white")
for index, frame in enumerate(frames):
    atlas.paste(frame, (index * frame.width, 0), frame.getchannel("A"))
palette_image = atlas.quantize(colors=255, method=Image.Quantize.MEDIANCUT)
shared_palette = palette_image.getpalette()[:255 * 3]
palette = ([0, 0, 0] + shared_palette + [0] * 768)[:768]

gif_frames = []
for frame in frames:
    rgb = Image.new("RGB", frame.size, "white")
    rgb.paste(frame, mask=frame.getchannel("A"))
    indexed = rgb.quantize(palette=palette_image, dither=Image.Dither.NONE)
    values = bytearray(indexed.tobytes())
    alpha = frame.getchannel("A").tobytes()
    values = bytes(value + 1 if alpha[i] >= 96 else 0 for i, value in enumerate(values))
    output = Image.frombytes("P", frame.size, values)
    output.putpalette(palette)
    output.info["transparency"] = 0
    gif_frames.append(output)

gif_frames[0].save(
    root / "captain-cat-hello.gif",
    save_all=True,
    append_images=gif_frames[1:],
    duration=[650, 400, 180, 450],
    loop=0,
    transparency=0,
    disposal=2,
    optimize=False,
)
print("Built captain-cat-hello.gif with four transparent frames")
