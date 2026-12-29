"""Gearwell's clockwork owl. Front-view design units are pixels in the
1902 by 827 sheet. Face centre x=317, forward +Y, up 412-v.
Frames 1–49 idle, 49–81 clear, 81–113 rewind, 113–137 settle.
"""
from pathlib import Path
from math import pi, sin, cos, sqrt, radians
import bpy
from mathutils import Vector
import sys
sys.path.insert(0,str(Path(__file__).parent))
from atelier import Model, RESCUE_LIGHTS

m=Model('horologist')
m.scene.frame_end=137
tau=2*pi
m.scene.view_settings.view_transform='Khronos PBR Neutral'
m.scene.view_settings.exposure=-.36
peacock=m.material('Peacock enamel','115861',.38,.34)
indigo=m.material('Prussian enamel','113f45',.41,.33)
emerald=m.material('Teal enamel','16656a',.36,.35)
gold=m.material('Polished highlights','ffd680',.71,.31)
brass=m.material('Clockmaker brass','d39d49',.72,.33)
shadow=m.material('Engraved brass','744322',.59,.35)
bronze=m.material('Oxidised bronze','ac622d',.71,.32)
copper=m.material('Copper','c46d3b',.49,.36)
cream=m.material('Bone china','efc995',.14,.38)
hour=m.material('Anodised steel','251e25',.45,.26)
black=m.material('Black opal','03172b',.54,.16)
ivory=m.material('Ivory dial','ffebc8',.05,.44,.12)
glass=m.material('Aquamarine','29cdcf',.21,.24,.24)
shine=m.material('Glint','ecffff',.04,.15,2.1)
for mat in (gold,brass,bronze,copper,peacock,indigo,emerald):
    nodes=mat.node_tree.nodes
    links=mat.node_tree.links
    noise=nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=82
    noise.inputs['Roughness'].default_value=.64
    bump=nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.18 if mat in (brass,copper,gold,bronze) else .065
    bump.inputs['Distance'].default_value=1.2
    links.new(noise.outputs['Fac'],bump.inputs['Height'])
    links.new(bump.outputs['Normal'],nodes['Principled BSDF'].inputs['Normal'])

def p(x,y,v): return Vector((x,y,412-v))

def ball(name,mat,x,y,v,w,d,h,n=24):
    return m.gem(name,mat,p(x,y,v),(w,d,h),n)

def pin(name,mat,a,b,r,n=20):
    return m.spindle(name,mat,p(*a),p(*b),r,n)

def stack(name,mat,profile,n=48):
    return m.loft(name,mat,[[p(x+w*cos(t),y+d*sin(t),v) for t in (tau*i/n for i in range(n))]
        for x,y,v,w,d in profile],smooth=True)

def lathe(name,mat,x,v,profile,n=48):
    return m.oval(name,mat,[(x,y,412-v,r,r) for y,r in profile],n)

def ring(name,mat,x,y,v,R,r,n=64,k=10):
    verts=[p(x+(R+r*cos(q))*cos(t),y+r*sin(q),v+(R+r*cos(q))*sin(t))
           for q in (j*tau/k for j in range(k)) for t in (i*tau/n for i in range(n))]
    return m.mesh(name,mat,verts,[(j*n+i,j*n+(i+1)%n,(j+1)%k*n+(i+1)%n,(j+1)%k*n+i)
                       for j in range(k) for i in range(n)],smooth=True)

def at(curve,u):
    pts=[Vector(v) for v in curve]
    while len(pts)>1:pts=[a.lerp(b,u) for a,b in zip(pts,pts[1:])]
    return pts[0]

