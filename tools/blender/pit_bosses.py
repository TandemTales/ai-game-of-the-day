"""The three Core Crisis pit bosses, authored against bosses.webp.
blender -b -t 8 --python-exit-code 5 -P tools/blender/pit_bosses.py -- --proof
Pass --cells for the in-game renders, followed by pit-atlas.cjs.
"""
import sys
from pathlib import Path
from math import sin,cos,sqrt,tau,pi,acos,asin,atan2,radians
from mathutils import Vector,Matrix
sys.path.insert(0,str(Path(__file__).resolve().parent))
from collier import (m,scene,bpy,args,BUILD,P,xyz,clamp,ease,part,rotation,about,
    paint,rail,ebonite,porcelain,toolmarks,wire,spindle,cap,sphere,rounded,
    X,D,V,spin,cyl,bead,box,tube,pipe,bolt)

m.name='pit-bosses'
iron=paint('Manganese','747372',rail)
armor=paint('Anthracite','5a5959',rail)
polish=paint('Titanium','a39a93',rail)
ebony=paint('Lampblack','24201f',ebonite)
inside=paint('Ink','0c0708',ebonite)
gilt=paint('Brass','f0ad4f',rail)
bronze=paint('Burnished','b98752',rail)
burn=paint('Rosso','e6260a',porcelain,.32)
lava=paint('Laser','ed2001',porcelain,.664)
white=paint('Arc','ff7807',porcelain,.923)
gold=paint('Safety','ffbb27')
for mat in [iron,armor,polish,gilt,gold,bronze]:toolmarks(mat,.37)
def pivot(label,at,parent='Root'):
    m.bone(label,P(*at),[],parent)
def dial(label,axis,a,v,base,direction,rad):
    def c(mat,r,lo,hi):
        cyl(label,mat,axis,a,v,base+direction*lo,base+direction*hi,r,1.5,32)
    c(ebony,rad,0,6)
    c(polish,rad*.92,4,8)
    c(armor,rad*.81,7,10)
    c(bronze,rad*.58,8,13)
    c(gilt,rad*.49,12,15)

def stripes(label,x,d,v,r,h,count):
    # Wrapped 50% duty cycle bands.
    cyl(label,ebony,V,x,d,v-h/2,v+h/2,r,1,48)
    for j in range(count):
        rows=[]
        for i in range(5):
            y=h*(i/4-.5)
            edge=[]
            for k in range(6):
                a=(j+k*.1)*tau/count-.7*y/r
                edge.append((sin(a),cos(a)))
            rows.append([P(x+t*b,d+t*c,v+y) for t,points in [(r+.6,edge),(r-2,edge[::-1])] for b,c in points])
        m.loft('Chevron',gold,rows,smooth=True)

def vents(x,d,v,r,height,width,angles):
    for a in angles:
        pts=[(x+r*sin(a),d+r*cos(a),v+side*(height*.5-width)) for side in [-1,1]]
        pipe('Vent',inside,pts,width,10)
        for p in pts:sphere('Fillet',inside,p,width,10)

def arcs(v,r,a0,a1,lat,w=1.55):
    wire('Panel line',ebony,[P((r-.48)*sin(a)*cos(lat), (r-.48)*cos(a)*cos(lat),
        v+(r-.48)*sin(lat)) for a in [a0+(a1-a0)*i/60 for i in range(61)]],w)

def seam(v,r,a,low=-1.55,high=1.56):
    wire('Shell seam',ebony,[P((r-.52)*sin(a)*cos(lat),(r-.52)*cos(a)*cos(lat),
        v+(r-.52)*sin(lat)) for lat in [low+(high-low)*i/46 for i in range(47)]],1.63)

