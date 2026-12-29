"""Render Briar's six action clips from the same three-quarter camera."""
import sys
from pathlib import Path
import bpy
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).parent))
from atelier import BUILD, ROOT
source=BUILD/'briar.blend'
if not source.exists():
    source=ROOT/'docs/art/midnight-menagerie/briar.blend'
bpy.ops.wm.open_mainfile(filepath=str(source))
scene=bpy.context.scene
cam=scene.camera
cam.location=(1520,2070,104)
cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.ortho_scale=1010
cam.data.sensor_fit="VERTICAL"
scene.render.resolution_x=336
scene.render.resolution_y=432
scene.cycles.samples=24
scene.render.film_transparent=True
scene.view_settings.exposure+=.1
bpy.data.objects["Edge"].data.energy*=1.6
bpy.data.objects["Rim"].data.energy*=1.35
frames=range(1,185,2)
if '--sample' in sys.argv:
    frames=[1,25,57,73,87,95,113,121,135,141,157,165,175]
for frame in frames:
    scene.frame_set(frame)
    scene.render.filepath=str(BUILD/f'briar-pose-{(frame-1)//2:02d}.png')
    bpy.ops.render.render(write_still=True)