def sweep(name,mat,curve,norm=(0,1,0),depth=1,k=10,n=16):
    # A variable elliptical section follows the curve. Its long diameter
    # stays in the tangent plane of the surface being embellished.
    rows=[]
    normal=Vector(norm).normalized()
    for j in range(n+1):
        u=j/n
        x,y,v,r=at(curve,u)
        t=(at(curve,u+.001)-at(curve,u-.001)).to_3d().normalized()
        axis=t.cross(normal).normalized()
        out=axis.cross(t)
        rows.append([p(*(Vector((x,y,v))+r*(cos(a)*axis+depth*sin(a)*out)))
                    for a in (i*tau/k for i in range(k))])
    return m.loft(name,mat,rows,smooth=True)

def feather(name,mat,curve,w,out=(0,1,0),rim=brass):
    normal=Vector(out).normalized()
    # Shared rounded silhouette with raised enamel inside a metal lip.
    widths=[.035,1.18,1.46,.08]
    path=[(*pt,widths[i]*w) for i,pt in enumerate(curve)]
    sweep(name+' rim',rim,path,out,.415,20,15)
    inside=[(*(Vector(pt)+normal*(w*.125)),widths[i]*w*.825)
            for i,pt in enumerate(curve)]
    sweep(name,mat,inside,out,.43,20,15)

def hinge(name,at,parent,keys):
    m.bone(name,p(*at),[(f,rot,(0,0,0)) for f,rot in keys],parent)

def mounted(label,mat,profile,sgn,curve,side=False):
    # Project the centre line onto its lathed host so the ends never
    # float, even when viewed edge-on against a bright background.
    def center(u):
        x,v,r=at(curve,u)
        v=min(max(v,profile[0][1]+.05),profile[-1][1]-.05)
        j=next(j for j in range(1,len(profile)) if profile[j][1]>=v)
        y,h,w,d=profile[j-1]
        cy,_,a,b=Vector(profile[j-1]).lerp(Vector(profile[j]),(v-h)/(profile[j][1]-h))
        if side:
            y1=min(max(x,cy-b*.986),cy+b*.986)
            return p(sgn*a*sqrt(1-((y1-cy)/b)**2),y1,v),r
        x=min(max(x,-a*.987),a*.987)
        depth=cy+sgn*b*sqrt(max(0,1-(x/a)**2))
        return p(x,depth,v),r
    rows=[]
    for j in range(33):
        u=j/32
        c,r=center(u)
        t=(center(u+.001)[0]-center(u-.001)[0]).normalized()
        dx=t.orthogonal().normalized()
        # Parallel transport avoids a twist as the curve rounds the brow.
        if rows:dx=(prev-t*prev.dot(t)).normalized()
        prev=dx
        dy=t.cross(dx)
        rows.append([c+r*(dx*cos(q)+dy*sin(q)) for q in (tau*k/10 for k in range(10))])
    m.loft(label,mat,rows,smooth=True)

# Talons support the lower spindle.
for s in (-1,1):
    x=90*s
    stack('Ankle',brass,[(x,0,v,r,r) for v,r in [
        (680,37),(705,34),(713,35),(721,26),(739,23),(746,26),(758,27),(767,38)]])
    ball('Foot',bronze,x,7,770,43,57,23)
    for j in (-1,0,1):
        y=106-18*abs(j)
        pin('Digit',brass,(x+18*j,15,768),(x+41*j,y-18,778),20)
        ball('Toe',brass,x+48*j,y-18,778,21,23,22)
        sweep('Claw',gold,[(x+48*j,y-13,777,13),(x+57*j,y,779,16),
                            (x+63*j,y+15,784,11),(x+66*j,y+28,805-5*abs(j),2)],(1,0,0))
    sweep('Heel',brass,[(x,-23,773,21),(x,-75,766,20),(x,-95,774,18),(x,-106,795,6)])

hinge('Breast',(0,0,691),'Root',[(1,(0,0,0)),(25,(2,0,-2)),(49,(0,0,0)),(54,(-5,0,0)),
    (61,(4,-5,2)),(70,(4,5,-2)),(81,(0,0,0)),(90,(-6,3,-10)),(103,(3,-4,9)),
    (113,(0,0,0)),(126,(-7,1,-2)),(137,(0,0,0))])
