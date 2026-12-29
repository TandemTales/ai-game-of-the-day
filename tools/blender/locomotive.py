"""The Rattletrap Express. Blender 5.1 from the repository root.
    blender -b -t 9 --python-exit-code 5 -P tools/blender/locomotive.py -- engine --proof

Dimensions are measured directly in the side elevation of engine.webp. Use
x for millimetres across the footplate, d for the running direction and v
for height down from the top of the drawing. The rail head is at v=626.
"""
from pathlib import Path
from math import pi,sin,cos,sqrt,atan2,radians,degrees
import sys,random,math
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import Model,ROOT,BUILD,Vector,bpy,color
from mathutils import Matrix
args=sys.argv[sys.argv.index('--')+1:]
m=Model('engine')
scene=m.scene
base=1081
centre=352
tau=2*pi
rng=random.Random(1847)
def P(x,d,v):return Vector((-x,d-base,centre-v))
def C(p):return -p.x,p.y+base,centre-p.z
def part(bone='Root'):m.active=bone
def clamp(x):return max(0,min(1,x))

finish={}
finishes={}
for tag,k,rough in [('Brass',.63,.265),('Iron',.46,.39),('Enamel',.21,.292),('Paint',.061,.396),('Rubber',.12,.46)]:
    finish[tag]=m.material(tag,'ffffff',k,rough)
def paint(tag,name,tint):
    s=finish[tag]
    finishes[name]=s
    f=s.node_tree.nodes['Principled BSDF'].inputs
    return m.material(name,tint,f['Metallic'].default_value,f['Roughness'].default_value)
brass=paint('Brass','Marigold','ffab25')
sun=paint('Brass','Lemon polish','ffcc5c')
brun=paint('Brass','Antique bronze','bb6222')
red=paint('Enamel','Carmine','ce0d14')
scarlet=paint('Enamel','Flame','fd251d')
maroon=paint('Enamel','Morello','6a0710')
lacquer=paint('Paint','Ruby','b20f12')
boards=paint('Paint','Cedar','920c10')
stain=paint('Paint','Mahogany','3f1317')
iron=paint('Iron','Blacked steel','35333a')
cast=paint('Iron','Wrought iron','212026')
soot=paint('Iron','Graphite roof','282832')
film=soot.node_tree.nodes['Principled BSDF'].inputs
film['Metallic'].default_value=.23
film['Specular IOR Level'].default_value=.184
film['Roughness'].default_value=.538
gunmetal=paint('Iron','Pewter','605863')
sleeve=paint('Iron','Seasoned steel','876656')
rubber=paint('Rubber','Rubber','15121c')
shade=paint('Rubber','Dark','0e0b13')
light=m.material('Paraffin glass','ff970b',.13,.29,1.28)
golden=m.material('Sweet light','ffce28',.03,.21,2.5)
white=m.material('Filament','fffcb5',.03,.22,4.6)

from turning import X,D,V,workshop
spin,cylinder,tube,bead,box,beadpin,bolt,pipe=workshop(m,P,brass)

# All five wheelsets run on one rail. Three tyre diameters repeat together
# after four turns of the drivers, seven of the trailing and eight of the
# leading wheels. The two crank pins on the same axle are quartered.
rail=626
driver=110
axles=[(675,driver*4/7),(870,driver),(1105,driver),(1289,driver/2),(1421,driver/2)]
period=36
length=period*4
throw=23.3
reach=145
bore=479
hub=rail-driver
def crank(s,turn=0):
    a=turn+(pi/2 if s>0 else 0)
    y=1105+throw*cos(a)
    v=hub+throw*sin(a)
    t=math.asin((bore-v)/reach)
    return y,v,t,y+reach*cos(t)

def wheelrig():
    def move(name,c,frames):
        m.bone(name,P(*c),[(j+1,(pitch,0,0),(0,y,-v)) for j,(pitch,y,v) in enumerate(frames)])
    for j,(d,r) in enumerate(axles):
        move('Axle '+str(j),(0,d,rail-r),[(-i*360*driver/(period*r),0,0) for i in range(length+1)])
    for s in (-1,1):
        y0,v0,a0,z0=crank(s)
        steps=[crank(s,i*tau/period) for i in range(length+1)]
        move('Side rod '+str(s),(132*s,y0,v0),[(0,y-y0,v-v0) for y,v,a,z in steps])
        move('Main rod '+str(s),(145*s,y0,v0),[(degrees(a0-a),y-y0,v-v0) for y,v,a,z in steps])
        move('Slide '+str(s),(145*s,z0,bore),[(0,z-z0,0) for y,v,a,z in steps])
    part()
    scene.frame_end=length+1

def bar(label,mat,x,y,v,d2,v2,w,h,edge=0):
    # Flat connecting rod in the longitudinal plane.
    mid=P(x,(d2+y)*.5,(v2+v)*.5)
    radius=math.hypot(v2-v,d2-y)
    obj=box(label,mat,C(mid),(w,radius,h),edge)
    mat3=Matrix.Rotation(-atan2(v2-v,d2-y),3,'X')
    for u in obj.data.vertices:u.co=mid+mat3@(u.co-mid)
    obj.data.update()
    return obj

