"""Run in Blender with docs/art/bayou-brawlers/possum.blend or riverDweller.blend open.
Check the endpoints, center line and angular motion at every authored frame.
"""
import bpy
from mathutils import Vector
from math import degrees

arm=next(a for a in bpy.context.scene.objects if a.type=='ARMATURE')

def world(bone,x,y,v):
    return (arm.pose.bones[bone].matrix@arm.data.bones[bone].matrix_local.inverted())@Vector((x,y,420-v))

def closest(point,p,q):
    t=max(0,min(1,(point-p).dot(q-p)/(q-p).length_squared))
    return (point-p.lerp(q,t)).length

scene=bpy.context.scene
gaff='Staff' not in arm.pose.bones
prior=None
for frame in range(1,scene.frame_end+1):
    scene.frame_set(frame)
    if gaff:
        p=world('Wrist.R',181,153,106)
        q=world('Wrist.R',181,153,792)
        bounds=(('Head',203,153),('Ribcage',389,117),('Pelvis',507,118))
    else:
        p=world('Staff',-157,168,57)
        q=world('Staff',-157,168,835)
        bounds=(('Head',203,108),('Ribcage',360,113),('Pelvis',510,119))
    assert min(p.z,q.z)>=-418,('floor',frame)
    for tag,center,radius in bounds:
        assert closest(world(tag,0,0,center),p,q)>=radius,(tag,frame)
    if prior is not None:
        assert degrees(prior.angle(p-q))<38,('spin',frame)
    prior=p-q
print('Checked clearance over',scene.frame_end,'frames.')