ball('Tail',indigo,0,-78,661,81,75,85)
# Clock body and carved shading just under the wing roots.
torso=[
    (0,291,106,116),(0,314,146,143),(0,342,178,156),(-6,397,196,174),
    (-12,485,206,191),(-16,565,201,179),(-18,618,190,158),(-22,668,158,129),
    (-15,702,117,99),(-12,720,69,53),(-11,724,30,28)]
stack('Clock case',peacock,[(0,y,v,w,d) for y,v,w,d in torso],64)
for s in (-1,1):
    for j in range(4):
        q=j*.39
        feather('Bodice',indigo,[(s*151*sin(q+.15),144*cos(q),564),(s*144*sin(q+.7),170*cos(q),604),
          (s*126*sin(q+.7),138*cos(q),692),(s*84*sin(q+.45),81*cos(q),719)],36,
          (s*sin(q),cos(q),.52))
lathe('Dial case',bronze,0,496,[(62,153),(90,173),(106,183),(134,184),(148,181),(157,178)],80)
ring('Outer edge',gold,0,144,496,179,4,80)
lathe('Bezel',brass,0,496,[(143,178),(153,181),(176,179),(186,170),(188,157),(180,145)],80)
ring('Inside bevel',shadow,0,185,496,143,6,80)
ring('Inner fillet',gold,0,188,496,147,3.5,80)
lathe('Porcelain',ivory,0,496,[(183,143),(189,141),(192,139)],80)
for j in range(12):
    q=j*tau/12
    def dial(r,d=194):return (r*cos(q),d,496+r*sin(q))
    if j%3==0:
        ball('Screw',bronze,*dial(164,188),10,5,10,14)
        ball('Dome',gold,*dial(164,193),7,3,7,12)
    pin('Index',brass,dial(96 if j%3==0 else 101),dial(130),4.8)
for minute in (True,False):
    name='Minute' if minute else 'Hour'
    d=205 if minute else 200
    rotation=360 if minute else 30
    hinge(name,(0,0,496),'Breast',[(f,(0,rot,0)) for f,rot in [
        (1,0),(49,-rotation/12),(81,-rotation/8),(108,rotation),(113,rotation),(137,rotation)]])
    s=-1 if minute else 1
    end=(s*(111 if minute else 82),d,426 if minute else 434)
    pin('Hand',hour,(0,d,496),end,5)
    sweep('Hand finial',hour,[(s*12,d,487,5),(s*58,d,454,14),(*end,1)],depth=.42)
m.active='Breast'
ring('Hub',brass,0,208,496,13,4,36)
ball('Axle',gold,0,210,496,11,8,11)

# A three-layer mantle wraps the back, edged with two continuous gold rails.
m.active='Breast'
for s in (-1,1):
    for j in range(2):
        mounted('Cloisonné',gold,torso,-1,[(s*169,342+j*166,4),(s*63,315+j*159,7),
                (s*132,464+j*142,6),(0,610+j*94,7)])
    mounted('Winding scroll',gold,torso,-1,[(0,636,6),(s*99,364,5),(s*140,560,9),(s*174,511,6)])
    mounted('Inlay',brass,torso,-1,[(s*112,555,4),(s*93,660,6),(s*91,698,9),(0,694,5)])
    mounted('Scroll',brass,torso,-1,[(s*160,403,3),(s*149,584,6),
           (s*108,724,6),(0,695,5)])
    mounted('Chest filigree',brass,torso,1,[(s*153,607,5),(s*125,690,6),(s*78,725,6),(0,718,8)])
