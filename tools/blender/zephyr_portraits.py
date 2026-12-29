"""Render the driver selector from the same helmets that appear on the grid."""
import bpy
from pathlib import Path
from mathutils import Vector

root=Path(__file__).resolve().parents[2]
target=root/'zephyr-circuit/assets/art'
target.mkdir(parents=True,exist_ok=True)
for source in sorted((root/'docs/art/zephyr-circuit').glob('*.blend')):
    bpy.ops.wm.open_mainfile(filepath=str(source))
    scene=bpy.context.scene
    camera=scene.camera
    camera.data.ortho_scale=428
    camera.location=(-650,1550,379)
    camera.rotation_euler=(Vector((0,-30,141))-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.resolution_x=168
    scene.render.resolution_y=168
    scene.cycles.samples=14
    scene.render.image_settings.file_format='WEBP'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.image_settings.quality=92
    scene.render.filepath=str(target/(source.stem+'.webp'))
    bpy.ops.render.render(write_still=True)
