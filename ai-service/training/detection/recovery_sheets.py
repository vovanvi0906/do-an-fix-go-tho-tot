"""Contact sheets with stable IDs, original boxes, reasons and decisions."""
import textwrap
from PIL import Image, ImageDraw


def sheet(rows, output, offset=0):
    canvas=Image.new('RGB',(1000,max(1,(len(rows)+3)//4)*235),'white')
    for index,row in enumerate(rows):
        with Image.open(row['path']) as image:
            tile=image.convert('RGB');tile.thumbnail((244,178))
        draw=ImageDraw.Draw(tile)
        for box in row.get('boxes',[]):
            x,y,w,h=box['xywh']
            draw.rectangle([(x-w/2)*tile.width,(y-h/2)*tile.height,(x+w/2)*tile.width,(y+h/2)*tile.height],outline='red',width=2)
        left,top=index%4*250,index//4*235;canvas.paste(tile,(left,top))
        label=f"{offset+index}: {row.get('id',row.get('sha256',''))[:12]} {row.get('sourceId','')}"
        reason=row.get('reason') or ('NEGATIVE: publisher verified absent' if row.get('negative') else 'sink: original publisher boxes')
        footer='\n'.join([label,*textwrap.wrap(reason,34)[:2],row.get('decision','')[:34]])
        ImageDraw.Draw(canvas).text((left,top+180),footer,fill='black')
    canvas.save(output)


def galleries(rows, root):
    root.mkdir(parents=True,exist_ok=True)
    for negative in [False,True]:
        subset=[r for r in rows if r['negative']==negative]
        for start in range(0,len(subset),28):
            sheet(subset[start:start+28],root/f"{'negative' if negative else 'positive'}-{start:03}.jpg",start)
