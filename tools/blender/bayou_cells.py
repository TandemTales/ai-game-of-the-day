"""Cycles animation cells for the canvas combat path.
    blender -b -t 6 -P tools/blender/bayou_cells.py -- billy croc ...
    node tools/blender/bayou-atlas.cjs billy croc ...
Keep the player's centerline and floor in the same place in every exposure.
"""
from pathlib import Path
import json
import sys
import math
import bpy
from mathutils import Vector

root=Path(__file__).resolve().parents[2]
args=sys.argv[sys.argv.index('--')+1:]
heroes={'billy','croc','fairy','grimma','possum','rust','scarlett','shunky'}
bosses={'mudMonster','sweetykins','theSlais','ladyWorthington','mrNibbles','mirrorMaster',
        'kingOfThieves','lodicrust','origamiMaster','tinkeringTom'}
poses={
    'idle':[1,7,13,19,25,31,37,43],
    'walk':list(range(49,73,2)),
    'quick':[73,75,77,79,81,83,85,87],
    'heavy':[89,92,95,98,100,101,102,103,105,107,109,111],
    'special':list(range(113,145,2)),
    'hurt':[145,147,149,151,153,155],
    'block':[157,160,163,166,170,174],
    'air':[177,181,184,187,189,192,195,198],
    'death':[201,205,209,213,217,220,223,227,231],
    'win':[233,237,240,243,246,250,254,258,261,264]
}
for name in (a for a in args if not a.startswith('-')):
    hero=name in heroes
    boss=name in bosses
    cells={k:v for k,v in poses.items() if hero or k in ('idle','walk','quick','heavy','hurt','death') or
           (boss and k in ('block','special')) or (name=='bulwarkBernie' and k=='block')}
    if '--sample' in args:cells={'proof':[1,55,79,103,125,165,189,223]}
    src=root/'docs/art/bayou-brawlers'/(name+'.blend')
    if '--local' in args:src=root/'.wrangler/models'/(name+'.blend')
    target=root/'.wrangler/cells'/name
    target.mkdir(parents=True,exist_ok=True)
    bpy.ops.wm.open_mainfile(filepath=str(src))
    scene=bpy.context.scene
    cam=scene.camera
    pitch=.134
    turn=.466
    span=1824 if name in ('tickles','bambo') else 1664
    resolution=512 if hero else 640 if boss else 400
    if name in ('tattooRat','tattooTiger'):
        span=2100 if name=='tattooRat' else 1850
        resolution=528
    # Frame 1 has no root displacement. Every figure is grounded at -416.
    eye=Vector((math.cos(turn)*math.cos(pitch),math.sin(turn)*math.cos(pitch),math.sin(pitch)))
    cam.location=eye*2200
    cam.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=span
    scene.render.resolution_x=resolution
    scene.render.resolution_y=resolution
    scene.cycles.samples=9 if hero or boss else 7
    scene.render.use_persistent_data=True
    scene.view_settings.exposure+=.16
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.image_settings.compression=22
    shots={'cells':cells,'pitch':pitch,'yaw':turn,'size':resolution,
           'unit':resolution*816/span,'foot':resolution*(.5+416*math.cos(pitch)/span)}
    (target/'frames.json').write_text(json.dumps(shots),encoding='utf8')
    for group in cells.values():
        for f in group:
            path=target/f'{f}.png'
            if path.is_file() and '--force' not in args:continue
            scene.frame_set(f)
            scene.render.filepath=str(path)
            bpy.ops.render.render(write_still=True)
    print('Finished',name)
