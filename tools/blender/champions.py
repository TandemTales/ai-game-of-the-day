"""Emberfall Gauntlet — the knight, nightfox and star sage.
Blender 5.1 background script. Run with -- fighter, -- rogue or -- wizard.
The cape, hood, plume, sleeves and weapons follow separate animation tracks.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
from ember import *

knight=name=='fighter'
rogue=name=='rogue'
sage=name=='wizard'
assert knight or rogue or sage

flex('Hips','Root',(0,0,536),[
    (1,0),(25,0,(0,0,3)),(49,0),(52,(0,4,5)),(55,(0,0,6)),(58,(0,-4,4)),
    (61,0),(64,(0,-4,-5)),(67,(0,0,-6)),(70,(0,4,-4)),(73,0),
    (78,(0,4,-12)),(84,(-4,2,9)),(89,(-5,-3,16)),(93,(0,-2,7)),(97,0),
    (106,(-6,-3,6)),(114,-5),(121,0),(126,(8,-7,-9)),(131,(5,3,8)),(137,0),
    (147,(0,4,0)),(157,(0,-4,0)),(169,0)])
bead('Seat',dark,0,-5,558,103,87,84,24)

def boot(s,tag):
    x=s*(111 if knight else 103 if rogue else 83)
    h=835 if knight else 866 if rogue else 839
    knee=x*.82
    flex('Thigh'+tag,'Hips',(s*61,0,561),[
        (1,0),(49,0),(52,27*s),(55,39*s),(58,27*s),(61,0),(64,-27*s),(67,-39*s),(70,-27*s),(73,0),
        (78,15-9*s),(84,17+14*s),(89,23+12*s),(94,7),(97,0),
        (106,14-s*11),(114,9-s*7),(121,0),(126,19),(131,14),(137,0),
        (145,8),(157,4),(169,0)])
    row_ring('Breeches',wool if rogue else dark,[(s*a,0,z,w,d) for a,z,w,d in [
          (58,535,42,60),(62,557,58,68),(68,605,65,74),(73,633,60,71),
          (79,655,61,68),(85,669,53,56),(86,691,45,46)]],24)
    if rogue:
        for i in range(3):
            bead('Fold',wool,knee,1,655+i*15,57-i*3,65-i*3,24,17)
    flex('Knee'+tag,'Thigh'+tag,(knee,12,668),[
        (1,0),(49,0),(52,-58 if s>0 else -4),(55,-21 if s>0 else -5),
        (58,-24 if s>0 else -66),(61,-6 if s>0 else -84),(64,-4 if s>0 else -58),
        (67,-5 if s>0 else -21),(70,-66 if s>0 else -24),(73,0),
        (78,-32),(84,-31),(89,-39),(94,-14),(97,0),(106,-31),(114,-21),
        (121,0),(126,-39),(131,-27),(137,0),(145,-18),(157,-10),(169,0)])
    row_ring('Greaves',steel if knight else hide,[
        (knee,0,649,47,48),(knee,-1,681,51,53),(x*.91,-4,724,49,49),
        (x*.98,-6,h-79,43,47),(x,-5,h-48,41,46)],23)
    if knight:
        start=len(m.parts)
        bead('Knee cup',steel,knee,38,666,51,39,38,24)
        rope('Knee ridge',gold,[(knee+t*s,y,v) for t,y,v in [
          (-50,38,677),(-38,69,684),(0,76,699),(38,62,681),(50,32,673)]],4.7)
        rope('Patellar seam',steel,[(knee,65,641,1.4),(knee,77,663,4),(knee,77,695,1.5)],n=9)
        rotate(start,(knee,0,668),'Z',s*-7)
    if rogue:
        start=len(m.parts)
        turn('Turned boot cuff',leather,[(703,49,49),(710,59,61),(731,60,62),(755,58,61)],x*.93,0)
        for z in [709,750]:rim('Cuff piping',bronze,x*.93,0,z,58,61,4)
        shaped_face('Vamplate',bronze,reflect(s,[(53,35,745),(81,57,713),(97,64,700),(118,53,716),(149,39,732),(122,52,752),(81,64,754)]),2)
        rotate(start,(x,0,744),'Y',-s*7)
    start=len(m.parts)
    turn('Boot strap',hide,[(h-125,46,49),(h-120,54,55),(h-96,53,55),(h-91,44,51)],x*.92,-3,23)
    for z in (h-120,h-97):rim('Leather piping',leather,x*.92,-3,z,53,56,2.1)
    for i in range(2):stud('Buckle',bronze,x*.92+s*(12+i*23),50-13*i,h-110,8)
    rotate(start,(x,-3,h-109),'Y',s*10)
    flex('Foot'+tag,'Knee'+tag,(x,-7,h-65),[
        (1,0),(49,0),(52,18),(55,-5-s*8),(58,3 if s>0 else 21),(61,0),
        (64,18),(67,-5+s*8),(70,21 if s>0 else 3),(73,0),(78,15+s*9),
        (84,13-s*11),(89,17-10*s),(94,6),(97,0),(106,16+9*s),(114,12+s*7),
        (121,0),(126,19),(131,13),(137,0),(145,9),(157,5),(169,0)])
    start=len(m.parts)
    def strip(label,mat,rows,n=8):
        sections=[]
        for y,dz,w,high,low in rows:
            points=[]
            for i in range(2*n):
                t=i*pi/n
                a=sin(t);b=cos(t)
                px=w*abs(a)**(.42 if b>0 else .62)*(1 if a>=0 else -1)
                z=(low if b>0 else -high)*abs(b)**(.37 if b>0 else .72)
                points.append(pos(x+px,y,h+dz+z))
            sections.append(points)
        m.loft(label,mat,sections,smooth=True)
    strip('Calfskin boot',hide,[(-60,-53,39,22,28),(-46,-56,49,35,39),(0,-64,47,37,46),
          (33,-62,48,31,43),(51,-52,54,28,33),(84,-47,59,31,28),
          (111,-43,58,24,25),(129,-41,41,16,19),(132,-39,19,10,15)],14)
    strip('Sole',dark,[(-65,-15,42,10,14),(-54,-15,53,13,15),(-4,-16,55,11,14),
          (10,-19,52,9,7),(41,-19,54,9,7),(66,-14,61,13,14),
          (107,-14,61,14,14),(128,-14,53,13,14),(134,-14,38,12,14)],10)
    strip('Toe cap',leather,[(59,-46,58,34,20),(83,-46,61,35,23),
          (109,-43,59,30,19),(127,-41,49,21,18),(134,-37,24,12,10)],14)
    rope('Toe piping',hide,[(x+58*cos(t),62,h-33-48*sin(t)) for t in (j*pi/14 for j in range(15))],3.4)
    rope('Sole welt',leather,[(x+dx,dy,h-27) for dx,dy in [
       (53,-50),(54,18),(59,47),(61,102),(46,131),(0,137),(-45,131),
       (-61,102),(-57,48),(-54,18),(-54,-48)]],3.4)
    if rogue:
        rope('Vamp',gold,[(x+dx,y,h+dv) for dx,y,dv in [(-54,88,-39),(-42,92,-66),
           (0,105,-78),(44,89,-61),(55,87,-43)]],5.5)
    rotate(start,(x,0,h-56),'Z',s*-15)
for s in [-1,1]:boot(s,'.R' if s>0 else '.L')

# Diamond quilting is modeled into the tunic. A bell-shaped panel at the
# waist flares over both legs and lifts with the knees during the stride.
flex('Torso','Hips',(0,0,524),[(1,0),(16,(-1,-2,1),(0,0,6)),(32,(-1,2,-2),(0,0,4)),(49,0),
    (52,(-9,1,-3)),(55,(-12,4,9)),(61,(-8,0,1)),(67,(-12,-4,-9)),(70,(-9,-2,-3)),(73,0),
    (78,(1,3,-29)),(82,(-7,1,-14)),(86,(-13,-4,19)),(90,(-5,-4,24)),(97,0),
    (102,(-4,3,11)),(108,(-5,-9,-22)),(114,(-5,-3,-16)),(121,0),
    (126,(11,-7,-6)),(132,(-6,4,4)),(137,0),(147,(6,2,-5)),(158,(4,-1,5)),(169,0)])
armor=skin('Brigandine','943335',.17,.45,'f5844f')
chest=satin if knight else armor if rogue else blue
seam=twill if knight else carmine if rogue else night
body=[(310,67,60),(333,92,76),(359,119,93),(392,120,102),(429,114,102),
      (460,102,98),(483,97,92),(514,95,88),(548,105,94),(585,124,103),(613,132,106),(628,134,105)]
if rogue:body=[(v-26,w*.91,d*.92) for v,w,d in body]
if sage:body=[(v,w*1.1,d*1.08) for v,w,d in body]+[(675,173,118),(704,193,125),(715,194,123)]
def chestsize(v):
    i=next((idx for idx,row in enumerate(body) if row[0]>v),len(body)-1)
    if i==0:return body[0][1:]
    a,b=body[i-1],body[i]
    f=min(1,(v-a[0])/(b[0]-a[0]))
    return (a[1]+f*(b[1]-a[1]),a[2]+f*(b[2]-a[2]))
def tunic(t,v,dy=0):
    w,d=chestsize(v)
    low=max(0,(v-524)/105)
    plait=max(0,(v-515)/109)*sin(t*14+.2)*3.7 if sage else 0
    return ((w+dy+plait)*sin(t),(d+dy+plait)*cos(t),v+low*(10*cos(t*2)+5*sin(5*t)))
rows=[]
edges=[]
steps=88
for v,w,d in body:
    gap=max(0,(v-520)*.00177) if not sage else 0
    ts=[gap+(tau-2*gap)*i/steps for i in range(steps+1)]
    row=[pos(*tunic(t,v)) for t in ts]
    edges.append((tunic(gap,v,2),tunic(-gap,v,2)))
    rows.append(row+[pos(*tunic(t,v,-8)) for t in reversed(ts)])
m.loft('Coat',chest,rows,smooth=True)
hem=body[-1][0]
gap=.00177*(hem-520) if not sage else 0
def line(a,b,v):return [tunic(a+(b-a)*j/38,v,3) for j in range(39)]
rope('Coat binding',gold,line(gap,tau-gap,hem-6),6,9,2,axis=(0,0,1))
if not sage:
    for s,i in [(-1,1),(1,0)]:
        rope('Flap',gold,[pair[i] for pair in edges[-4:]],6)
if knight:
    for sign in [-1,1]:
        for n in range(-6,7):
            pts=[]
            for j in range(72):
                v=343+4*j
                t=sign*((v-470)*.0096+.375*n)
                if abs(t)<1.69 and abs(t)>(v-510)*.00177:pts.append(tunic(t,v,1.1))
                elif len(pts)>1:
                    rope('Quilting',seam,pts,1.42,5,1)
                    pts=[]
                else:pts=[]
            if len(pts)>1:rope('Quilting',seam,pts,1.42,5,1)
    for s in [-1,1]:
        for i in range(3):
            for j in range(3):stud('Knot',twill,*tunic(s*(.454*i+.217),391+37*j,1.6),3.2)
if rogue:
    for k in [-4,-3,-2,-1,0,1,2,3,4]:
        rope('Seam',dark,[tunic(k*.284,v,1.6) for v in range(330,498 if k==0 else 581,14)],2.05)
        if k:
            for v in [370,404,442,536,565]:stud('Rivet',gold,*tunic((k-.49*(1 if k>0 else -1))*.284,v,3),4.7)
if sage:
    for s in [-1,1]:
        rings=[]
        for v,w,d in body:
            ts=[s*(.197+.41*i/12) for i in range(13)]
            rings.append([pos(*tunic(t,v,4)) for t in ts]+[pos(*tunic(t,v,0)) for t in reversed(ts)])
        m.loft('Insert',satin,rings,smooth=True)
        for t in [.187,.297,.604]:
            rope('Gold braid',gold,[tunic(t*s,v,5.6) for v in range(352,714,11)],6.35,7,2)
        for i in range(5):
            t=s*(.86+.441*i)
            start=len(m.parts)
            x,y,v=tunic(t,660-7*(i%2),6)
            star(x,y,v,19 if i else 28,.36,honey,4 if i else 8)
            rotate(start,(x,y,v),'Z',-t*180/pi)
    start=len(m.parts)
    star(0,-125,650,41,.27,honey,8)
    rotate(start,(0,-125,650),'Z',180)
    start=len(m.parts)
    block('Book',ivory,-103,104,576,63,33,98,5)
    for y in [84,122]:block('Spellbook',hide,-103,y,576,70,8,109,6)
    block('Spine',leather,-72,102,576,15,46,110,5)
    for v in (529,569,616):block('Binding',bronze,-71,103,v,21,48,8,2)
    for v in (528,623):
        for x in (-132,-76):block('Corner',gold,x,127,v,14,6,14,2)
    star(-108,129,577,23,.34,honey,8)
    stud('Jewel',glass,-108,134,577,7)
    rotate(start,(-103,104,576),'Y',14)

belt_v=516 if not rogue else 489
bw,bd=chestsize(belt_v)
turn('Belt',hide,[(belt_v+v,bw+j,bd+j) for v,j in [
  (-22,6),(-18,14),(0,17),(19,14),(23,5)]])
for k in (-19,19):rim('Stitched border',leather,0,0,belt_v+k,bw+14,bd+14,2.2)
buckle(0,bd+19,belt_v,39 if sage else 27,26 if sage else 21)
for s in [-1,1]:
    stud('Rivet',bronze,s*74,(bd+18)*.768,belt_v,8)
    if rogue:
        start=len(m.parts)
        x=s*(88 if s<0 else 93)
        block('Satchel',leather,x,83,512,59 if s<0 else 75,42,86,10)
        block('Lid',hide,x,106,487,57 if s<0 else 76,12,38,9)
        block('Keeper',bronze,x,116,508,14,6,67,3)
        stud('Toggle',gold,x,122,496,9)
        rotate(start,(x,83,512),'Y',-18*s)
        rotate(start,(x,83,512),'Z',-22*s)
if not sage:
    for s in ([1,-1] if knight else [1]):
        offset=0 if knight else -25
        track=[(x*s,y+(6 if s<0 else 0),v+offset) for x,y,v in [
          (-101,24,335),(-76,78,362),(-32,103,397),(0,110,423),(38,101,449),
          (72,80,475),(97,51,492)]]
        rope('Chest strap',hide,track,17,12,4,.43)
        for k in (-1,1):rope('Topstitch',leather,[(x-8*s*k,y+6,v+10*k) for x,y,v in track],1.5)
    if knight:
        for size,y,material in [(30,112,bronze),(26,121,gold),(21,127,bronze),(17,130,honey)]:
            pill('Mantle pin',material,(0,y-13,422),(0,y+1,422),size,22)
        star(0,134,422,15,.42,bronze)
    else:
        start=len(m.parts)
        buckle(-31,118,377,19,15)
        rotate(start,(-31,118,377),'Y',36)

def cloth(label,material,surface,nu=36,nv=18):
    rows=[]
    for j in range(nv+1):
        ts=[i/nu for i in range(nu+1)]
        rows.append([pos(*surface(t,j/nv,0)) for t in ts]+[pos(*surface(t,j/nv,-9)) for t in reversed(ts)])
    m.loft(label,material,rows,smooth=True)
def flames(surface,places,up):
    for t,w,h in places:
        path=[]
        for dy,a,size in [(0,0,1),(.32,-.2,1),(.61,.31,.79),(.85,.39,.43),(1,.1,.04)]:
            path.append((*surface(t+a*w,1-dy*h,1),w*up*size*1.82))
        rope('Gilt flame',gold,path,n=9,depth=.61)
if not sage:
    for s in [-1,1]:
        flex('Cloak.'+('R' if s>0 else 'L'),'Torso',(46*s,-70,318),[
            (1,0),(19,(-3,2*s,0)),(40,(-1,-2*s,0)),(49,0),(55,-20+s*6),(61,-17),
            (67,-20-s*6),(73,0),(79,(-7,1,-7)),(86,(-18,-9*s,12)),(91,-12),(97,0),
            (107,-17),(114,-8),(121,0),(128,-17),(137,0),(152,(-10,-6*s,1)),(169,0)])
        def cape(t,k,d):
            if knight:
                # Fall from the throat into two pointed tails.
                a=t*1.62+.219*k
                w=89+k*80+d
                radius=73+k*63+d
                x=sin(a)*w
                y=-46-cos(a)*radius-12*sin(pi*(t*3+.22)*k)-25*k*k
                v=318+k*(264+58*(t-.53)**2*4-11*sin(t*pi))
            else:
                a=t*(1.36+k*1.27)+.176*k
                w=86+k**1.47*113+d
                radius=91+k*52+d
                x=sin(a)*w
                y=-19-cos(a)*radius-14*sin(pi*(t*2.12+.4)*k)-17*k*k
                v=283+k*(423+47*sin(t*pi*1.32)-16*cos(t*pi*3))
            return (x*s,y,v)
        cloth('Cloak',scarlet if knight else velvet,cape)
        for t in (0,1):
            rope('Gilt seam',gold,[cape(t,j/23,1) for j in range(24)],4.5,9,2)
        rope('Gilt hem',gold,[cape(j/42,.988,1) for j in range(43)],5,8,2)
        if knight:
            rope('Briar',gold,[cape(j/39,.937,2) for j in range(40)],1.85,7,2)
            for j in range(11):
                rope('Briar',honey,[(*cape(.05+.086*j+.04*a,.933-.065*a,2.5),r)
                    for a,r in [(0,1.4),(.61,4.9),(1,.4)]],n=7)
        else:
            flames(cape,[(.10,.028,.127),(.21,.019,.08),(.326,.028,.127),(.704,.018,.08),
                   (.817,.025,.124),(.928,.018,.089)],283)

m.active='Torso'
if knight:
    for v,mat,w,d,tilt in [(348,carmine,132,124,39),(336,scarlet,129,135,30),(322,scarlet,119,124,28)]:
        rope('Scarf',mat,[(w*sin(t),d*cos(t)-13,v+tilt*cos(t)**3+sin(t+.4)*9)
            for t in (i*tau/42 for i in range(43))],19.6,13,2,axis=(0,0,1))
if rogue:
    # Archer's travel bow, wrapped grip and fletched arrows.
    start=len(m.parts)
    for s in [-1,1]:
        rope('Longbow',leather,[(x,y,343+s*z,r) for z,x,y,r in [
            (0,0,-179,16),(102,0,-177,13),(129,6,-174,16),(181,27,-163,11),(220,54,-149,8)]],n=14)
        rope('Horn',gold,[(x,y,343+s*z,r) for z,x,y,r in [
            (208,47,-151,10),(225,57,-147,9),(235,66,-145,7),(234,78,-142,2)]],n=12)
    rope('String',ivory,[(53,-152,130),(53,-166,344),(53,-151,555)],1.74)
    for i in range(-6,7):
        pill('Wrap',bronze if abs(i)==6 else hide,(0,-180,337+10*i),(0,-180,349+10*i),19)
    rotate(start,(0,-180,343),'Y',-29)
    for i in range(5):
        x=-94+i*20
        y=-187-12*(i%2)
        v=252+16*(i%3)
        j=len(m.parts)
        pill('Arrow',leather,(x,y,v),(x,y,397),4.2)
        for s in [-1,1]:
            shaped_face('Fletching',scarlet,[(x,y,v+12),(x+s*14,y,v),(x+s*17,y,v+41),(x,y,v+59)],1)
        rotate(j,(x,y,394),'Y',7+4*(2-i))
    start=len(m.parts)
    turn('Quiver',hide,[(333,54,42),(368,48,38),(447,42,36),(460,35,28)],-49,-176)
    for v,w,d in [(335,54,42),(348,52,42),(429,44,36),(455,39,34)]:
        rim('Ring',bronze,-49,-176,v,w,d,5)
    rotate(start,(-49,-176,357),'Y',8)
if sage:
    def mantle(t,k,d):
        a=t*tau
        w=106+k*68+d
        z=309+k*(121+16*cos(6*a)+32*max(0,-cos(a))**25+17*cos(a)**4)
        return (w*sin(a),(87+k*55+d)*cos(a),z)
    cloth('Mantle',satin,mantle,90,8)
    rope('Gilt hem',gold,[mantle(j/90,1,1) for j in range(91)],6.7,10,2,axis=(0,0,1))
    for k in [0,1]:
        rim('Cowl',satin,0,-14,320+20*k,141,119,19,lambda a,b,v,t:(a,b-12,v+sin(t)*13))

def sword(x,y,v):
    start=len(m.parts)
    for j in range(13):
        pill('Hilt',hide,(x,y,v+9*j-73),(x,y,v+9*j-62),13,12)
    for k in [-71,34]:
        pill('Collar',gold,(x,y,v+k-7),(x,y,v+k+10),17,16)
    bead('Pommel',gold,x,y,v-78,22,22,23)
    if knight:
        # A faceted ridge and two angular honed bevels catch different lights.
        rows=[(40,0,25,10),(62,0,29,11),(196,0,38,13),(282,0,.7,.6)]
        for s in [-1,1]:
            rope('Crossguard',gold,[(x+s*a,y,v+z,r) for a,z,r in [(0,41,15),(30,51,11),(47,62,8),(50,69,8)]],n=8)
        tilt=-24
    else:
        rows=[(31,0,18,7),(46,-4,22,9),(70,1,23,10),(93,12,21,9),
              (112,25,16,6),(128,42,10,4),(144,81,.65,.4)]
        for s in [-1,1]:
            rope('Guard',gold,[(x+s*a,y,v+z,r) for a,z,r in [(0,29,14),(24,36,10),(31,32,6),(39,31,7)]],n=8)
        tilt=-9
    rings=[]
    for z,dx,w,d in rows:
        rings.append([pos(x+dx+a*w,y+b*d,v+z) for a,b in [
              (-1,0),(-.71,.69),(0,1),(.71,.69),(1,0),(.71,-.69),(0,-1),(-.71,-.69)]])
    obj=m.loft('Blade',blade,rings)
    obj.data.materials.append(blade_edge)
    for f in obj.data.polygons:
        if len(f.vertices)==4 and min(f.vertices)%8 in (0,3,4,7):f.material_index=1
    for d in (-1,1):
        idx=len(m.parts)
        h=41 if knight else 32
        gem(x,y+19,v+h,27,32)
        if d<0:rotate(idx,(x,y,v),'Z',180)
    rotate(start,(x,y,v),'Y',tilt)

def shield(x,y,v):
    start=len(m.parts)
    def boss(mat,r,y0,y1):
        pill('Buckler',mat,(x,y+y0,v),(x,y+y1,v),r,56)
    boss(hide,109,-29,16)
    boss(bronze,116,-17,23)
    boss(gold,115,-7,27)
    boss(onyx,102,20,31)
    boss(twill,95,26,32)
    for i in range(8):
        t=i*pi/4
        dx=104*cos(t);dv=104*sin(t)
        for radius,material,dy in [(12,bronze,26),(10,honey,31)]:
            stud('Stud',material,x+dx,y+dy,v+dv,radius)
    for material,dy,size in [(bronze,33,87),(gold,37,82)]:star(x,y+dy,v,size,.29,material)
    bead('Boss',gold,x,y+53,v,22,21,22,24)
    rotate(start,(x,y,v),'Z',34)
def crook(x,y,v):
    for z in [223,505,755,785]:
        turn('Ferrule',gold,[(z-12,14,14),(z-9,20,20),(z,21,21),
            (z+10,19,19),(z+13,14,14)],x,y,20)
    turn('Point',gold,[(757,14,14),(788,22,22),(821,12,12),(834,5,5)],x,y,14)
    grain=skin('Blackthorn','723624',.13,.48,'d68844',9,.83)
    path=[(x+a,y+b,z,w) for a,b,z,w in [(3,0,203,14),(-3,4,256,22),(9,3,319,20),
        (0,0,367,17),(0,0,504,15),(-8,7,563,19),(-2,3,602,16),
        (4,0,638,20),(-3,-2,670,14),(0,0,755,15)]]
    rope('Staff',grain,path,n=16,steps=6)
    for i in range(6):
        rope('Twist',leather,[(a+r*sin(v*.014+i*pi/3),b+r*cos(v*.014+i*pi/3),v)
              for a,b,v,r in smooth(path,4)],2.4,6,1)
    bead('Moon',m.material('Sea fire','32ffc0',.2,.16,.57),x,y,213,46,46,46,32)
    for s in [-1,1]:
        rope('Crescent',gold,[(x+a*s,y+b,z,w) for a,b,z,w in [
            (0,0,304,18),(15,0,269,16),(36,0,257,21),(53,0,235,17),
            (59,0,208,10),(52,0,183,4.3),(42,0,173,1)]],n=17)
    rope('Rising crescent',gold,[(x+28,y,265,18),(x+51,y,241,17),(x+63,y,208,14),
         (x+53,y,179,10),(x+30,y,158,6),(x+3,y,150,1)],n=16)
    for z in (282,299):pill('Circle',gold,(x,y,z-5),(x,y,z+7),28,22)
    for z in (278,295):rim('Piping',honey,x,y,z,26,26,3.1)
    gem(x,y+17,261,14,27)
    for s in [-1,1]:
        for i in range(3):stud('Spark',pale,x+s*(21+i*2),y+36,190+i*4,3)

def armored_shoulder(s):
    start=len(m.parts)
    def lip(x,y,v,t):return x,y,v+max(0,(v-330)*.145)*s*sin(t*3)
    x=s*157
    turn('Pauldron',steel,[(317,19,20),(323,42,41),(341,58,62),(364,68,74),(399,70,77),
        (407,70,77),(410,63,71),(392,57,66)],x,0,44,lip)
    rim('Lip',gold,x,0,404,71,78,8,lip)
    for i in [-1,1]:
        rope('Rolled edge',gold,[(x+s*a,i*b,v) for a,b,v in [
           (-14,76,400),(-42,67,382),(-46,52,351),(-39,37,331),(-29,13,321),(-18,0,317)]],10,11,4)
        stud('Rivet',gold,x+s*12,i*76,374,11)
    rotate(start,(x,0,361),'Y',-s*12)
def archer_shoulder(s):
    def cover(t,k,d):
        a=t*4.72-2.35
        return ((93+k*63+(46+k*29+d)*cos(a))*s,(96+k*11+d)*sin(a),289+k*(105+19*cos(a*2)-13*cos(a)))
    cloth('Half cape',velvet,cover)
    rope('Gilt seam',gold,[cover(i/43,1,1) for i in range(44)],6.7,9,2)
    for j in (0,1):rope('Gilt seam',gold,[cover(j,k/20,1) for k in range(21)],5,9,2)
    flames(cover,[(.081,.024,.39),(.18,.017,.25),(.283,.026,.47),(.42,.016,.29),
         (.57,.017,.29),(.692,.022,.39),(.795,.016,.31),(.91,.026,.46)],360)
def arm(s,tag):
    attack=152 if knight else 117 if rogue else 16
    carrier=sage and s==1
    offhand=knight and s<0
    bias=1 if not carrier else .28
    h=346 if knight else 336 if rogue else 390
    a=135 if not sage else 143
    b=170 if knight else 165 if rogue else 194
    c=220 if knight else 191 if rogue else 252 if s>0 else 214
    elbow=461 if not sage else 492
    palm=546 if knight else 551 if rogue else 448 if s>0 else 544
    depth=63 if knight else 52 if rogue else 217 if s>0 else 118
    flex('Arm'+tag,'Torso',(a*s,0,h),[
        (1,0),(22,(1,-s*3,1)),(36,(0,-s*2,0)),(49,0),
        (55,(-31*bias*s,-s*6,-s*3)),(61,0),(67,(31*bias*s,-s*9,0)),(73,0),
        (78,((-22 if not carrier else -8),-s*33,2*s)),
        (82,((22 if not carrier else -3),-s*39,2*s)),
        (86,((59 if not carrier else 5),-s*22,20*s)),
        (91,((24 if not carrier else 1),-s*13,24*s)),(97,0),
        (102,(-10,-s*18,0)),(107,((71 if offhand or s<0 else -28)*bias,-s*12,-6*s)),
        (113,((44 if offhand or s<0 else -20)*bias,-s*9,4*s)),(121,0),
        (126,(-31,-s*24,-8*s)),(132,(4,-s*7,2*s)),(137,0),
        (146,((48 if s>0 else 16)*bias,-s*20,0)),(156,((56 if s>0 else 12)*bias,-s*26,0)),(169,0)])
    if sage:bead('Gather',blue,s*137,9,435,72,81,64,24)
    pill('Short sleeve',wool if not sage else blue,(s*a,0,h),(s*b,15,elbow),44 if not sage else 59)
    if knight:
        for z,w,material in [(377,48,hide),(398,51,steel),(410,48,shade),(428,43,hide)]:
            j=len(m.parts)
            x=(a+(z-h)*.31)*s
            pill('Armor',material,(x,7,z-15),(x,7,z+9),w,18)
            rotate(j,(x,7,z),'Y',-s*22)
        armored_shoulder(s)
    if rogue:
        archer_shoulder(s)
        for z in [411,433]:
            bead('Fold',wool,s*(b-6),7,z,43,46,27)
    flex('Elbow'+tag,'Arm'+tag,(b*s,17,elbow),[
        (1,0),(21,(3*bias,0,-3*s)),(41,0),(49,0),(55,(17*bias,0,5*s)),
        (61,(12*bias,0,2*s)),(67,(19*bias,0,6*s)),(73,0),
        (78,(18*bias,-16*s,4*s)),(83,(31*bias,-7*s,11*s)),(87,(14*bias,7*s,23*s)),(93,4),(97,0),
        (103,(32*bias,0,0)),(108,(-16*bias,-9*s,-2*s)),(115,2),(121,0),(129,-14*bias),(137,0),
        (149,26*bias),(161,24*bias),(169,0)])
    pill('Gauntlet',hide,(s*b,14,elbow-11),(s*c,depth,palm),37,17)
    if not sage:
        j=len(m.parts)
        for z,r,material in [(435,48,hide),(453,45,leather),(474,39,hide),(496,38,leather),(508,39,hide)]:
            pill('Cuff',material,(s*b,24,z-9),(s*b,24,z+14),r,16)
        if knight:
            turn('Vambrace',steel,[(439,47,49),(446,51,53),(456,47,48),(476,44,45),(501,40,41),
                  (504,42,43)],s*b,24,21)
            for z,r,mat in [(443,50,gold),(504,42,steel)]:rim('Roll',mat,s*b,24,z,r,r,6)
        else:
            k=len(m.parts)
            outline=[(x*s+b*s,y+24,z) for x,y,z in [(-33,31,445),(4,51,415),(35,25,446),(21,30,495),(29,26,519),
                                                         (0,45,512),(-32,26,517),(-18,37,495)]]
            shaped_face('Vambrace',leather,outline,1.5,21)
            rope('Lip',gold,outline+[outline[0]],5.4,8,2)
            rotate(k,(s*b,24,464),'Z',-24*s)
        rotate(j,(s*b,24,461),'X',21)
        rotate(j,(s*b,24,461),'Y',-27*s)
    else:
        j=len(m.parts)
        x=s*169
        turn('Sleeve',blue,[(378,45,47),(401,57,61),(436,61,68),(513,77,83),
                     (532,82,91),(535,73,78),(503,61,65)],x,0,38)
        for v,w in [(463,69),(474,73),(529,83)]:rim('Braiding',gold,x,0,v,w,w+7,6)
        for i in range(7):
            angle=(i-3)*.792
            if not i%2:
                t=len(m.parts)
                dx=x+sin(angle)*81;dy=cos(angle)*88
                star(dx,dy,501,19,.29,honey,8)
                rotate(t,(dx,dy,501),'Z',-angle*180/pi)
            else:
                rope('Filigree',gold,[(x+78*sin(angle+a),86*cos(angle+a),495+13*sin(a*17))
                    for a in (-.358+.0357*l for l in range(21))],3.1,7,2)
        rotate(j,(x,0,430),'Y',-s*29)
        rotate(j,(x,0,415),'X',57 if carrier else 35)
    wrist='Wrist'+tag
    flex(wrist,'Elbow'+tag,(s*c,depth-19,palm-19),[
        (1,0),(27,(4*bias,0,-4*s)),(49,0),(56,(-12*bias,0,1)),(66,(10*bias,0,-3)),(73,0),
        (78,(19*bias,-s*21,0)),(82,(37*bias,-s*20,0)),(86,(14*bias,18*s,8*s)),(91,2),(97,0),
        (104,11*bias),(112,-9*bias),(121,0),(129,-23*bias),(137,0),
        (148,(attack*.52,-s*32,-9*s) if s>0 and not carrier else (4,0,4)),(159,attack*.42 if s>0 else 5),(169,0)])
    if carrier:
        # Keep the tip outside the brim under torsion.
        for part in ('Arm','Elbow','Wrist'):
            keys=m.keys[part+tag]
            factor=.23 if part=='Wrist' else .38
            m.keys[part+tag]=[(f,(rx*factor,ry*factor,rz*factor),loc)
                              for f,(rx,ry,rz),loc in keys]
    x=s*c
    y=depth
    v=palm
    bead('Palm',hide,x,y,v,45,42,49,20)
    if carrier:
        crook(x,y,v)
        for j in range(3):
            bead('Grip',leather,x+6,y+25,v-25+27*j,32,23,17,17)
        bead('Thumb',leather,x-26,y+25,v-32,17,19,24)
    else:
        for i in range(4):
            r=13.8 if not sage else 15.2
            rope('Finger',hide,[(x+s*dx,y+dy+(i-1.5)*19,v+dz,w*r)
                for dx,dy,dz,w in [(29,-4,-3,.91),(26,6,11,1.2),(16,12,35,1.11),
                   (1,14,46,1),(-9,14,41,.6)]],n=10)
        rope('Thumb',hide,[(x-s*dx,y+dy,v+dz,r) for dx,dy,dz,r in [
            (16,14,-20,22),(30,24,-1,18),(28,34,14,15),(21,39,20,9)]],n=12)
        if not sage:
            if not offhand:
                j=len(m.parts)
                sword(x-s*10,y+32,v+9)
                if s<0:rotate(j,(x-s*10,y+32,v+9),'Z',180)
                if knight:
                    j=len(m.parts)
                    turn('Glove plate',steel,[(v-46,37,44),(v-30,58,64),(v+4,54,60),(v+7,47,57)],x,depth-6)
                    rotate(j,(x,depth,v),'Y',-24*s)
            else:
                shield(x+19,y+67,v-29)

for s in [-1,1]:arm(s,'.R' if s>0 else '.L')

flex('Head','Torso',(0,0,310),[
    (1,0),(14,(2,0,-3)),(26,(1,1,4)),(42,(-1,0,2)),(49,0),
    (55,(9,-3,-13)),(61,7),(67,(9,3,13)),(73,0),
    (78,(-4,-3,24)),(83,(8,0,-6)),(90,(4,3,-32)),(97,0),
    (104,(3,2,-9)),(111,(2,5,12)),(121,0),(125,(12,9,8)),(132,-9),(137,0),
    (147,(7,-3,8)),(159,(4,4,-4)),(169,0)])

def eyes(x,y,v,w,h,material,tip):
    for s in [-1,1]:
        j=len(m.parts)
        bead('Eye',material,s*x,y,v,w,8,h,24)
        bead('Glint',pale,s*(x-3),y+6,v-2,w*.43,4,h*.64)
        rotate(j,(s*x,y,v),'Y',-s*tip)
        rotate(j,(s*x,y,v),'Z',-s*17)
if knight:
    # Solid black recessed eye line behind three separate pieces of plate.
    turn('Visor',coal,[(181,26,37),(210,75,86),(241,104,111),(285,102,108),
              (315,87,98),(339,40,71),(342,1,15)],n=46)
    helmet=[(142,14,15),(146,33,35),(152,47,51),(166,68,73),(187,88,93),
             (210,99,109),(232,105,115),(249,108,118)]
    def brow(x,y,v,t):
        return x,y,v+max(0,(v-181)/68)*9.3*cos(3*t)*max(0,cos(t))
    turn('Sallet',steel,helmet,n=64,warp=brow)
    bead('Liner',coal,0,0,263,103,113,67,36)
    def cheek(u,k,d):
        a=.932+u*(pi-.932)
        radius=108+d-8*k*k
        v=237*(1-k)+k*(291+9*sin(4*a)+7*sin(a))
        return (s*radius*sin(a),(119+d-14*k)*cos(a),v)
    for s in [-1,1]:
        cloth('Cheek plate',steel,cheek,24,10)
        rope('Helmet trim',gold,[cheek(i/23,1,0) for i in range(24)],4.6)
        inner=[(11,117,294),(78,73,272),(84,64,294),(14,94,337)]
        def visor(u,k,d):
            a=.093+.91*u
            r=112-7*k+d
            return (s*r*sin(a),r*cos(a)+9-10*k+5*(1-u),291-19*u+k*(48-17*u))
        cloth('Neck guard',steel,visor,25,7)
        for k in (0,1):rope('Gilded cheek',gold,[visor(i/22,k,1) for i in range(23)],3.7)
        rope('Edge',gold,[visor(0,i/7,1) for i in range(8)],3)
        rope('Eye guard',gold,reflect(s,[(0,124,260),(36,116,254),(73,88,247),(90,64,242),
                         (84,69,271),(79,79,275)]),3.7,10,2)
        for x,r,material in [(105,24,bronze),(111,22,gold),(116,17,steel)]:
            pill('Pivot',material,((x-9)*s,4,267),(x*s,4,267),r,22)
        rope('Joint',shade,reflect(s,[(104,5,250),(103,17,229),(94,-15,201),(74,-31,176),(46,-42,159),
                                 (14,-45,151)]),1.4)
    eyes(40,102,269,13,5,spark,16)
    path=[(0,124,264,9),(0,124,243,12),(0,116,212,15),(0,90,179,19),
          (0,46,151,23),(0,0,140,25),(0,-36,146,19),(0,-75,168,14)]
    rope('Ridge',gold,path,n=18,depth=.28,axis=(0,1,0))
    for s in [-1,1]:
        rope('Crest piping',honey,[(r*s,y+2,v-2) for _,y,v,r in path],2.42,n=9)
    turn('Crest',bronze,[(112,26,26),(123,29,29),(146,24,24)])
    for z in (118,134):rim('Crest piping',gold,0,0,z,26,26,5)
    flex('Panache','Head',(0,0,125),[
        (1,0),(21,(2,3,1)),(37,(-3,-2,0)),(49,0),(54,(12,-5,5)),(61,(-6,2,0)),
        (66,(12,3,-6)),(73,0),(79,(11,-2,14)),(87,(-9,4,-31)),(94,(4,-3,8)),(97,0),
        (106,(14,6,-33)),(115,(-8,1,16)),(121,0),(126,27),(132,-11),(137,0),(155,(8,6,5)),(169,0)])
    path=[(0,0,121,22),(4,-9,87,35),(-11,-47,61,47),(-36,-94,61,45),
          (-72,-137,86,42),(-96,-157,144,38),(-124,-193,176,36),(-152,-237,177,20),(-155,-245,144,1)]
    rope('Plume',scarlet,path,n=22,depth=1.16)
    rope('Plume',carmine,[(16,6,116,19),(40,-44,63,22),(23,-117,65,31),
          (-34,-148,102,34),(-62,-163,161,35),(-106,-194,202,30),
          (-139,-198,239,20),(-144,-178,278,1)],n=21,depth=1.31)
    for i in range(7):
        rope('Plume',scarlet if i%3 else carmine,[(x+(i-3)*r*.311,y+(20-i*3)*r*.022,v-(1-abs(i-3)*.216)*r*.82,r*.39)
               for x,y,v,r in path],n=9)
    for i in range(4):
        rope('Plume',scarlet if i%2==0 else carmine,[(15,6,116,13),(45+i*3,-12,83,21),
                (41+i*3,-38,57+11*i,26),(12+i*8,-85,39+13*i,24),(-25,-118,73+8*i,19),
                (-69,-154,129,7)],n=12)
    for j in range(4):
        rope('Plume',ruby if j%2==0 else scarlet,[(2+j*3,20,111,1),(-6+j*8,26,82,5),
                 (-17+j*12,7,53,7),(-36+j*13,-33,28,7),(-76+j*17,-92,31,4),(-98+j*17,-117,67,2)],n=12)
    rope('Plume',scarlet,[(-7,2,121,18),(-41,0,86,32),(-72,-59,84,33),
         (-93,-119,99,36),(-108,-167,150,29),(-146,-205,178,11),(-161,-210,151,1)],n=16)
    finish(1040,(['Hips','Foot.L','Foot.R'],'Sole',835))

if rogue:
    bead('Shade',coal,0,17,218,120,106,94,36)
    eyes(35,115,210,22,8.7,mint,29)
    # The hood is one swept surface around a pointed, arched opening.
    def hood(u,k,d):
        a=(2*u-1)*pi
        t=abs(a)
        X=[(0,0,140,133),(.14,21,139,140),(.37,53,132,162),
           (.68,92,119,197),(.998,123,84,230),(1.22,127,76,250),
           (1.5,112,85,270),(2,80,96,287),(pi,0,96,289)]
        j=next((idx for idx,row in enumerate(X) if row[0]>=t),len(X)-1)
        t0,x0,y0,z0=X[j-1];t1,x1,y1,z1=X[j]
        f=(t-t0)/(t1-t0)
        x=(x0+(x1-x0)*f)*(-1 if a<0 else 1)
        y=y0+(y1-y0)*f
        z=z0+(z1-z0)*f
        phi=(t*.808+.019*sin(t*4))*min(1,k*1.7)+t*(1-min(1,k*1.7))
        w=132+12*sin(t*3+k*7.64)*sin(k*pi)
        side=(1 if a>=0 else -1)*sin(phi)
        rise=pow(max(0,cos(t*.5)),1.22)
        end=179-119*cos(t)
        s=sin(k*pi*.5)
        return (x*(1-s)+s*side*w+d*side, y*(1-k)-k*(119+.3*w*cos(t))+21*sin(k*pi)+d*(1-k),
                 z*(1-s)+end*s-(21+41*rise)*sin(pi*k)-d*cos(t))
    cloth('Hood',velvet,hood,90,21)
    rope('Hood braid',gold,[hood(i/94,0,2) for i in range(95)],8.8,12,2)
    row_ring('Back velvet',velvet,[(0,-33,45,34,23),(0,-61,72,74,74),
         (0,-65,106,104,76),(0,-71,155,122,82),(0,-72,209,137,89),
         (0,-65,242,141,99),(0,-51,272,130,95),(0,-46,295,98,71)],n=58)
    rope('Hood seam',purple,[(0,-73,56),(0,-125,78),(0,-146,126),(0,-154,172),
         (0,-165,217),(0,-162,255),(0,-131,290)],2.1)
    turn('Hood lining',purple,[(63,39,54),(100,91,87),(153,108,109),
                      (189,119,122),(239,126,125),(286,103,97)],0,-22,46)
    for i in range(2):
        rope('Wimple',velvet,[(126*sin(t),128*cos(t)+2,270+i*39+sin(t*2+i*pi)*14+8*cos(t))
            for t in (j*tau/46 for j in range(47))],22,14,2,axis=(0,0,1))
    for k in [0,1,2]:
        rope('Kerchief',velvet if k!=1 else purple,[(a*3,y+(0 if k else 5),
            v+k*27+sin(a*.05+k*2)*10,r) for a,y,v,r in [
               (-42,63,267,12),(-32,106,262,20),(-15,128,263,17),
               (0,136,259,19),(21,116,261,18),(35,86,269,15),(41,53,267,9)]],n=16)
    flex('Hood.tip','Head',(0,-51,112),[(1,0),(26,(-3,2,4)),(49,0),(56,16),(61,-6),
        (68,18),(73,0),(78,(2,4,31)),(86,(13,-7,-22)),(94,-9),(97,0),
        (107,(15,6,28)),(121,0),(126,-26),(132,14),(137,0),(152,(5,7,11)),(169,0)])
    rope('Hood curl',velvet,[(-5,-31,103,59),(-49,-81,91,53),(-91,-129,98,46),
        (-131,-164,131,27),(-151,-189,160,15),(-177,-213,168,7),(-192,-225,150,.7)],n=31,depth=1.29)
    m.active='Head'
    k=len(m.parts)
    for i,(dx,dz,w) in enumerate([(66,118,23),(21,128,26),(-52,108,19)]):
        x=75;y=128
        def feather(u,k,d):
            a=(u*2-1)
            width=w*1.3*(1-k)**.79*(1.21-abs(k-.48)**2*2)
            drop=k**.8
            return (x+dx*drop+width*a+26*sin(pi*k),y-k*57+d*(1-abs(a)*.71)-i*3,
                    145-dz*k+width*a*.35)
        cloth('Feather',scarlet if i!=1 else ruby,feather,9,19)
        rope('Quill',bronze if not i else carmine,[feather(.5,k/14,2) for k in range(15)],2.6)
        for k in range(1,7):
            for j in [0,1]:
                rope('Barb',carmine,[feather(.5,k/9,1),feather(.5*j+.21,k/9+.06,2),feather(j,k/9+.11,1)],1.1,6,2)
    shaped_face('Brooch',gold,[(52,125,170),(71,135,115),(101,131,157)],2.5,14)
    shaped_face('Brooch',coal,[(61,132,162),(73,140,129),(90,136,154)],1.1,8)
    stud('Stud',gold,73,141,145,4)
    finish(1040,(['Hips','Foot.L','Foot.R'],'Sole',866))

if sage:
    warm=m.material('Nose','f6956c',.037,.5)
    turn('Shade',coal,[(154,55,68),(200,102,102),(276,117,119),(330,107,127),
                   (361,82,101),(372,47,85)],n=36)
    eyes(36,117,297,8.4,10.8,spark,6)
    for s in (-1,1):
        def tuft(rows,depth=.85,grow=1,axis=(0,1,0)):
            rope('Winter locks',ivory,[(x*s,y,v,w*grow) for x,y,v,w in rows],
                 n=16,steps=6,depth=depth,axis=axis)
        tuft([(14,127,289,3),(30,131,277,11),(55,122,266,13),(71,109,268,9),(82,101,278,.4)])
        tuft([(81,68,312,6),(95,57,337,25),(108,24,355,21),(136,-9,359,13),(160,-14,381,1)])
        for i in range(3):
            tuft([(67,65-i*35,320,16),(79,61-i*38,345,24),(81,35-i*37,370,22),
                  (104,22-i*24,381,12),(122,-14-i*36,380,1.4)])
        tuft([(10,108,352,12),(30,110,382,43),(40,132,425,32),(12,146,487,23),(8,158,511,.4)],.79)
    hair=[(0,93,346,29),(1,110,390,64),(5,124,431,60),(-19,134,466,41),
           (-1,149,510,27),(-9,161,553,14),(1,167,579,6),(12,175,590,.5)]
    rope('Beard',ivory,hair,n=28,depth=.83,steps=7)
    for i in range(-3,4):
        rope('Beard',ivory,[(x+i*r*.232,y+r*(.76-.05*i*i),v+4*cos(v/16),r*.266)
               for x,y,v,r in hair],n=13,depth=.57,steps=7)
    for s in [-1,1]:
        start=len(m.parts)
        path=[(0,144,341,9),(34,154,341,24),(76,142,357,25),(109,126,357,19),
              (131,119,334,11),(124,112,310,1)]
        tuft(path)
        for k in range(-2,3):
            tuft([(x,y+r*(.76-.085*k*k),v+r*k*.323,r*.27) for x,y,v,r in path])
    bead('Nose',warm,0,145,320,26,23,21,24)
    def brim(x,y,v,t):
        dist=max(0,min(1,(sqrt(x*x+y*y)-42)/176))
        return (x,y,v+dist*(-92*max(0,cos(t))**7+16*sin(3*t+.73)*sin(t)
                         -9*sin(t*7.0+.3)-7*cos(t*5)))
    turn('Hat brim',blue,[(220,107,96),(257,130,120),(304,199,182),
             (316,221,203),(308,227,210),(294,221,202),(271,175,153),(220,116,112),
             (225,95,94)],n=95,warp=brim)
    rope('Hat braid',gold,[brim(223*sin(t),209*cos(t),307,t) for t in (i*tau/90 for i in range(91))],
         10,11,2,axis=(0,0,1))
    path=[(0,0,218,121,117),(-3,-3,198,111,104),(-2,-9,165,99,95),
           (-19,-26,111,83,77),(-39,-59,83,61,62),(-54,-80,80,45,49)]
    row_ring('Hat',blue,path,n=60,warp=lambda x,y,v,t:(x+3*sin(6*t+v*.05),y+3*cos(5*t+v*.07),v+7*sin(3*t+v*.061)))
    for v in (127,149):rim('Turn',blue,-15,-16,v,88+(v-127)*.49,83+(v-127)*.59,
         9,lambda x,y,v,t:(x,y,v+17*sin(2*t+.3)))
    j=len(m.parts)
    turn('Hat band',hide,[(163,108,102),(166,115,109),(176,119,114),(208,128,121),(216,132,126),
           (218,127,123)],n=50)
    for z,r in [(169,116),(213,131)]:rim('Hat seam',leather,0,0,z,r,r*.945,3.3)
    rotate(j,(0,0,183),'Y',3)
    star(-4,126,162,57,.39,gold,8)
    pill('Setting',honey,(-4,86,162),(-4,146,162),18,19)
    bead('Gem',glass,-4,148,162,15,14,15,24)
    flex('Hat.tip','Head',(-16,-30,135),[(1,0),(22,(-3,4,2)),(49,0),(55,11),(61,-4),
         (66,13),(73,0),(79,(7,15,21)),(86,(8,-7,-26)),(93,(7,-1,12)),(97,0),
         (103,11),(116,-6),(121,0),(126,24),(132,-11),(137,0),(154,(-5,6,3)),(169,0)])
    rope('Hat peak',blue,[(-14,-25,126,77),(-42,-66,90,60),(-99,-105,100,48),
           (-131,-145,121,39),(-143,-178,171,30),(-171,-207,203,22),
           (-184,-217,229,12),(-177,-216,247,.61)],n=42,steps=6)
    finish(1040,(['Hips','Foot.L','Foot.R'],'Sole',839))
