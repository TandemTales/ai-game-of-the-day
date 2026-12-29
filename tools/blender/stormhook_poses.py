"""Render the playable poses and project the muzzle into the same sprite cells."""
from pathlib import Path
import sys
import json
import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

sys.path.insert(0,str(Path(__file__).parent))
from atelier import BUILD, ROOT

source=BUILD/'salvager.blend'
if not source.exists():
    source=ROOT/'docs/art/stormhook/salvager.blend'
bpy.ops.wm.open_mainfile(filepath=str(source))
scene=bpy.context.scene
rig=bpy.data.objects['salvager']
cam=scene.camera
cam.location=(1800,1020,95)
cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.ortho_scale=1060
scene.render.resolution_x=scene.render.resolution_y=176
scene.cycles.samples=12
scene.render.film_transparent=True
scene.view_settings.exposure=.12
loop=[]
for i in range(24):
    scene.frame_set(1+i*2)
    bone=rig.pose.bones['Forearm.1']
    tip=rig.matrix_world@bone.matrix@bone.bone.matrix_local.inverted()@Vector((256,96,435-459))
    muzzle=world_to_camera_view(scene,cam,tip)
    loop.append([round(muzzle.x-.5,5),round(.5-muzzle.y,5)])
    scene.render.filepath=str(BUILD/f'salvager-pose-{i:02d}.png')
    bpy.ops.render.render(write_still=True)
(BUILD/'salvager-pose.json').write_text(json.dumps(loop),encoding='utf-8')
