"""Bake the same Core Crisis rig for offline and low-power devices.
blender -b -t 8 --python-exit-code 5 -P tools/blender/collier_cells.py
Run collier-atlas.cjs afterwards. Use --force to replace checked cells.
"""
from pathlib import Path
from math import pi,sin,cos
import bpy,sys
from mathutils import Vector

root=Path(__file__).resolve().parents[2]
args=sys.argv
name='collier'
file=root/f'.wrangler/models/{name}.blend'
if not file.exists():file=root/f'docs/art/core-crisis/{name}.blend'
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



# The tools use their actual equipped geometry on the pickup discs too.
if '--tools' in args:
    for lamp in scene.objects:
        if lamp.type=='LIGHT':
            lamp.data.energy*=1.26
    for label,groups,a,e,span,target in [
        ('cannon',{'Cannon'},-.91,.26,487,159),
        ('pack',{'Twin'},-.34,.16,399,492),
        ('wing',{'Canopy','Handles','Mount','Tubes'},-1.92,.066,490,850)]:
        for obj in scene.objects:
            if obj.type=='MESH':
                obj.hide_render=obj.vertex_groups[0].name.rstrip('-1') not in groups
        focus=Vector((-292,0,256-target))
        for lamp in scene.objects:
            if lamp.type=='LIGHT':lamp.location+=focus
        shoot(label,413,a,e,span,200,200,28,focus)
        for lamp in scene.objects:
            if lamp.type=='LIGHT':lamp.location-=focus

else:
    # A separate title camera leaves enough space to wave at the player.
    shoot('portrait',1,-.454,.065,552,796,1136,37)
    for i in range(24):
        shoot(f'idle-{i}',1+2*i,-.454,.065,552,464,664,15)
        shoot(f'wave-{i}',53+2*i,-.454,.065,552,464,664,15)
    for i in range(36):
        shoot(f'turn-{i}',1,i*pi/18,.065,552,344,496,11)

    # 11 actions. Match the projection in core-crisis/collier.js.
    for action,start in enumerate((105,133,161,189,217,245,273,301,329,357,385)):
        for i in range(24):
            shoot(f'pose-{action*24+i}',start+i,-1.075,.034,690,224,224,8,(0,0,79))
