"""Render Gearwell's mechanical timekeeper in four short loops."""
import sys
from pathlib import Path
import bpy
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).parent))
from atelier import BUILD, ROOT
source=BUILD/'horologist.blend'
if not source.exists():
    source=ROOT/'docs/art/gearwell/horologist.blend'
bpy.ops.wm.open_mainfile(filepath=str(source))
scene=bpy.context.scene
cam=scene.camera
cam.location=(-304,2360,93)
cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.ortho_scale=1140
scene.render.resolution_x=scene.render.resolution_y=320
scene.cycles.samples=11
scene.render.film_transparent=True
scene.view_settings.exposure+=.12
frames=range(1,137,2)
if '--sample' in sys.argv:
    frames=[1,15,33,61,69,91,99,125]
for frame in frames:
    scene.frame_set(frame)
    scene.render.filepath=str(BUILD/f'horologist-pose-{(frame-1)//2:02d}.png')
    bpy.ops.render.render(write_still=True)