def hood(v,d,r,sign):
    # Moving blast door traced on a sphere, with a rolled horizontal lip.
    def row(t):
        line=[]
        for j in range(57):
            phi=(j-28)*1.279/28
            x=r*sin(phi)
            n=cos(phi)
            a=asin(min(.947,.301/max(.001,n)))
            alpha=a+(1.54-a)*t
            line.append(P(x,d+r*n*cos(alpha),v+sign*r*n*sin(alpha)))
        return line
    o=m.loft('Shutter',armor,[row(i/23) for i in range(24)],smooth=True)
    wire('Lid',polish,row(0),1.88,10)

def light(v,d,r):
    for label,mat,at,size in [('Retina',burn,.12,1),('Arc',lava,.461,.82),('Hotspot',white,.654,.497)]:
        rounded(label,mat,(0,d+r*at,v),r*size,r*.51*size,r*size,48,28)
    rounded('Glint',white,(.094*r,d+.84*r,v-.337*r),.16*r,.067*r,.1*r,24)

def watcher():
    v=171
    pivot('Watcher',(0,0,v))
    sphere('Pressure shell',iron,(0,0,v),107,72)
    arcs(v,107,.74,tau-.74,0)
    seam(v,107,pi)
    for s in [-1,1]:
        for o in [-1,1]:
            line=[]
            for j in range(30):
                a=.632+.924*j/29
                l=o*(.466+.314*ease(0,29,j))
                line.append(P(s*106.32*cos(l)*sin(a),106.32*cos(l)*cos(a),v+106.32*sin(l)))
            wire('Seam',ebony,line,1.87)
            bolt((s*79,o*34,v+64),4.3,bronze)
        bolt((s*3,11,65),4,gilt)
    cyl('Sump',bronze,V,0,0,263,277,55,4,48)
    spin('Grating',iron,V,0,0,[(275,49),(282,44),(289,36),(295,22),(297,6)],52)
    vents(0,0,286,36,14,3.56,[i*tau/19 for i in range(19)])
    cyl('Battery',ebony,D,0,v,-101,-79,66,2,56)
    cyl('Battery',iron,D,0,v,-111,-82,62,6,60)
    for a in range(4):bolt((54*sin(a*pi/2),-111,v+54*cos(a*pi/2)),5,gilt)
    cyl('Gasket',ebony,D,0,v,64,90,82,3,72)
    tube('Socket',bronze,D,0,v,64,98,66,79,3,76)
    bead('Highlight',polish,D,0,v,97,73,3.8,76)
    sphere('Inner void',inside,(0,71,v),57,48)
    light(v,93,50)
    for s in [-1,1]:
        part('Watcher')
        x=s*155
        cyl('Rod',iron,X,0,181,s*99,s*132,14)
        for i in [106,122]:
            cyl('Shock',bronze,X,0,181,s*(i-4),s*(i+5),17,2)
        pivot('Turbine'+str(s),(s*114,0,181),'Watcher')
        spin('Turbofan',iron,V,x,0,[(143,1),(145,19),(150,37),(152,40),(181,40),
                (200,36),(230,24),(234,20)],52)
        stripes('Caution',x,0,173,40,27,8)
        for y in [155,188,234]:
            bead('Rim',bronze if y>200 else polish,V,x,0,y,22 if y>200 else 39,2.68)
        vents(x,0,219,27.8,17,3.02,[tau*i/16 for i in range(16)])
        cyl('Sleeve',armor,V,x,0,231,244,22)
        cyl('Jet',bronze,V,x,0,242,267,17)
        cyl('Afterburner',lava,V,x,0,252,269,11)
        bolt((x,15.5,261),8,lava)
        pivot('Door'+str(s),(0,90,v),'Watcher')
        hood(v,90,68,s)


def cheek(label,mat,x,width,profile,edge=0):
    # Extrusion in the transverse direction; dimensions on the profile.
    return m.loft(label,mat,[[P(x+s*width*.5,d,v) for d,v in profile] for s in [-1,1]],edge)
def track(t):
    a=188
    r=42
    perimeter=2*a+2*pi*r
    u=(t%1)*perimeter
    if u<a:return u-113,623,0
    u-=a
    if u<pi*r:
        b=u/r
        return 75+r*sin(b),665-r*cos(b),b
    u-=pi*r
    if u<a:return 75-u,707,pi
    b=pi+(u-a)/r
    return -113+r*sin(b),665-r*cos(b),b
