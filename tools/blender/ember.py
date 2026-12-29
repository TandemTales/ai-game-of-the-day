"""Blender helpers for the Emberfall miniatures.

The source sheets are assembled in portrait coordinates, positive Y toward
the face camera and V measured down from the top of the drawing. A character
looking straight ahead has its weapon hand on the viewer's left.
"""
from pathlib import Path
import sys
import random
from math import sin,cos,sqrt,radians,atan2,pi,exp,log
from mathutils import Vector,Matrix
import bpy
sys.path.insert(0,str(Path(__file__).parent))
from atelier import Model,color,RESCUE_LIGHTS

name=sys.argv[sys.argv.index('--')+1]
m=Model(name)
scene=m.scene
scene.frame_end=169
scene.view_settings.view_transform='Khronos PBR Neutral'
scene.view_settings.exposure=-.13
scene.world.color=(.56,.58,.68)
rng=random.Random(97102)
tau=pi*2
def pos(x,y,v):return Vector((x,y,420-v))
def reflect(s,rows):return [(s*x,*rest) for x,*rest in rows]
def bead(label,mat,x,y,v,w,d,h,n=16):return m.gem(label,mat,pos(x,y,v),(w,d,h),n)
def pill(label,mat,a,b,r,n=12):return m.spindle(label,mat,pos(*a),pos(*b),r,n)
def block(label,mat,x,y,v,w,d,h,r=0):return m.box(label,mat,pos(x,y,v),(w,d,h),r)
def stud(label,mat,x,y,v,r=5):return bead(label,mat,x,y,v,r,r,r,10)
def skin(title,shade,metal=.12,rough=.44,wear=None,scale=37,bump=.51):
    mat=m.material(title,shade,metal,rough)
    nodes=mat.node_tree.nodes
    link=mat.node_tree.links.new
    wave=nodes.new('ShaderNodeTexNoise')
    wave.inputs['Scale'].default_value=scale
    wave.inputs['Detail'].default_value=5
    relief=nodes.new('ShaderNodeBump')
    relief.inputs['Strength'].default_value=bump
    relief.inputs['Distance'].default_value=2.65
    base=nodes['Principled BSDF']
    link(wave.outputs[0],relief.inputs['Height'])
    link(relief.outputs[0],base.inputs['Normal'])
    tone=nodes.new('ShaderNodeValToRGB')
    for el,k,f in zip(tone.color_ramp.elements,[.18,.82],[.41,1.51]):
        el.position=k
        el.color=tuple(min(1,component*f+.002) for component in color(shade)[:3])+(1,)
    link(wave.outputs[0],tone.inputs[0])
    link(tone.outputs[0],base.inputs['Base Color'])
    if wear:mat['lip']=list(color(wear)[:3])
    return mat

gold=skin('Hammered gold','f2a137',.64,.32,'ffe8ad',26,.27)
honey=m.material('Rolled gold','ffce6e',.56,.27)
bronze=skin('Dark bronze','9e5627',.55,.38,'efbc6b',28,.48)
steel=skin('Silver','bdb3ac',.61,.36,'ffffe8',37,.36)
shade=skin('Shaded steel','695666',.6,.45,'e5ab78')
blade=skin('Honed steel','e6e6f3',.46,.31,'fff3d4',75,.22)
blade_edge=m.material('Edge','fffde4',.49,.27)
hide=skin('Burnished leather','61342c',.09,.48,'cf8a57',23,.69)
leather=skin('Tooled leather','854329',.11,.43,'f1bf73',17,.51)
dark=skin('Leather binding','39202b',.17,.5,'985136',31,.49)
wool=skin('Twilight wool','2d213b',.04,.69,'856679',59,.68)
coal=m.material('Visor','0f0c19',.07,.51)
spark=m.material('Emberlight','ffbe34',.09,.13,2.49)
pale=m.material('Spark','ffffde',.01,.14,1.27)
mint=m.material('Manalight','5bfcf4',.04,.16,1.86)
glass=m.material('Glass','15b5c6',.39,.17,.37)
onyx=skin('Obsidian','163342',.4,.36,'376083',52,.25)
scarlet=skin('Carmine','d82732',.032,.59,'ff803e',53,.53)
carmine=skin('Folds','9d1532',.032,.57,'ef5030',44,.61)
ruby=m.material('Sanguine','ff5630',.13,.36)
satin=skin('Ocean brocade','007c86',.12,.59,'42c0bd',46,.71)
twill=skin('Twill','0a404f',.17,.66,'068a91')
velvet=skin('Velvet','5e328c',.14,.49,'bd77ff',42,.58)
purple=skin('Velvet seam','3f245e',.05,.61,'85509b',42,.45)
blue=skin('Royal wool','2f418b',.11,.6,'6c81d6',45,.54)
night=skin('Midnight','1b225a',.16,.57,'4152cb',47,.51)
ivory=skin('Ivory','fff0d8',.07,.47,'fffbcc',61,.22)
skin_tone=m.material('Skin','cf7753',.04,.55)
def smooth(rows,n=4):
    rows=list(map(Vector,rows))
    out=[]
    for i,(a,b) in enumerate(zip(rows,rows[1:])):
        left=.5*(b-rows[max(0,i-1)])
        right=.5*(rows[min(i+2,len(rows)-1)]-a)
        for j in range(n):
            t=j/n
            out.append(a.lerp(b,t*t*(3-2*t))+left*t*(1-t)**2-right*t*t*(1-t))
    return out+[rows[-1]]

