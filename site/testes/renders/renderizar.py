"""O personagem do tour renderizado no Blender (Cycles), com o objeto de cada dor (22/12/2026). Custo zero: bpy é gratuito.
Uso: python renderizar.py <pasta dos glb> <pasta de saída> <pose,pose|tudo> [lado em px] [amostras]
Os GLB saem de exportar.mjs. three (x, y, z) → Blender (x, -z, y); a câmera olha de frente (y negativo)."""
import bpy, sys, os, json, math
from mathutils import Vector, Quaternion, Matrix
ENT, SAI, QUAIS = sys.argv[1:4]; LADO = int(sys.argv[4]) if len(sys.argv) > 4 else 480; AM = int(sys.argv[5]) if len(sys.argv) > 5 else 32
os.makedirs(SAI, exist_ok=True)

def cor(h):  # sRGB hex → linear
    v = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v] + [1]
def material(nome, h, rug=.5, metal=0, verniz=0, emite=0):
    m = bpy.data.materials.new(nome); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = cor(h); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = verniz
    if emite: b.inputs['Emission Color'].default_value = cor(h); b.inputs['Emission Strength'].default_value = emite
    return m
P = lambda x, y, z: Vector((x, -z, y))  # do espaço do three para o do Blender

def caixa(nome, w, h, d, mat, pai, em=(0, 0, 0), raio=.01):
    """placa de cantos arredondados: w x h de frente, d de espessura; `em` no espaço local (x, y para cima, z para a câmera)"""
    c = bpy.data.curves.new(nome, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; s = c.splines.new('POLY'); r = min(raio, w / 2, h / 2); pts = []
    for cx, cy, a0 in ((w/2-r, h/2-r, 0), (-w/2+r, h/2-r, 90), (-w/2+r, -h/2+r, 180), (w/2-r, -h/2+r, 270)):
        pts += [(cx + r*math.cos(math.radians(a0+k*11.25)), cy + r*math.sin(math.radians(a0+k*11.25)), 0, 1) for k in range(9)]
    s.points.add(len(pts) - 1); s.points.foreach_set('co', [v for p in pts for v in p]); s.use_cyclic_u = True
    bis = min(d * .3, .004); c.extrude = d / 2 - bis; c.bevel_depth = bis; c.bevel_resolution = 3
    o = bpy.data.objects.new(nome, c); bpy.context.collection.objects.link(o); c.materials.append(mat)
    o.rotation_euler = (math.pi / 2, 0, 0); o.location = P(*em); o.parent = pai; return o
def eixo(em, giro=(0, 0, 0)):
    o = bpy.data.objects.new('eixo', None); bpy.context.collection.objects.link(o); o.location = P(*em); o.rotation_euler = [math.radians(g) for g in giro]; return o
def bola(em, r, mat, pai):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=r, location=P(*em)); o = bpy.context.object; o.data.materials.append(mat); bpy.ops.object.shade_smooth(); o.parent = pai; return o
def tubo(pts, r, mat, pai):
    c = bpy.data.curves.new('fio', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 5; s = c.splines.new('NURBS'); s.points.add(len(pts) - 1)
    for k, p in enumerate(pts): s.points[k].co = (*P(*p), 1)
    s.use_endpoint_u = True; s.order_u = 3; o = bpy.data.objects.new('fio', c); bpy.context.collection.objects.link(o); c.materials.append(mat); o.parent = pai; return o
def cone(em, r1, r2, alt, mat, pai, giro=(0, 0, 0), aberto=False):
    bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=r1, radius2=r2, depth=alt, location=P(*em), rotation=[math.radians(g) for g in giro], end_fill_type='NOTHING' if aberto else 'NGON')
    o = bpy.context.object; o.data.materials.append(mat); bpy.ops.object.shade_smooth(); o.parent = pai
    if aberto: s = o.modifiers.new('casca', 'SOLIDIFY'); s.thickness = .008
    return o