def shoe(t):
    d,v,a=track(t)
    return Matrix.Translation(P(0,d,v))@Matrix.Rotation(a,4,'X')

def blade(mat,s):
    # Graduated sections through a forged claw. Lift follows the curve
    # of the back of the blade and falls to a sharp chopping point.
    outline=[(69,391,21,19),(80,388,25,20),(92,389,26,20),(104,392,22,19),
             (116,397,18,17),(126,402,14,15),(136,410,9,12),
             (147,422,5,8),(154,435,2.1,4),(155,437,.2,1)]
    def ring(x,d,v,r,u):
        return [P(x+u*k,d,v+r*j) for k,j in [(-1,-.5),(-.82,-1),(.82,-1),(1,-.5),
                  (1,.5),(.82,1),(-.82,1),(-1,.5)]]
    upper=s<0
    if not upper:outline=[(a-9,887-b,c*.61,d) for a,b,c,d in outline]
    m.loft('Talon',mat,[ring(s*32,d,v,r,u) for d,v,r,u in outline],2.9,True)
    wire('Ground edge',polish,[P(s*32,d,v-s*r) for d,v,r,u in outline[2:]],1.25)

def crane():
    pivot('Crawler',(0,-19,665))
    box('Sump',armor,(0,-18,665),(203,182,61),12)
    box('Crossbar',iron,(0,-22,631),(239,241,51),14)
    for s in [-1,1]:
        x=101*s
        part('Crawler')
        box('Inset',ebony,(x,-19,665),(46,191,76),9)
        for d in [-113,75]:
            cyl('Track',ebony,X,d,665,x-23,x+23,40,4)
        for i in range(4):
            d=-113+i*62.65
            cyl('Wheel',iron,X,d,665,x-24,x+24,30,4)
            dial('Hub',X,d,665,x+21*s,s,23)
        for j in range(24):
            pivot('Tread%d.%d'%(s,j),(x,*track(j/24)[:2]),'Crawler')
            o=box('Track shoe',armor,(x,0,256),(53,24,14),2.5)
            o.data.transform(shoe(j/24))
            o=box('Traction',iron,(x,0,251),(48,21,5),1.25)
            o.data.transform(shoe(j/24))
    part('Crawler')
    cheek('Hood',iron,0,168,[(-161,635),(-166,591),(-146,558),(-119,545),(-72,546),
              (-43,555),(-29,542),(6,540),(37,573),(74,583),(90,616),(77,635)],10)
    box('Bumper',iron,(0,85,605),(172,29,53),11)
    for s in [-1,1]:
        x=s*85
        cheek('Plate',armor,x,16,[(-160,611),(-154,574),(-125,554),(-22,554),(-6,573),(-6,614)],6)
        cheek('Plate',armor,x,12,[(-6,574),(68,588),(85,615),(-6,615)],4)
        for v in [582,595]:box('Slot',inside,(s*93,-46,v),(4,39,7),1.4)
        for i in range(2):
            d=-148+36*i
            cheek('Stripe',gold,94*s,2,[(d,590),(d+18,590),(d+50,559),(d+32,559)])
        for d in [39,-153]:
            for i in [-1,1]:bolt((s*76,d,609+7*i),6,gilt)
        box('Fender',iron,(x,-4,609),(24,198,20),5)
        bolt((s*65,99,613),7,gilt)
        bolt((s*97,72,604),6,gilt)
    box('Grille',ebony,(0,97,603),(63,14,12),3)
    box('Plate',ebony,(0,105,654),(124,22,42),7)
    for k in [-1,0,1]:
        x=k*37
        verts=[(x-26,666),(x-7,666),(x+19,638),(x,638)]
        m.loft('Mark',gold,[[P(q,d,v) for q,v in verts] for d in [112,117]])
    a=(0,-22,550)
    b=(0,27,557)
    cap('Light housing',armor,a,b,-.22,.91,31,34)
    cap('Reflector',polish,a,b,.58,1.04,34,31)
    cap('Rim',bronze,a,b,1,1.14,26,25)
    light(556,20,22)
    box('Tail panel',armor,(0,-155,583),(144,16,46),9)
    for v in [575,586]:
        box('Tail light',burn,(0,-164,v),(77,4,8),1.6)
    cyl('Deck',armor,V,0,-87,529,558,47,7,44)
    box('Seat',iron,(0,-86,519),(59,61,53),10)
    cyl('Shoulder',iron,X,-87,501,-37,37,35,5,56)
    for s in [-1,1]:dial('Bearing',X,-87,501,34*s,s,27)

    pivot('Boom',(0,-87,501),'Crawler')
    profile=[(-104,475),(-65,430),(19,382),(46,411),(-34,470),(-58,508)]
    cheek('Elbow beam',armor,0,42,profile,6.4)
    for s in [-1,1]:
        cheek('Inset',ebony,21*s,4,[(-78,465),(-52,434),(-14,410),(1,433),(-56,477)],2)
        for i in range(2):
            d=-65+29*i
            v=442-18*i
            cheek('Chevron',gold,24*s,3,[(d,v),(d+16,v-10),(d+10,v+21),(d-6,v+31)])
    pivot('Slide',(0,38,398),'Boom')
    cap('Ram',polish,(0,-87,501),(0,38,398),.025,1.03,15,15)
    for s in [-1,1]:
        part('Slide')
        cap('Cylinder',bronze,(s*10,-87,501),(s*10,38,398),.013,.904,7)
        cyl('Fulcrum',iron,X,38,398,s*4,s*23,33,5,48)
        dial('Fulcrum',X,38,398,s*21,s,28)
        pivot('Jaw'+str(s),(0,38,398),'Slide')
        cyl('Jaw hub',bronze,X,38,398,s*22,s*32,22,4)
        if s<0:
            cheek('Coupler',armor,s*29,21,[(37,386),(76,372),(90,416),(49,423)],4)
        else:
            cheek('Coupler',armor,s*29,21,[(29,405),(54,389),(92,494),(66,485)],7)
        blade(iron,s)
        dial('Pin',X,78,401 if s<0 else 482,s*39,s,15)