mounted('Spine',gold,torso,-1,[(0,313,6),(0,707,6)])
pin('Key socket',bronze,(0,-162,426),(0,-222,426),42,40)
ring('Boss',gold,0,-221,426,37,4)
hinge('Key',(0,-220,426),'Breast',[(f,(0,q,0)) for f,q in [(1,0),(49,25),(81,53),(108,-360),(137,-360)]])
pin('Stem',brass,(0,-222,426),(0,-269,426),18)
pin('Key shank',brass,(0,-267,426),(0,-267,363),16)
pin('Butterfly bridge',brass,(-30,-267,361),(30,-267,361),24)
for s in (-1,1):
    ring('Key ear',brass,s*52,-267,359,32,14,48,12)

# Wing planes: project the side-view feather fan into a curved surface
# that follows the changing radius of the belly. The leading edge is copper.
for s in (-1,1):
    wing='Wing.'+('R' if s==1 else 'L')
    hinge(wing,(s*163,0,351),'Breast',[(f,(lift,-s*angle,twist*s)) for f,lift,angle,twist in [
        (1,0,0,0),(21,-2,3,1),(38,2,1,2),(49,0,0,0),(55,2,-3,-2),
        (61,-8,49,7),(65,-2,30,1),(69,-10,53,7),(76,1,9,0),(81,0,0,0),
        (89,9,22,-2),(95,-6,31,7),(106,10,14,-3),(113,0,0,0),
        (125,0,-3,2),(137,0,0,0)]])
    ball('Wing joint',bronze,s*177,-34,421,55,104,81)
    def wingtip(label,mat,curve,w,r=0):
        feather(label,mat,[(s*x,y,v) for x,y,v in curve],w,(s,.52+r,.27),gold if mat in (peacock,emerald,indigo) else bronze)
    wingtip('Primary',bronze,[(181,-31,400),(224,-76,502),(287,-138,678),(213,-167,731)],57)
    wingtip('Primary',indigo,[(186,-47,388),(237,-143,453),(254,-208,566),(218,-202,659)],47,-.81)
    wingtip('Primary',copper,[(212,-38,413),(246,-43,501),(274,-61,638),(212,-131,708)],58)
    wingtip('Primary',copper,[(187,15,390),(254,31,516),(273,11,605),(213,-25,682)],49)
    wingtip('Primary',copper,[(189,45,393),(224,81,494),(272,61,586),(247,31,655)],44,.24)
    wingtip('Outer primary',copper,[(180,40,381),(189,109,442),(217,129,548),(205,97,614)],35,.66)
    wingtip('Wing plate',indigo,[(189,-70,341),(234,-134,393),(284,-183,474),(282,-209,579)],42,-.7)
    wingtip('Wing plate',peacock,[(198,-20,354),(253,-78,403),(282,-139,531),(278,-169,603)],58,-.47)
    wingtip('Wing plate',peacock,[(190,21,352),(266,-2,392),(288,-36,505),(276,-92,557)],60)
    wingtip('Wing plate',emerald,[(188,63,382),(240,95,415),(282,70,509),(272,72,542)],43,.52)
    wingtip('Scapular',indigo,[(177,-26,314),(247,-116,338),(269,-165,412),(272,-206,491)],38,-.46)
    wingtip('Scapular',emerald,[(180,6,319),(248,-40,339),(270,-84,402),(257,-123,438)],45,-.15)
    wingtip('Scapular',peacock,[(173,19,321),(227,16,336),(269,-8,407),(260,-42,437)],48,.17)
    wingtip('Scapular',emerald,[(170,36,324),(184,104,360),(248,98,431),(217,97,475)],40,.58)
    for sign in (-1,1):
        feather('Lesser covert',peacock,[(s*167,sign*58,326),(s*197,sign*120,341),
              (s*238,sign*131,412),(s*217,sign*118,465)],34,(s*.77,sign,.24),gold)
        feather('Primary edge',copper,[(s*190,sign*73,401),(s*189,sign*125,472),
              (s*227,sign*123,562),(s*204,sign*88,613)],33,(s*.55,sign,.27),brass)
        feather('Long copper pinion',copper,[(s*207,sign*47,427),(s*223,sign*111,487),
              (s*264,sign*108,604),(s*245,sign*48,651)],21,(s*.64,sign,.14),brass)
        feather('Feather sheath',peacock,[(s*199,sign*56,333),(s*220,sign*117,375),
              (s*258,sign*124,419),(s*261,sign*51,425)],28,(s*.37,sign,.19),gold)