def wheels():
    for j,(d,r) in enumerate(axles):
        main=r==driver
        v=rail-r
        part('Axle '+str(j))
        cylinder('Axle',cast,X,d,v,-122,122,17 if main else 12,2)
        for s in (-1,1):
            # Every tyre section is hollow. Spokes and daylight are visible
            # through the drivers on the front and back of the engine.
            def rim(name,mat,inset,outer,u,w,edge=1,n=48):
                return tube(name,mat,X,d,v,u*s,w*s,inset,outer,edge,n)
            def band(name,mat,x,b,g=1.81,n=48):return bead(name,mat,X,d,v,x*s,b,g,n)
            def pin(name,mat,u,w,size,edge=2,n=28):return cylinder(name,mat,X,d,v,u*s,w*s,size,edge,n)
            rim('Forged tyre',cast,r-12,r,84,117,2.4,72)
            rim('Steel rim',iron,r-7,r-.36,109,117.8,1.6,72)
            band('Steel bead',gunmetal,117.2,r-5.3,1.4,64)
            rim('Gold coach line',brass,r-18.6,r-8,116.9,120,1.3,64)
            band('Edge of wheel',sun,119.1,r-10.4,1.6,64)
            band('Bezel',brun,119,r-17,1.8,64)
            if main:
                rim('Cast wheel',maroon,r-31,r-11,85,116,2.3,64)
                rim('Red rim',red,r-30,r-18,111,119.1,1.7,64)
                band('Inner rim',scarlet,118.3,r-29,2.2,64)
                for i in range(12):
                    a=i*pi/6
                    def tooth(t,offset=0):return d+t*cos(a)-offset*sin(a),v+t*sin(a)+offset*cos(a)
                    y1,h1=tooth(19)
                    y2,h2=tooth(84)
                    bar('Spoke',red,104*s,y1,h1,y2,h2,22,11.7,2.6)
                    y1,h1=tooth(25,.6)
                    y2,h2=tooth(80,.6)
                    bar('Spoke glint',scarlet,115*s,y1,h1,y2,h2,2.3,4,1)
                pin('Hub back',iron,79,99,28.25)
                pin('Red hub',red,94,121,31.2)
                pin('Boss',brass,116.2,122,22.5)
                pin('Axle cap',brun,119,123,16.8)
                y,b,_,_=crank(s)
                u=y-1105+d
                cylinder('Eccentric',maroon,X,u,b,108*s,124*s,16)
                cylinder('Wrist pin',brun,X,u,b,118*s,141*s,10.4)
            else:
                pin('Disc',iron,84,116,r-11,n=40)
                pin('Bronze face',stain,115.5,118.3,r-17,n=40)
                band('Copper bead',sleeve,117,r-21,1.95,40)
                pin('Pin seat',cast,115,120,17.5)
                pin('Plug',brass,119,124,15)
                pin('Axle centre',sun,122,127,8.1)
                for i in range(8):
                    a=i*pi/4
                    bolt((s*118.6,d+(r-31)*cos(a),v+(r-31)*sin(a)),3.9,brun)
    part()

def motion():
    for s in (-1,1):
        tag=' '+str(s)
        y,v,a,z=crank(s)
        part('Side rod'+tag)
        bar('Coupling rod',brass,131*s,y-235,v,y,v,14,24,4.8)
        bar('Coupling channel',brun,138*s,y-235,v,y,v,1.8,10,1)
        bar('Side rod fillet',sun,138.5*s,y-235,v-8,y,v-8,1.7,2.7,.55)
        for p in (y-235,y):
            cylinder('Bearing seat',maroon,X,p,v,124*s,136*s,28,2.9)
            cylinder('Crank hub',brass,X,p,v,127*s,140*s,23.5,3.3)
            bead('Crank bead',sun,X,p,v,138.5*s,20,1.81,24)
            if p!=y:
                cylinder('Nut',brun,X,p,v,137*s,143*s,15,1.6,8)
                cylinder('Boss',sun,X,p,v,141*s,147*s,9.7,2,18)
        part('Main rod'+tag)
        bar('Connecting rod',brass,159*s,y,v,z,bore,13.5,20,3.75)
        bar('Flute',sun,166*s,y,v-2,z,bore-2,1.9,4.7,.82)
        for i,(d,h) in enumerate([(y,v),(z,bore)]):
            cylinder('Bearing',brass,X,d,h,152*s,166*s,19.3-i*5,3)
            cylinder('Crank pin',brun,X,d,h,(139 if i==0 else 145)*s,167.6*s,11.82-i*2,1.1,10)
            cylinder('Crank cap',sun,X,d,h,167.5*s,170*s,8.7-i*2,1.7,24)
        part('Slide'+tag)
        cylinder('Piston rod',sun,D,136*s,bore,z-9,z+120,8.3,1.87,22)
        box('Crosshead',brass,(s*141,z,bore-7),(17,19,44),4.8)
        box('Slider',gunmetal,(s*139,z,bore-20),(12,30,13),3.5)
        tube('Slide bearing',sun,D,s*127.4,bore-20,z-15,z+15,5.38,9.5,1,18)
        part()
        box('Mount',cast,(s*114,1324,422),(30,123,26),5.4)
        box('Crosshead guide',iron,(s*108,1274,bore-20),(10,117,14),3)
        cylinder('Guide rail',brass,D,127.4*s,bore-20,1187,1325,4.72,2.15)
        for mat,lo,hi,w in [(iron,1307,1435,40),(gunmetal,1323,1418,44),
                (brass,1314,1328,46),(brass,1410,1425,46),(cast,1424,1440,37),
                (brass,1438,1446,29),(cast,1301,1317,22),(brun,1296,1305,16)]:
            if lo>=1400:cylinder('Valve cover',mat,D,s*136,bore-12,lo,hi,w,3.8,36)
            elif lo<1306:tube('Gland',mat,D,s*136,bore,lo,hi,9.5,w,2.7,32)
            else:tube('Steam cylinder',mat,D,s*136,bore-12,lo,hi,25,w,3.8,36)
        for d in (1335,1402):
            for i in range(8):
                a=i*pi/4
                bolt((s*136+44*cos(a),d,bore-12+44*sin(a)),3.14,brun)
        pipe('Inlet',gunmetal,[(s*68,1231,397),(s*68,1231,435),(s*137,1231,435),(s*137,1306,435),(s*137,1306,452),(s*137,1320,452)],6.34,14,14)
        box('Valve chest',iron,(s*136,1368,429),(38,61,16),3.23)
        box('Chest lid',brass,(s*136,1368,422),(38,53,4),1.79)

