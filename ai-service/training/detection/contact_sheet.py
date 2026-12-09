"""Bounded contact sheet with boxes; never marks samples human-reviewed."""
from PIL import Image, ImageDraw


def contact_sheet(records, output, limit=36):
    chosen = records[:limit]
    sheet = Image.new('RGB', (4*240, max(1, (len(chosen)+3)//4)*210), 'white')
    for index, row in enumerate(chosen):
        with Image.open(row['path']) as raw:
            tile = raw.convert('RGB')
            tile.thumbnail((236, 180))
        draw = ImageDraw.Draw(tile)
        for box in row['boxes']:
            x, y, w, h = box['xywh']
            draw.rectangle(((x-w/2)*tile.width, (y-h/2)*tile.height,
                            (x+w/2)*tile.width, (y+h/2)*tile.height), outline='red', width=2)
        left, top = index % 4 * 240, index // 4 * 210
        sheet.paste(tile, (left, top))
        ImageDraw.Draw(sheet).text((left, top+182), ','.join(b['className'] for b in row['boxes'])[:34], fill='black')
    sheet.save(output)
