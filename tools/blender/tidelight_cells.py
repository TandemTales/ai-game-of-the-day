"""Render the same poses for file:// and software compositing.
    blender -b -t 8 -P tools/blender/tidelight_cells.py -- sera diver hart
    node tools/blender/tidelight-atlas.cjs sera diver hart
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
    # +Y projects to screen right, like the WebGL actor at yaw -pi/2.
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

import json
specs=json.loads(Path(__file__).with_name('tidelight.json').read_text(encoding='utf8'))
for name in (s for s in args if s in specs):
    spec=specs[name]
    scene_file=root/'.wrangler/models'/(name+'.blend')
    if not scene_file.exists():scene_file=root/'docs/art/prism-warden'/(name+'.blend')
    bpy.ops.wm.open_mainfile(filepath=str(scene_file))
    scene=bpy.context.scene
    scene.render.use_persistent_data=True
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.image_settings.compression=22
    scene.view_settings.exposure=-.12
    dirpath=root/'.wrangler/cells'/name
    dirpath.mkdir(parents=True,exist_ok=True)
    if '--turn' in args:
        # Fallback turntable. Give every figure a full orbit, even if the
        # battle view only ever shows a single bearing of that boss.
        keys=spec.get('turns',[1,50,54,58])
        for row,frame in enumerate(keys):
            for i in range(12):
                shoot(dirpath/f'turn-{row}-{i}.png',i*pi/6,.06,frame,480,spec['span']*1.1,10)
        continue
    shoot(dirpath/'portrait.png',spec['angle'],.06,1,1184,spec['portrait'],36)
    if '--portrait' in args:continue
    scene.view_settings.exposure=.18
    for row in range(spec['rows']):
        for col,frame in enumerate(spec['keys']):
            shoot(dirpath/f'{row}-{col}.png',row*2*pi/spec['rows'],spec.get('pitch',.49),frame,spec['tile'],spec['span'],8)