def validate():
    # The cab rides on the axles. The side rods are level, the two ends
    # of each main rod sit on their moving pins and the slider is linear.
    arm=m.armature
    def pose(name,p):
        b=arm.pose.bones[name]
        return (b.matrix@b.bone.matrix_local.inverted())@p
    worst=0
    for f in range(1,length+2):
        scene.frame_set(f)
        for s in (-1,1):
            tag=' '+str(s)
            y,v,_,z=crank(s)
            eye=P(s*145,y,v)
            rear=P(s*132,y-235,v)
            small=P(s*145,z,bore)
            pairs=[
                (pose('Side rod'+tag,eye),pose('Axle 2',eye)),
                (pose('Side rod'+tag,rear),pose('Axle 1',rear)),
                (pose('Main rod'+tag,eye),pose('Axle 2',eye)),
                (pose('Main rod'+tag,small),pose('Slide'+tag,small))]
            worst=max(worst,max((a-b).length for a,b in pairs))
        for i,(d,r) in enumerate(axles):
            p=pose('Axle '+str(i),P(0,d,rail))
            t=(f-1)*tau*driver/(period*r)
            target=P(0,d-r*sin(t),rail-r+r*cos(t))
            worst=max(worst,(p-target).length)
    scene.frame_set(1)
    print('Maximum linkage and rolling error',worst)
    assert worst<.002

def boilers():
    part()
    first=len(m.parts)
    # Three rolled courses, brass straps and caulked lap seams. The bottom
    # edges are seated in a cradle inside the footplate.
    for i,(lo,hi) in enumerate([(812,945),(944.5,1165),(1164.5,1263),(1262.5,1344)]):
        cylinder('Boiler jacket',red,D,0,343,lo,hi,105.65,1.8,72)
    for d in (945,1165,1263):
        bead('Rolled seam',maroon,D,0,343,d,105.14,1.46,64)
        for j in range(25):
            t=-pi*.5+(j-12)*.193
            bolt((105.7*cos(t),d,343+105.7*sin(t)),4.07,brun)
    for d in (850,1066,1334):
        cylinder('Felt wrap',maroon,D,0,343,d-12,d+12,108,1.7,72)
        cylinder('Boiler band',brass,D,0,343,d-9,d+9,111.5,3.2,72)
        for x in (-7,7):bead('Fillet',sun,D,0,343,d+x,110.3,1.83,64)
    for s in (-1,1):
        for q in (-.61,-.241,.14,.489):
            x=s*105.4*cos(q)
            h=343+105.4*sin(q)
            pipe('Scribed line',maroon,[(x,823,h),(x,1343,h)],1.02,7)
            pipe('Sheet edge',scarlet,[(x,823,h-1.9),(x,1343,h-1.9)],.74,6)
    for o in m.parts[first:]:
        # Keep the seating inside the front and rear driving wheels.
        for p in o.data.vertices:
            if p.co.z<centre-397:
                p.co.x*=1-.42*clamp((centre-p.co.z-397)/16)
        o.data.update()
    for s in (-1,1):
        x=113*s
        pipe('Whistle cord',brass,[(s*78,847,260),(x,847,260),(x,1388,260),(s*49,1388,260)],3.95,14,14)
        for d in (851,976,1093,1260,1344,1386):
            cylinder('Socket',brun,X,d,260,s*55,x,5.1,1.3,14)
            bolt((x,d,260),6.31,brass)
        pipe('Grab iron',brass,[(90*s,892,395),(117*s,892,367),(117*s,1278,367),(91*s,1278,390)],5.4,16,14)
        for d in (929,1261):
            box('Grab bracket',brass,(114*s,d,375),(19,13,36),3.7)
            bolt((s*123,d,374),3.8,sun)

