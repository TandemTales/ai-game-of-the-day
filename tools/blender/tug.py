"""Ironwake • dockyard lifter. The coordinates follow the front and side elevations.
Positive Y points forward and H is measured down the drawing from the top.
"""
from math import pi, sin, cos, atan2, degrees
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).parent))
from atelier import Model, RESCUE_LIGHTS, color

m = Model('tug')
orange = m.material('Dock orange', 'f16409', .38, .32)
ochre = m.material('Old paint', 'a73a08', .42, .43)
enamel = m.material('Baked enamel', 'ff730d', .25, .36)
ivory = m.material('Chevron', 'fff0d2', .12, .4)
edge = m.material('Worn edges', 'deab7f', .66, .3)
base = m.material('Iron', '383438', .57, .41)
black = m.material('Gunmetal', '2d2a2c', .52, .35)
rubber = m.material('Boot tread', '14121a', .18, .57)
steel = m.material('Bare steel', '82746a', .73, .36)
chrome = m.material('Hydraulics', 'c5b69f', .65, .3)
dark = m.material('Carbon', '120e19', .07, .4)
blue = m.material('Plasma jacket', '00afc6', .23, .36, .55)
aqua = m.material('Reactor core', '00eaff', .11, .28, 1.08)
yellow = m.material('Impact heaters', 'ff9a0d', .32, .26, .9)
hot = m.material('Impact coils', 'ffad05', .3, .25, .76)


def h(k):
    return 447-k


def pt(x,y,k):
    return (x,y,h(k))


def ring(x,y,k,w,d,b):
    b = min(b,w*.48,d*.48)
    a,c = w/2,d/2
    return [pt(x+u,y+v,k) for u,v in [(a-b,c),(-a+b,c),(-a,c-b),(-a,-c+b),
                                        (-a+b,-c),(a-b,-c),(a,-c+b),(a,c-b)]]


def box(name,mat,x,y,k,w,d,t,bev=3):
    return m.loft(name,mat,[ring(x,y,k+dz,w,d,bev*1.7) for dz in [-t/2,t/2]],bev)


def plate(name,mat,outline,back,front,b=2):
    return m.loft(name,mat,[[pt(x,y,k) for x,k in outline] for y in [back,front]],b)


def slab(name,mat,x1,x2,profile,b=2):
    return m.loft(name,mat,[[pt(x,y,k) for y,k in profile] for x in [x1,x2]],b)


def pin(mat,a,b,r,sides=12):
    return m.spindle('Rod',mat,pt(*a),pt(*b),r,sides)


def bolt(x,y,k,side=1,r=5):
    for mat,d,radius in [(black,0,r+1),(steel,2,r),(chrome,4,r*.57)]:
        pin(mat,(x,y+side*d,k),(x,y+side*(d+3),k),radius,6)


def pipe(positions,r=9,mat=steel):
    for a,b in zip(positions,positions[1:]):
        pin(mat,a,b,r)
    for a in positions[1:-1]:
        m.gem('Bend',mat,pt(*a),(r,r,r),10)


def elbow(x,y,k,dx,dz,r=17,thick=9):
    # Quarter circle in a plane parallel to the front of the cab.
    angles=[i*pi/16 for i in range(9)]
    return m.loft('Elbow',steel,[[pt(x+dx*(r+thick*cos(q))*cos(a), y+thick*sin(q),
        k+dz*(r+thick*cos(q))*sin(a)) for q in [j*pi/6 for j in range(12)]] for a in angles],smooth=True)


