"""Proof the movement, attack and recovery poses of the Bayou fighters.
Example: blender -b -P tools/blender/bayou_poses.py -- rust --study --local
Without --study export a large, transparent Cycles hero for the offline menu.
"""
from pathlib import Path
from mathutils import Vector
import sys
import bpy

root=Path(__file__).resolve().parents[2]
local=root/'.wrangler/models'
study='--study' in sys.argv
source=local if '--local' in sys.argv else root/'docs/art/bayou-brawlers'
target=local if study else root/'bayou-brawlers/assets/art'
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
        if '--top' in sys.argv:
            for f in (55,75,79,98,103,125,165,189,223):
                frame('-over-'+str(f),f,(123,221,1820),(0,69,0),1200,252,4)
            continue
        for f in [55,79,98,103,125,165,189,223,246]:
            frame('-'+str(f),f,(1530,750,265) if f not in (98,125,246) else (515,1580,184),
                  (0,39,86 if name=='lodicrust' else -4),1830 if name in ('tattooTiger','tattooRat') else 1550 if name in ('lodicrust','stingy','tickles','bambo') else 1240,252,4)
    else:
        scene.view_settings.exposure+=.27
        frame('-hero',10,(740,1680,221),(0,0,-6),963,768,28)
        crop={'billy':303,'fairy':281,'grimma':287,'croc':335,
              'possum':377,'rust':278,'scarlett':303,'shunky':358}.get(name,457)
        frame('-head',9,(590,1620,251),(0,23,413-crop*.428),crop,256,16)
