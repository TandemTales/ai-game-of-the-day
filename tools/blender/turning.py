"""Turned metal, swept rails and rolled edges for the Blender workshop.

P maps a drawing's transverse, longitudinal and elevation coordinates to
Blender space. Axis constants match the order of the arguments to P.
"""
from math import tau,cos,sin
from mathutils import Vector

X,D,V=range(3)

def workshop(m,P,brass):
    def wheelpoint(axis,a,b,c):
        if axis==X:return P(a,b,c)
        if axis==D:return P(b,a,c)
        return P(b,c,a)

    def spin(label,mat,axis,axis1,axis2,stations,n=40,tube=False):
        rings=[]
        for station,radius in stations:
            ring=[wheelpoint(axis,station,axis1+radius*cos(t*tau/n),axis2+radius*sin(t*tau/n)) for t in range(n)]
            rings.append(ring)
        if not tube:return m.loft(label,mat,rings,smooth=True)
        faces=[]
        for i in range(len(rings)):
            a,b=i*n,(i+1)%len(rings)*n
            for j in range(n):
                k=(j+1)%n
                faces.append((a+j,a+k,b+k,b+j))
        return m.mesh(label,mat,[v for ring in rings for v in ring],faces,smooth=True)

    def cylinder(label,mat,axis,a,b,start,end,radius,edge=1.8,n=32):
        width=min(abs(end-start)*.45,radius*.327,edge)
        direction=1 if end>start else -1
        lip=width*direction
        return spin(label,mat,axis,a,b,[(start,radius-width),(start+lip*.3,radius-width*.24),
            (start+lip,radius),(end-lip,radius),(end-.3*lip,radius-.24*width),(end,radius-width)],n)

    def tube(label,mat,axis,a,b,start,end,r1,r2,edge=2,n=48):
        e=min(edge,(r2-r1)*.42,abs(end-start)*.4)
        t=e if end>start else -e
        return spin(label,mat,axis,a,b,[(start,r1+e),(start+t,r1),(end-t,r1),(end,r1+e),
            (end,r2-e),(end-t,r2),(start+t,r2),(start,r2-e)],n,True)

    def bead(label,mat,axis,a,b,d,r,g=2.9,n=48,sides=8):
        return spin(label,mat,axis,a,b,[(d+g*cos(i*tau/sides),r+g*sin(i*tau/sides)) for i in range(sides)],n,True)

    def box(label,mat,centre,dimensions,bevel=0):
        p=P(*centre)
        x,y,z=(t*.5 for t in dimensions)
        if bevel<=0:return m.box(label,mat,p,dimensions)
        r=min(bevel,.86*min(x,y,z))
        verts=[p+Vector((i*x,j*y,k*z)) for k in (-1,1) for j in (-1,1) for i in (-1,1)]
        return m.mesh(label,mat,verts,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(1,5,7,3),(3,7,6,2),(2,6,4,0)],r,True)

    def beadpin(label,mat,centre,r=4.5,n=10):
        x,d,v=centre
        return spin(label,mat,V,x,d,[(v+sin(i*.311)*r,cos(i*.311)*r) for i in (-5,-3,-1,1,3,5)],n)

    def bolt(centre,size=4,mat=brass):
        return beadpin('Rivet',mat,centre,size)

    def pipe(label,mat,pts,w=4.2,n=12,bend=0):
        # Join the stations on a circular rail with a single swept section.
        path=[P(*p) for p in pts]
        if bend and len(path)>2:
            points=[path[0]]
            for i in range(1,len(path)-1):
                p=path[i]
                a,b=path[i-1]-p,path[i+1]-p
                start=p+min(bend,.46*a.length)*a.normalized()
                end=p+min(bend,.46*b.length)*b.normalized()
                for u in (0,.2,.4,.6,.8,1):points.append(start.lerp(p,u).lerp(p.lerp(end,u),u))
            path=points+[path[-1]]
        rings=[]
        e=(path[1]-path[0]).orthogonal().normalized()
        for i,p in enumerate(path):
            a=path[max(0,i-1)]
            b=path[min(len(path)-1,i+1)]
            v=((b-p).normalized()+(p-a).normalized()).normalized()
            t=v.cross(e).normalized()
            e=t.cross(v).normalized()
            rings.append([p+w*(e*cos(j*tau/n)+t*sin(j*tau/n)) for j in range(n)])
        return m.loft(label,mat,rings,smooth=True)

    return spin,cylinder,tube,bead,box,beadpin,bolt,pipe
