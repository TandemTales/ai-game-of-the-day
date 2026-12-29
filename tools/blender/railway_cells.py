"""Render velocity poses and inspection spins for Rattletrap Express.

    blender -b -t 8 --python-exit-code 5 -P tools/blender/railway_cells.py -- pip --force
    node tools/blender/railway-atlas.cjs pip

Repeat both commands with --close after the actor name to bake the
higher-resolution Roundhouse studies separately from gameplay.
"""
from pathlib import Path
from math import pi,sin,cos
import bpy,sys
from mathutils import Vector

root=Path(__file__).resolve().parents[2]
args=sys.argv[sys.argv.index('--')+1:]
name=args[0]
file=root/f'.wrangler/models/{name}.blend'
if not file.exists():file=root/f'docs/art/rattletrap-express/{name}.blend'
bpy.ops.wm.open_mainfile(filepath=str(file))
scene=bpy.context.scene
camera=scene.camera
scene.render.use_persistent_data=True
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.compression=15
scene.view_settings.exposure=-.452 if name=='engine' else .18
path=root/'.wrangler/cells'/name
path.mkdir(parents=True,exist_ok=True)

def shoot(label,frame,a,e,span,w,h,samples):
    out=path/(label+'.png')
    if '--wave' in args and (not label.startswith(('pose-','full-')) or frame<158):return
    if out.is_file() and '--force' not in args and '--wave' not in args and not ('--turn' in args and label.startswith('turn-')):return
    scene.frame_set(frame)
    eye=Vector((sin(a)*cos(e),cos(a)*cos(e),sin(e)))
    camera.location=eye*2250
    camera.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
    camera.data.ortho_scale=span
    scene.render.resolution_x=w
    scene.render.resolution_y=h
    scene.cycles.samples=samples
    scene.render.filepath=str(out)
    bpy.ops.render.render(write_still=True)

if '--close' in args:
    if name=='pip':
        for i in range(1,191):
            shoot(f'full-{i}',i,.815 if i<=49 or i>=158 else 1.13,.085,944,632,584,10)
    elif name=='roller':
        for i in range(1,91):
            shoot(f'full-{i}',i,.84,.056,580,448,448,10)
    elif name=='engine':
        for i in range(1,37):
            shoot(f'full-{i}',i,1.123,.154,1340,768,480,11)

elif name=='pip':
    shoot('portrait',1,.96,.14,788,980,850,32)
    if '--portrait' not in args:
        for i in range(1,191):
            shoot(f'pose-{i}',i,1.42,.014,944,256,240,10)
        for i in range(36):
            shoot(f'turn-{i}',1,i*pi/18,.1,856,384,324,12)

elif name=='roller':
    shoot('portrait',1,.76,.049,534,800,800,29)
    if '--portrait' not in args:
        for i in range(1,91):
            shoot(f'pose-{i}',i,.967,.044,548,192,192,11)
        for i in range(36):
            shoot(f'turn-{i}',1,i*pi/18,.1,574,336,336,12)

elif name=='engine':
    shoot('portrait',1,.929,.189,1296,1170,740,29)
    if '--portrait' not in args:
        # The trailing wheel's eightfold rivet pattern returns after 1.75
        # turns, a single turn of the drivers. The mesh repeats in four.
        for i in range(1,37):
            shoot(f'pose-{i}',i,pi*.5,.002,1368,468,220,10)
        for i in range(36):
            shoot(f'turn-{i}',1,i*pi/18,.115,1444,492,292,11)
