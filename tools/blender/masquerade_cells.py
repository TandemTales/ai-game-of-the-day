"""Film the Pulse Loom performance with Cycles, including the string anchors.

    blender -b -t 8 --python-exit-code 5 -P tools/blender/masquerade_cells.py -- --force
    node tools/blender/masquerade-atlas.cjs

For the offline player and touch devices all the character animation comes from
these skinned meshes, rendered one frame at a time with a transparent background.
"""
from pathlib import Path
from math import pi,sin,cos
import bpy,sys,json
from mathutils import Vector

root=Path(__file__).resolve().parents[2]
args=sys.argv[sys.argv.index('--')+1:]
file=root/'.wrangler/models/maestro.blend'
if not file.exists():file=root/'docs/art/pulse-loom/maestro.blend'
bpy.ops.wm.open_mainfile(filepath=str(file))
scene=bpy.context.scene
camera=scene.camera
scene.render.use_persistent_data=True
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.compression=15
scene.view_settings.exposure=.15
path=root/'.wrangler/cells/maestro'
path.mkdir(parents=True,exist_ok=True)
rig=next(o for o in scene.objects if o.type=='ARMATURE')
tips=[rig.pose.bones[f'Finger{s}.{i}'] for s in (-1,1) for i in (1,2,3,4)]
tips.append(rig.pose.bones['Ankle1'])

def anchor(b):
    # Convert to front-facing coordinates BEFORE adding any turntable yaw.
    p=rig.matrix_world @ b.matrix @ b.bone.matrix_local.inverted() @ Vector(b['tip'])
    return [round(t,2) for t in (-p.x,-p.z,p.y)]

span=1080
count=96
orbit=36
data={'span':span,'frames':count,'turns':orbit,'tips':[]}
for i in range(count):
    scene.frame_set(1+i)
    data['tips'].append([c for b in tips for c in anchor(b)])
scene.frame_set(count+1)
assert data['tips'][0]==[c for b in tips for c in anchor(b)], 'The loop has an open seam.'
(path/'anchors.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf8')

def shoot(label,i,a,w,h,samples):
    out=path/(label+'.png')
    if out.is_file() and '--force' not in args:return
    scene.frame_set(i+1)
    eye=Vector((sin(a),cos(a),0))
    camera.location=eye*span*2.1
    camera.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
    camera.data.ortho_scale=span
    scene.render.resolution_x=w
    scene.render.resolution_y=h
    scene.cycles.samples=samples
    scene.render.filepath=str(out)
    bpy.ops.render.render(write_still=True)

if '--points' not in args:
    shoot('portrait',0,0,1008,1512,36)
    if '--portrait' not in args:
        for i in range(count):
            shoot(f'beat-{i}',i,.092*sin(i*pi*2/count),432,648,10)
        for i in range(orbit):
            shoot(f'turn-{i}',0,i*pi*2/orbit,432,648,10)
