"""Check clearance of the jointed sickle against the pilot and front running gear."""
import sys
import bpy
from mathutils.bvhtree import BVHTree

scene=bpy.context.scene
arm=next(a for a in scene.objects if a.type=='ARMATURE')
def geometry(tag):
    vertices=[]
    faces=[]
    for obj in scene.objects:
        if obj.type=='MESH' and obj.vertex_groups[0].name==tag:
            n=len(vertices)
            vertices.extend(v.co.copy() for v in obj.data.vertices)
            faces.extend(tuple(n+i for i in p.vertices) for p in obj.data.polygons)
    assert vertices
    return vertices,faces

def posed(tag,verts,polys):
    warp=arm.pose.bones[tag].matrix @ arm.data.bones[tag].matrix_local.inverted()
    points=[warp@v for v in verts]
    return BVHTree.FromPolygons(points,polys),min(p.z for p in points)

parts={tag:geometry(tag) for tag in ('Pilot','Rocker1.R','Rocker-1.R','Rocker1.L','Rocker-1.L','Scythe')}
failures={tag:[] for tag in ('floor','Pilot','Rocker1.R','Rocker-1.R','Rocker1.L','Rocker-1.L')}
verts,polys=parts.pop('Scythe')
for f in range(1,scene.frame_end+1):
    scene.frame_set(f)
    scythe,z=posed('Scythe',verts,polys)
    if z < -418:failures['floor'].append(f)
    for tag,pair in parts.items():
        if scythe.overlap(posed(tag,*pair)[0]):failures[tag].append(f)
for tag,frames in failures.items():
    if frames:print('Overlap',tag,frames)
if '--report' not in sys.argv:assert not any(failures.values())
print('Checked nested hinges for',scene.frame_end,'frames.')