# Broad cheek discs and a single dark dome behind them.
hinge('Head',(0,0,300),'Breast',[(f,(pitch,bank,yaw)) for f,pitch,bank,yaw in [
    (1,0,0,0),(12,-4,2,14),(24,-1,-3,-11),(34,-4,-6,-18),(42,3,1,5),(49,0,0,0),
    (55,-7,0,0),(62,7,-6,13),(69,4,4,-8),(77,-1,0,2),(81,0,0,0),
    (89,3,6,22),(99,-4,-8,-27),(106,4,2,8),(113,0,0,0),(126,-9,4,2),(137,0,0,0)]])
dome=[
    (-9,21,12,21),(-11,24,42,56),(-15,38,107,101),(-18,54,151,127),
    (-21,82,181,152),(-22,129,207,172),(-20,182,221,184),(-18,237,223,186),
    (-20,277,206,176),(-26,303,180,154),(-24,319,143,133),(-14,323,117,102)]
stack('Crown',peacock,[(0,y,v,w,d) for y,v,w,d in dome],64)
for s in (-1,1):
    ball('Face disc',cream,s*94,80,216,119,69,104,40)
    for j in range(14):
        q=-1.14+j*.272
        # Each petal has a raised border in a darker glaze.
        xx=s*(95+122*cos(q))
        vv=213+119*sin(q)
        curve=[(s*(95+57*cos(q-.18)),127-25*cos(q),213+58*sin(q-.18)),
               (s*(95+90*cos(q-.1)),148-31*cos(q),213+84*sin(q-.1)),
               (s*(95+120*cos(q-.21)),116-35*cos(q),213+117*sin(q-.21)),(xx,108-34*cos(q),vv)]
        feather('Ruff',cream,curve,22,(s*cos(q)*.18,1,.23*sin(q)),brass)
    eye_start=len(m.parts)
    x=s*101
    lathe('Spectacle',shadow,x,201,[(112,61),(124,82),(146,91),(153,92),(177,85),(182,82)])
    ring('Spectacle',brass,x,176,201,75,12,72)
    ring('Inner gold',gold,x,185,201,63,3,64)
    ring('Reeded rim',gold,x,181,201,85,3,64)
    for j in range(12):
        q=j*tau/12
        a=[(x+cos(q+t)*r,187,201+r*sin(q+t),w)
           for t,r,w in [(-.24,76,1),(-.11,64,3),(.04,82,4),(.24,76,.65)]]
        sweep('Chasing',brass,a,depth=.63,k=6,n=9)
    ball('Iris',glass,x,175,201,61,25,61,48)
    ball('Screw',brass,s*153,187,151,8,3,8,12)
    hinge('Eye.'+str(s),(x,151,201),'Head',[(f,(pitch,0,yaw)) for f,pitch,yaw in [
        (1,0,0),(8,-4,9),(19,2,-8),(32,-5,-10),(42,3,0),(49,0,0),
        (57,2,7),(66,9,-1),(81,0,0),(90,0,8),(101,-5,-12),(113,0,0),(126,-13,4),(137,0,0)]])
    ball('Pupil',black,x-s*15,199,201,34,11,35,36)
    ball('Reflection',shine,x-s*15-10,211,184,7.4,2.5,7.4)
    ball('Catchlight',shine,x-s*15+27,201,176,8,3,8)
    m.active='Head'
    for part in m.parts[eye_start:]:
        for vertex in part.data.vertices:
            vertex.co.y-=s*(vertex.co.x-x)*.34 + 3

