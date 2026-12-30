"""Render the arcade, including the five finishes for the brick.
blender -b -t 8 --python-exit-code 5 -P tools/blender/lanterns_cells.py
After rendering run node tools/blender/lanterns-atlas.cjs
"""
from pathlib import Path
from math import pi,sin,cos
import bpy,sys
from mathutils import Vector

root=Path(__file__).resolve().parents[2]
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
roster=('kitsune','gate','stone','comet')
for who in roster:
    if any(n in args for n in roster) and who not in args:continue
    name=who
    file=root/f'.wrangler/models/neon-{name}.blend'
    if not file.exists():file=root/f'docs/art/neon-brick-breaker/{name}.blend'
    bpy.ops.wm.open_mainfile(filepath=str(file))
    scene=bpy.context.scene
    camera=scene.camera
    scene.render.use_persistent_data=True
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.image_settings.compression=15
    path=root/'.wrangler/cells/neon-brick-breaker'/name
    path.mkdir(parents=True,exist_ok=True)

    def shoot(label,frame,a,e,span,w,h,samples,focus=(0,0,0)):
        out=path/(label+'.png')
        if out.is_file() and '--force' not in args:return
        scene.frame_set(frame)
        eye=Vector((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))
        camera.location=Vector(focus)+eye*2400
        camera.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
        camera.data.ortho_scale=span
        scene.render.resolution_x=w
        scene.render.resolution_y=h
        scene.cycles.samples=samples
        scene.render.filepath=str(out)
        bpy.ops.render.render(write_still=True)


    # Match the stage, frame stepping and camera in neon-brick-breaker/exhibit.js.
    heading,elevation,span={
        'kitsune':(.36,.31,1596),'gate':(.31,.31,1540),
        'comet':(.29,.29,467),'stone':(.42,.37,768)
    }[who]
    shoot('portrait',1,heading,elevation,span,560,560,28)
    if '--portraits' in args:continue

    def recolor(r,g,b,i):
        return [(r,g,b),(g+.1*b,r,.52*b+.28*r+.2*g),
                (.92*b+.28*g,r+.31*g+.066*b,r),
                (.51*g+.046*b+.49*r,.92*r+.047*g,.88*b+.29*g),
                (r,1.12*g,.52*b+.33*r+.08*g)][i]
    # Retain the original per-point color of the facets. Only dye the
    # crystal. Goldwork and the amethyst underlay keep their materials.
    if who=='stone':
        jewels=[]
        for obj in bpy.context.scene.objects:
            if obj.type!='MESH' or obj.active_material.name!='Prism':continue
            layer=obj.data.color_attributes['Dye']
            jewels.append((obj,[tuple(c.color[:3]) for c in layer.data]))
        def tint(tone):
            for obj,rgb in jewels:
                layer=obj.data.color_attributes['Dye']
                for v,c in zip(layer.data,rgb):v.color=(*recolor(*c,tone),1)
                obj.data.update()
    if '--field' not in args:
        # Spin around the resting pose. Display the animation from a
        # fixed direction, pulling out to accommodate flying shards.
        for i in range(36):
            shoot(f'spin-{i}',1,pi*i/18,elevation,span,512,512,14)
        for i in range(48):
            span1=span
            f=1+i
            if who=='kitsune':
                f=1+4*i if i<12 else 49+2*(i-12) if i<24 else (
                    73+4*(i-24) if i<36 else 121+2*(i-36) if i<42 else 73-2*(i-42))
                u=min(1,max(0,(f-61)/12))
                span1+=760*u*u*(3-2*u)
            if who=='gate':f=1+2*i
            if who=='stone':
                f=1+2*i if i<24 else 49+i-24
                u=min(1,max(0,1-abs(f-61)/12))
                span1+=573*sin(u*pi*.5)
            shoot(f'motion-{i}',f,heading,elevation,span1,512,512,14)
    if '--guide' in args:continue
    if who=='kitsune':
        sequence=list(range(1,49,3))+list(range(49,73,2))+list(range(73,121,3))+list(range(121,133,2))
        for i,f in enumerate(sequence):shoot(f'field-{i}',f,0,.054,2336,816,112,12)
    if who=='comet':
        for i in range(48):shoot(f'field-{i}',1+i,0,.05,467,128,128,10)
    if who=='gate':
        for i in range(48):shoot(f'field-{i}',1+2*i,0,.044,1540,448,100,11)
    if who=='stone':
        for tone in range(5):
            tint(tone)
            for i in range(13):shoot(f'field-{13*tone+i}',49+i,0,.078,1352,376,216,11)