def leg_joint(i):
    if i==0:return (0,-73,1061)
    return (i*78,58,1057)

def foreman():
    v=970
    pivot('Foreman',(0,0,v))
    sphere('Orb',armor,(0,0,v),120,76)
    arcs(v,120,.561,tau-.561,-.018,2.11)
    for s in [-1,1]:
        seam(v,120,s*.604)
        seam(v,120,s*2.52)
        for j in range(2):
            patches=[]
            for k in range(4):
                t=k/3
                band=[]
                for n in range(8):
                    lon=1.02+.38*n/7
                    lat=-.258+j*.225+t*.209-(lon-1)*.674
                    band.append(P(s*121.4*cos(lat)*sin(lon),121.4*cos(lat)*cos(lon),v+121.4*sin(lat)))
                patches.append(band+[q.lerp(P(0,0,v),.04) for q in reversed(band)])
            m.loft('Safety',gold,patches,smooth=True)
        cyl('Flange',ebony,X,0,v,s*90,s*125,68,3,62)
        cyl('Badge',polish,X,0,v,s*97,s*126,60,3,60)
        cyl('Panel',iron,X,0,v,s*104,s*129,56,7,62)
        box('Groove',ebony,(s*128,0,v),(5,107,4),1.3)
        box('Slot',ebony,(s*128,19,v+3),(6,47,8),2.8)
        for d in [-69,77]:
            for y in [-47,-11]:bolt((s*84,d,v+y),6,bronze)
        for i in range(3):
            # Enamel warning marks laid on the spherical shell.
            def corner(t,j):
                lat=-.613+i*.163+j*.151-t*.112
                lon=2.07+t*.278
                return P(s*121.2*cos(lat)*sin(lon),121.2*cos(lat)*cos(lon),v+121.2*sin(lat))
            patches=[]
            for j in [0,.25,.5,.75,1]:
                a=[corner(t,j) for t in [0,.25,.5,.75,1]]
                patches.append(a+[q.lerp(P(0,0,v),.04) for q in reversed(a)])
            m.loft('Warning',gold,patches,smooth=True)
    box('Apron',armor,(0,83,1048),(76,42,62),9)
    for x in [-16,-5,6,17]:box('Grille',inside,(x,104,1056),(6,6,22),2)
    tube('Gasket',ebony,D,0,v,87,118,46,72,3,76)
    tube('Housing',gilt,D,0,v,91,131,47,67,5,72)
    tube('Socket',bronze,D,0,v,118,134,42,53,2,60)
    bead('Socket',inside,D,0,v,132,41,3,64)
    for i in range(8):
        a=i*pi/4
        bolt((58*sin(a),130,v+58*cos(a)),4.3,bronze)
    light(v,111,39)
    for s in [-1,1]:
        pivot('Eclipse'+str(s),(0,108,v),'Foreman')
        hood(v,103,47,s)
    part('Foreman')
    cyl('Fan',ebony,D,0,v,-121,-91,64,2,60)
    cyl('Fan',iron,D,0,v,-124,-108,57,3,56)
    for i in range(3):box('Vent',inside,(0,-124,v+(i-1)*15),(57,6,9),3)
    cyl('Turret foot',gilt,V,0,0,849,868,38,4)
    pivot('Mortar',(0,0,848),'Foreman')
    box('Plinth',armor,(0,0,842),(84,76,25),7)
    box('Bar',iron,(0,0,816),(56,106,47),7)
    for s in [-1,1]:
        x=s*29
        cyl('Barrel',armor,D,x,813,-71,71,24,5)
        cyl('Saddle',iron,D,x,813,-55,23,28,5,44)
        for y in [-4,6]:box('Vent',inside,(s*56,-14,813+y),(6,51,6),2.1)
        for d in [28,-53]:cyl('Collar',bronze,D,x,813,d-3,d+4,27,2)
        tube('Muzzle',gilt,D,x,813,45,72,17,26,2.5,40)
        tube('Sleeve',inside,D,x,813,49,73,12,19)
        cyl('Firing chamber',lava,D,x,813,62,71,14)
        rounded('Fuze',lava,(x,68,813),8.2,4,8.2)

    for i in [-1,0,1]:
        root=leg_joint(i)
        stem=(i*118,99 if i else -103,1098)
        knuckle=(i*145,126 if i else -112,1137)
        tip=(i*151,142 if i else -129,1198)
        part('Foreman')
        sphere('Socket',ebony,root,39)
        pivot('Limb'+str(i),root,'Foreman')
        sphere('Joint',iron,root,34)
        cap('Thigh',iron,root,stem,.17,1.21,32,29)
        cap('Shackle',gilt,root,stem,.68,1.051,33,30)
        if i:
            for s in [-1,1]:
                dial('Pin',D,root[0],root[2],root[1]+s*37,s,23)
                dial('Pin',X,root[1],root[2],root[0]+s*34,s,21)
        cap('Knee',iron,stem,knuckle,-.04,1.08,28,22)
        cap('Join',ebony,stem,knuckle,.925,1.082,22.6,22.6)
        if i:bolt((i*131,142,1122),6,gilt)
        pivot('Point'+str(i),knuckle,'Limb'+str(i))
        spindle('Point',iron,knuckle,tip,[(-.156,18),(.053,23.4),(.33,19.2),(.967,7.25),(1.02,4.1)],10)


