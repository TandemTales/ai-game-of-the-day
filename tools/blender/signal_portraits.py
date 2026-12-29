"""Render field portraits from the finished armatures.
Run from the repository root, optionally with -- --study to proof key poses.
Use --local during modeling for the unsynced .blend files in .wrangler/models.
"""
import bpy
import sys
from pathlib import Path
from mathutils import Vector

root=Path(__file__).resolve().parents[2]
local=root/'.wrangler/models'
study='--study' in sys.argv
source=local if '--local' in sys.argv else root/'docs/art/signalbreak'
target=local if study else root/'signalbreak/assets/art'
target.mkdir(parents=True,exist_ok=True)
names=['nia','sol','rook','ivo','patrol']
names=[name for name in names if name in sys.argv] or names

def frame(suffix,f,xyz,center,span,sz,samples):
    scene.frame_set(f)
    camera.data.ortho_scale=span
    camera.location=Vector(xyz)+Vector(center)
    camera.rotation_euler=(-Vector(xyz)).to_track_quat('-Z','Y').to_euler()
    scene.render.resolution_x=sz
    scene.render.resolution_y=sz
    scene.cycles.samples=samples
    scene.render.filepath=str(target/(name+suffix+'.webp'))
    bpy.ops.render.render(write_still=True)

for name in names:
    bpy.ops.wm.open_mainfile(filepath=str(source/(name+'.blend')))
    scene=bpy.context.scene
    scene.view_settings.exposure=.02
    camera=scene.camera
    scene.render.image_settings.file_format='WEBP'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.image_settings.quality=94
    frame('-head',9,(445,1620,132),(0,9,297),309,288,24)
    if study:
        for f in [55,61,84,109,132,151]:
            frame('-'+str(f),f,(-1650,915,295),(0,51,0),1080,240,5)
