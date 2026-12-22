"""PNG do Blender → webp de 480 e 900 px em public/midia/personagem/. Uso: python otimizar.py <pasta dos png> <public/midia/personagem>"""
import sys, glob, os; from PIL import Image
for f in glob.glob(os.path.join(sys.argv[1], '*.png')):
    n = os.path.splitext(os.path.basename(f))[0]
    if n == 'f': continue
    i = Image.open(f).convert('RGBA')
    for l in (480, 900): i.resize((l, l), Image.LANCZOS).save(f'{sys.argv[2]}/{n}-{l}.webp', quality=84, method=6)