def animate():
    m.rig()
    scene.frame_end=112
    scene.render.fps=24
    for k,tag in [(1,'Line-up'),(5,'Patrol'),(29,'Shutters'),(49,'Low grab'),
                  (69,'High grab'),(89,'Dive')]:
        scene.timeline_markers.new(tag,frame=k)
    bones=m.armature.pose.bones
    previous={}
    for bone in bones:
        bone.rotation_mode='QUATERNION'
    def key(name,matrix):
        bone=bones[name]
        rest=bone.bone.matrix_local
        basis=rest.inverted() @ matrix @ rest
        shift,q,scale=basis.decompose()
        if name in previous and previous[name].dot(q)<0:q.negate()
        previous[name]=q
        bone.location=shift
        bone.rotation_quaternion=q
        bone.scale=scale
        for prop in ['location','rotation_quaternion','scale']:
            bone.keyframe_insert(prop,frame=f,group=name)
    def rotate(name,x=0,y=0,z=0,delta=(0,0,0)):
        R=rotation('Z',z) @ rotation('Y',y) @ rotation('X',x)
        key(name,Matrix.Translation(Vector(delta)) @ about(m.bones[name],R))

    for f in range(1,113):
        t=(f-5)/24
        a=tau*t
        patrol=5<=f<29
        iris=ease(29,48,f) if 29<=f<49 else 0
        airborne=89<=f
        seize=(f-89)/23 if airborne else 0
        reach=sin(seize*pi)
        rotate('Watcher')
        rotate('Crawler')
        rotate('Foreman')
        rotate('Mortar',-3*sin(a) if patrol else 0,0,5*sin(a) if patrol else 0)
        for s in [-1,1]:
            rotate('Door'+str(s),s*49*iris)
            rotate('Eclipse'+str(s),s*(54 if f==1 or airborne else 52*iris))
            rotate('Turbine'+str(s),8*s*sin(a) if patrol else 0)
        for i in [-1,0,1]:
            sway=sin(a+i*2.1) if patrol else 0
            swing=4*sway-(39 if i else 13)*sin(seize*tau)
            rotate('Limb'+str(i),swing,-i*8*reach+sway*3)
            rotate('Point'+str(i),-6*sway+-18*reach)
        # Tread centres are equidistant along two straights and two
        # semicircular end wheels. One pitch of travel makes one loop.
        for i in range(24):
            placement=shoe((i+(t if patrol else 0))/24)@shoe(i/24).inverted()
            for s in [-1,1]:key('Tread%d.%d'%(s,i),placement)

        low=49<=f<69
        high=69<=f<89
        tick=(f-49)%20 if low or high else 0
        thrust=ease(3,9,tick)*ease(19,14,tick)
        pre=ease(0,3,tick)*ease(7,3,tick)
        # Extend the hydraulic ram along its own axis. A second joint
        # keeps the closing edge horizontal on both the high and low pass.
        tilt=(49 if low else -4)*thrust-8*pre
        boom=(2*sin(a) if patrol else 0)+tilt
        slide=(131 if low else 122)*thrust
        rotate('Boom',boom)
        along=(P(0,38,398)-P(0,-87,501)).normalized()
        key('Slide',Matrix.Translation(along*slide))
        for s in [-1,1]:
            spread=(1.8*sin(a) if patrol else 0)+8*pre-7*thrust
            rotate('Jaw'+str(s),((1 if low else -19)*thrust-tilt*.5)+s*spread)
    scene.frame_set(1)