# The keyframed walk is a loop on frames 5–29. Frames 1–4 ease into the gait,
# 29–33 settle, 33–41 show the ram punch and 41–49 show the cannon recoil.
still = [(f,(0,0,0),(0,0,0)) for f in [1,33,49]]
m.bone('Axle',pt(0,0,451),still)
box('Axle housing',black,0,0,482,212,166,67,11)
plate('Differential',base,[(-57,462),(57,462),(31,551),(-31,551)],-55,76,5)
plate('Differential access',steel,[(-41,466),(41,466),(25,533),(-25,533)],76,80,2)
plate('Differential cover',base,[(-39,466),(39,466),(24,529),(-24,529)],81,84,2)
for side,leg in [(1,'R'),(-1,'L')]:
    x=side*86
    pin(black,(side*70,0,501),(side*137,0,501),47,18)
    pin(steel,(side*129,0,501),(side*144,0,501),31,16)
    pin(black,(side*135,0,501),(side*146,0,501),20)
    lift,steps=[],[]
    for f in range(5,30,2):
        a=(f-5)*pi/12
        travel=side*48*sin(a)
        up=24*max(0,side*cos(a))**2
        rotation=degrees(atan2(travel,98-up))
        lift.append((f,(rotation,0,0),(0,0,0)))
        steps.append((f,(-side*5*sin(a)*up/24,0,0),(0,travel,up)))
    m.bone('Shock'+leg,pt(x,0,506),sorted(still+lift),parent='Axle')
    sideplate=[(side*u,v) for u,v in [(47,504),(112,488),(129,549),(116,564),(61,571)]]
    plate('Thigh collar',ochre,sideplate,-76,79,4)
    plate('Thigh armor',orange,sideplate,-80,83,3)
    for d in [-1,1]:
        plate('Recess',ochre,[(side*a,z) for a,z in [(66,529),(116,521),(123,555),(75,564)]],80*d,84*d,3)
        plate('Piston slot',black,[(side*a,z) for a,z in [(70,534),(114,527),(120,550),(77,557)]],84*d,86*d,2)
        bolt(side*86,85*d,514,d,3)
    pin(black,(x,0,508),(side*99,0,557),34)
    for dx in [-1,1]:
        pin(black,(x,dx*60,530),(side*101,dx*56,560),23)
        pin(chrome,(x,dx*60,537),(side*107,dx*52,633),18)
        pin(steel,(x,dx*59,534),(side*96,dx*56,553),18)
    m.bone('Boot'+leg,pt(side*112,0,615),sorted(still+steps),parent='Axle')
    u=side*112
    box('Ankle',black,u,0,631,95,94,61,8)
    box('Ankle insert',orange,u,12,622,82,168,57,7)
    pin(steel,(u-20,94,604),(u+20,94,604),13)
    for dx in [-1,1]:
        xx=u+dx*42
        for i,(r,mat) in enumerate([(40,black),(32,steel),(25,black),(21,steel)]):
            pin(mat,(xx+dx*i*4,0,619),(xx+dx*(i+1)*4,0,619),r,10)
    # Toe and heel have separate soles with a gap to flex on uneven decking.
    for y,depth in [(84,191),(-58,88)]:
        box('Tread',rubber,u,y,749,194,depth,21,4)
        m.loft('Boot sole',base,[ring(u,y,z,w,d,13) for z,w,d in
               [(755,202,depth),(722,196,depth-6),(710,178,depth-12)]],3)
        for j in [-1,1]:
            box('Cleat',black,u+j*91,y,740,21,depth-19,40,3)
        box('Step',black,u,y-21,705,147,depth-55,35,7)
        box('Sole trim',steel,u,y,714,172,depth-11,5,2)
    m.loft('Toe guard',orange,[ring(u,y,k,w,d,18) for k,y,w,d in
           [(710,93,178,148),(668,88,159,135),(645,78,146,112)]],3)
    # A masked diagonal of white paint over the bevelled toe.
    def front(y,k):
        return 134+(k-645)*(21.5/23) if k<=668 else 155.5+(k-668)*11.5/42
    for ka,kb in [(646,668),(668,706)]:
        m.mesh('Toe stripe',ivory,[pt(u+side*(j+(.91*(k-646))),front(0,k)+1.75,k)
               for k,j in [(ka,-18),(ka,20),(kb,20),(kb,-18)]],[(0,1,2,3)])
    for j in [-1,1]:
        bolt(u-j*51,149,663,r=4)
        slab('Side plate',ochre,u+j*78,u+j*83,[(-36,652),(17,658),(25,694),(-65,694),(-60,680)],2)
    box('Heel plate',ochre,u,-59,686,155,80,45,5)

# A yaw bearing separates walking direction from upper-body aim.
cab_keys=[(1,(0,0,0),(0,0,0)),(33,(0,0,0),(0,0,0)),
          (37,(0,0,-6),(0,0,0)),(41,(0,0,0),(0,0,0)),(49,(0,0,0),(0,0,0))]
for f in range(5,30,2):
    a=(f-5)*pi/12
    cab_keys.append((f,(0,2*sin(a),-4*sin(a)),(0,0,4*cos(2*a))))
m.bone('Cab',pt(0,0,455),sorted(cab_keys))
m.lathe('Turntable',black,[(h(k),r) for k,r in [(435,108),(439,114),(454,114),(459,109)]])
box('Engine block',black,0,0,342,276,218,218,22)
box('Chassis',base,0,-6,344,257,236,186,13)
box('Battery tray',black,0,-12,431,238,232,48,9)
for side in [-1,1]:
    x=side*94
    box('Shoulder frame',black,x,7,337,76,221,190,10)
    box('Hood latch',orange,side*89,68,258,36,92,31,5)
    box('Bumper',base,x,70,432,43,105,26,3)
    box('Tie',steel,x,123,432,13,5,24,1)
    for j in range(3):
        box('Inlet',dark,x,84,300+j*19,36,70,10,1)

