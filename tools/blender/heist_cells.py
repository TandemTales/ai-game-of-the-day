"""Render the same poses for file:// and software compositing.
    blender -b -t 8 -P tools/blender/heist_cells.py -- fox sentinel
    node tools/blender/heist-atlas.cjs fox sentinel
"""
from pathlib import Path
from math import sin,cos,pi
from mathutils import Vector
import sys
import bpy

root=Path(__file__).resolve().parents[2]
args=sys.argv[sys.argv.index('--')+1:]

def shoot(path,angle,pitch,frame,size,span,samples):
    if path.is_file() and '--force' not in args:return
    scene.frame_set(frame)
    # Look from +X for an east-bound actor. At that bearing the model's
    # +Y projects to screen right, like the WebGL actor at yaw 3*pi/2.
    v=Vector((sin(angle)*cos(pitch),cos(angle)*cos(pitch),sin(pitch)))
    camera=scene.camera
    camera.location=v*span*2
    camera.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler()
    camera.data.ortho_scale=span
    scene.render.resolution_x=size
    scene.render.resolution_y=size
    scene.cycles.samples=samples
    scene.render.filepath=str(path)
    bpy.ops.render.render(write_still=True)

for name in (s for s in args if s in ('fox','sentinel')):
    fox=name=='fox'
    bpy.ops.wm.open_mainfile(filepath=str(root/'.wrangler/models'/(name+'.blend')))
    scene=bpy.context.scene
    scene.render.use_persistent_data=True
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.image_settings.compression=22
    dirpath=root/'.wrangler/cells'/name
    dirpath.mkdir(parents=True,exist_ok=True)
    shoot(dirpath/'portrait.png',-.48 if fox else .42,.08,1,1152,1050 if fox else 550,36)
    if '--portrait' in args:continue
    scene.view_settings.exposure+=.34
    sequence=[1,13,25,37]
    if fox:sequence+=list(range(50,66,2))+[67,69,71,73]
    turns=8 if fox else 16
    for row in range(turns):
        for col,frame in enumerate(sequence):
            shoot(dirpath/f'{row}-{col}.png',row*2*pi/turns,.50,frame,240 if fox else 136,1390 if fox else 600,10)
