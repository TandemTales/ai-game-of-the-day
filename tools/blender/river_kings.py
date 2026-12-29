"""Heavyweights of the river fleet."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
from haunted import *

def captain(tone,shadow,brow,tash):
    m.active='Head'
    row_ring('Face',tone,[(0,-2,26,6,8),(0,-2,31,25,27),(0,-4,41,41,45),
        (0,-6,56,52,55),(0,-6,74,60,60),(0,-5,101,63,68),(0,-4,121,67,70),
        (0,0,143,74,78),(0,0,163,72,75),(0,3,180,64,69),(0,11,192,55,61),
        (0,15,203,35,41),(0,18,208,24,24)],44)
    bead('Chin',tone,0,60,169,51,37,31,27)
    for j in range(3):
        t=56-j*7
        rope('Furrow',shadow,[(-34,37-j*3,t+2),(-15,48-j*4,t),(0,49-j*4,t+2),
                               (21,45-j*4,t),(31,40-j*4,t+1)],1.16,7)
    bead('Chin cleft',shadow,0,91,177,2,2,3)
    for s in (-1,1):
        a=len(m.parts)
        bead('Ear',shadow,68*s,0,123,15,16,25)
        bead('Pinna',tone,73*s,7,121,11,12,22)
        bead('Concha',shadow,71*s,16,120,9,8,13)
        ring('Hoop',gold,s*76,15,154,15,5)
        rotate(a,(s*67,0,123),'Z',18*s)
        x=s*25
        bead('Cheek',tone,s*37,53,116,29,28,28,23)
        a=len(m.parts)
        eyeball(s,x,60,84,14,coffee,-12,shadow=shadow)
        tuft('Lid',tone,reflect(s,[(11,65,84,3),(25,70,75,7),(38,65,80,6),(46,59,90,2.4)]),shadow)
        tuft('Brow ridge',tone,reflect(s,[(7,62,73,7),(21,64,66,11),(40,55,63,11),(49,49,68,5)]),shadow)
        tuft('Mustache',brow,reflect(s,[(7,78,72,6),(23,75,64,8),(41,66,62,7),(53,52,70,1)]),tash)
        rope('Squint',shadow,reflect(s,[(10,69,91),(23,73,94),(34,70,91),(49,60,95)]),1.72,n=7)
        rotate(a,(x,62,82),'Z',-s*21)
        bead('Nostril',shadow,s*13,84,105,10,12,8)
        stud('Nostril',coffee,s*12,94,107,3.43)
    bead('Bridge',tone,0,65,86,13,15,27)
    bead('Bulb',shadow,0,89,99,18,21,16,22)
    bead('Mouth',coffee,0,82,133,28,10,15,24)
    for j in range(-3,4):
        block('Teeth',bone,j*6.9,92-j*j*.29,139-abs(j)*.8,6.3,6,9,1.57)
    for s in [-1,1]:
        for j in range(3):
            tuft('Wax',brow,reflect(s,[(0,93,120+j*3,8),(18,93,115+j*4,13),
                (36,89,123+j*4,12),(50,82,122+j*4,9),(58,76,115+j*2,6),
                (53,75,108+j*2,2),(46,78,111+j*2,.54)]),tash,depth=.84)
        rope('Smile',shadow,reflect(s,[(46,75,139),(51,71,135),(57,65,130)]),1.42)

def tattoos(s,tone,shoulder):
    ink=skin('Gunpowder ink','2f3027',.019,.7,'717552')
    x,y,v=shoulder
    # Project along an oblique axis so the tattoos wrap as the arm swings.
    def stamp(a,b,dr=0):
        ang=.96+a/68
        r=sqrt(max(0,1-(b/75)**2))+dr
        return s*(x+61*r*sin(ang)),y+65*r*cos(ang),v+b
    def stroke(points,r=3):
        rope('Ink',ink,[stamp(a,b,.006) for a,b in points],r,n=7,steps=3)
    if s==1:
        stroke([(-20,-24),(-3,-31),(16,-21),(13,-8),(-12,-6),(-23,6),(-12,17),
             (18,16),(26,24),(23,32),(0,43)],6.12)
        stroke([(-13,-26),(-20,-32),(-31,-30),(-36,-20),(-25,-21),(-18,-25)],3.81)
        stroke([(-35,-21),(-41,-18),(-45,-21)],1.45)
        stroke([(-10,49),(-15,44),(-3,42),(6,40)],2)
        stud('Eye',tone,*stamp(-24,-26,.078),2.17)
    else:
        # A glaring tiger profile with a broken stripe on each temple.
        stroke([(-37,-31),(-14,-39),(4,-29),(21,-28),(34,-9),(38,21),(25,47)])
        stroke([(-28,-32),(-27,-14),(-39,-4),(-33,1),(-28,21),(-17,25),(-14,15)])
        stroke([(-21,6),(-9,13),(-12,33),(13,39)])
        stroke([(9,-25),(16,-36),(31,-33),(24,-22)])
        stroke([(-20,-21),(-11,-16),(-19,-13),(-28,-19)])
        stroke([(-11,-9),(5,1),(2,19),(-10,28)])
        for j in range(4):
            stroke([(-6+j*7,-27+j*5),(8+j*6,-14+j*8),(1+j*9,4+j*9)],3.7)
        for j in range(3):
            stroke([(-17+j*8,42),(2+j*8,35),(10+j*8,22)])
        for j in (-2,0,2):stroke([(-31,9),(-48,8+j*3)],1.4)

def dirigible():
    # The eight ribs of a brass airship follow the leather back panel.
    def warp(x,v):
        q=(v-192)/192
        w=84+65*sin(min(1,2.34*q)*1.57)
        return x,-(91+29*q)*sqrt(max(.01,1-(x/w)**2)),v
    def stroke(path,k=2):rope('Leather stamp',brass,[warp(x,v) for x,v in path],k,n=7)
    for s in [1,-1]:
        stroke([(-61,263),(-41,263+s*18),(0,263+s*25),(41,263+s*18),(61,263)])
        stroke([(s*51,252),(s*67,246),(s*61,261),(s*69,279),(s*51,273)],1.6)
        stroke([(s*46,278),(s*29,301),(s*19,282)],1.57)
    for j in range(-3,4):
        x=j*15
        k=25-j*j
        stroke([(x,263+k),(x*1.08,263),(x,263-k)],1.44)
    stroke([(-61,263),(0,267),(61,263)])
    stroke([(-36,298),(0,302),(38,298),(22,315),(-19,315),(-36,298)])
    for x in range(-21,25,10):stud('Porthole',brass,*warp(x,307),2.15)

def stolen_gold():
    # Seven strand hawser laid over the sash.
    for j in range(3):
        strand=[]
        for i in range(163):
            a=-.572+i*.0256
            t=i*.69+j*tau/3
            u=5*sin(t)-max(0,i-129)*1.56
            strand.append((sin(a)*(152+u),cos(a)*(144+u)+7,451+8*sin(a*3)+6*cos(t)))
        rope('Belt rope',brass if j==0 else bronze,strand,5.42,n=7,steps=1)
    for x in (-73,-101):
        v=528+(x+96)*.68
        for j in range(3):
            rope('Cord',brass if j else bronze,[(x+4*sin(t),141+4*cos(t),438+(v-438)*i/47)
                  for i in range(48) for t in [i*.51+j*tau/3]],4.63,n=7,steps=2)
        stud('Knot',brass,x,141,451,14)
        for j in range(9):
            t=tau*j/9
            rope('Tassel',brass,[(x+4*sin(t),141+4*cos(t),v),(x+8*sin(t),141+8*cos(t),v+9),
                (x+13*sin(t),141+13*cos(t),v+26)],4,n=7)
        rim('Braid',gold,x,141,v+2,10,10,3.1)
    disk('Buckle',brass,0,161,442,46,14)
    disk('Field',bronze,0,167,442,38,9)
    for r in (37,44):ring('Band',gold,0,171,442,r,2.23)
    screws(0,172,442,33,15,2.38)
    bead('Skull',gold,0,175,436,22,13,19,21)
    block('Jaw',gold,0,178,453,25,13,14,4)
    for s in [-1,1]:
        bead('Socket',coffee,10*s,186,438,7,4,6)
        bead('Nasal',bronze,2*s,186,445,2,4,4)
        for j in range(3):block('Tooth',honey,2.7*s+j*5*s,185,458,3.2,3.6,7,1.27)
    a=len(m.parts)
    block('Pouch',hide,0,149,484,85,42,81,11)
    block('Flap',boots,0,167,464,89,18,44,8)
    seam('Binding',russet,[(-39,175,454),(-39,175,482),(0,175,489),(39,175,482),(39,175,454)],2)
    stud('Clasp',brass,0,177,479,6)
    rotate(a,(0,0,458),'Z',-110)

def pirate_clothes(tone,silk,coat):
    m.active='Ribcage'
    row_ring('Body',tone,[(0,0,145,57,45),(0,0,198,83,66),(0,0,216,117,84),
       (0,0,249,141,87),(0,0,279,132,91),(0,0,317,135,102),(0,10,359,129,114),
       (0,13,389,137,119)],39)
    for s in [-1,1]:
        bead('Chest',tone,s*53,50,283,71,57,65,24)
    def scoop(x,y,v,t):return .897*x,y*(.857+.125*max(0,cos(t)))+14,v+93*max(0,cos(t))**3*max(0,(379-v)/144)
    turn('Shirt',canvas,[(249,138,113),(293,142,115),(370,141,121),(405,136,122)],n=50,warp=scoop)
    rim('Collar',cream,0,0,249,139,113,6,scoop)
    for s in [-1,1]:
        a=len(m.parts)
        x=62*s
        bead('Rip',hide,x,112,352,16,6,9,14)
        bead('Shadow',boots,x-2,115,354,13,4,6,14)
        rope('Fray',cream,[(x+17*sin(t),117,352+(10+4.61*sin(t*9))*cos(t))
            for t in [j*tau/40 for j in range(41)]],1.82,6,1)
        rotate(a,(x,116,355),'Y',s*14)
        rotate(a,(x,116,355),'Z',-s*29)
    # Pigskin cutaway with a stamped airship on the back.
    def profile(t,q):
        v=192+192*q+13*sin(t)**2
        w=84+65*sin(min(1,2.34*q)*1.57)
        d=88+29*q+max(0,cos(t))*43
        return w*sin(t),d*cos(t),v
    rows=[]
    for i in range(15):
        u=i/14
        a=.61+.208*u
        rows.append([profile(a+(tau-a*2)*j/56,u) for j in range(57)])
    panel('Waistcoat',coat,rows)
    for i in (0,-1):rope('Trim',boots,rows[i],8,9,2)
    for s in (1,-1):
        trim=[row[0 if s==1 else -1] for row in rows]
        rope('Hem',hide,trim,11,10,3)
        seam('Stitching',brass,[(x-6*s,y+10,v) for x,y,v in trim],3.32)
        for j in range(4):
            x,y,v=trim[j*3+4]
            stud('Button',brass,x+8*s,y+7,v,7.5)
    dirigible()
    for s in (-1,1):
        path=reflect(s,[(69,3,191),(61,51,211),(51,86,230),(22,102,247),(0,108,253)])
        rope('Chain',brass,path,4.78)
        for p in smooth(path,4):stud('Link',gold,*p,4.85)
    medallion(0,111,267,20,shell)
    m.active='Pelvis'
    bead('Seat',silk,0,0,518,127,94,69,26)
    for j in range(4):
        def twist(x,y,v,t):return x,y,v+6*sin(t*2+j)
        turn('Sash',coalblack,[(379,124,113),(390,147,133),(404,149,137),(419,136,121)],0,11,36,
            lambda x,y,v,t:twist(x,y,v+j*26,t))
    stolen_gold()
    for s,tag in [(1,'.R'),(-1,'.L')]:
        m.active='Thigh'+tag
        row_ring('Breeches',silk,reflect(s,[(67,3,473,69,83),(78,0,496,74,98),
            (83,4,570,83,106),(85,15,632,91,95),(87,12,674,83,83),(87,12,692,69,77),
            (88,0,711,54,62),(87,0,716,31,46)]),54,
            lambda x,y,v,t:(x+6*sin(t*9+.015*v),y+6*cos(t*8+.015*v),v+5*sin(t*4)))
        m.active='Shin'+tag
        bead('Knee',silk,87*s,6,661,76,76,58,19)
        loop_belt('Binding',carmine,87*s,0,698,721,52,59)
        cylinder('Boot',coalblack,89*s,0,705,786,39)
        for j in range(2):
            rim('Fold',dark,89*s,0,728+j*21,41,43,6)
        m.active='Foot'+tag
        workboot(s,91*s,0,.92,coalblack,'plain',tip=-21)

def king_of_thieves():
    tone=skin('Sun teak','d08655',.052,.58,'ffbd72',26,.06)
    shadow=skin('Rose','b75b3c',.04,.57,'febf89')
    coat=skin('Oilskin','593c2f',.17,.48,'c38861')
    silk=skin('Bandanna','ad2021',.04,.64,'ee674b',53,.52)
    shoulder=(140,0,278);elbow=(195,-6,372);wrist=(232,29,460)
    skeleton(hips=455,chest=383,neck=169,shoulder=shoulder,elbow=elbow,wrist=wrist,
        hip=73,knee=(86,12,651),ankle=(92,0,766),style='claws')
    captain(tone,shadow,coffee,coalblack)
    pirate_clothes(tone,silk,coat)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        bicep(s,tag,tone,shoulder,elbow,1.34)
        m.active='Shoulder'+tag
        bead('Muscle',tone,s*140,0,278,61,65,75,31)
        tattoos(s,tone,shoulder)
        forearm(s,tag,tone,elbow,wrist,1.51)
        x=s*232
        a=len(m.parts)
        loop_belt('Bangle',brass,x,29,442,465,38,39)
        for v in [441,466]:rim('Bangle',gold,x,29,v,39,39,4)
        hand(s,x,29,462,1.23,tone)
        for j,tint in enumerate([ruby,shell,blue]):
            y=29+(j-1.5)*21.5
            v=526-abs(j-2)*6
            rim('Band',gold,x+s*7,y,v,16,14,4.65)
            stud('Collet',gold,x+s*23,y,v,12)
            stud('Stone',tint,x+s*28,y,v,8.2)
        rotate(a,(x,29,460),'Z',s*52)
        rotate(a,(x,29,460),'Y',s*7)
    present('King of Thieves',span=1120)

if name=='kingOfThieves':king_of_thieves()

def carapace(chitin,ridge,shadow,calcium):
    m.active='Ribcage'
    bead('Ribcage',ridge,0,0,175,73,93,101,17)
    rope('Spine',shadow,[(0,-29,171,55),(0,-47,221,58),(0,-59,286,27),
            (0,-47,345,22),(0,-27,382,34)],n=21)
    for i in range(6):
        # The shell plates form a chevron from the spine to both shoulders.
        v=52+i*29
        w=57+34*sin((i+.45)*.5)
        y=-26-i*7
        raised=35-i*3
        pieces=[]
        for j in range(9):
            t=j/8
            width=w*(.44+sin(t*pi*.93)*.54)
            pieces.append((0,y+18*t,v+85*t,width,width*.78))
        def peak(x,y,z,t):
            d=(z-v)/85
            return x,y-5*cos(t)**6*(.7+d),z+cos(t*2)*(8+41*d**3)-12
        row_ring('Lamella',chitin,pieces,24,peak)
        for s in [-1,1]:
            tuft('Keel',calcium,reflect(s,[(w*.37,y, v+9,21),
                (w*.81,y-15,v+24,26),(w*.94,y-46,v+53,14),
                (w*.91,y-53,v+85,1.59)]),ridge,(s,0,0),.61)
        spike('Thorn',chitin,(0,y-16,v+22),(0,y-113,v-32+i*18),raised,(0,-3,-4),9)
    def chevron(width,y,high,height,facing):
        s=facing
        pts=[(0,y+s*4,high),(width*.77,y-s*11,high+26),
            (width,y-s*38,high+63),(width*.69,y-s*11,high+54),
            (0,y+s*8,high+height),(-width*.69,y-s*11,high+54),
            (-width,y-s*38,high+63),(-width*.77,y-s*11,high+26)]
        center=(0,y+s*29,high+42)
        verts=[pos(*p) for p in pts+[center,(0,y-s*26,high+42)]]
        faces=[]
        for j,p in enumerate(pts):
            a=(j+1)%8
            faces.extend([(a,j,8),(j,a,9)])
            pill('Ridge',ridge,p,pts[a],1.9,6)
        m.mesh('Chevron',calcium,verts,faces,smooth=False)
    for j in range(5):
        chevron(62+11*sin(j*.8),-123+j*2,33+j*42,82+8*j,-1)
    for j in range(3):
        chevron(81-j*16,109-j*17,148+j*40,89,1)
    chevron(49,63,22,79,1)
    for i in range(4):
        d=29+i*19
        for s in [-1,1]:
            tuft('Breastbone',calcium,reflect(s,[(69-i*7,-29,147+i*26,34),
               (76-i*12,14,184+i*27,25),(42-i*8,84-i*10,210+i*26,23),
               (0,98-i*11,227+i*26,1)]),chitin,(s*.4,1,0),.86)

def insect_mask(plate,ridge,shadow,amethyst,plum):
    m.active='Head'
    bead('Skull',plate,0,53,133,62,79,71,21)
    a0=len(m.parts)
    row_ring('Mask',plate,[(0,46,69,9,32),(0,64,80,32,58),
          (0,75,101,49,61),(0,81,123,53,74),(0,95,143,48,72),
          (0,109,165,38,57),(0,120,193,23,38),(0,129,226,1.2,4)],22)
    rope('Ridge',ridge,[(0,81,64,3),(0,131,89,4),(0,159,126,4),
           (0,169,150,3),(0,161,188,2),(0,133,226,.39)],n=7)
    # Amber pupils peer through the tapered seams in the shield.
    for s in [-1,1]:
        tuft('Slot',coal,reflect(s,[(24,137,112,.81),(25,147,129,4.4),
            (24,159,146,5.7),(19,160,163,3),(16,155,176,.66)]),None,depth=.93)
        bead('Pupil',garnet,s*24,163,146,2.18,2.8,5.89)
        bead('Core',spark,s*24.7,165,145,1.32,1.42,2.71)
    rescale(a0,(0,48,127),(1.02,1.21,1.11))
    for s in [-1,1]:
        for j in range(7):
            x=s*(54+j*15)
            depth=31-3.42*j
            z=117+j*.34
            a=len(m.parts)
            turn('Scute',amethyst,[(z-13,depth,depth),(z-9,depth+1,depth+1),
               (z-6,depth,depth),(z+16,depth*.83,depth*.83)],x,84,17)
            rim('Divide',plum,x,84,z-12,depth,depth,3.5)
            rotate(a,(x,84,z),'Y',-s*90)
        spike('Spike',plum,(149*s,84,119),(170*s,84,119),9)

def lodicrust():
    plate=skin('Bone','e0b075',.13,.44,'ffecc1',21,.36)
    ivory_tip=skin('Amber bone','edc890',.18,.43,'ffffbf')
    amber=skin('Amber','b47c42',.18,.44,'ffd894')
    joints=skin('Cartilage','803722',.17,.47,'eaaa6d')
    shadow=skin('Spine','3a2119',.09,.41,'966441')
    amethyst=skin('Scutes','67305a',.24,.42,'c68794')
    plum=skin('Horns','441f3a',.29,.47,'845b74')
    shoulder=(78,-24,184);elbow=(169,-47,329);wrist=(213,75,503)
    knee=(94,112,503);hock=(41,-27,604);ankle=(83,73,742)
    skeleton(hips=363,chest=306,neck=156,shoulder=shoulder,elbow=elbow,
        wrist=wrist,hip=36,knee=knee,ankle=ankle,style='claws')
    carapace(plate,amber,shadow,ivory_tip)
    insect_mask(ivory_tip,plate,shadow,amethyst,plum)
    def limb(a,b,k=1,barb=False):
        a=Vector(a);b=Vector(b)
        stud('Socket',joints,*a,19*k)
        rope('Bone',plate,[(*a.lerp(b,.08),17*k),(*a.lerp(b,.14),23*k),
           (*a.lerp(b,.26),(23 if barb else 15)*k),(*a.lerp(b,.56),12*k),
           (*a.lerp(b,.83),14*k),(*a.lerp(b,.94),18*k),(*b,14*k)],n=9,steps=3)
        rope('Ridge',ivory_tip,[(*(a.lerp(b,t)+Vector((0,r*k,0))),3.4*k)
                    for t,r in [(.14,19),(.3,13),(.51,11),(.84,12),(.92,16)]],n=6)
        bead('Joint',joints,*b,16*k,17*k,18*k,14)
        if barb:
            s=1 if a.x>0 else -1
            spike('Spur',ivory_tip,a.lerp(b,.27),a+Vector((s*23,26,-19)),19*k,(s*7,-8,7),8)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        a,b,c,d,e,f=reflect(s,[shoulder,elbow,wrist,knee,hock,ankle])
        m.active='Shoulder'+tag
        bead('Joint',amber,*a,32,34,37,11)
        limb(a,b,.954)
        m.active='Elbow'+tag
        limb(b,c,1.13,True)
        m.active='Wrist'+tag
        start=len(m.parts)
        limb(c,(s*207,93,604),1.16)
        for j in range(3):
            y=131-j*31
            x=162+j*29;v=563+j*28
            rope('Digit',plate,reflect(s,[(205,93,552,11),(198,110,577,14),(x,y,v,12)]),n=9)
            k=v+34
            rope('Finger',joints,reflect(s,[(x,y,v-5,12),(x+7,y+5,v+19,10),
                    (x-7,y+11,k,10)]),n=9)
            rope('Talon',coalblack,reflect(s,[(x-5,y+8,k-5,13),(x-17,y+24,k+31,9),
                    (x-27,y+63,k+55,5),(x-48,y+97,k+70,.31)]),n=9)
        rotate(start,c,'X',16)
        m.active='Thigh'+tag
        bead('Hip',joints,s*37,-19,375,26,31,26,13)
        limb((s*35,-19,373),d,1.06)
        spike('Ilium',plate,(s*35,-19,394),(s*47,-36,336),24,(s*7,6,0),10)
        m.active='Shin'+tag
        limb(d,e,.78)
        flex('Hock'+tag,'Shin'+tag,e,
          [(1,0),(49,0),(52,2-s*16),(55,3+s*11),(61,12+s*14),(67,3-s*11),(70,0),
           (73,0),(76,7),(79,-8*s),(89,0),(98,17),(103,-18*s),(113,0),(125,8),
           (145,0),(149,16),(157,0),(163,13*s),(177,0),(189,-31),(201,0),(219,14),
           (231,10),(233,0),(247,6),(265,0)])
        limb(e,f,.813)
        m.parents['Foot'+tag]='Hock'+tag
        m.active='Foot'+tag
        spike('Stiletto',coalblack,f,(s*84,94,836),16,(0,3,-3),10)
    for tag in ('.R','.L'):
        for group in ('Thigh','Shin','Foot'):
            bone=group+tag
            m.keys[bone]=[(f,(x*.56,y,z),offset) for f,(x,y,z),offset in m.keys[bone]]
    present('Lodicrust',span=1130)

if name=='lodicrust':lodicrust()