# Inset cab and luminous windshield.
plate('Hatch',orange,[(-70,217),(-41,180),(41,180),(70,217),(70,259),(46,277),
      (-46,277),(-70,259)],-34,92,4)
box('Visor recess',black,0,94,235,125,52,49,8)
box('Visor gasket',base,0,119,235,100,9,24,4)
box('Glass',blue,0,125,235,91,9,16,3)
box('Glow',aqua,0,130,235,83,4,8,2)
plate('Brow',orange,[(-65,216),(-44,197),(44,197),(65,216)],80,130,2)
plate('Chin',orange,[(-61,250),(-48,274),(48,274),(61,250)],82,129,2)
for s in [-1,1]:
    box('Hatch lip',enamel,56*s,39,215,8,152,5,1)
    bolt(s*45,130,208,r=3)
# Chest shield, metal protection pipes and grab loop.
outline=[(-67,335),(-50,310),(50,310),(67,335),(67,391),(48,410),(37,410),(29,391),(-29,391),(-38,410),(-48,410),(-67,391)]
box('Badge',ochre,0,126,374,98,42,112,9)
plate('Chest casting',orange,outline,106,157,4)
pin(steel,(-67,139,289),(67,139,289),10)
pin(steel,(-33,130,461),(33,130,461),9)
for s in [-1,1]:
    bolt(s*49,157,339)
    elbow(66*s,139,308,s,-1,19,10)
    pin(steel,(85*s,139,308),(85*s,139,383),10)
    elbow(67*s,139,383,s,1,18,10)
    pin(steel,(49*s,130,407),(49*s,130,445),9)
    elbow(33*s,130,445,s,1,16,9)
    for k in [317,371]:
        pin(base,(85*s,139,k),(85*s,139,k+5),11)
    pin(chrome,(s*41,139,289),(s*46,139,289),11)
    pin(black,(s*18,130,461),(s*23,130,461),10)

# Rear reactor with its pair of exhaust stacks. Four heavy bands protect the glass.
box('Powerpack',black,0,-114,340,155,71,235,14)
box('Glazing',blue,0,-147,338,78,35,185,11)
box('Coolant',aqua,0,-164,339,55,5,163,2)
for k in [254,304,363,425]:
    box('Brace',base,0,-157,k,161,34,22,4)
    for s in [-1,1]:
        bolt(61*s,-174,k,-1,5)
for s in [-1,1]:
    x=s*54
    box('Chimney cover',base,x,-74,233,77,81,51,7)
    m.lathe('Smokestack',black,[(h(k),r) for k,r in
        [(235,32),(218,32),(211,32),(205,25),(201,23),(154,23),(148,24),(140,24)]],(x,-79),24)
    m.lathe('Rim',steel,[(h(k),r) for k,r in [(156,24),(154,27),(137,27),(135,24)]],(x,-79),20)
    pin(dark,(x,-79,137),(x,-79,134),19,20)
    pin(black,(s*73,-135,259),(s*73,-135,417),10)
    box('Bracket',black,s*101,-115,331,28,32,54,4)
    pin(steel,(s*101,-128,295),(s*101,-128,388),10)
    elbow(81*s,-128,388,s,1,20,10)
    pin(steel,(s*55,-128,408),(s*81,-128,408),10)
    pipe([(s*52,-24,464),(s*52,-133,464),(s*52,-140,440)],8)
    pipe([(s*52,-82,222),(s*52,-129,222),(s*69,-148,247)],10)
    box('Rear bumper',black,s*94,-93,433,52,77,38,3)
    bolt(94*s,-132,433,-1)

