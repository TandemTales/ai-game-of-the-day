"""Render Aurora Tower Defense silhouettes for field guide and fallback.
blender -b -t 8 --python-exit-code 5 -P tools/blender/aurora_cells.py
After rendering run node tools/blender/aurora-atlas.cjs
"""
from pathlib import Path
from math import pi,sin,cos
import bpy,sys
from mathutils import Vector

root=Path(__file__).resolve().parents[2]
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
roster=('basic','slow','pierce','bug','runner','brute','armored','gate','core')
for who in roster:
    if any(n in args for n in roster) and who not in args:continue
    name='aurora-'+who
    gate=who in ('gate','core')
    tower=who in roster[:3] or gate
    file=root/f'.wrangler/models/{name}.blend'
    if not file.exists():file=root/f'docs/art/aurora-tower-defense/{name}.blend'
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

    # Orthographic projections and frame numbers match field.js.
    focus=(0,0,139 if gate else 165 if tower else 135)
    size=492 if gate else 452 if tower else 436
    shoot('portrait',1,-.326,.158,size,422,422,25,focus)
    if '--portraits' in args:continue
    if '--guide' not in args:
        if tower:
            for i in range(48):
                shoot(f'field-{i}',i+1,-.168,.598,534 if gate else 493,168,168,8,focus)
        else:
            for j,angle in enumerate((0,-1.367,pi,1.367)):
                for i in range(24):
                    shoot(f'field-{j*24+i}',26+i,angle,.598,492,144,144,7,focus)
    if '--field' not in args:
        for i in range(36):
            shoot(f'spin-{i}',1,pi*i/18,.158,size,310,310,10,focus)
        for i in range(24):
            shoot(f'motion-{i}',1+i*2 if gate else (25 if tower else 26)+i,-.326,.158,size,324,324,12,focus)