def firebox():
    part()
    z=338
    def barrel(label,mat,a,b,r,lip=2.4,sides=64):return cylinder(label,mat,D,0,z,a,b,r,lip,sides)
    barrel('Smokebox',iron,1344,1502,98.2)
    barrel('Gasket',cast,1357,1382,102.22)
    barrel('Brass throat',brass,1363,1378,103.8,2.9)
    for a in (1366,1376):bead('Lip',sun,D,0,z,a,103,1.6)
    barrel('Door casing',iron,1486,1512,103,3.2)
    barrel('Flange',brass,1507,1524,100.9,4.3)
    barrel('Latch plate',cast,1517,1531,96.72)
    bead('Roundel',brass,D,0,z,1530,89,4.6,64)
    spin('Oven door',iron,D,0,z,[(1528,86),(1534,84),(1541,78),(1549,67),(1557,51),(1561,36),(1564,17)],64)
    bead('Raised casting',gunmetal,D,0,z,1551,60.8,3.5)
    barrel('Lock ring',shade,1557,1572,36,3.6)
    barrel('Crest',brass,1565,1582,30,5.1)
    bead('Hot rim',sun,D,0,z,1578,26.36,2.5,48)
    spin('Knob',brass,D,0,z,[(1576,22),(1581,22),(1588,18),(1591,11),(1592,.71)],36)
    for j in range(20):
        a=j*pi*.1
        if j%5:bolt((83*cos(a),1539,z+83*sin(a)),4.6,brass)
        bolt((102*cos(a),1497,z+102*sin(a)),4.73,brun)
        bolt((98*cos(a),1390,z+98*sin(a)),4.19,sleeve)
    for s in (-1,1):
        pipe('Iron band',cast,[(87*s,1374,294),(87*s,1490,294)],1.42,7)
        pipe('Door rail',brass,[(s*112,1448,391),(s*145,1448,388),(s*145,1463,453),(s*145,1589,453),(s*102,1589,471)],6,12,12)
        cylinder('Stanchion',brass,V,s*136,1447,363,462,7.8,2)
        beadpin('Rail cap',sun,(136*s,1447,368),10.98,18)
        for v in (376,438,452):cylinder('Sleeve',brun,V,s*136,1447,v-4,v+4,10.6,1.47,14)

def lightbox():
    part()
    z=229
    box('Light standard',iron,(0,1541,279),(52,42,42),5.5)
    box('Tank',brun,(0,1544,271),(61,49,15),4)
    spin('Lamp back',brun,D,0,z,[(1508,.1),(1510,18),(1516,29),(1527,40),(1537,43)],40)
    cylinder('Lamp',brass,D,0,z,1528,1585,47,4.4,48)
    for d,r in ((1533,45),(1571,48)):bead('Lamp fillet',sun,D,0,z,d,r,3.18)
    cylinder('Lamp collar',brun,D,0,z,1577,1596,49,3,48)
    bead('Lantern rim',brass,D,0,z,1599,43.5,6.53,48,12)
    bead('Lamp seal',sun,D,0,z,1602,37,2.86,48)
    spin('Paraffin',light,D,0,z,[(1598,37),(1602,34),(1605,28),(1607,18),(1608,.06)],48)
    spin('Lens',golden,D,0,z,[(1603,30),(1606,26),(1608,19),(1609,11),(1610,.1)],48)
    for i in range(12):
        a=i*pi/6
        t=29 if i%3==0 else 19
        pipe('Filament',white,[(0,1611,z),(cos(a)*t,1607,z+sin(a)*t)],1.53 if i%3==0 else .92,7)
    beadpin('Arc',white,(0,1605,z),11,24)


def stack():
    part()
    d=1437
    spin('Base casting',iron,V,0,d,[(225,38),(230,40),(236,49),(246,56),(259,56)],48)
    bead('Cap',cast,V,0,d,241,48,5.4,48)
    spin('Flared chimney',cast,V,0,d,[(104,73),(112,71),(124,62),(138,56),(159,49),
        (183,44),(211,41),(232,43),(241,47)],64)
    for i in range(18):
        a=i*tau/18
        bolt((44*cos(a),d+44*sin(a),189),3,iron)
    cylinder('Collar',brass,V,0,d,192,209,45,2.9,48)
    bead('Seal',brun,V,0,d,209,44,2.1)
    cylinder('Under lip',brun,V,0,d,104,120,71,4.39,56)
    spin('Smoke ring',brass,V,0,d,[(122,63),(117,72),(109,74),(108,79),(104,81),(98,79),(95,74),(94,67),
        (86,67),(82,65),(80,62),(80,57),(83,54),(101,54),(103,61)],64,True)
    bead('Roll',sun,V,0,d,87,66,2.6,56)
    bead('Lining',sun,V,0,d,116,70,2.57,56)
    cylinder('Ash',shade,V,0,d,101,109,57,2,48)
    for d in (941,1163):
        spin('Gilded dome',brass,V,0,d,[(145,12),(151,27),(155,38),(161,44),(171,48),(191,49),(219,49),(244,48),(255,42)],48)
        for h in (184,237):
            cylinder('Fillet',brun,V,0,d,h-5,h+6,54,3,48)
            bead('Brass roll',brass,V,0,d,h-1,52,5,48)
            bead('Hot edge',sun,V,0,d,h-4,53,1.62,48)
        beadpin('Dome top',brass,(0,d,142),12,24)
        cylinder('Finial',brun,V,0,d,148,155,17,3.25,24)
    d=1302
    cylinder('Whistle base',brun,V,0,d,208,246,21,3.28)
    cylinder('Whistle',brass,V,0,d,178,226,24,2.2)
    for y in (181,223):bead('Rim',brass,V,0,d,y,25,5,32)
    spin('Bell',brass,V,0,d,[(156,6),(163,16),(169,22),(181,24)],32)
    beadpin('Bell finial',brass,(0,d,154),8,18)


