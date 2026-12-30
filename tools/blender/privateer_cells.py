"""Render the Sky Harbor miniatures for the board and armory.
blender -b -t 8 --python-exit-code 5 -P tools/blender/privateer_cells.py
After rendering run node tools/blender/privateer-atlas.cjs
"""
from pathlib import Path
from math import pi,sin,cos
import bpy,sys
from mathutils import Vector

root=Path(__file__).resolve().parents[2]
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
roster=('skiff','raider','lion','reaper','gun','keep')
for who in roster:
    if any(n in args for n in roster) and who not in args:continue
    name='harbor-'+who
    file=root/f'.wrangler/models/{name}.blend'
    if not file.exists():file=root/f'docs/art/bastion-builder/{name}.blend'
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
        scene.frame_set(frame)
        eye=Vector((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))
        camera.location=Vector(focus)+eye*2400
        camera.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
        camera.data.ortho_scale=span
        scene.render.resolution_x=w
        scene.render.resolution_y=h
        scene.cycles.samples=samples
        scene.render.filepath=str(out)
        bpy.ops.render.render(write_still=True)

    # Match the lens and time samples in bastion-builder/armory.js
    span,z={'skiff':(389,133),'raider':(409,154),'lion':(463,176),
        'reaper':(512,198),'gun':(658,205),'keep':(674,165)}[who]
    a,e={'gun':(-1.04,.225),'keep':(-.355,.399)}.get(who,(-1.096,.112))
    focus=(0,0,z)
    shoot('portrait',1,a,e,span,472,472,25,focus)
    if '--portraits' in args:continue
    if '--guide' not in args:
        if who=='gun':
            for i in range(72):
                shoot(f'field-{i}',1,pi*i/36,.896,688,162,162,9,focus)
        elif who=='keep':
            for i in range(24):
                shoot(f'field-{i}',i*2+1,0,.591,614,224,224,12,focus)
        else:
            for j,angle in enumerate((-1.199,1.199)):
                for i in range(24):
                    shoot(f'field-{j*24+i}',1+2*i,angle,.22,span,172,172,8,focus)
    if '--field' not in args:
        for i in range(36):
            shoot(f'spin-{i}',1,pi*i/18,e,span,348,348,10,focus)
        for i in range(24):
            shoot(f'motion-{i}',1+i*2,a,e,span,362,362,12,focus)