def shoot():
    scene.frame_set(1)
    m.studio(620,lights=[
        ('Key',(.53,-.82,.96),83,'fff4e8'),('West',(-.97,-.46,.59),54,'fff5eb'),
        ('Softbox',(-.3,-1.09,.22),16,'fff4e8'),('Back',(0,1.1,.88),79,'ffe9d4'),
        ('Bottom',(.02,-.3,-.66),12,'ffc790')])
    scene.world.color=(.33,.286,.25)
    scene.view_settings.view_transform='Standard'
    scene.view_settings.look='None'
    scene.view_settings.exposure=-.39
    camera=scene.camera
    camera.data.clip_end=8000
    bpy.ops.wm.save_as_mainfile(filepath=str(BUILD/'pit-bosses.blend'),compress=True)
    lamps=[(o,o.location.copy()) for o in scene.objects if o.type=='LIGHT']
    scene.render.use_persistent_data=True
    scene.render.image_settings.compression=12
    def snap(label,frame,aim,angle,elev,w,h,span,samples):
        scene.frame_set(frame)
        center=P(*aim)
        for lamp,p in lamps:lamp.location=center+p
        eye=Vector((sin(angle)*cos(elev),-cos(angle)*cos(elev),sin(elev)))
        camera.location=center+eye*2100
        camera.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
        camera.data.ortho_scale=span
        scene.render.resolution_x=w
        scene.render.resolution_y=h
        scene.cycles.samples=samples
        scene.render.filepath=str(BUILD/('pit-'+label+'.png'))
        bpy.ops.render.render(write_still=True)
    if '--proof' in args:
        scene.world.use_nodes=True
        nt=scene.world.node_tree
        mix=nt.nodes.new('ShaderNodeMixRGB')
        mix.inputs[1].default_value=(.33,.286,.25,1)
        mix.inputs[2].default_value=(1.344,1.247,1.101,1)
        nt.links.new(nt.nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray'],mix.inputs[0])
        nt.links.new(mix.outputs[0],nt.nodes['Background'].inputs[0])
        scene.render.film_transparent=False
        for label,a in [('front',0),('profile',-pi*.5),('rear',pi)]:
            for obj in m.parts:obj.hide_render=False
            snap(label,1,(0,0,627),a,0,434,1254,1254,8 if '--draft' in args else 25)


    # Render only one machine group at a time.
    def solo(name):
        for obj in m.parts:
            bone=obj.vertex_groups[0].name
            while m.parents[bone]!='Root':bone=m.parents[bone]
            obj.hide_render=bone!=name
    if '--test' in args:
        for name,d,v,degrees,span,frames in [
            ('Watcher',0,171,57,400,[5,41,48]),
            ('Crawler',22,505,78,552,[5,52,55,59,65,76,79]),
            ('Foreman',42,994,51,560,[1,5,94,100,103])]:
            solo(name)
            for f in frames:
                snap(name+str(f),f,(0,d,v),radians(degrees),0,384,384,span,8)

    if '--cells' in args:
        scene.render.film_transparent=True
        for name,d,v,degrees,span,frames in [
            ('Watcher',0,171,57,400,list(range(5,29,2))+list(range(29,49))),
            ('Crawler',22,505,78,552,list(range(5,29,2))+list(range(49,89))),
            ('Foreman',42,994,51,560,list(range(5,29,2))+list(range(29,49))+list(range(89,113)))]:
            solo(name)
            for i,f in enumerate(frames):
                snap(name.lower()+'-'+str(i),f,(0,d,v),radians(degrees),0,368,368,span,13)

        # Trace the two leading teeth of the open bucket with the same
        # camera as the game. Keep a rounded tolerance around the points
        # so a near miss through the concave back of the claw stays safe.
        import json
        paths=[]
        for start in [49,69]:
            poses=[]
            for i in range(20):
                scene.frame_set(start+i)
                samples=[]
                for s,d,v in [(-1,155,437),(-1,129,404),(1,146,450),(1,120,483)]:
                    bone=m.armature.pose.bones['Jaw'+str(s)]
                    p=bone.matrix@bone.bone.matrix_local.inverted()@P(32*s,d,v)
                    pixels=356/552
                    x=(p.x*cos(radians(78))+(p.y+22)*sin(radians(78)))*pixels
                    y=(256-p.z-505)*pixels
                    samples.append((x,y))
                x,y=zip(*samples)
                poses.append([round((max(a)+min(a))/2) for a in (x,y)]+
                    [round(max(a)-min(a)+12) for a in (x,y)])
            paths.append(poses)
        (BUILD/'pit-jaws.json').write_text(json.dumps(paths))


watcher()
crane()
foreman()
animate()
shoot()