def cab():
    part()
    # Back wall and fluted red cedar sides. Each wall carries its own
    # glazing and raised mouldings. No painted-on window rectangles.
    first=len(m.parts)
    box('Cab shell',stain,(0,700,284),(280,247,220),4)
    box('Step well',stain,(0,657,418),(275,164,78),3.35)
    def wall(axis,s,station,u,h,depth,w,high,mat,edge=2,label='Moulding'):
        point=(s*station,u) if axis==X else (u,station)
        return box(label,mat,(*point,h),(*((depth,w) if axis==X else (w,depth)),high),edge)
    for side in (-1,1):
        for j in range(9):
            wall(X,side,140,588+27.4*j,313,12,27.3,282,boards if j in (0,6,7) else lacquer,1.62,'Plank')
        for d in (585,821):
            wall(X,side,146,d,314,13,22,282,red,2.42,'Corner post')
            wall(X,side,154,d-8 if d==585 else d+8,314,3,3,274,scarlet,1)
            for v in (213,302,362):bolt((153*side,d,v),2.64,brun)
        # Pane pair, the two long brass rails, and the framed door panel.
        for d in (661,746):window(X,side,147,d,262,71,96)
        for h in (201,325):
            wall(X,side,149,704,h,21,193,13,maroon,2.4)
            wall(X,side,158,704,h-1,12,190,9,brass,3.31,'Window sill')
            bolt((side*164,617,h-1),2.9,sun)
            bolt((side*164,789,h-1),2.9,sun)
        for d in (615,791):
            wall(X,side,148,d,263,9,6.23,118,brass,1.98)
        def stile(d,h,w,high):
            wall(X,side,149,d,h,4,w,high,brun,1.19)
            wall(X,side,151,d,h-.88,2,w,high*.81,brass,.93)
        stile(698,347,172,4.72)
        stile(614,387,4.7,81)
        stile(781,366,4.7,40)
        stile(672,428,121,4.7)
        for d,v in [(616,348),(779,348),(616,427)]:bolt((151*side,d,v),5,brass)
    for s in (-1,1):
        end=823.8 if s>0 else 576.2
        for j in range(10):
            wall(D,s,end+2*s,28.7*(j-4.5),315,10,28.58,277,boards if j in (0,3,8) else lacquer,1.74,'End board')
        wall(D,s,end+7*s,0,310,7,7,266,red,1.4)
        for sign in (-1,1):
            wall(D,s,end+4*s,136*sign,317,14,20,274,red,2.91,'End post')
            bolt((136*sign,end+12*s,331),4)
            if s>0:window(D,s,end+7,95*sign,261,55,74)
            else:window(D,s,end-7,64*sign,280,77,82)
        wall(D,s,end+3*s,0,192,16,285,24,maroon,3.49)

    for obj in m.parts[first:]:
        for p in obj.data.vertices:
            x,d,v=C(p.co)
            limit=453-60*clamp((d-730)/35)
            if v>limit:p.co.z=centre-limit+(453-v)*.014
        obj.data.update()

def window(axis,s,face,u,h,w,height):
    def rect(name,mat,offset,c,v,b,k,depth,edge=1):
        if axis==X:pos,dim=(s*(face+offset),c,v),(depth,b,k)
        else:pos,dim=(c,face+s*offset,v),(b,depth,k)
        return box(name,mat,pos,dim,edge)
    rect('Window rebate',stain,1,u,h,w+14,height+14,8,3)
    rect('Window sash',brass,5,u,h,w+8,height+8,6,2.8)
    rect('Lining',maroon,7,u,h,w+1,height+1,4,1.4)
    rect('Glass',panes[axis],9,u,h,w-5,height-6,4,1.58)
    rect('Upright',brun,12,u,h,3.7,height-2,4)
    rect('Transom',brun,12,u,h,w-2,3.5,4)

def glazed(axis):
    mat=m.material('Lamplight '+str(axis),'ffb516',.019,.27,1.367)
    nt=mat.node_tree
    connect=nt.links.new
    shader=nt.nodes['Principled BSDF']
    local=nt.nodes.new('ShaderNodeTexCoord')
    mask=nt.nodes.new('ShaderNodeVectorMath')
    mask.operation='MULTIPLY'
    mask.inputs[1].default_value=(0,1,1) if axis==X else (1,0,1)
    dist=nt.nodes.new('ShaderNodeVectorMath')
    dist.operation='DISTANCE'
    dist.inputs[1].default_value=(0,.5,.376) if axis==X else (.5,0,.376)
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    elements=ramp.color_ramp.elements
    elements[0].position=.075
    elements[0].color=(2.412,1.493,.084,1)
    elements[1].position=.719
    elements[1].color=(.255,.019,.0006,1)
    elements.new(.29).color=(1.96,.677,.011,1)
    elements.new(.513).color=(.919,.209,.001,1)
    connect(local.outputs['Generated'],mask.inputs[0])
    connect(mask.outputs[0],dist.inputs[0])
    connect(dist.outputs['Value'],ramp.inputs[0])
    shader.inputs['Base Color'].default_value=(.041,.008,.0004,1)
    connect(ramp.outputs[0],shader.inputs['Emission Color'])
    shader.inputs['Specular IOR Level'].default_value=.028
    return mat

