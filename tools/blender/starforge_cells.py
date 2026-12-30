"""Render the ships for Nova Striker and its hangar.
blender -b -t 8 --python-exit-code 5 -P tools/blender/starforge_cells.py
After rendering run node tools/blender/starforge-atlas.cjs
"""
from pathlib import Path
from math import pi,sin,cos
import bpy,sys
from mathutils import Vector

root=Path(__file__).resolve().parents[2]
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
roster=('striker','brood','bomber','lance','weaver','crown','lancer','oracle','empress')
for who in roster:
    if any(n in args for n in roster) and who not in args:continue
    name=who
    file=root/f'.wrangler/models/nova-{name}.blend'
    if not file.exists():file=root/f'docs/art/nova-striker/{name}.blend'
    bpy.ops.wm.open_mainfile(filepath=str(file))
    scene=bpy.context.scene
    camera=scene.camera
    scene.render.use_persistent_data=True
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.image_settings.compression=15
    path=root/'.wrangler/cells/nova-striker'/name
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

    # Match the stage, sampling and camera in nova-striker/fleet.js.
    boss=who in ('crown','lancer','oracle','empress')
    span={'brood':654,'bomber':645,'lance':556,'weaver':695,'striker':687}.get(who,682)
    combat={'striker':566,'weaver':567,'brood':559,'lance':544,'bomber':542}.get(who,582)
    a,e=(.6,.985) if who!='striker' else (pi-.54,.89)
    size=286 if boss else 162 if who=='striker' else 138
    shoot('portrait',1,a,e,span,472,472,24)
    if '--portraits' in args:continue
    if '--guide' not in args:
        for i in range(36):
            shoot(f'field-{i}',1+i*2,0,1.561,combat,size,size,10 if boss else 8)
    if '--field' not in args:
        for i in range(36):
            shoot(f'spin-{i}',1,pi*i/18,e,span,512,512,12)
            shoot(f'motion-{i}',1+2*i,a,e,span,512,512,14)