# Shoulder pauldrons are octagonal castings. The mid-band is aligned across bevels.
for s in [1,-1]:
    x=s*190
    box('Armature',black,x,1,336,73,106,160,12)
    pin(steel,(s*97,0,358),(s*238,0,358),43,8)
    pin(black,(s*128,0,358),(s*222,0,358),37,8)
    for direction in [1,-1]:
        for i,(r,mat) in enumerate([(35,black),(30,steel),(26,base),(20,black),(16,chrome)]):
            pin(mat,(s*130,direction*(106+i*6),362),(s*130,direction*(113+i*6),362),r,8)
    for i,(r,mat) in enumerate([(43,black),(38,steel),(32,base),(24,black),(20,steel)]):
        pin(mat,(s*(230+i*8),0,355),(s*(238+i*8),0,355),r,8)
    # Continuous curved upper armor. The longitudinal seams and chevron are
    # painted on the surface using the same profile as the underlying shell.
    def panel(k,offset=0):
        t=(k-216)/135
        center=179+18*t
        a=43+27*t+offset
        b=54+50*t+offset
        bevel=14+18*t
        return [pt(s*(center+u),v,k) for u,v in
          [(-a,b-12),(-a+8,b),(a-bevel,b),(a,b-bevel),(a,0),(a,-b+bevel),
           (a-bevel,-b),(-a+8,-b),(-a,-b+12)]]
    m.loft('Cowl',orange,[panel(216),panel(319),panel(349),panel(359,-16)],2)
    box('Shackle',ochre,s*150,0,216,24,60,13,2)
    box('Shackle edge',steel,s*150,0,210,18,54,4,1)
    for direction in [1,-1]:
        bolt(s*151,direction*67,236,direction,r=5)
    def stripe(j,t,k):
        a=panel(k,2.2)[j]
        b=panel(k,2.2)[(j+1)%8]
        return tuple(u*(1-t)+v*t for u,v in zip(a,b))
    top=[297,295,247,267,231,267,247,295,297,297]
    for j in range(8):
        for f in range(6):
            ts=[f/6,(f+1)/6]
            coords=[stripe(j,t,(1-t)*top[j]+t*top[j+1]+dz)
                    for t,dz in [(ts[0],0),(ts[1],0),(ts[1],34),(ts[0],34)]]
            m.mesh('Shoulder paint',ivory,coords,[(0,1,2,3) if s==1 else (3,2,1,0)])
    box('Upper arm',base,s*199,3,400,61,85,138,11)
    pin(steel,(s*177,0,451),(s*237,0,451),42,12)
    box('Piston',black,s*198,0,422,64,86,39,6)
    box('Link',steel,s*198,0,416,36,88,9,2)
    box('Lower lip',ochre,s*228,0,348,38,120,18,3)
    box('Upper plate',enamel,193*s,0,215,36,102,6,1)

# Oversized rear heat shield and service lines read between the pauldrons.
for s in [1,-1]:
    pipe([(s*140,-29,411),(s*139,-118,411),(s*115,-139,411),
          (s*103,-139,403),(s*103,-139,355)],8)
    pin(steel,(s*53,-135,223),(s*72,-138,251),11)
    pin(steel,(s*71,-138,258),(s*71,-138,377),6)
    for j in range(4):
        box('Service vent',black,s*92,4+12*j,240,47,6,11,1)
    # No collar intersects the slot at full extension.
    box('Elbow clevis',base,s*196,-18,437,89,60,86,5)
    bolt(s*197,-50,418,-1)
pin(steel,(-49,-137,466),(49,-137,466),8)

# Forward grapple. Hydraulic slide and fist are separately articulated.
for i in [1,2,3]:
    m.bone('Sleeve'+str(i),pt(-202,4,441),[(f,(angle,0,0),(0,dist*i/4,lift*i/4))
        for f,angle,dist,lift in [(1,0,0,0),(33,0,0,0),(35,0,-19,0),(37,12,252,51),
                                 (39,11,206,38),(41,0,0,0),(49,0,0,0)]],parent='Cab')
    pin(steel if i<3 else chrome,(-202,-29,440),(-202,53,440),36-4*i)
    pin(black,(-202,44,440),(-202,57,440),39-4*i)
m.bone('Ram',pt(-202,5,425),[(f,(angle,0,0),(0,dist,lift)) for f,angle,dist,lift in
    [(1,0,0,0),(33,0,0,0),(35,-6,-19,0),(37,9,252,51),(39,6,206,38),(41,0,0,0),(49,0,0,0)]],parent='Cab')
pin(black,(-205,-24,454),(-205,110,454),50)
box('Half glove',orange,-201,-21,471,109,59,63,6)
box('Half glove latch',ochre,-201,-51,472,92,5,45,3)
box('Fist',black,-208,52,488,122,157,108,17)
plate('Knuckle shield',orange,[(-140,489),(-143,447),(-170,414),(-244,414),
    (-269,450),(-272,496),(-253,507),(-164,506)],-40,120,5)
box('Elbow guard',orange,-206,7,432,58,82,61,6)
box('Glove grip',steel,-208,124,485,117,94,45,9)
for i in [-1,0,1]:
    x=-208+i*38
    box('Knuckle',base,x,111,529,37,103,87,7)
    box('Knuckle seal',black,x,161,525,33,17,50,5)
    box('Coil',yellow,x,171,525,27,9,35,3)
    box('Coil core',hot,x,176,525,21,4,26,2)
    bolt(x,161,559,r=3)