panes=[glazed(X),glazed(D)]

def patina():
    for mat in (red,iron,cast,gunmetal,brass,brun,lacquer,boards):
        metal=mat in (cast,iron,gunmetal)
        gold=mat in (brass,brun)
        wood=mat in (boards,lacquer)
        mat['lip']=color('8b8786' if metal else 'ffd261' if gold else 'fa5635')[:3]
        nt=mat.node_tree
        connect=nt.links.new
        s=nt.nodes['Principled BSDF']
        if gold:
            s.inputs['Metallic'].default_value=.74
            s.inputs['Roughness'].default_value=.215
        if metal:s.inputs['Roughness'].default_value=.327
        coord=nt.nodes.new('ShaderNodeTexCoord')
        stretch=nt.nodes.new('ShaderNodeVectorMath')
        stretch.operation='MULTIPLY'
        stretch.inputs[1].default_value=(.16,.16,.013) if wood else ((.19,)*3 if metal else (.082,)*3)
        grain=nt.nodes.new('ShaderNodeTexNoise')
        grain.inputs['Scale'].default_value=1
        grain.inputs['Detail'].default_value=2.36
        grain.inputs['Distortion'].default_value=.38 if not wood else .105
        ramp=nt.nodes.new('ShaderNodeValToRGB')
        base=mat.diffuse_color[:3]
        amount=.54 if metal or wood else .28 if mat==red else .15
        ramp.color_ramp.elements[0].position=.305
        ramp.color_ramp.elements[0].color=tuple(x*(1-amount) for x in base)+(1,)
        ramp.color_ramp.elements[1].position=.725
        ramp.color_ramp.elements[1].color=tuple(x*(1+amount) for x in base)+(1,)
        bump=nt.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.146 if metal else .092 if wood else .051
        bump.inputs['Distance'].default_value=1.16 if metal else .68
        connect(coord.outputs['Object'],stretch.inputs[0])
        connect(stretch.outputs[0],grain.inputs[0])
        connect(grain.outputs[0],ramp.inputs[0])
        connect(grain.outputs[0],bump.inputs['Height'])
        connect(ramp.outputs[0],s.inputs['Base Color'])
        connect(bump.outputs[0],s.inputs['Normal'])


def roof():
    part()
    def base(v,d):
        lip=clamp((abs(d-682)-128)/55)
        return 139+34*(v/178)**2+20*lip*lip
    def roof_panel(a,b,color,low,high,w=177,n=28):
        rings=[]
        for j in range(n+1):
            d=a+(b-a)*j/n
            rings.append([P(x,d,base(x,d)+k) for x,k in
                          [(w*(t/16-1),low) for t in range(33)]+[(w*(1-t/16),high) for t in range(33)]])
        return m.loft('Rolled roof',color,rings,smooth=True)
    roof_panel(499,865,soot,.5,14)
    roof_panel(497,507,soot,1,13,177.74,3)
    roof_panel(498,865,maroon,11,20,174,32)
    roof_panel(854,865,soot,1,13,177.74,3)
    roof_panel(507,855,maroon,11,22,162)
    box('Ridge',stain,(0,701,169),(172,283,34),4)
    box('Header',boards,(0,585,174),(227,29,37),4.4)
    for s in (-1,1):
        box('Canopy',maroon,(s*118,697,182),(44,323,29),6.91)
        box('Soffit',red,(s*145,551,194),(15,66,16),3.64)
    for d in (523,628,755,842):
        roof_panel(d-4,d+4,cast,-2,4,177.35,2)
        for x in (-159,-109,-56,0,56,109,159):
            bolt((x,d,base(x,d)-1.6),4.57)
    for d in (501,861):
        path=[(t*11,d,base(t*11,d)+7) for t in range(-16,17)]
        pipe('Eave',brass,path,6.62,14)
        for t in range(-3,4):
            x=t*47
            bolt((x,d+(-1 if d<700 else 1),base(x,d)+.5),3.84)
    for s in (-1,1):
        path=[(s*176,d,base(s*176,d)+6) for d in range(496,868,5)]
        pipe('Drip rail',brass,path,6.5,14)
        pipe('Highlight',sun,[(x+s*4,d,v-3.95) for x,d,v in path],1.83,10)
        pipe('Cab eave',maroon,[(s*142,577,289),(s*142,577,228),(s*142,563,208),(s*142,516,202)],10.83,14,19)
        pipe('Curled brace',brun,[(s*153,572,285),(s*153,572,230),(s*153,559,212),(s*153,513,203)],2.33,11,24)
        box('Gable',red,(s*141,707,189),(19,275,22),4.8)


