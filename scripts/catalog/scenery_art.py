"""Rebuild the responsive backgrounds from the supplied game screenshots with Real-ESRGAN x4plus."""
import argparse
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from PIL import Image, ImageChops, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
BACKGROUNDS = ROOT / 'assets' / 'backgrounds'
LANCZOS = Image.Resampling.LANCZOS
# Horizontal focal point, contrast and brightness of each theme.
SCENES = [('bg-snow-bridge.png', .58, 1.12, 1.0), ('bg-eternal-city.jpg', .61, 1.04, 1.055)]


def web_images(original, master, stem, focal_x, contrast, brightness, output):
    if master.size != (original.width * 4, original.height * 4):
        raise ValueError(f'{stem}: expected a four-times super-resolution master, got {master.size}')
    # Restore low-frequency source color, including the faint stars and the snow haze.
    delta = ImageChops.subtract(original, master.resize(original.size, LANCZOS), offset=128)
    delta = delta.filter(ImageFilter.GaussianBlur(.65)).resize(master.size, Image.Resampling.BICUBIC)
    corrected = ImageChops.add(master, delta, offset=-128)
    tone = [max(0, min(255, round(((v - 127.5) * contrast + 127.5) * brightness))) for v in range(256)]
    wide = corrected.point(tone * 3)
    # This crop plus CSS object-position preserves the original framing at any portrait ratio.
    left = round((wide.width - wide.height) * focal_x)
    square = wide.crop((left, 0, left + wide.height, wide.height))
    for base, image, widths in [
        (stem, wide, [1920, 2560, 3840, 5120, wide.width]),
        (stem + '-square', square, [1280, 2560, 3840]),
    ]:
        for width in widths:
            size = (width, round(image.height * width / image.width))
            frame = image if size == image.size else image.resize(size, LANCZOS)
            frame.save(output / f'{base}-{width}.webp', quality=94, method=5)


def build(upscaler):
    cache = ROOT / '.catalog-cache'
    cache.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=cache) as temp:
        work = Path(temp)
        output = work / 'web'
        output.mkdir()
        for filename, focal_x, contrast, brightness in SCENES:
            source = BACKGROUNDS / filename
            with Image.open(source) as image:
                original = image.convert('RGB')
            # The neural input and the color reference must use the exact same decoded pixels.
            original.save(work / 'input.png')
            master_path = work / 'master.png'
            subprocess.run([str(upscaler), '-m', str(upscaler.parent / 'models'), '-n', 'realesrgan-x4plus',
                            '-s', '4', '-t', '384', '-j', '1:1:1', '-i', str(work / 'input.png'),
                            '-o', str(master_path)], check=True)
            with Image.open(master_path) as master:
                web_images(original, master.convert('RGB'), source.stem, focal_x, contrast, brightness, output)
            master_path.unlink()
        for file in output.iterdir():
            file.replace(BACKGROUNDS / file.name)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('upscaler', type=Path, help='Real-ESRGAN-ncnn-vulkan executable with its models/ directory')
    build(parser.parse_args().upscaler.resolve(strict=True))