def objetos(pose, m):
    papel, petroleo, mostarda, ouro, escuro = (material('papel', 'FAF7F2', .7), material('petroleo', '1F4747', .45, verniz=.2), material('mostarda', 'D4A574', .5), material('ouro', 'C99A5B', .3, 1), material('escuro', '0D2626', .3, verniz=.5))
    linha = material('linha', 'A9BCB8', .8)
    e, d = m  # e: mão que aparece à direita da imagem; d: à esquerda
    if pose == 'operacao':
        g = eixo((e[0] + .015, e[1] - .035, e[2] + .06), (-18, -6, 12))
        caixa('prancheta', .2, .27, .014, mostarda, g, raio=.018); caixa('folha', .17, .225, .004, papel, g, (0, -.008, .01), .005); caixa('clipe', .07, .026, .016, ouro, g, (0, .122, .012), .008)
        for k in range(4):
            caixa('q', .018, .018, .003, petroleo if k < 3 else linha, g, (-.062, .062 - k * .045, .0135), .004); caixa('l', .085 - .012 * (k % 2), .01, .002, linha, g, (.006, .062 - k * .045, .0135), .004)
    if pose == 'vender':
        g = eixo((d[0] - .005, d[1] - .155, d[2] + .01), (0, 0, 14))
        caixa('sacola', .19, .2, .085, petroleo, g, raio=.012); bola((0, 0, .043), .026, mostarda, g).scale = (1, .12, 1)
        for z in (-.02, .02): tubo([(-.05, .095, z), (-.05, .15, z), (-.02, .175, z), (.02, .175, z), (.05, .15, z), (.05, .095, z)], .005, ouro, g)
    if pose == 'empresa':
        g = eixo((.62, .52, -.06), (0, 0, -14))
        caixa('tela', .5, .62, .03, petroleo, g, raio=.03); caixa('pagina', .455, .53, .008, papel, g, (0, -.022, .016), .014)
        for k in range(3): bola((-.2 + k * .028, .277, .016), .008, mostarda, g)
        caixa('foto', .4, .19, .006, mostarda, g, (0, .115, .023), .012)
        bola((.11, .13, .03), .035, papel, g).scale = (1, .2, 1)
        for k, w in enumerate((.3, .22)): caixa('l', w, .022, .004, petroleo, g, (-.2 + w / 2, -.025 - k * .042, .022), .01)
        for k in range(3): caixa('c', .12, .08, .005, linha, g, (-.14 + k * .14, -.135, .022), .01)
        caixa('botao', .15, .042, .008, petroleo, g, (-.125, -.235, .023), .02)
        cone((0, -.415, -.01), .012, .012, .22, ouro, g); cone((0, -.515, -.01), .1, .085, .014, petroleo, g)
    if pose == 'atendimento':
        g = eixo((e[0] + .035, e[1] + .045, e[2] + .04), (-14, 0, 20))
        caixa('celular', .085, .165, .012, escuro, g, raio=.014)
        for (x, y, z, w, h, mat, lado) in ((.36, .92, .02, .27, .1, petroleo, -1), (.43, .76, .05, .2, .09, mostarda, -1), (.35, .61, .03, .25, .09, petroleo, -1)):
            b = eixo((x, y, z), (0, 0, -10)); caixa('balao', w, h, .03, mat, b, raio=.04); cone((lado * w * .36, -h * .52, 0), .001, .02, .035, mat, b)
            for k in range(3): bola((-.035 + k * .035, 0, .017), .01, papel, b).scale = (1, .4, 1)
    if pose == 'marca':
        x, y, z = [(e[k] + d[k]) / 2 for k in range(3)]; g = eixo((x, y - .035, z + .05), (-14, 0, 0)); g.scale = (.92, .92, .92)
        caixa('app', .24, .24, .05, petroleo, g, raio=.055)
        for (px, py, r, mat) in ((-.03, 0, .034, mostarda), (.045, .032, .019, papel), (.052, -.042, .015, ouro)): bola((px, py, .026), r, mat, g).scale = (1, .3, 1)
    if pose == 'marketing':
        g = eixo((d[0] - .03, d[1] + .07, d[2] + .03), (0, 0, -38))
        cone((0, 0, .1), .03, .085, .2, mostarda, g, (90, 0, 0), True); cone((0, 0, -.02), .034, .034, .05, petroleo, g, (90, 0, 0)); tubo([(0, -.02, .0), (0, -.07, .01), (0, -.09, .02)], .012, petroleo, g)
        bpy.ops.mesh.primitive_torus_add(major_radius=.086, minor_radius=.007, location=P(0, 0, .2), rotation=(math.pi / 2, 0, 0)); t = bpy.context.object; t.data.materials.append(petroleo); t.parent = g