def frame():
    part()
    # The side frames run between the tyres. The driver's footboard kicks
    # up in front of the cab and falls away again just ahead of the chest.
    box('Underframe',cast,(0,1014,495),(146,978,152),10.12)
    box('Belly',rubber,(0,954,563),(132,785,18),5)
    for d in (870,1105):
        cylinder('Drum',cast,X,d,hub,-63,63,80.8,5,44)
    box('Cradle',iron,(0,1111,417),(142,738,72),7.7)
    box('Buffer sill',cast,(0,1522,465),(208,123,27),6.6)
    box('Rear buffer',iron,(0,550,503),(202,105,112),9.31)
    for s in (-1,1):
        box('Buffer stop',gunmetal,(s*113,546,531),(14,71,62),5.61)
    box('Rear deck',cast,(0,609,464),(298,250,24),6)
    box('Footplate',cast,(0,1113,397),(294,703,12),4)
    for s in (-1,1):
        x=151*s
        outline=[(488,458),(730,458),(765,395),(1461,395),(1490,461),(1583,461)]
        for i,((a,b),(c,d)) in enumerate(zip(outline,outline[1:])):
            thick=22 if not i else 25
            bar('Side plate',cast,x-7*s,a,b+1,c,d+1,20,thick,2.5)
            bar('Brass running board',brass,x,a,b,c,d,17,17,3.8)
            bar('Bright edge',sun,x+7*s,a,b-5,c,d-5,4,3.5,1.3)
            if c-a>60:
                for k in range(1,int((c-a)/48)+1):bolt((x+s*8,a+46*k,b+1),3.15,brun)
        for d,v in outline[1:-1]:
            cylinder('Elbow',brass,X,d,v,x-12*s,x+9*s,10.6,2.5,16)
            bolt((x+10*s,d,v),4.71,sun)
        for d,r in axles:
            v=rail-r
            box('Axle box',iron,(s*73,d,v-18),(10,51,77),4.93)
            for i in range(3):
                length=48+8*(2-i)
                pipe('Leaf spring',gunmetal,[(77*s,d-length,v-32-i*7),(77*s,d,v-43-i*7),
                                     (77*s,d+length,v-32-i*7)],3.73,9,36)
        for d in (792,986,1199,1375):bolt((s*74,d,460),5,iron)
        box('Brake hanger',iron,(s*86,594,479),(24,42,33),4.6)
    coupling()
    catcher()

def coupling():
    part()
    box('Tail buffer',cast,(0,496,515),(208,31,67),9.5)
    for s in (-1,1):
        cylinder('Shock absorber',iron,D,s*53,514,460,493,22,4)
        cylinder('Bolt seat',gunmetal,D,s*53,514,454,463,15,3)
        bolt((s*53,454,514),8,brass)
    box('Bronze backing',iron,(0,470,515),(134,17,54),7.11)
    box('Draft gear',cast,(0,468,515),(62,33,52),7)
    for s in (-1,1):
        bolt((s*51,461,515),8.7,brun)
        box('Jaw',gunmetal,(s*21,451,515),(14,24,55),3.11)
        box('Jaw',gunmetal,(0,451,515+s*20),(45,25,14),3.1)
        box('Socket',shade,(0,459,515),(37,12,36),3.6)
        x=s*146
        # Brass ladders outside the frame.
        for d in (522,578):
            cylinder('Ladder stile',brass,V,x,d,446,545,6.6,2.26,16)
            cylinder('Foot',brun,V,x,d,528,546,9,2.18,16)
        for v in (495,536):
            cylinder('Ladder rung',brass,D,x,v,520,579,4.38,1.5,16)
        for d in (493,524,563):
            cylinder('Railing',brass,V,x,d,343,457,5.5,2,16)
            for v in (349,438,450):cylinder('Socket',brun if v==438 else brass,V,x,d,v-5,v+5,8.5,2,16)
        for u in (50,99):
            cylinder('Railing',brass,V,s*u,491,343,458,5.37,2,16)
            for v in (350,450):cylinder('Socket',brass,V,s*u,491,v-6,v+6,8.26,1.86,16)
    cylinder('Post',brass,V,0,491,343,458,6,2,16)
    box('Brass edge',brass,(0,481,458),(311,20,18),4)
    for u in (-1,1):
        box('Rear ladder stile',brass,(u*94,466,512),(10,10,101),3)
        box('Rear ladder stile',brass,(u*138,466,512),(10,10,101),3)
        for h in (493,527,557):box('Tread',brass,(u*116,468,h),(48,11,6.66),1.89)
    pipe('Guard rail',brass,[(-145,585,343),(-145,491,343),(145,491,343),(145,585,343)],7.31,16,26)
    for x in range(-140,141,40):bolt((x,477,458),3.33,sun)

def girder(label,mat,a,b,edge,w,z,lip=2.5):
    axis=(P(*b)-P(*a)).normalized()
    right=(P(*edge)-P(0,0,0)).normalized()
    n=axis.cross(right).normalized()
    right=n.cross(axis)
    vs=[P(*p)+j*w*.5*right+k*z*.5*n for p in (a,b) for j in (-1,1) for k in (-1,1)]
    return m.mesh(label,mat,vs,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(1,5,7,3),(3,7,6,2),(2,6,4,0)],lip,True)

