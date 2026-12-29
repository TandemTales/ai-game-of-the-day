"""Bake Cycles frames for Tidelock's survey launch and bell buoy.
blender -b -t 8 --python-exit-code 5 -P tools/blender/survey_cells.py -- gannet
Use bell for the buoy. Run survey-atlas.cjs once per model after baking.
"""
from pathlib import Path
from math import pi,sin,cos
import bpy,sys
from mathutils import Vector

root=Path(__file__).resolve().parents[2]
args=sys.argv[sys.argv.index('--')+1:]
name=args[0]
file=root/f'.wrangler/models/{name}.blend'
if not file.exists():file=root/f'docs/art/tidelock/{name}.blend'
bpy.ops.wm.open_mainfile(filepath=str(file))
scene=bpy.context.scene
camera=scene.camera
scene.render.use_persistent_data=True
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.compression=15
path=root/'.wrangler/cells'/name
path.mkdir(parents=True,exist_ok=True)

def shoot(label,frame,a,e,span,w,h,samples,focus=(0,0,0)):
    out=path/(label+'.png')
    if out.is_file() and '--force' not in args:return
    if '--check' in args and not label.endswith(('0','1')):return
    scene.frame_set(frame)
    eye=Vector((sin(a)*cos(e),cos(a)*cos(e),sin(e)))
    camera.location=Vector(focus)+eye*2400
    camera.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
    camera.data.ortho_scale=span
    scene.render.resolution_x=w
    scene.render.resolution_y=h
    scene.cycles.samples=samples
    scene.render.filepath=str(out)
    bpy.ops.render.render(write_still=True)

def turn():
    for i in range(36):
        if name=='gannet':shoot(f'turn-{i}',1,i*pi/18,.226,1030,552,352,11)
        if name=='bell':shoot(f'turn-{i}',1,i*pi/18,.154,783,288,448,12)

if name=='gannet':
    shoot('portrait',1,.987,.252,1004,1360,850,31)
    for i in range(24):shoot(f'pose-{i}',1+i*4,pi,1.285,1036,144,144,8)
    turn()
    if '--quick' not in args:
        for i in range(48):shoot(f'full-{i}',1+i*2,.987,.252,1004,768,480,14)

if name=='bell':
    shoot('portrait',1,.328,.168,782,544,850,32)
    for i in range(24):shoot(f'pose-{i}',1+i*4,.2,.226,790,96,144,8)
    turn()
    if '--quick' not in args:
        for i in range(48):shoot(f'full-{i}',1+i*2,.328,.168,782,320,500,14)