def chao(s, cam, pose):
    """a sombra no chão é pintada depois: uma elipse macia sob os pés, que termina antes da borda da imagem"""
    from PIL import Image, ImageDraw, ImageFilter
    from bpy_extras.object_utils import world_to_camera_view as wv
    arq = s.render.filepath; img = Image.open(arq).convert('RGBA'); L = img.width; sombra = Image.new('L', img.size, 0); bpy.context.view_layer.update()
    for (x, larg, forca) in [(0, .27, 150)] + ([(.62, .15, 110)] if pose == 'empresa' else []):
        a, b = wv(s, cam, P(x - larg, 0, .02)), wv(s, cam, P(x + larg, 0, .02)); meio = Image.new('L', img.size, 0); y = (1 - (a.y + b.y) / 2) * L; h = (b.x - a.x) * L * .1
        ImageDraw.Draw(meio).ellipse((a.x * L, y - h, b.x * L, y + h), fill=forca); meio = meio.filter(ImageFilter.GaussianBlur(L * .016)); sombra.paste(meio, (0, 0), meio)
    fundo = Image.new('RGBA', img.size, (13, 38, 38, 255)); fundo.putalpha(sombra); Image.alpha_composite(fundo, img).save(arq)

def cena(pose):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = AM; s.cycles.use_denoising = True; s.cycles.max_bounces = 6
    s.render.resolution_x = s.render.resolution_y = LADO; s.render.film_transparent = True; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .35
    bpy.ops.import_scene.gltf(filepath=os.path.join(ENT, pose + '.glb'))
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        b = m.node_tree.nodes.get('Principled BSDF'); n = m.name.split('.')[0]
        if not b: continue
        if n in ('pele', 'peleVC', 'sombra', 'labioS', 'labioI'):  # a luz entra um pouco na pele
            b.inputs['Subsurface Weight'].default_value = .22; b.inputs['Subsurface Radius'].default_value = (.03, .012, .007); b.inputs['Subsurface Scale'].default_value = .5; b.inputs['Roughness'].default_value = .5
        if n == 'roupa':
            b.inputs['Sheen Weight'].default_value = .5; b.inputs['Sheen Roughness'].default_value = .4; b.inputs['Roughness'].default_value = .85
        if n in ('olho', 'iris', 'pupila', 'branco'): b.inputs['Roughness'].default_value = .06; b.inputs['Coat Weight'].default_value = 1
    dados = json.load(open(os.path.join(ENT, pose + '.json'))); objetos(pose, dados['maos'])
    w = bpy.data.worlds.new('mundo'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = cor('E6DDD0'); w.node_tree.nodes['Background'].inputs[1].default_value = .45
    def luz(em, alvo, tam, forca, h):
        l = bpy.data.lights.new('l', 'AREA'); l.size = tam; l.energy = forca; l.color = cor(h)[:3]; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o)
        o.location = P(*em); o.rotation_euler = (P(*alvo) - o.location).to_track_quat('-Z', 'Y').to_euler()
    luz((-1.5, 2.1, 2.1), (0, .65, 0), 1.3, 62, 'FFE9CF'); luz((2.2, 1.1, 1.7), (0, .6, 0), 2, 16, 'CFE4E0'); luz((1.3, 1.9, -1.7), (0, .75, 0), .9, 75, 'FFD9A8'); luz((-1.5, 1.4, -1.6), (0, .7, 0), .8, 30, 'BFE0DA')
    c = bpy.data.cameras.new('c'); c.lens = 85; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); s.camera = o
    alvo, dist = {'empresa': ((.31, .5, 0), 3.35), 'atendimento': ((.17, .505, 0), 2.9), 'marketing': ((-.05, .505, 0), 2.85)}.get(pose, ((0, .505, 0), 2.82))
    o.location = P(alvo[0] - .22, .72, dist); o.rotation_euler = (P(*alvo) - o.location).to_track_quat('-Z', 'Y').to_euler()
    s.render.filepath = os.path.join(SAI, pose + '.png'); bpy.ops.render.render(write_still=True); chao(s, o, pose)

todas = ['ola', 'operacao', 'vender', 'empresa', 'atendimento', 'marca', 'marketing', 'pensando']
for p in (todas if QUAIS == 'tudo' else QUAIS.split(',')): cena(p); print('pronto', p, flush=True)
