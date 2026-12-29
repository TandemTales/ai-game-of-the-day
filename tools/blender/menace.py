"""Emberfall — creatures of the marsh, forest and high peaks.
Run under Blender 5.1 with -- thorn, cleaver, cinder or goat.
The same clip map as champions.py drives both animation and portrait proofing.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
from ember import *

gob=name=='thorn'
orc=name=='cleaver'
imp=name=='cinder'
goat=name=='goat'
assert orc or gob or imp or goat

green=skin('Skin','a0b737' if gob else '979236',.047,.51,'e8de82',51,.39)
moss=skin('Brow','819124' if gob else '82732c',.05,.51,'e1c96e',44,.47)
fire=skin('Skin of flame','df3d33',.04,.44,'ffa252',44,.36)
heat=skin('Lava','ff7230',.12,.47,'ffaa38',26,.29)
inner=skin('Membrane','ba5637' if not imp else 'ff6031',.08,.53,'f6a247',56,.51)
amber=m.material('Ember','ffac1e',.21,.27,.51)
black=skin('Ebony','211822',.1,.42,'63392f')
iron=skin('Old iron','4a4144',.58,.46,'eac5a6',34,.84)
axe=skin('Chipped iron','807471',.45,.43,'e6ba80',51,.89)
copper=skin('Copper','c87541',.45,.32,'fed1a4',17,.39)
cinch=skin('Jerkin','542a24',.14,.54,'d68762')
ox=skin('Oxblood','84222a',.07,.49,'ffa862')
hazel=skin('Maroon hide','722d2c',.11,.45,'e8ad79')
pumpkin=skin('Tangerine','e85121',.13,.53,'ffd270')
jaw=m.material('Mouth','380e16',.04,.62)
cream=skin('Cream','ffddb1',.04,.53,'fff6d1')
peach=m.material('Nose','fa8c76',.076,.39)
sides=[(-1,'.L'),(1,'.R')]
floor=849 if gob else 828 if orc else 793 if imp else 798

def hook(label,mat,path,bands):
    rope(label,mat,path,n=22,steps=6)
    points=smooth(path,9)
    for j,material in enumerate(bands):
        i=round((j+.61)*(len(points)-2)/len(bands))
        a,b=points[i],points[i+1]
        pill('Band',material,a.lerp(b,-.32)[:3],a.lerp(b,1.3)[:3],a.w*1.039,22)
def ear(s,x,y,v,w,h,mat):
    outline=[(0,.36),(.33,.17),(.72,.035),(1,0),(.946,.12),(.755,.485),
             (.58,.757),(.36,.94),(.18,.99),(.05,.896),(-.08,.65)]
    def loop(k,d):
        return [pos(s*(x+w*(.335+(a-.335)*k)),y+d-b*14-w*.15*a,
            v+h*(.54+(b-.54)*k)) for a,b in outline]
    m.loft('Pinna',mat,[loop(.08,-39),loop(.54,-33),loop(.98,0),
         loop(1,10),loop(.97,21),loop(.85,32),loop(.73,31),loop(.68,6)],smooth=True)
    m.loft('Ear',inner if not goat else peach,[loop(.02,12),loop(.21,16),loop(.53,23),
         loop(.72,26),loop(.76,27),loop(.60,17)],smooth=True)
    rope('Outer rim',mat,reflect(s,[(x,y+7,v+h*.43,18),(x+w*.34,y+23,v+h*.22,14),
           (x+w*.69,y+13-w*.085,v+h*.087,10),(x+w*.98,y+9-w*.15,v+h*.01,4)]),n=12)
    if gob:
        for u,t,r in [(.33,.88,24),(.73,.53,16)]:
            j=len(m.parts)
            X=s*(x+w*u)
            Y=y-14-w*.14*u
            V=v+h*t
            rope('Gilt hoop',copper,[(X,Y+r*cos(a),V+r*sin(a)) for a in (k*tau/20 for k in range(21))],
               7 if u<.4 else 6,9,2,axis=(1,0,0))
            rotate(j,(X,Y,V),'Z',21*s)
def teeth(s,x,y,v,w,h):
    rope('Ivory tusk',ivory,reflect(s,[(x,y,v,w),(x+w*.24,y+6,v+h*.16,w*.93),
         (x+w*.41,y+6,v+h*.51,w*.64),(x+w*.29,y+2,v+h*.84,w*.31),
         (x+w*.14,y-2,v+h,.4)]),n=15)
def eye(s,x,y,v,w,h,tilt):
    j=len(m.parts)
    bead('Socket',black,s*x,y-6,v,w+5,14,h+5,21)
    bead('Eye',amber,s*x,y,v,w,15,h,24)
    pupil=8 if imp else 12
    bead('Pupil',black,s*(x-w*.09),y+13,v-1,pupil,6,h*.65 if imp else h*.57,18)
    stud('Glint',pale,s*(x-w*.09)+5,y+18,v-6,4.3 if not imp else 3.2)
    rotate(j,(s*x,y,v),'Y',-tilt*s)
    rotate(j,(s*x,y,v),'Z',-23*s)
    for mat,dy,r in [(moss if not imp else fire,6,.98 if not imp else 1.38),
                       (black if not imp else carmine,15,.63 if not imp else .84)]:
        j=len(m.parts)
        rope('Brow',mat,reflect(s,[(x-w*1.21,y+dy,v+h*.08,4),(x-w*.71,y+dy,v+h*.23,11*r),
               (x+w*.08,y+dy,v-h*.57,17*r),(x+w*.86,y+dy,v-h,12*r),(x+w*1.25,y+dy,v-h*.92,1)]),n=11)
        for ob in m.parts[j:]:
            for point in ob.data.vertices:point.co.z+=h*.47
        rotate(j,(s*x,y,v),'Z',-23*s)
def run_root(y,fly=False):
    flex('Hips','Root',(0,0,y),[
        (1,0),(12,-2,(0,1,25 if fly else 5)),(25,1,(0,0,2)),(36,-1,(0,0,21 if fly else 6)),(49,0),
        (55,(-8,1,6),(0,4,22 if fly else 0)),(61,-3),(67,(-8,-1,-6),(0,4,29 if fly else 0)),
        (73,0),(78,(4,0,-11),(0,-7,24 if fly else 0)),(84,(-9,-1,17),(0,10,0)),
        (90,(-10,-4,20),(0,16,-12 if fly else 0)),(97,0),(105,(-4,-3,7)),(116,(-9,4,-4)),
        (121,0),(126,(13,8,5)),(132,(-4,-3,1)),(137,0),(145,(4,0,6)),(155,(-9,0,-11)),(169,0)])
def legs(tag,s,y,knee,x,flying=False,z=0):
    joint='Thigh'+tag
    flex(joint,'Hips',(s*x*.69,z,y),[
        (1,0),(25,(2,1,0)),(49,0),(52,32*s),(55,40*s),(58,26*s),(61,0),
        (64,-32*s),(67,-40*s),(70,-26*s),(73,0),(78,14-7*s),(84,20+s*11),(91,17+s*7),
        (97,0),(105,13+s*9),(115,14-s*6),(121,0),(126,21-s*6),(133,14),(137,0),(158,11),(169,0)])
    flex('Foot'+tag,joint,(s*x*.92,z,knee),[
        (1,0),(21,-8 if flying else 0),(49,0),(52,-37 if s>0 else 1),(55,-8 if s>0 else -6),
        (58,-26 if s>0 else -56),(61,-12 if s>0 else -77),(64,1 if s>0 else -37),(67,-6 if s>0 else -8),
        (70,-56 if s>0 else -26),(73,0),(78,-30),(84,-35),(91,-28),(97,0),
        (105,-24),(115,-22),(121,0),(126,-31),(133,-20),(137,0),(158,-18),(169,0)])

def shoe(s,tag):
    x=s*(89 if gob else 114)
    f=floor
    legs(tag,s,569 if gob else 564,684 if gob else 672,abs(x))
    m.active='Thigh'+tag
    pill('Leg',green,(x*.75,0,552),(x,3,f-106),52 if gob else 67,16)
    if gob:
        row_ring('Breeches',cinch,[(x*.7,0,563,54,61),(x*.84,-2,584,64,71),
            (x*.84,-2,628,82,83),(x*.87,3,651,77,77),(x*.9,2,681,58,55),
            (x*.93,-2,695,42,46)],20)
        rim('Cuff',hide,x*.94,0,688,48,50,9)
        for j in range(4):
            pill('Stitch',bronze,(x+s*15,79-j*4,612+j*17),(x+s*38,66-j*5,622+j*17),2.8,6)
    m.active='Foot'+tag
    start=len(m.parts)
    w=61 if gob else 72
    def stack(mat,items):
        turn('Leather',mat,[(f-z,w*r,w*d) for z,r,d in items],x,0,19)
    stack(hide,[(118,.86,.98),(135,.94,.99),(98,.99,1),(57,1,.9),(32,1.05,.96)])
    stack(cinch,[(142,1.02,1.03),(137,1.09,1.13),(94,1.09,1.08),(89,1.02,1)])
    for z in (142,94):rim('Piping',leather,x,0,f-z,w*1.065,w*1.09,4)
    for j in range(4):
        t=pi*j*.5+.45
        stud('Button',copper,x+w*1.11*sin(t),w*1.12*cos(t),f-116,10)
    turn('Sole',dark,[(f-d,w*a,w*b) for d,a,b in [
        (0,1.08,1.49),(5,1.16,1.58),(21,1.17,1.58),(29,1.1,1.55)]],x,38,22)
    bead('Boot',hide,x,55,f-44,w*1.1,w*1.24,44,21)
    bead('Toecap',leather if gob else cinch,x,86,f-47,w*.98,w*.97,43,19)
    rope('Braid',bronze if gob else leather,[(x+w*cos(t),87,f-36-55*sin(t)) for t in
        (i*pi/12 for i in range(13))],3,7,1)
    rotate(start,(x,0,f),'Z',-s*18)
def green_torso():
    run_root(542)
    for s,tag in sides:shoe(s,tag)
    flex('Chest','Hips',(0,0,523),[
        (1,0),(25,(3,-1,2),(0,0,7)),(49,0),(55,(-5,4,8)),(61,0),(67,(-4,-4,-8)),(73,0),
        (78,(0,0,-23)),(82,(-1,-3,-15)),(87,(-6,-5,22)),(92,(-1,-3,11)),(97,0),
        (104,(6,0,-9)),(114,(-12,1,2)),(121,0),(126,11),(132,(4,4,12)),(137,0),
        (149,(8,6,4)),(159,(4,-8,-9)),(169,0)])
    if gob:
        turn('Jerkin',cinch,[(324,86,62),(356,122,94),(395,128,98),(463,118,104),
              (517,138,118),(552,141,121),(587,148,121),(607,146,121)],n=24)
        rim('Hem',bronze,0,0,603,145,120,4)
        for s in [-1,1]:
            j=len(m.parts)
            block('Vent',hide,106*s,81,582,65,12,71,7)
            for sign in (-1,1):pill('Seam',bronze,(106*s+sign*23,87,553),
                                       (106*s+sign*23,87,617),3)
            rotate(j,(s*106,81,582),'Y',-s*25)
            rotate(j,(s*106,81,582),'Z',-s*29)
    else:
        turn('Torso',green,[(238,44,60),(263,92,87),(299,154,114),(340,172,129),
            (401,155,118),(446,139,107),(489,123,103),(555,118,98)],n=27)
        for s in (-1,1):
            bead('Pectoral',green,s*68,79,367,83,57,61)
            for i in range(3):bead('Abs',green,s*41,87,416+i*33,43,28,24)
            bead('Collar',green,s*88,5,311,83,69,59)
        turn('Skirt',ox,[(524,123,107),(558,137,128),(617,169,144),(639,167,141)])
        for j in range(12):
            a=j*pi/6
            q=len(m.parts)
            rows=[]
            for v,w,y in [(521,28,107),(576,32,139),(635+31*cos(2*a),38,164)]:
                rows.append([pos(w*x,y+dy,v-4*abs(x)) for x,dy in [
                      (-1,2),(-.87,8),(0,11),(.87,8),(1,2),(.9,-6),(-.9,-6)]])
            m.loft('Tasset',hazel,rows,2,True)
            for s in [-1,1]:
                pill('Gold trim',leather,(s*25,118,542),(s*34,169,628+30*cos(2*a)),3.2)
            rotate(q,(0,0,543),'Z',a*180/pi)
    v=537 if gob else 513
    w,d=(145,125) if gob else (130,118)
    turn('Belt',hide,[(v-27,w,d),(v-24,w+6,d+6),(v+24,w+6,d+6),(v+29,w,d)])
    for i in range(9):
        a=(i+.5)*tau/9
        stud('Stud',copper,(w+7)*sin(a),(d+7)*cos(a),v,9)
    buckle(0,d+13,v,36 if gob else 43,26 if gob else 34,copper)
    for s in [-1,1]:
        for side in (1,-1):
            path=[(112,27,371),(63,92,411),(0,130,445),(-63,110,475),(-116,41,499)] if gob else [
               (148,48,272),(116,104,310),(62,141,361),(0,145,401),(-55,117,447),(-113,84,481)]
            path=[(s*x,side*(y+7*s),v) for x,y,v in path]
            rope('Baldric',hide,path,21 if gob else 26,12,4,.45)
            for k in (-1,1):
                rope('Seam',leather,[(x+s*10*k,y+side*8,v+14*k) for x,y,v in path],2,6,2)
            for j in [1,3]:stud('Harness pin',copper,path[j][0],path[j][1]+side*9,path[j][2],10)
    if gob:
        k=len(m.parts)
        block('Pouch',leather,99,117,548,85,50,96,17)
        block('Pouch cover',hide,99,144,523,87,18,48,13)
        stud('Rivet',copper,98,153,538,11)
        rotate(k,(99,117,548),'Z',-34)
        for i in range(3):
            rim('Bandana',pumpkin if i!=1 else ox,0,0,330+19*i,101,91,29,
                 lambda x,y,v,t:(x,y+3,v+24*max(0,cos(t))**2))
        shaped_face('Bandana',pumpkin,[(105,71,341),(0,144,382),(-107,71,341),
                       (-57,118,426),(-6,146,485),(61,122,417)],3,23)
        for j in range(2):
            rope('Bandana',pumpkin,[(x,y,v+j*29) for x,y,v in [
                  (87,93,356),(52,142,385),(-9,143,402),(-81,98,364)]],9,8,3)
    else:
        j=len(m.parts)
        buckle(-6,154,398,37,28,copper)
        rotate(j,(-6,154,398),'Y',45)

def enemy_arm(s,tag):
    j=112 if gob else 157 if orc else 52
    b=178 if gob else 214 if orc else 99
    w=232 if gob else 262 if orc else 144
    a=391 if gob else 336 if orc else 520
    v=475 if gob else 445 if orc else 580
    h=(570 if s>0 else 600) if gob else (562 if s>0 else 602) if orc else 630
    k=1 if gob else 1.53 if orc else .84
    mat=fire if imp else green
    flex('Arm'+tag,'Chest',(s*j,0,a),[
        (1,0),(21,(3,-4*s,0)),(49,0),(55,(-29*s,-5*s,0)),(61,0),(67,(29*s,-5*s,0)),(73,0),
        (78,(66 if s>0 else 5,-43*s,-9*s)),(82,(92 if s>0 else 9,-49*s,13*s)),(87,(37,-21*s,14*s)),
        (91,(14,-16*s,5*s)),(97,0),(105,(19,-47*s,0)),(115,(31,-32*s,-9*s)),(121,0),
        (126,(-31,-21*s,0)),(132,(6,-8*s,0)),(137,0),(147,(69,-66*s,0)),(155,(53,-34*s,0)),(169,0)])
    pill('Arm',mat,(s*j,4,a),(s*b,11,v),43*k)
    bead('Muscle',mat,s*(.6*j+.4*b),24,(a+v)/2,39*k,36*k,43*k)
    bead('Deltoid',mat,s*j,0,a,46*k,44*k,43*k)
    if gob or orc and s<0:
        start=len(m.parts)
        x=j*s
        z=a-12
        turn('Pauldron',hide if gob else iron,[(z+t*k,k*d,k*d*1.25)
              for t,d in [(-49,21),(-37,47),(-11,54),(25,57),(36,55),(32,52)]],x,0,20)
        for p in (19,27):rim('Flange',leather if gob else axe,x,0,z+p*k,58*k,70*k,5*k)
        for i in range(6):
            t=pi*i/3
            xx=x+52*k*sin(t);yy=66*k*cos(t)
            stud('Stud',copper,xx,yy,z-8,9*k)
            if orc:rope('Spike',copper,[(xx,yy,z-9,23),(xx+33*sin(t),yy+33*cos(t),z-32,1)],
                       n=4,steps=1)
        rotate(start,(x,0,z),'Y',-s*29)
    flex('Hand'+tag,'Arm'+tag,(s*b,11,v),[
        (1,0),(19,3),(49,0),(55,(16,0,4*s)),(61,4),(67,(16,0,-4*s)),(73,0),
        (78,(47,0,12*s)),(82,(34,4*s,18*s)),(87,(19,11*s,25*s)),(92,-8),(97,0),
        (106,(17,0,-22*s)),(114,22),(121,0),(128,-26),(137,0),(149,19),(155,31),(169,0)])
    x=w*s
    depth=67 if not imp else 45
    pill('Arm',mat,(s*b,12,v),(x,depth,h),34*k,14)
    if not imp:
        i=len(m.parts)
        cx=(w+b)*.5*s
        center=(v+h)/2-12
        turn('Bracer',cinch if gob else iron,[(center+dz*k,r*k,r*k) for dz,r in [
             (-44,48),(-31,46),(-14,44),(11,42),(26,44),(34,46)]],cx,38,18)
        for dz,r in [(-40,49),(-16,46),(30,46)]:
            rim('Band',leather if gob else axe,cx,38,center+dz*k,r*k,r*k,4*k)
        block('Plate',hide if gob else iron,cx,80*k,center,49*k,14,78*k,9)
        if orc:
            rope('Spike',axe,[(cx,84*k,center,34),(cx,84*k+29,center,1)],n=4,steps=1)
        else:stud('Rivet',bronze,cx,91,center-21,7)
        rotate(i,(cx,38,center),'X',24)
        rotate(i,(cx,38,center),'Y',-s*23)
    bead('Knuckles',mat,x,depth,h,44*k,43*k,46*k)
    for i in range(3):
        rope('Finger',mat,[(x+s*a*k,depth+k*(23*(i-1)+dy),h+k*dv,r*k) for a,dy,dv,r in [
             (31,-5,-8,18),(32,11,11,19),(22,16,31,16),(5,21,37,15),(-3,20,30,11)]],n=10)
        if imp:
            rope('Talon',black,[(x+14*s,depth+11+11*i,h+18,12),(x+16*s,depth+19+11*i,h+39,9),
                   (x+4*s,depth+18+11*i,h+54,1)],n=8)
    rope('Thumb',mat,[(x-s*a*k,depth+k*dy,h+k*dv,r*k) for a,dy,dv,r in [
             (9,22,-19,19),(24,27,-11,21),(32,31,8,16),(25,39,18,12)]],n=11)
    if not imp and s>0:
        start=len(m.parts)
        x-=7
        if gob:
            pill('Hilt',leather,(x,84,h-26),(x,84,h+74),14)
            block('Guard',copper,x,101,h+55,87,34,21,6)
            m.loft('Blade',axe,[[pos(x+a*size,101+b*size*.47,h+z) for a,b in [
                (-1,0),(0,1),(1,0),(0,-1)]] for size,z in [(29,65),(23,112),(1,207)]])
            rotate(start,(x,101,h),'Y',9)
        else:
            pill('Haft',leather,(x,111,h-74),(x,111,h+135),22)
            for z in (-67,68,116):pill('Ferrule',iron,(x,94,h+z),(x,94,h+z+16),26)
            profile=[(-33,-16),(5,-38),(52,-24),(43,24),(82,68),(111,54),
                     (102,110),(72,152),(20,174),(-34,177),(-43,155)]
            def edge(scale):
                return [(x+a*scale,145,h+86+z*scale) for a,z in profile]
            shaped_face('Axe',steel,edge(1),3.5,61)
            shaped_face('Cheek',iron,edge(.85),2,70,6)
            rotate(start,(x,94,h),'Z',-9)
            rotate(start,(x,94,h),'Y',3)

def head_track(v):
    flex('Head','Chest',(0,0,v),[
        (1,0),(13,(3,2,-7)),(33,(2,-3,7)),(49,0),(55,(9,-3,-14)),(61,(5,1,1)),
        (67,(9,3,14)),(73,0),(79,(-6,-3,27)),(84,(7,0,-14)),(90,(4,2,-29)),(97,0),
        (105,(-6,3,9)),(114,(8,0,3)),(121,0),(126,(15,3,-3)),(131,-9),(137,0),
        (149,(6,4,-17)),(158,(9,-7,17)),(169,0)])
def green_face():
    head_track(305)
    y=16
    if gob:
        bead('Head',green,0,28,232,139,113,115,33)
        bead('Muzzle',green,0,79,270,116,98,64,24)
        bead('Chin',green,0,114,318,74,59,29,25)
        for s in (-1,1):
            bead('Cheek',green,82*s,80,279,56,62,51,19)
            rope('Cheek',green,reflect(s,[(53,147,267,4),(92,144,259,13),(116,125,273,14),(102,123,295,6)]),n=10)
            eye(s,64,144,230,37,24,16)
            rope('Forehead',green,reflect(s,[(13,153,228,4),(25,131,196,18),(50,97,160,15),(81,69,152,7)]))
            rope('Grin',jaw,reflect(s,[(0,176,312,6),(50,171,306,7),(84,155,289,5),(108,146,274,2)]),n=10)
            teeth(s,69,164,301,9,-30)
            for j in range(2):stud('Tooth',cream,(42+j*9)*s,172-j*1,305-j*2,4)
            ear(s,124,-9,131,180,157,green)
        bead('Nose',moss,0,169,267,38,41,26,21)
        bead('Nose',green,0,201,268,22,16,19)
        for s in (-1,1):bead('Nostril',cinch,s*23,196,273,9,6,5)
        # Peaked oxblood hood with pierced ear openings.
        def hood(a,u,d=0):
            x=(158+9*sin(a)**4)*sin(a)
            y=157-38*(sin(a)**2)-12*abs(a/pi)
            v=116+229*abs(a/pi)+49*sin(a*.98)**2+4*sin(a*4)
            w=149+d
            k=sin(u*pi*.5)
            center=179-145*cos(a)
            return (x*(1-k)+w*sin(a)*k+27*sin(u*pi)*sin(a),
              y*(1-u)-u*(132+17*cos(a))+d*(1-u),v*(1-k)+center*k-42*sin(pi*u)*cos(a))
        rows=[]
        for j in range(19):
            angles=[tau*i/68-pi for i in range(69)]
            rows.append([pos(*hood(t,j/18)) for t in angles]+[pos(*hood(t,j/18,-10)) for t in reversed(angles)])
        ring=len(rows[0])//2
        faces=[]
        for j in range(len(rows)-1):
            for i in range(2*ring):
                a=2*j*ring+i
                b=2*j*ring+(i+1)%(2*ring)
                faces.append((a,b,b+ring*2,a+ring*2))
        for base in (0,(len(rows)-1)*2*ring):
            for i in range(ring-1):
                a=base+i
                b=base+2*ring-i-1
                faces.append((a,a+1,b-1,b))
        m.mesh('Hood',hazel,[p for row in rows for p in row],faces,smooth=True)
        row_ring('Back',hazel,[(0,-91,20,7,12),(0,-86,41,54,75),(0,-77,62,100,116),
             (0,-79,92,126,118),(0,-87,155,151,120),(0,-90,223,156,126),
             (0,-83,271,137,124),(0,-88,311,123,88),(0,-71,343,94,69),
             (0,-66,356,41,32)],n=35)
        rope('Knot seam',hide,[(0,-100,27),(0,-163,41),(0,-190,72),
             (0,-208,148),(0,-216,225),(0,-209,271),(0,-170,318)],4.8)
        for i in range(7):
            for s in (-1,1):
                z=67+i*27
                y=-190-min(1,i*.35)*26
                pill('Seam cross',bronze,(-s*11,y,z-7),(s*11,y-2,z+7),2.7,6)
        rope('Hood hem',leather,[hood(i*tau/60-pi,0,2) for i in range(61)],8.6,9,2)
        for k in range(32):
            a=k*tau/32-pi
            pill('Stitch',bronze,hood(a,.028,7),hood(a+.11,.027,7),2.6,6)
        for i in range(9):
            j=i/10
            x,y,z=hood(0,j,6)
            for s in (-1,1):
                pill('Stitch',bronze,(-9*s,y,z-2),(9*s,y-12,z-3),2)
        flex('Knot','Head',(0,-204,272),[(1,0),(22,(3,6,-2)),(49,0),(55,-26),(61,2),
             (67,-28),(73,0),(85,(-34,21,-11)),(97,0),(121,0),(129,-33),(137,0),(151,-14),(169,0)])
        bead('Knot',ox,0,-210,274,29,29,27)
        for s in (-1,1):
            rope('Ribbon',scarlet,reflect(s,[(0,-209,274,11),(9,-228,296,15),(18,-241,337,22),
                 (21,-255,364+44*s,14),(34,-265,405+38*s,1)]),depth=.35,n=11,axis=(0,1,0))
    else:
        turn('Head',green,[(102,49,66),(128,81,103),(175,102,112),(206,102,115),
             (239,100,107),(272,91,106),(301,74,89)],0,8,26)
        bead('Lower jaw',green,0,92,279,94,71,46,24)
        for s in [-1,1]:
            bead('Jaw',green,s*59,77,256,47,67,49)
            rope('Scowl',jaw,reflect(s,[(0,151,242,6),(25,150,244,6),(51,143,258,5),(70,132,272,3)]))
            rope('Lip',moss,reflect(s,[(0,155,255,11),(28,155,257,11),(58,147,274,9),(73,133,281,6)]))
            eye(s,42,122,198,26,17,12)
            teeth(s,61,155,261,15,-52)
            ear(s,91,-10,169,67,70,green)
        bead('Muzzle',green,0,115,226,58,35,29)
        bead('Nose',moss,0,146,210,29,21,15)
        for s in [-1,1]:
            stud('Wing',green,s*21,145,210,9)
            bead('Nostril',dark,s*18,156,214,6,5,4)
        cap=[(68,22,24),(75,47,49),(88,70,74),(101,84,89),(127,100,104),(169,106,117)]
        turn('Kettle helm',iron,cap,n=46)
        rope('Stripe',ox,[(0,y,z) for z,w,y in reversed(cap)]+[(0,-y,z) for z,w,y in cap],
                25,14,5,.25,axis=(0,1,0))
        turn('Rim',iron,[(128,99,106),(132,108,113),(157,112,120),(166,108,119)])
        for z,r in [(133,109),(165,111)]:rim('Lip',axe,0,0,z,r,r+8,3.4)
        for i in range(12):
            a=i*tau/12
            stud('Rivet',copper,110*sin(a),119*cos(a),151,10)
        gem(0,127,149,30,31,copper)
        for s in [-1,1]:
            i=len(m.parts)
            outline=[(x*s,y,z) for x,y,z in [
             (57,73,156),(107,47,153),(125,32,235),(94,67,277),(83,81,235)]]
            shaped_face('Side guard',iron,outline,3,55)
            rope('Edging',axe,outline+[outline[0]],5,8,1)
            rotate(i,(99*s,55,187),'Z',-12*s)
if gob or orc:
    green_torso()
    for s,tag in sides:enemy_arm(s,tag)
    green_face()
    finish(1040,(['Hips','Foot.L','Foot.R'],'Sole',floor))

def batwing(s,tag):
    flex('Wing'+tag,'Chest',(s*38,-41,521),
           [(i,(10*sin(i*.31),0,s*39*sin((i-1)*pi/6))) for i in range(1,170,3)])
    leading=[(41,-36,503),(95,-66,496),(131,-58,471),(159,-49,421),(184,-53,428),
             (217,-64,445),(256,-81,473),(282,-89,504),(301,-95,547)]
    bottom=[(40,-34,558),(71,-54,544),(115,-46,542),(140,-49,555),(184,-55,541),
            (218,-73,589),(247,-78,538),(267,-93,524),(301,-95,547)]
    upper=smooth(leading,6)
    lower=[]
    for x,y,v in upper:
        for x0,x1,v0,v1,bend in [(40,137,558,574,33),(137,218,574,590,47),(218,302,590,546,41)]:
            if x0<=x<=x1:
                f=(x-x0)/(x1-x0)
                lower.append(Vector((x,y,v0*(1-f)+v1*f-bend*4*f*(1-f))))
                break
    rows=[]
    for t in [0,.16,.37,.63,.82,.98]:
        pts=[]
        for i,pt in enumerate(lower):
            x,y,z=upper[i].lerp(pt,t)
            pts.append(pos(x*s,y+9*sin(pi*t),z))
        rows.append(pts+[q-Vector((0,6,0)) for q in reversed(pts)])
    m.loft('Batwing',heat,rows,smooth=True)
    rope('Spar',fire,[(*q,r) for q,r in zip(reflect(s,leading),[14,13,10,14,10,9,8,6,2])],n=10)
    for x,y,z in [(137,-62,575),(218,-70,590)]:
        rope('Bone',fire,reflect(s,[(159,-39,421,10),(.5*(159+x)+18,y+14,.5*(421+z),8),(x,y,z,2)]),n=9)
    stud('Knuckle',scarlet,159*s,-49,421,15)
if imp:
    run_root(610,True)
    for s,tag in sides:
        x=62*s
        legs(tag,s,621,692,59,True)
        m.active='Thigh'+tag
        bead('Thigh',fire,x*.83,-2,654,35,37,49)
        m.active='Foot'+tag
        bead('Knee',fire,x,11,687,29,32,29)
        pill('Calf',fire,(x,0,678),(x,-4,763),26)
        bead('Foot',fire,x,19,755,52,58,33)
        for i in range(3):
            z=x+s*(i-1)*33
            bead('Toe',fire,z,53,758,22,33,27)
            rope('Talon',black,[(z,69,759,17),(z,91,770,15),
                  (z+s*(i-1)*9,103,792,2)],n=11)
    flex('Tail','Hips',(0,-48,593),[(f,(5*sin(t),3*sin(t),14*sin(t)))
         for f,t in ((k,(k-1)*tau/24) for k in range(1,171,4))])
    rope('Tail',fire,[(0,-46,593,13),(-27,-94,668,13),(-104,-159,724,11),
         (-172,-188,716,10),(-211,-190,670,9),(-221,-176,629,9)],n=11)
    shaped_face('Pike',fire,[(-195,-165,657),(-225,-167,585),(-251,-171,654),(-222,-173,646)],3,20)
    flex('Chest','Hips',(0,0,587),[(1,0),(26,-6),(49,0),(55,-5),(60,3),(67,-5),(73,0),
         (79,(0,0,-21)),(88,(-8,0,19)),(97,0),(104,6),(114,-10),(121,0),(127,9),
         (137,0),(149,9),(155,-8),(169,0)])
    turn('Belly',fire,[(453,46,50),(499,57,49),(537,62,65),(582,74,79),
         (620,64,63),(645,44,41),(657,23,20)])
    stud('Navel',scarlet,0,79,599,4)
    turn('Collar',gold,[(462,52,57),(473,56,60),(491,59,62),(497,56,63)])
    gem(0,66,501,25,32,m.material('Jade','8cc637',.36,.21,.38))
    for s,tag in sides:
        enemy_arm(s,tag)
        batwing(s,tag)
    head_track(448)
    turn('Head',fire,[(185,61,76),(202,87,95),(246,129,121),(294,142,135),
           (350,151,143),(398,146,131),(431,117,119),(457,67,76),(467,38,39)],n=44)
    for s in [-1,1]:
        ear(s,126,-2,233,161,163,fire)
        eye(s,68,126,335,51,42,19)
        hook('Ram',black,reflect(s,[(92,-2,245,54),(122,-33,195,54),(122,-61,134,44),
           (145,-101,95,40),(192,-137,96,35),(229,-147,118,27),
           (248,-127,163,18),(234,-102,197,14),(214,-96,194,8),(211,-93,180,1)]),
            [scarlet,iron,scarlet,iron,scarlet,iron,scarlet,iron,iron,scarlet,iron])
    for i in range(7):
        a=i*tau/7
        for r in (1,.71):
            rope('Flame',scarlet if r==1 else fire,[(16*sin(a),13*cos(a),205,16),
                (r*48*sin(a),r*71*cos(a),198,24),(r*85*sin(a),r*108*cos(a),213,20),
                (r*86*sin(a),r*132*cos(a),251,11),(r*73*sin(a),r*133*cos(a),281,1)],n=10)
    rope('Forelock',fire,[(0,-6,208,24),(-19,-16,172,21),(-10,-26,151,9),(1,-30,145,1)])
    bead('Nose',fire,0,140,361,23,19,14)
    for s in [-1,1]:stud('Nostril',carmine,s*11,158,367,4)
    shaped_face('Grin',jaw,[(x,153-abs(x)*.223,v) for x,v in [
        (-89,376),(-35,384),(0,385),(35,384),(89,376),(48,414),(0,427),(-48,414)]],2.6,16)
    bead('Tongue',scarlet,0,153,416,31,8,8)
    for s in [-1,1]:teeth(s,49,153,384,14,41)
    finish()

if goat:
    run_root(583)
    fleece=skin('Fleece','ffe7c3',.032,.61,'fff5c3',33,.49)
    curls=skin('Cream','fff1dc',.021,.53,'fffdec',51,.45)
    hoof=skin('Hoof','623324',.16,.4,'eca673',30,.46)
    horn=skin('Horn','ee9a32',.21,.43,'ffce61')
    eye_mat=m.material('Hazel','6d3217',.07,.17)
    def curl(x,y,v,w,a,style=fleece):
        start=len(m.parts)
        rope('Lock',style,[(x+w*dx,y+w*dy,v+w*dv,r*w) for dx,dy,dv,r in [
             (-.62,-.78,-.92,.24),(-.47,-.56,-.31,.61),
             (-.26,-.38,.18,.72),(.08,-.33,.48,.59),(.46,-.27,.43,.46),
             (.67,-.22,.17,.32),(.61,-.19,-.18,.18),(.43,-.16,-.28,.04)]],n=12,steps=3)
        rotate(start,(x,y,v),'Z',-a*180/pi)
    # Diagonally opposite hooves step together as a trot.
    feet=['Hips']
    for row,z in [('Fore',118),('Rear',-125)]:
        for s,tag in sides:
            x=s*(88 if z>0 else 101)
            tag=row+tag
            legs(tag,s if z>0 else -s,604,700,s*x,z=z)
            m.active='Thigh'+tag
            bead('Leg',cream,x,z,665,65,65,95)
            m.active='Foot'+tag
            feet.append(m.active)
            for i in range(6):
                a=tau*i/6
                curl(x+54*sin(a),z+56*cos(a),711,33,a,curls)
            for i in range(-1,2,2):
                row_ring('Sole',hoof,[(x+19*i,z,709,21,34),(x+21*i,z,745,28,49),
                   (x+28*i,z+5,773,27,59),(x+31*i,z+7,795,28,58),(x+31*i,z+10,798,26,51)],n=18)
    m.active='Hips'
    bead('Body',cream,0,0,579,175,214,138,29)
    for level,v,w,d,sz in [(0,641,174,210,61),(1,556,178,215,62),(2,486,137,178,54)]:
        for j in range(13):
            a=tau*(j+level*.43)/13
            curl(w*sin(a),d*cos(a),v+12*sin(a*4),sz+rng.randrange(-3,4),a,curls if j%3==2 else fleece)
    for i in range(3):curl(23*(i-1),-50*i,450,49,pi/2,fleece)
    flex('Tail','Hips',(0,-188,549),[(f,(6*sin(t),17*sin(t),23*cos(t))) for f,t
                                     in [(i,(i-1)*pi/6) for i in range(1,170,3)]])
    bead('Pom',fleece,0,-243,474,58,69,72)
    for j in range(5):curl(55*sin(tau*j/5),-249+60*cos(tau*j/5),457,43,tau*j/5,curls)
    curl(0,-262,417,53,2.79,curls)
    flex('Chest','Hips',(0,63,555),[
        (1,0),(13,-4),(25,0),(37,-2),(49,0),(55,-2),(61,3),(67,-2),(73,0),
        (80,6),(86,-8),(97,0),(110,-5),(121,0),(127,3),(137,0),(149,6),(161,1),(169,0)])
    bead('Chest',cream,0,109,470,123,107,116)
    j=len(m.parts)
    turn('Collar',scarlet,[(415,109,104),(423,127,111),(476,135,121),(485,121,109)],0,116,36)
    for z,r in [(422,125),(479,131)]:rim('Binding',ox,0,116,z,r,r*.913,5)
    for i in range(16):
        t=i*tau/16
        stud('Stud',gold,132*sin(t),116+120*cos(t),448,10)
    rotate(j,(0,116,447),'X',-13)
    flex('Bell','Chest',(0,235,478),[(f,(a,0,3*sin(f*.37))) for f,a in [
         (1,0),(18,8),(31,-2),(49,0),(53,28),(58,2),(61,19),(67,8),(73,0),(84,16),
         (91,8),(97,0),(121,0),(127,38),(133,-14),(137,0),(155,6),(169,0)]])
    rope('Loop',gold,[(26*sin(t),246,493+26*cos(t)) for t in (i*tau/22 for i in range(23))],6)
    bead('Bell',gold,0,264,570,72,64,70,27)
    rim('Ring',honey,0,264,573,71,64,7)
    bead('Opening',dark,0,325,597,13,4,13)
    rope('Slit',dark,[(0,325,598),(0,318,610),(0,299,632),(0,264,640)],4)
    for s,tag in sides:
        rope('Scroll',bronze,reflect(s,[(9,320,547),(27,308,536),(44,304,549),(35,312,555),(29,313,547)]),2.1,7,3)
    head_track(419)
    bead('Head',fleece,0,138,306,159,149,149,35)
    for v,w,d,r in [(354,161,132,41),(285,148,141,38),(230,128,100,41)]:
        for j in range(11):
            a=(j-5)*.374+pi
            curl(w*sin(a),138+d*cos(a),v+cos(j)*17,r,a,fleece if j%3 else curls)
    for s,tag in sides:
        start=len(m.parts)
        ear(s,125,97,246,129,104,fleece)
        rotate(start,(s*138,97,277),'Y',s*22)
        hook('Horn',horn,reflect(s,[(89,126,187,51),(122,95,125,53),(159,54,107,45),
            (194,21,128,36),(218,8,166,28),(215,10,209,21),(190,17,224,15),
            (168,34,205,8),(169,42,191,1)]),[bronze]*9)
        bead('Lid',hoof,78*s,240,283,36,29,43,23)
        bead('White',ivory,76*s,243,288,33,29,39,23)
        bead('Iris',eye_mat,69*s,260,287,26,19,34,23)
        bead('Pupil',black,69*s,268,282,24,17,27,21)
        stud('Glint',pale,s*67-6,284,275,8)
        bead('Cheek',fleece,s*76,219,349,63,57,65,24)
        bead('Blush',m.material('Blush','ffb88f',0,.71),s*96,267,341,21,4,12)
        curl(98*s,204,221,43,1.35*s,curls)
    bead('Smile',jaw,0,269,354,37,22,42,24)
    bead('Tongue',scarlet,0,287,371,23,9,14)
    for s in [-1,1]:bead('Cheek',fleece,s*18,276,326,27,28,22,22)
    bead('Nose',peach,0,293,311,21,14,12)
    for s in [-1,1]:bead('Nostril',ox,9*s,305,311,4.2,2.2,3.3)
    for i in range(4):
        curl(-58+34*i,224+24*sin(i),178+sin(i)*21,55+.1*i,-.27+i*.31,curls)
    rope('Chin',curls,[(0,223,396,21),(0,249,426,43),(0,261,453,28),(4,256,487,1)],n=18)
    finish(1040,(feet,'Sole',floor))