def rope(label,mat,path,r=3,n=9,steps=4,depth=1,axis=(0,1,0)):
    path=smooth(path,steps)
    loops=[]
    for i,q in enumerate(path):
        forward=(pos(*path[min(i+1,len(path)-1)][:3])-pos(*path[max(0,i-1)][:3])).normalized()
        if i==0:
            x=forward.cross(Vector(axis))
            if x.length<.02:x=forward.orthogonal()
        x=(x-forward*forward.dot(x)).normalized()
        y=forward.cross(x)
        radius=q.w if len(q)>3 else r
        loops.append([pos(*q[:3])+radius*(x*cos(t)+y*sin(t)*depth) for t in (j*tau/n for j in range(n))])
    return m.loft(label,mat,loops,smooth=True)

def row_ring(label,mat,rows,n=28,warp=None):
    loops=[]
    for x,y,v,w,d in rows:
        ring=[]
        for i in range(n):
            t=i*tau/n
            a=x+w*sin(t);b=y+d*cos(t)
            ring.append(pos(*(warp(a,b,v,t) if warp else (a,b,v))))
        loops.append(ring)
    return m.loft(label,mat,loops,smooth=True)

def turn(label,mat,profile,x=0,y=0,n=30,warp=None):
    return row_ring(label,mat,[(x,y,v,w,d) for v,w,d in profile],n,warp)

def rim(label,mat,x,y,v,w,d,r,warp=None):
    pts=[]
    for t in (i*tau/32 for i in range(33)):
        q=(x+w*sin(t),y+d*cos(t),v)
        pts.append(warp(*q,t) if warp else q)
    return rope(label,mat,pts,r,8,2,axis=(0,0,1))

def rotate(start,pivot,axis,degrees):
    center=pos(*pivot)
    rot=Matrix.Rotation(radians(degrees),3,axis)
    for obj in m.parts[start:]:
        for v in obj.data.vertices:v.co=center+(rot@(v.co-center))
        obj.data.update()

def shaped_face(label,mat,points,bevel=1.6,thickness=5,dy=0):
    loop=[pos(x,y+dy,v) for x,y,v in points]
    return m.loft(label,mat,[[q-Vector((0,thickness,0)) for q in loop],loop],bevel,smooth=True)

def buckle(x,y,v,w=28,h=22,mat=gold):
    block('Belt tongue',hide,x,y,v,2*w,10,2*h,6)
    rope('Buckle',mat,[(x+a*w,y+6,v+b*h) for a,b in [
       (-1,-.63),(-.92,-.93),(-.72,-1),(.72,-1),(.92,-.93),(1,-.57),
       (1,.57),(.92,.93),(.72,1),(-.72,1),(-.92,.93),(-1,.63),(-1,-.63)]],5,9,3)
    pill('Prong',mat,(x+w,y+9,v),(x+w*.22,y+9,v),4)
def gem(x,y,v,w,h,mat=glass):
    for label,material,k,dy in [('Collet',gold,1,0),('Stone',mat,.71,5)]:
        ring=[pos(x+i*w*k,y+dy,v+j*h*k) for i,j in [(0,-1),(.85,-.29),(.71,.5),(0,1),(-.71,.5),(-.85,-.29)]]
        m.loft(label,material,[ring,[q.lerp(pos(x,y+dy+11,v),.74) for q in ring]])
def star(x,y,v,r,k,mat=honey,points=4):
    verts=[]
    for i in range(2*points):
        t=pi*i/points
        d=r*(k if i%2 else 1)
        verts.append(pos(x+d*sin(t),y,v-d*cos(t)))
    verts.append(pos(x,y+r*.29,v))
    m.mesh('Star',mat,verts,[(i,(i+1)%(points*2),2*points) for i in range(points*2)])
def flex(tag,parent,pivot,keys):
    m.bone(tag,pos(*pivot),[(i,rot if isinstance(rot,tuple) else (rot,0,0),attrs[0] if attrs else (0,0,0))
                           for i,rot,*attrs in keys],parent)

def ground(bones,objects,height):
    # Solve the low point of each sole for the root's vertical displacement.
    arm=m.armature;center=arm.pose.bones[bones[0]]
    feet={}
    for joint in bones[1:]:
        inv=arm.data.bones[joint].matrix_local.inverted()
        feet[joint]=[inv @ v.co for obj in m.parts if obj.name.startswith(objects)
                      and obj.vertex_groups[0].name==joint for v in obj.data.vertices]
    motion=[]
    for f in range(1,scene.frame_end+1,2):
        scene.frame_set(f)
        low=min((arm.pose.bones[part].matrix @ q).z for part in feet for q in feet[part])
        motion.append((f,center.location.z-low+420-height))
    for f,z in motion:
        center.location.z=z
        center.keyframe_insert('location',frame=f,index=2)
    scene.frame_set(1)
def finish(span=1040,foot=None,markers=None,dist=39):
    m.rig()
    if foot:ground(*foot)
    m.armature.animation_data.action.name=name.title()+' • Emberfall'
    for f,action in markers or [(1,'Idle'),(49,'Run'),(73,'Attack'),(97,'Secondary'),(121,'Hit'),(137,'Victory'),(169,'Rest')]:
        scene.timeline_markers.new(action,frame=f)
    m.studio(span,'--render' in sys.argv,beauty=(.482,1,.31),lights=RESCUE_LIGHTS)
    if '--study' not in sys.argv:
        m.export('emberfall-gauntlet/assets/models',bake_ao=dist,frame_step=2)