# The two halves of the beak tuck up under the spectacle bridges.
stack('Bill',brass,[(0,y,v,w,d) for y,v,w,d in [
    (178,207,8,9),(186,214,18,23),(195,229,29,30),(207,247,36,38),
    (215,258,34,32),(224,270,24,24),(233,291,14,14),(227,307,4,5)]],32)
ball('Mandible',bronze,0,179,264,29,23,23)
for s in (-1,1):
    ball('Nostril',shadow,s*21,232,237,3,2.4,5,12)
    sweep('Brow connection',brass,[(0,190,181,5),(s*19,203,161,6),(s*43,202,123,5)])
    sweep('Facial ridge',gold,[(0,194,181,4),(s*83,198,36,13),(s*201,87,100,14),(s*239,-17,63,6)])
    # Projecting ear tufts: folded metal, swept forward around a bronze core.
    rows=[]
    for x,y,v,h,d in [(0,181,176,7,15),(28,161,136,21,11),(60,164,98,27,18),
                   (101,142,74,28,32),(149,100,70,25,47),(205,47,72,42,53),
                   (232,-5,61,35,37),(248,-39,40,23,24),(255,-67,19,3,4)]:
        rows.append([p(x*s,y+d*cos(q),v+h*sin(q)) for q in (tau*j/26 for j in range(26))])
    m.loft('Tuft',peacock,rows,smooth=True)
    sweep('Ear lining',bronze,[(s*121,93,88,10),(s*210,60,119,48),(s*239,-20,105,42),(s*254,-65,20,2)],depth=.91)
    for i in range(2):
        sweep('Brow',gold if i==0 else brass,[(0,192,184,4),(s*90,211,42+i*17,13),
            (s*187,151,112+i*16,26),(s*252,72,84+i*10,14),(s*254,-63,19,3)],depth=.68)
    for j in range(3):
        a=118-j*40
        mounted('Crown filigree',gold,dome,1,[(0,178,2),(s*9,88+j*14,6),
            (s*(a*.62),19+j*22,11),(s*a,46+j*32,5)])
    mounted('Occipital trim',brass,dome,-1,[(0,315,4),(s*31,112,8),
          (s*80,28,6),(s*168,62,2)])
    mounted('Scrolled trim',gold,dome,-1,[(0,315,5),(s*45,56,5),
          (s*194,95,21),(s*129,139,5)])
    mounted('Temple trim',brass,dome,-1,[(0,315,3),(s*91,126,7),
          (s*183,201,6),(s*175,288,4)])
    mounted('Side plume',brass,dome,s,[(80,304,3),(-130,253,6),(-183,116,9),(-90,88,3)],True)
    mounted('Side plume',gold,dome,s,[(39,313,4),(-46,256,4),(-12,80,10),(-124,157,7),(-93,193,4)],True)
    mounted('Side plume',brass,dome,s,[(86,306,3),(-115,264,4),(-85,101,12),(-37,141,6)],True)
sweep('Nose bridge',cream,[(0,185,165,5),(0,182,181,27),(0,178,212,29),(0,189,226,11)],depth=.6)
sweep('Coronet',gold,[(0,193,179,3),(0,161,60,7),(0,71,13,12),(0,5,23,9)],(0,1,-1),depth=.68)
mounted('Central stile',gold,dome,1,[(0,181,4),(0,76,6),(0,28,10),(0,22,7)])
mounted('Keel seam',gold,dome,-1,[(0,316,6),(0,157,6),(0,25,7),(0,22,8)])

m.rig()
m.armature.animation_data.action.name='The timekeeper • watch, applaud, rewind, rest'
for f,label in [(1,'Watch'),(49,'Clear'),(81,'Rewind'),(113,'Rest')]:
    m.scene.timeline_markers.new(label,frame=f)
m.studio(997,'--render' in sys.argv,beauty=(.57,1,.11),lights=RESCUE_LIGHTS+[
    ('Fill softbox',(0,1.27,.05),25,'fff5e4'),('Caustic',(1.13,.34,-.36),11,'bafcff')])
