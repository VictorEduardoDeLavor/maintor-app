"""PNG do Blender → webp de 480 e 900 px em public/midia/personagem/. Uso: python otimizar.py <pasta dos png> <public/midia/personagem>"""
import sys, glob, os; from PIL import Image
for f in glob.glob(os.path.join(sys.argv[1], '*.png')):
    n = os.path.splitext(os.path.basename(f))[0]
    if n == 'f': continue
    i = Image.open(f).convert('RGBA')
    if n == 'empresa':  # a câmera desta cena fica mais longe: desce o desenho para os pés pisarem na mesma linha das outras
        d = round(i.height * .088); j = Image.new('RGBA', i.size); j.paste(i, (0, d)); i = j
    for l in (480, 900): i.resize((l, l), Image.LANCZOS).save(f'{sys.argv[2]}/{n}-{l}.webp', quality=84, method=6)
