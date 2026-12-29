"""Proof the movement, attack and recovery poses in the five realms.
Example: blender -b -P tools/blender/ember_poses.py -- fighter --study --local
Without --study export a large, transparent Cycles hero for the offline menu.
"""
from pathlib import Path
from mathutils import Vector
import sys
import bpy

root=Path(__file__).resolve().parents[2]
local=root/'.wrangler/models'
study='--study' in sys.argv
source=local if '--local' in sys.argv else root/'docs/art/emberfall-gauntlet'
target=local if study else root/'emberfall-gauntlet/assets/art'
target.mkdir(parents=True,exist_ok=True)
names=[arg for arg in sys.argv[sys.argv.index('--')+1:] if not arg.startswith('-')]

def frame(suffix,f,eye,center,span,sz,samples):
    scene.frame_set(f)
    camera.data.ortho_scale=span
    camera.location=Vector(eye)+Vector(center)
    camera.rotation_euler=(-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    scene.render.resolution_x=sz
    scene.render.resolution_y=sz
    scene.cycles.samples=samples
    scene.render.filepath=str(target/(name+suffix+'.webp'))
    bpy.ops.render.render(write_still=True)

for name in names:
    bpy.ops.wm.open_mainfile(filepath=str(source/(name+'.blend')))
    scene=bpy.context.scene
    camera=scene.camera
    scene.render.image_settings.file_format='WEBP'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.image_settings.quality=94
    if study:
        for f in [55,61,83,87,109,151]:
            frame('-'+str(f),f,(1810,1125,290) if f in (55,83,109) else (-1400,1330,1220),
                  (0,51,15),1160,273,6)
    else:
        frame('-hero',10,(740,1680,221),(0,0,-6),916,768,28)
        frame('-head',9,(590,1620,251),(0,8,166),521,256,16)