slab('Impact guard',orange,-281,-258,[(-19,469),(4,458),(92,470),(108,491),
    (89,550),(-4,532),(-19,496)],3)
for x in [-157,-255]:
    bolt(x,120,460)
m.bone('Bore',pt(202,-6,447),[(f,(angle,0,0),(0,d,0)) for f,angle,d in
    [(1,-12,0),(5,0,0),(33,0,0),(41,0,0),(43,4,-42),(45,1,-19),(49,-12,0)]],parent='Cab')
pin(black,(204,-64,456),(204,78,456),59,12)
pin(orange,(204,-47,456),(204,38,456),62,10)
pin(base,(204,-69,456),(204,-61,456),45,10)
pin(black,(204,-71,456),(204,-69,456),32,10)
pin(orange,(204,15,456),(204,115,456),72,10)
pin(enamel,(204,42,456),(204,77,456),75,10)
box('Sighting plate',orange,204,69,398,46,62,32,5)
box('Sighting bead',steel,204,95,384,18,7,6,1)
for s in [-1,1]:
    for k in [427,485]:
        pin(steel,(s*63+204,63,k),(s*73+204,63,k),10,6)
    bolt(204+s*41,115,417)
# Three stepped barrel sections with a recessed mouth and double iris.
for mat,r,start,end in [(black,40,101,289),(base,46,111,179),(steel,43,178,184),
        (base,46,185,234),(steel,42,234,242),(base,45,242,291),
        (steel,45,285,293),(dark,39,293,297),(blue,29,297,301),(aqua,22,301,302)]:
    pin(mat,(204,start,456),(204,end,456),r,22)

# Castings have burnished edges and chipped enamel. Edge tint is also
# transferred to the real-time mesh, while the studio shader has a finer grain.
import bpy
for paint,tint in [(orange,'ffbc6c'),(base,'a79c8d'),(black,'807369'),(ochre,'de976b'),(steel,'f3d9bb')]:
    paint['lip']=color(tint)
    nodes=paint.node_tree.nodes
    links=paint.node_tree.links
    coord=nodes.new('ShaderNodeTexCoord')
    grain=nodes.new('ShaderNodeTexNoise')
    grain.inputs['Scale'].default_value=.19
    grain.inputs['Detail'].default_value=3
    grain.inputs['Roughness'].default_value=.65
    grain.location=(-650,250)
    coord.location=(-860,250)
    links.new(coord.outputs['Object'],grain.inputs['Vector'])
    fade=nodes.new('ShaderNodeValToRGB')
    fade.location=(-370,210)
    ramp=fade.color_ramp
    ramp.elements[0].position=.21
    ramp.elements[0].color=tuple(x*.45 for x in paint.diffuse_color[:3])+(1,)
    ramp.elements[1].position=.61
    ramp.elements[1].color=paint.diffuse_color
    ramp.elements.new(.73).color=color('664738')
    links.new(grain.outputs['Fac'],fade.inputs['Fac'])
    bsdf=nodes.get('Principled BSDF')
    links.new(fade.outputs['Color'],bsdf.inputs['Base Color'])
    bump=nodes.new('ShaderNodeBump')
    bump.location=(-250,-120)
    bump.inputs['Distance'].default_value=.85
    bump.inputs['Strength'].default_value=.21
    links.new(grain.outputs['Fac'],bump.inputs['Height'])
    links.new(bump.outputs['Normal'],bsdf.inputs['Normal'])
    geom=nodes.new('ShaderNodeNewGeometry')
    geom.location=(-650,-310)
    rim=nodes.new('ShaderNodeValToRGB')
    rim.location=(-350,-370)
    rim.color_ramp.elements[0].position=.54
    rim.color_ramp.elements[0].color=(0,0,0,1)
    rim.color_ramp.elements[1].position=.66
    rim.color_ramp.elements[1].color=tuple(x*.17 for x in color(tint)[:3])+(1,)
    links.new(geom.outputs['Pointiness'],rim.inputs['Fac'])
    links.new(rim.outputs['Color'],bsdf.inputs['Emission Color'])
    bsdf.inputs['Emission Strength'].default_value=1

m.rig()
m.armature.animation_data.action.name='Tug • stride, ram, fire'
m.studio(802,'--render' in sys.argv,beauty=(.51,1,.33),lights=RESCUE_LIGHTS+[
    ('Sides',(.97,-.09,.83),19,'ffdfbd'),('Hull',(-.82,-.24,-.21),22,'aacfff'),
    ('Low',(-.89,.34,-.62),13,'ffe0c9')])
m.export('ironwake/assets/models',bake_ao=42,frame_step=2)
