"""Offline and low-power frames of the Turntide Links rigs.
blender -b -t 8 --python-exit-code 5 -P tools/blender/links_cells.py -- tilly
Run once per model, then use links-atlas.cjs. --course bakes just the
address and swing cells for Tilly in each of the 16 aiming directions.
"""
from pathlib import Path
from math import pi,sin,cos
import bpy,sys
from mathutils import Vector

root=Path(__file__).resolve().parents[2]
args=sys.argv[sys.argv.index('--')+1:]
name=args[0]
file=root/f'.wrangler/models/{name}.blend'
if not file.exists():file=root/f'docs/art/turntide-links/{name}.blend'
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
    if '--swings' in args:
        if not label.startswith('full-') or int(label.split('-')[1])<80:return
    elif out.is_file() and '--force' not in args:return
    if '--check' in args and not label.endswith(('0','1','7','8')):return
    scene.frame_set(frame)
    eye=Vector((sin(a)*cos(e),(1 if name=='peregrine' else -1)*cos(a)*cos(e),sin(e)))
    camera.location=Vector(focus)+eye*2400
    camera.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
    camera.data.ortho_scale=span
    scene.render.resolution_x=w
    scene.render.resolution_y=h
    scene.cycles.samples=samples
    scene.render.filepath=str(out)
    bpy.ops.render.render(write_still=True)


def keeper():
    if '--course' in args:
        # Orthographic game camera. At strike the ball is (30,211.4,480)
        # in the drawing. Preserve the frame carrying that contact.
        for swing in range(3):
            for view in range(16):
                for i in range(25):
                    frame=209+swing*56+2*i
                    shoot(f'club-{swing*400+view*25+i}',frame,view*pi/8,.969,775,128,128,5)
        return
    shoot('portrait',1,.484,.084,552,728,1040,33)
    for i in range(36):
        shoot(f'turn-{i}',1,i*pi/18,.138,564,352,512,10)
    frames=list(range(1,97,3))
    frames.extend(101+2*i for i in range(24))
    frames.extend(153+2*i for i in range(24))
    for swing in range(3):frames.extend(209+swing*56+2*i for i in range(24))
    for i,f in enumerate(frames):
        a=.484 if i<80 else -.58
        focus=(0,0,29) if i<80 else (36,-21,29)
        shoot(f'full-{i}',f,a,.084,627,448,560,12,focus)

def packet():
    shoot('portrait',1,1.042,.241,1156,1408,836,31)
    for i in range(24):shoot(f'pose-{i}',1+i*4,pi*.5,.555,1152,272,160,9)
    for i in range(36):shoot(f'turn-{i}',1,i*pi/18,.224,1158,608,368,10)
    for i in range(48):shoot(f'full-{i}',1+2*i,1.042,.241,1156,768,456,13)

def landmark():
    span={'post':590,'orchard':688,'mill':628,'flats':610,'station':621,'chapel':615,
          'paddle':592,'buoy':586,'lighter':900,'pontoon':850,'raft':746}[name]
    for i in range(24):
        frame=1+i*4
        angle={'chapel':0,'paddle':.92,'buoy':.2,'lighter':0,'pontoon':0,'raft':0}.get(name,.48)
        course_span={'orchard':792,'mill':724,'chapel':684,'flats':662,'station':678,
                     'paddle':704,'buoy':645,'lighter':790,'pontoon':780,'raft':765}.get(name,span)
        shoot(f'pose-{i}',frame,angle,.969,course_span,192,192,7)
        if '--deck' in args:continue
        shoot(f'turn-{i}',25 if name=='paddle' else 1,i*pi/12,.241,span,400,400,10)
        shoot(f'full-{i}',frame,.523,.241,span,480,480,11)

if name=='tilly':keeper()
elif name=='peregrine':packet()
else:landmark()