def catcher():
    part()
    box('Front buffer',brass,(0,1598,462),(257,17,16),4.58)
    box('Front bumper',cast,(0,1525,461),(259,80,25),6)
    box('Buffer bar',brass,(0,1525,465),(269,79,13),4)
    box('Toe plate',iron,(0,1571,470),(207,62,15),4)
    box('Bumper lip',brass,(0,1591,461),(292,27,14),4.1)
    box('Pilot board',red,(0,1598,479),(226,21,11),3)
    box('Toe reinforcement',scarlet,(0,1607,480),(219,6,7),2.36)
    box('Headstock',iron,(0,1496,462),(269,55,22),5)
    for t in (-1,1):
        bolt((t*122,1604,461),4.7,brun)
        box('Toe block',brass,(t*114,1587,462),(25,27,18),3.46)
    for x in range(-98,99,28):bolt((x,1608,479),2.88,sun)
    for sign in (-1,1):
        x=sign*136
        pipe('Front guard rail',brass,[(x,1588,461),(x,1588,429),(x*.63,1588,429),(x*.63,1588,459)],6.6,14,12)
        bolt((x*.63,1588,431),9)
        box('Rail mount',brun,(x,1588,459),(26,25,18),3.39)
        def lip(t,down):
            return (sign*(159 if down else 112)*t,(1702-209*t) if down else (1602-109*t),605-3.2*t if down else 484)
        # Recessed blackened sheet behind the slats.
        shadepoints=[]
        for h in (0,1):
            for t in (0,1):
                x,d,v=lip(t,h)
                shadepoints.append(P(x-sign*7*t,d-5,v))
        m.mesh('Recess',shade,shadepoints,[(0,1,3,2)])
        for h in (0,1):
            a,b=lip(0,h),lip(1,h)
            girder('Pilot rim',red,a,b,(0,0,1),19 if h else 14,15,2.98)
            pipe('Rolled lip',scarlet,[(x+3*sign,d+3,y-6) for x,d,y in (a,b)],2.82,10)
            for i in range(5):
                x,d,v=lip(i*.2+.075,h)
                bolt((x+6*sign,d+5.27,v),3.26,sun)
        for i in range(6):
            if sign<0 and not i:continue
            a,b=lip(i/5,0),lip(i/5,1)
            girder('Slat',red,a,b,(159*sign,-190 if i else 0,0),18 if i else 21,11,2.32)
            pipe('Scarlet edge',scarlet,[(x+(7*sign if i else 8),d+3.8,h) for x,d,h in (a,b)],1.92,9)
        box('Pilot mount',red,(146*sign,1494,487),(26,24,37),5.7)
        bolt((158*sign,1494,487),6)


def build():
    wheelrig()
    wheels()
    motion()
    boilers()
    firebox()
    stack()
    lightbox()
    frame()
    cab()
    roof()
    patina()
    m.rig()
    scene.timeline_markers.new('Forward',frame=1)
    scene.timeline_markers.new('Down',frame=10)
    scene.timeline_markers.new('Return',frame=19)
    scene.timeline_markers.new('Up',frame=28)
    scene.timeline_markers.new('Loop',frame=length+1)
    validate()
    m.armature.animation_data.action.name='Four revolutions'
    print(m.name,len(m.parts),'parts',len(m.bones),'bones',sum(len(p.data.vertices) for p in m.parts),'vertices')
    scene.world.color=(.13,.115,.16)
    m.studio(1440,beauty=(.81,.72,.21),lights=[
        ('Key',(-.72,.92,1.04),91,'fff3e1'),
        ('Sun',(.9,.53,1.01),73,'fff3e9'),
        ('Fill',(.95,-.68,.38),40,'ffdebe'),
        ('Rim',(-.64,-.73,.62),52,'ffefdf'),
        ('Sky',(.35,-.24,1.39),52,'c8dcff'),
        ('Bronze',(.82,-.29,.044),15,'ffdfac'),
        ('Valley',(.52,.93,-.49),18,'ffdca3'),
        ('Undercarriage',(-.41,-.96,-.58),11,'ffb690')])
    scene.view_settings.view_transform='Standard'
    scene.view_settings.look='None'
    scene.view_settings.exposure=-.452
    bpy.ops.wm.save_as_mainfile(filepath=str(BUILD/'engine.blend'),compress=True)
    if '--proof' in args:
        scene.world.use_nodes=True
        nt=scene.world.node_tree
        bg=nt.nodes['Background']
        mix=nt.nodes.new('ShaderNodeMixRGB')
        mix.inputs[1].default_value=(.154,.123,.15,1)
        mix.inputs[2].default_value=(1.37,1.28,1.18,1)
        nt.links.new(nt.nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray'],mix.inputs[0])
        nt.links.new(mix.outputs[0],bg.inputs[0])
        camera=scene.camera
        scene.cycles.samples=10 if '--draft' in args else 24
        scene.render.use_persistent_data=True
        scene.render.film_transparent=False
        views=[('front',0,0,1,452,602,602),('profile',pi*.5,0,1,1296,602,1296),
               ('back',pi,0,1,452,602,602),('beauty',.862,.216,1,1270,805,1270)]
        origin=P(0,base,centre)
        if '--wheels' in args:
            origin=P(0,1023,519)
            views=[('stroke'+str(f),pi*.5,.037,f,938,326,1038) for f in (1,8,14,22,28,33)]
        if '--single' in args:views=views[1:2]
        for label,a,e,f,w,h,span in views:
            scene.frame_set(f)
            eye=Vector((sin(a)*cos(e),cos(a)*cos(e),sin(e)))
            camera.location=origin+eye*3140
            camera.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
            camera.data.ortho_scale=span
            scene.render.resolution_x=w
            scene.render.resolution_y=h
            scene.render.filepath=str(BUILD/('engine-'+label+'.png'))
            bpy.ops.render.render(write_still=True)
    if '--draft' not in args:
        scene.frame_set(1)
        m.export('rattletrap-express/assets/models',26,frame_step=1,finishes=finishes)

build()
