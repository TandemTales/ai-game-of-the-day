"""The infernal party of the south shore."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
from inkbeasts import *

lime=skin('Caper','6e8120',.03,.62,'d9d245',29,.69)
leaf=skin('Meadow','95a039',.03,.47,'eacc72')
cinnamon=skin('Burnt sugar','ae5425',.055,.59,'efc476',26,.43)
persimmon=skin('Tangerine','da7841',.028,.57,'ffbc68')
oxblood=skin('Cord','792124',.07,.59,'da533d')

def horn(points,mat=bone,edge=rot,n=6):
    rope('Horn',mat,points,n=21)
    curve=smooth(points,n)
    for i in range(2,len(curve)-1,n//2):
        x,y,z,r=curve[i]
        vector=Vector(curve[i+1][:3])-Vector(curve[i-1][:3])
        normal=vector.normalized()
        a=normal.orthogonal().normalized()
        b=normal.cross(a)
        rope('Ridge',edge,[Vector((x,y,z))+r*(a*cos(t)+b*sin(t))
            for t in [j*tau/16 for j in range(17)]],r*.039+.51,6,1)

def imp_face(tone,trim,lesser):
    m.active='Head'
    row_ring('Mask',tone,[(0,-21,39,19,21),(0,-23,47,59,63),(0,-11,71,83,91),
          (0,-4,99,91,96),(0,4,115,84,94),(0,9,147,79,91),
          (0,16,172,62,79),(0,26,193,54,71),(0,44,217,35,54),
          (0,59,236,14,31),(0,61,238,7,26)],32)
    for s in [-1,1]:
        tip=(s*(191 if lesser else 134),-84,105 if lesser else 81)
        rope('Ear',tone,[(s*61,7,173,22),(s*101,-7,157,37),(s*134,-34,124,22),
            (*tip,2)],n=13,axis=(0,1,0),depth=.54)
        tuft('Tragus',olive if lesser else russet,[(s*74,11,147,16),(s*96,12,156,19),
            (s*122,-9,128,13),(*tip,1)],trim,depth=.43)
        p=len(m.parts);x=41*s
        bead('Socket',coffee,x,88,131,36,20,22,20)
        bead('Eye',spark,x,101,131,23,11,12,18)
        bead('Iris',coal,x,111,132,6,4,11)
        stud('Glint',pale,x+6,115,129,3)
        tuft('Brow',tone,reflect(s,[(5,104,118,13),(29,102,104,18),(52,96,104,21),
            (81,73,109,5)]),trim)
        rotate(p,(x,88,131),'Z',-s*18)
        rotate(p,(x,88,131),'Y',-s*24)
        tuft('Gleam',tone,reflect(s,[(17,107,148,3),(54,92,147,11),
             (73,78,144,15),(78,62,177,4)]),trim)
        tuft('Smile',tone,reflect(s,[(64,67,149,9),(53,77,176,11),(31,91,202,7),
              (14,111,216,1)]),trim)
        if lesser:
            horn(reflect(s,[(75,0,91,37),(123,-17,55,41),(128,-48,14,31),
                  (104,-43,-47,23),(112,-24,-92,14),(143,17,-107,9),(167,28,-97,2)]))
            spike('Flame',lime,(s*26,15,69),(s*34,-3,8),18)
        else:
            horn(reflect(s,[(68,14,84,24),(91,7,63,19),(97,-4,25,12),(89,-12,5,1)]),n=6)
            tuft('Scowl',russet,reflect(s,[(26,65,54,7),(17,80,68,8),(13,93,107,1)]))
    if not lesser:
        bead('Crown',tone,0,-34,94,87,86,74,25)
        tuft('Mark',russet,[(0,-87,35,12),(0,-29,22,18),
           (0,27,39,12),(0,77,79,2)],tone,(0,.41,.91))
    a=24 if lesser else 9
    rope('Smile',coffee,[(-52,86,171,3),(-29,97,182,a*.58),(0,102,187,a*.74),
          (29,97,182,a*.58),(52,86,171,3)],n=16)
    if lesser:
        bead('Tongue',scarlet,0,117,198,11,4,5)
        spike('Beard',lime,(0,92,221),(0,112,273),19,(0,4,3))
    for j in range(-3,4):
        y=102+a*.5-j*j*.79;v=188-a*.63-j*j*.3
        spike('Tooth',bone,(j*10,y,v),(j*10,y+2,v+(15 if abs(j)==2 and lesser else 6)),4.5,n=7)
    rope('Bridge',tone,[(0,93,121,9),(0,111,144,11),(0,128,162,12),(0,132,169,3)])
    for s in [-1,1]:
        stud('Nostril',coffee,s*9,124,159,3)

def imp(lesser):
    a=(76,0,381 if lesser else 314)
    b=(147,25,455 if lesser else 409);c=(216,113,496)
    h=506 if lesser else 469
    tone=lime if lesser else cinnamon
    trim=leaf if lesser else persimmon
    skeleton(hips=h,chest=h-54,neck=a[2]-46,shoulder=a,elbow=b,wrist=c,
        hip=52,knee=(103,76,632),ankle=(121,0,781),style='claws')
    p=len(m.parts)
    imp_face(tone,trim,lesser)
    if lesser:
        rescale(p,(0,0,0),.83)
        shift_parts(p,y=53,v=113)
    else:
        rescale(p,(0,0,0),1.04)
        shift_parts(p,y=56,v=9)
    m.active='Ribcage'
    v=a[2]
    rope('Neck',tone,[(0,47,v-122,40),(0,19,v-47,34),(0,13,v,47)],n=16)
    turn('Torso',tone,[(v-34,48,43),(v-13,77,51),(v+19,83,58),
        (v+49,71,52),(h-31,56,46),(h+11,62,51)])
    for s in [-1,1]:
        bead('Shoulder',tone,s*41,27,v+11,47,36,32)
        tuft('Muscle',tone,reflect(s,[(29,27,v-18,16),(19,42,v+19,23),(39,47,v+41,32),(71,31,v+19,7)]),trim)
        for j in range(3):
            z=v+56+j*21
            bead('Rib',tone,s*22,42,z,23,17,17)
        if not lesser:
            if s>0:turn('Jacket',waistcoat,[(257,53,51),(271,81,57),
                (307,94,73),(367,85,65),(411,71,59),(478,93,72)])
            fold(reflect(s,[(35,63,254),(82,61,312),(64,74,320),(79,65,336),
                   (31,81,401),(8,77,453),(12,81,348)]),(s*45,86,326),
                   waistcoat,ink,pin,2)
            for j in [0,1]:stud('Button',brass,s*16,76,389+34*j,7)
    if not lesser:
        bead('Backing',tone,0,59,338,49,25,72,21)
        for s in [-1,1]:
            bead('Flap',waistcoat,48*s,53,403,42,26,72,24)
        bead('Belt',waistcoat,0,-4,464,91,74,49)
        fold([(-36,71,267),(0,94,404),(36,71,267)],(0,91,332),cinnamon,russet)
        block('Back strap',ink,0,-64,424,131,18,29,5)
        buckle(0,-78,424,23,11,weld)
        for j in range(15):
            t=j/14
            ring('Chain',brass,-29-65*t,77-73*t,476+74*sin(pi*t),6,1.8,12)
        medallion(-81,34,538,19,brass)
    m.active='Pelvis'
    pants=hide if lesser else charcoal
    bead('Trousers',pants,0,0,h+17,95,74,63)
    if lesser:
        for j in range(3):
            rim('Sash',oxblood,0,0,485+j*12,84,76,11,lambda x,y,v,t:(x,y,v+8*sin(3*t+j)))
        tuft('Sash',oxblood,[(-13,74,495,19),(-17,85,548,24),(-29,99,633,23),(-9,94,723,2)],scarlet)
        tuft('Sash',oxblood,[(11,76,492,12),(19,78,568,21),(23,84,661,13),(14,89,694,1)],scarlet)
        tuft('Sash',oxblood,[(11,-76,492,19),(-7,-111,548,33),(-28,-141,616,24),(13,-212,692,1)],scarlet,(0,-1,0))
        flex('Tail','Pelvis',(2,-48,519),[(1,0),(23,(11,5,-10)),(49,0),
            (55,(13,21,-9)),(61,0),(67,(-12,1,14)),(73,0),(79,(-21,0,-12)),
            (89,0),(98,(-26,-14,-22)),(103,(0,19,21)),(113,0),(145,0),(149,21),(157,0),
            (201,0),(214,17),(222,41),(231,23),(233,0),(265,0)])
        path=[(0,-57,508,22),(-33,-133,596,23),(-118,-177,660,19),
           (-188,-238,648,15),(-234,-289,581,15),(-235,-282,524,12),(-211,-258,487,8)]
        rope('Tail',tone,path,n=15)
        for j in range(4):
            x,y,v,r=path[j+1]
            spike('Thorn',leaf,(x,y,v),(x-17,y-26,v-22),8)
        for j in (-1,1):
            tuft('Fork',tone,[(-211,-258,487,11),(-212+j*35,-245+j*27,461,19),
              (-176+j*42,-213+j*22,432,14),(-141+j*42,-167+j*23,421,1)],leaf,(.7,.7,0))
            spike('Barb',trim,(-211+j*35,-245+j*27,465),
                  (-199+j*72,-232+j*57,485),13)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        m.active='Thigh'+tag
        x=s*103
        rope('Thigh',tone,reflect(s,[(52,0,h+6,45),(81,42,574,41),(103,76,632,31)]),n=18)
        p=len(m.parts)
        shreds(pants,peat,h-19,596 if lesser else 614,55,49,61,6,13 if lesser else 33,0,s*64)
        if lesser:
            block('Pocket',boots,s*94,41,554,52,21,66,8)
            buckle(s*94,58,538,17,10,weld)
        rotate(p,(s*64,0,h),'X',24)
        rotate(p,(s*64,0,h),'Y',-16*s)
        m.active='Shin'+tag
        bead('Knee',tone,x,76,632,32,37,36)
        rope('Leg',tone,reflect(s,[(103,74,626,29),(118,34,661,34),(119,-30,705,26),
             (121,-8,744,19),(121,11,792,24)]),n=18)
        m.active='Foot'+tag
        if lesser:
            bare_foot(s,s*121,0,tone,bone,1.19)
            for j in [-1,0,1]:
                p=s*141+36*j
                spike('Tip',bone,(p,73,806),(p+4*s,132,826),13,(3,3,-11))
        else:
            for i in [1,-1]:
                hoof=turn('Hoof',peat,[(767,11,22),(778,19,42),(812,21,61),
                    (831,21,63),(836,18,59)],s*121+i*17,22)
                rotate(len(m.parts)-1,(s*121,0,796),'Z',-s*16-i*7)
        bicep(s,tag,tone,a,b,.78)
        forearm(s,tag,tone,b,c,.83)
        claws(s,c[0]*s,c[1],c[2],tone,rot if lesser else cinnamon,1.24)
        curve=(85 if lesser else 55) if (s==-1 if lesser else s==1) else 3
        m.keys['Elbow'+tag]=[(f,(x+(curve if f<=73 or f in (89,113,145,157,201,265) else 0),y,z),d)
            for f,(x,y,z),d in m.keys['Elbow'+tag]]
        m.keys['Wrist'+tag]=[(f,(x-32,y-24*s,z+63*s) if 75<=f<=108 else
            (x-29,y-4*s,z-37*s) if curve>12 else (x+8,y,z-37*s),d)
              for f,(x,y,z),d in m.keys['Wrist'+tag]]
    m.keys['Ribcage']=[(f,(x-(9 if lesser else 21),y,z),d) for f,(x,y,z),d in m.keys['Ribcage']]
    m.keys['Head']=[(f,(x+(6 if lesser else 11),y,z),d) for f,(x,y,z),d in m.keys['Head']]
    present('Lesser Demon' if lesser else 'Skulking Demon',span=1128)

if name in ('lesserDemon','skulkingDemon'):imp(name=='lesserDemon')

tawny=skin('Oiled hide','87432a',.09,.61,'dc7842',22,.51)
hunter=skin('Forest','455034',.18,.56,'c1ba7d',46,.7)
pine=skin('Loden','303825',.13,.61,'d4c985',25,.59)
bronze_scale=skin('Scale','717347',.35,.4,'fdc97b')
silk=skin('Velvet','d34336',.03,.48,'fc9966',29,.48)
poppy=skin('Poppy','922522',.03,.62,'ff7940',19,.47)

def drake_wing(s,tag):
    flex('Wing'+tag,'Ribcage',(s*32,-46,260),
      [(f,(a,b*s,c*s)) for f,a,b,c in [
      (1,0,0,0),(25,-9,5,-10),(49,0,0,0),(55,7,13,8),(61,4,0,-8),(67,7,13,8),
      (73,0,0,0),(75,-11,-12,-7),(79,10,18,21),(89,0,0,0),(95,-8,17,13),
      (103,1,24,17),(113,0,0,0),(145,0,0,0),(149,-14,27,32),(157,0,0,0),
      (201,0,0,0),(209,-8,37,6),(217,-17,21,27),(231,-7,14,41),(265,0,0,0)]])
    # A swept leading edge and scalloped membranes between four long digits.
    rope('Wing bone',oxblood,reflect(s,[(32,-41,260,19),(89,-83,293,16),
         (118,-125,272,14),(152,-189,180,12),(179,-203,156,8),(198,-201,155,.4)]),n=16)
    bead('Carpal',poppy,s*156,-188,178,18,21,20)
    stud('Wing pin',brass,s*157,-168,179,11.31)
    stud('Pinhead',honey,s*157,-160,179,5)
    webs=[[(31,-59,285),(37,-78,309),(48,-106,338),(61,-113,368)],
          [(95,-140,279),(98,-165,319),(101,-160,349),(102,-146,403)],
          [(153,-222,261),(159,-233,305),(158,-231,374),(160,-215,445)],
          [(217,-230,242),(239,-262,331),(246,-254,379),(236,-201,482)]]
    for i,points in enumerate(webs):
        rope('Finger',oxblood,reflect(s,[(159,-188,178,13)]+[(*p,r) for p,r in zip(points,[10,9,6,.71])]),n=14)
        if not i:continue
        contours=[]
        for j in range(12):
            t=j/11
            edge=Vector(webs[i-1][-1]).lerp(Vector(points[-1]),t)
            edge.z-=(41+9*i)*sin(t*pi)**.85
            edge.y-=sin(t*pi)*23
            path=[]
            for k in range(9):
                f=k/8
                p=Vector((157,-188,180)).lerp(edge,f)
                q=Vector(smooth([(157,-188,180)]+webs[i-1],2)[k]).lerp(
                  Vector(smooth([(157,-188,180)]+points,2)[k]),t)
                p=p.lerp(q,(1-sin(t*pi)**2)*.96)
                p.y-=sin(pi*f)*sin(t*pi)*35
                path.append((s*p.x,p.y,p.z))
            contours.append(path)
        verts=[pos(*p) for row in contours for p in row]
        faces=[(i,i+1,i+10,i+9) for i in range(99) if i%9!=8]
        m.mesh('Sail',poppy,verts,faces,smooth=True)
        rope('Scallop',silk,[row[-1] for row in contours],2.17)
        for j in [3,8]:
            rope('Vein',silk,[(x,y+1.1,z) for x,y,z in contours[j]],1.2)

def succubus():
    a=(72,2,241);b=(105,5,333);c=(141,17,433)
    skeleton(hips=411,chest=364,neck=197,shoulder=a,elbow=b,wrist=c,
             hip=40,knee=(64,4,562),ankle=(79,0,752),style='spell')
    porcelain=skin('Porcelain','f6dcbf',.02,.56,'fbb892',36,.18)
    cheek=skin('Tint','dda483',.02,.62,'ffdabe')
    start=side_part(porcelain,poppy,silk,jade,cheek)
    rescale(start,(0,-7,84),(1.21,1.13,1.046))
    for obj in m.parts[start:]:
        if obj.name.startswith(('Side sweep','Bangs')):
            for p in obj.data.vertices:p.co.z+=9.5
    shift_parts(start,y=8,v=42)
    for s in [1,-1]:
        horn(reflect(s,[(44,27,91,24),(53,13,61,24),(75,-9,32,25),
           (107,-26,27,23),(129,-11,49,21),(130,19,85,17),
           (118,51,113,13),(100,75,120,10),(87,91,110,7),(84,84,99,.13)]),mahogany,tawny,7)
        for j in range(4):
            x=s*(60-j*6)
            y=-10-j*15
            tuft('Curl',poppy,[(x,y,111,10),(x+s*6,y,132,17),(x+s*16,y+8,157,17),
                 (x+s*13,y+15,179,12),(x-s*2,y+11,187,6),(x-s*8,y+8,179,.51)],silk,(s,0,0))
    rotate(start,(0,0,193),'X',1)
    start=len(m.parts)
    jacket(pine,hunter,brass)
    shift_parts(start,v=53)
    cylinder('Neck',porcelain,0,0,171,239,28)
    turn('Stand collar',hunter,[(199,47,40),(205,45,38),(216,37,36),(230,37,36),(248,62,44)])
    rim('Trim',brass,0,0,200,46,39,3.9)
    for j,(v,w,d) in enumerate([(311,54,48),(295,63,60),(279,68,67),(263,68,66),(247,72,55),(231,62,46)]):
        for i in range(16):
            if (i==0 and j%2==0):continue
            t=tau*(i+.5*(j%2))/16
            x,y=sin(t)*w,cos(t)*d
            first=len(m.parts)
            bead('Scale',hunter if (i+j)%3 else bronze_scale,x,y,v,15,5,14)
            shaped_face('Point',hunter,[(x-13,y+1,v+6),(x,y+3,v+21),(x+13,y+1,v+6)],1.8,4)
            rope('Tip',bronze_scale,[(x-13,y+2,v+6),(x,y+4,v+19),(x+13,y+2,v+6)],1.27)
            rotate(first,(x,y,v),'Z',-t*180/pi)
    for v,d in [(233,49),(266,71),(300,59),(337,45)]:
        stud('Clasp',brass,0,d+4,v,7)
        stud('Stud',honey,0,d+8,v,3.67)
    first=len(m.parts)
    split_coat(hunter,pine,brass,hunter)
    rescale(first,(0,0,317),(1.14,1.1,.89))
    shift_parts(first,v=61)
    for obj in m.parts[first:]:
        if obj.name.startswith(('Coat-tail','Gilt braid','Hem')):
            for p in obj.data.vertices:
                if p.co.y < -50:p.co.x*=.59+.41*min(1,abs(p.co.x)/110.)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        m.active='Train'+tag
        def filigree(a,v):
            f=(v-378)/(353-56*sin((a-.37)*2.491)**2-10*a)
            x=sin(a)*(63+96*f**.97)*(1+.026*cos(a*17))*1.14
            y=1.11*(cos(a)*(49+78*f)*(1+.037*cos(a*17))-64*f*f)
            return (x*s*(.59+.41*min(1,x/110)),y-4,v)
        rope('Scroll',brass,[filigree(a,v) for a,v in [(2.79,684),(2.58,655),(2.54,643),
           (2.65,615),(2.78,625),(2.75,641),(2.69,643)]],3.9)
        rope('Scroll',brass,[filigree(a,v) for a,v in [(2.55,648),(2.49,628),(2.43,577),
           (2.56,551),(2.68,554),(2.66,569),(2.61,570)]],3.12)
    m.active='Pelvis'
    turn('Hip',pine,[(369,57,48),(401,79,57),(421,88,63),(440,78,58)])
    loop_belt('Belt',boots,0,0,362,398,73,64)
    for v in (364,396):rim('Piping',tawny,0,0,v,74,64,2.75)
    medallion(0,67,380,23,brass)
    screws(0,69,380,24,11,3.23,brass)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        start=len(m.parts)
        block('Pouch',boots,s*89,12,420,44,64,61,8)
        block('Flap',tawny,s*105,12,407,24,66,37,7)
        stud('Stud',brass,s*117,12,413,5)
        rotate(start,(s*89,12,420),'Z',s*26)
        m.active='Thigh'+tag
        row_ring('Bloomers',pine,reflect(s,[(46,0,420,44,49),(49,3,442,48,56),
             (54,6,483,57,65),(60,11,533,57,66),(61,7,568,56,58),(62,3,598,36,42)]),27,
             lambda x,y,v,t:(x+2.4*cos(t*7),y+3*cos(t*5),v+7*sin(t*3+v*.042)))
        riding_boot(s,s*75,coffee,boots)
        m.active='Shin'+tag
        x=74*s
        shaped_face('Shield',boots,[(x-34,29,599),(x,47,582),(x+33,28,599),
           (x+12,31,656),(x,28,721),(x-13,30,665)],2.1,11)
        rope('Filigree',brass,[(x-33,28,599),(x,49,582),(x+32,28,599)],3.6)
        for v,y in [(607,46),(636,42),(671,37),(701,29)]:
            stud('Stud',brass,x,y,v,5)
        bicep(s,tag,hunter,a,b,.66)
        m.active='Shoulder'+tag
        x=s*72
        bead('Pauldron',hunter,x,1,240,31,35,28)
        rim('Trim',brass,x,1,243,32,36,4)
        forearm(s,tag,coffee,b,c,.749)
        m.active='Elbow'+tag
        for j in [.04,.33,.84]:
            x=(105+36*j)*s
            y=5+j*12
            v=333+100*j
            i=len(m.parts)
            r=25 if j<.7 else 19
            cylinder('Bracer',boots,x,y,v-6,v+6,r)
            rim('Trim',brass,x,y,v-5,r,r,2.65)
            stud('Stud',brass,x,y+r,v,4.69)
            rotate(i,(x,y,v),'Y',-s*19)
        m.active='Wrist'+tag
        i=len(m.parts)
        hand(s,s*141,17,433,.77,coffee)
        if s>0:
            rotate(i,c,'Z',-97)
            rotate(i,c,'Y',-9)
            m.keys['Elbow'+tag]=[(f,((x if f in [79,82,103,107] else 58 if f in (75,85) else
                17 if 94<=f<=98 else 116+x*.45 if f<=201 else x),y,z),d) for f,(x,y,z),d in m.keys['Elbow'+tag]]
            flex('Fire','Root',(167,18,474),[(1,0)])
            # Counter-rotate this little whirl of marsh gas around the palm.
            i=len(m.parts)
            bead('Lantern',shamrock,167,18,474,25,23,25)
            bead('Heart',pale,185,18,475,12,16,17)
            for j in range(5):
                part=len(m.parts)
                rope('Wisp',shamrock,[(166,18,492,4),(188,18,469,6),(178,15,449,7),
                      (179,12,430,4),(164,15,406+j*9,.34)])
                rotate(part,(167,18,474),'Z',j*72)

        drake_wing(s,tag)
    def light(arm):
        # Follow the grip through a full casting arc while the flame rises.
        fire=arm.pose.bones['Fire']
        wrist=arm.pose.bones['Wrist.R']
        for f in range(1,266,2):
            scene.frame_set(f)
            p=wrist.matrix @ Vector((5,0,-40))
            fire.location=p+Vector((0,13,63+6*sin((f-1)*tau/24)))-fire.bone.head_local
            fire.rotation_euler.z=(f-1)*tau/24
            fire.keyframe_insert('location',frame=f)
            fire.keyframe_insert('rotation_euler',frame=f)
    present('Succubus',span=1090,adjust=light)

if name=='succubus':succubus()

flesh=skin('Stone','ac938f',.032,.62,'ffe3cd',33,.55)
bruise=skin('Bruise','79615e',.045,.65,'ebbf99',25,.61)
pewter=skin('Grey','c1aaa2',.023,.64,'dabfb9',38,.45)
spun=skin('Flax','f1ce97',.03,.69,'e8b97c',44,.68)
linen=skin('Linen','76503a',.03,.68,'ffdd86',42,.48)
dungarees=skin('Twill','5b3f2d',.04,.68,'ffbb72',54,.68)
mauve=skin('Old linen','b56e57',.05,.66,'fecc87',31,.66)

def darn(x,y,v,w,h,mat):
    block('Patch',mat,x,y,v,w,16,h,5)
    for s in [1,-1]:
        for t in [-.6,0,.6]:
            a=x+s*w*.5;b=v+t*h/2
            pill('Hem',coffee,(a-s*5,y+10,b-1),(a+s*6,y+6,b+3),1.63,6)
            a=x+t*w*.5;b=v+s*h/2
            pill('Hem',coffee,(a-2,y+10,b-s*5),(a+2,y+5,b+s*6),1.63,6)

def corpse_head():
    m.active='Head'
    row_ring('Skull',flesh,[(0,-11,24,19,26),(0,-17,33,59,64),(0,-13,52,83,89),
         (0,-10,79,97,102),(0,-9,118,99,106),(0,-5,159,87,97),
         (0,-1,182,73,82),(0,9,202,66,81),(0,29,229,57,72),(0,50,249,46,56),
         (0,61,260,37,40),(0,71,265,26,25)],36)
    bead('Chin',pewter,1,91,251,25,19,13)
    for s in [-1,1]:
        x=s*39
        y=87
        v=163+s*6
        i=len(m.parts)
        bead('Socket',bruise,x,y,v,33,18,29)
        bead('Deep socket',coffee,x,y+9,v,27,13,23)
        bead('Sclera',pollen,x,y+15,v,20+s*-3,14,18-3*s,20)
        bead('Pupil',coffee,x-s*4,116,v-1,4,3.2,9)
        stud('Glint',pale,x-s*3+2,119,v-5,2)
        rope('Brow',pewter,reflect(s,[(13,102,147+s*6,3),(25,103,140+s*6,7),
             (39,102,134+s*6,6),(57,98,134+s*6,6),(70,89,145+s*6,1)]))
        rotate(i,(x,y,v),'Z',-s*22)
        rescale(i,(x,y,v),(1,.83,.87))
        shift_parts(i,y=-11)
        bead('Ear',flesh,85*s,6,173,24,18,31)
        bead('Concha',bruise,89*s,17,174,17,13,24)
        bead('Ear',coffee,91*s,23,173,13,8,12)
        rope('Helix',pewter,reflect(s,[(74,24,163,6),(85,24,151,8),
           (98,24,154,7),(102,23,169,6),(99,21,184,4)]))
        for j in range(2):
            rope('Fold',bruise,reflect(s,[(24,93,190+4*j),(46,86,192+j*4),(62,67,181+j*4)]),1.31,6)
        for j in range(5):
            t=j*.56
            x=sin(t)*s
            y=cos(t)
            rope('Cowlick',bruise,[(x*69,-14+y*64,55,5),(x*83,-19+y*72,32+15*t,4),
               (x*108,-23+y*77,22+j*14,3),(x*119,-40+y*76,47+17*j,.3)])
    for j in range(4):
        x=-32+j*17
        rope('Tuft',bruise,[(x,-21,37,5),(x-7,-29,18,3),(x-20,-34,11+j*2,3),(x-26,-37,21,.14)])
    needlework([(-82,46,103),(-61,73,89),(-32,81,78),(4,78,62),(35,57,51),(55,39,45)],
               coffee,1.14,(.37,.46,1),4)
    needlework([(-12,97,116),(5,99,118),(17,98,126),(23,92,134)],coffee,.86,(.32,.02,-1),7)
    needlework([(39,-107,123),(69,-80,117),(89,-55,102),(96,-34,89)],coffee,.93,(.22,.21,-1),4)
    i=len(m.parts)
    darn(0,95,115,54,64,patch)
    rotate(i,(0,-9,111),'Z',127)
    rotate(i,(0,-9,111),'Y',-17)
    bead('Bridge',flesh,0,96,174,12,18,24)
    bead('Nose',pewter,0,106,189,17,19,11)
    for s in [-1,1]:bead('Nostril',coffee,8*s,117,195,4.87,4,3)
    i=len(m.parts)
    bead('Mouth',coffee,0,96,221,44,12,24)
    bead('Gap',noir,0,99,221,38,12,20)
    for x,v in [(-29,211),(-14,211),(19,208),(30,209),(-23,233),(6,233),(21,232)]:
        block('Tooth',rot if x%2 else bone,x,111-x*x*.009,v,11,9,10+x%8,3)
        rotate(len(m.parts)-1,(x,109,v),'Y',x*.46)
    rotate(i,(0,99,221),'Y',-9)
    rotate(i,(0,99,221),'X',-8)
    rotate(i,(0,99,221),'Z',-3)

def zombie():
    a=(98,2,296);b=(130,7,396);c=(145,27,485)
    skeleton(hips=503,chest=432,neck=227,shoulder=a,elbow=b,wrist=c,
             hip=53,knee=(66,5,619),ankle=(88,0,771),style='claws')
    corpse_head()
    m.active='Ribcage'
    cylinder('Neck',bruise,0,-3,188,309,43)
    rows=[(227,42,48),(243,81,63),(274,105,72),(301,113,77),(318,108,82),
          (354,105,79),(396,107,82),(438,119,93),(452,128,96),(463,127,94),
          (483,125,97),(495,134,99)]
    def rumple(x,y,v,t):
        return (x+2*sin(t*3+v/23),y+4*sin(t*5-v/32),v+5*cos(t*2)+9*sin(t+v/54))
    for j,(low,hi) in enumerate([(0,2),(2,4),(4,5),(5,6),(6,7),(7,10),(10,11)]):
        turn('Stripe',spun if j%2==0 else linen,rows[low:hi+1],0,0,36,rumple)
    rim('Hem',spun,0,0,495,134,99,7.17,rumple)
    for obj in m.parts:
        if obj.name.startswith(('Stripe','Hem')) and obj.vertex_groups[0].name=='Ribcage':
            for p in obj.data.vertices:
                f=max(0,(-p.co.z-4)/72)
                p.co.y+=26*f
                p.co.x*=1+.067*f
    rim('Collar',linen,0,0,247,76,62,12,rumple)
    m.active='Pelvis'
    turn('Hip',dungarees,[(451,96,67),(475,113,83),(511,107,82),(551,90,64),(566,44,38)])
    for s,tag in [(1,'.R'),(-1,'.L')]:
        start=len(m.parts)
        loose_pants(s,tag,dungarees,1.09,72,linen,False)
        rescale(start,(0,0,698),(1.146,1.05,.78))
        shift_parts(start,v=22)
        m.active='Thigh'+tag
        start=len(m.parts)
        darn(s*61,71,565,58,60,mauve if s==1 else patch)
        rotate(start,(s*61,71,565),'Y',s*16)
        for obj in m.parts[start:]:
            if obj.name.startswith('Patch'):
                import bmesh
                bm=bmesh.new()
                bm.from_mesh(obj.data)
                bmesh.ops.subdivide_edges(bm,edges=list(bm.edges),cuts=3,use_grid_fill=True)
                bm.to_mesh(obj.data)
                bm.free()
            for vtx in obj.data.vertices:
                p=vtx.co
                t=(-.36 if s==1 else 2.65)-(p.x-61*s)/70
                dv=-p.z-140
                w=64-abs(dv)*.11
                d=71-abs(dv)*.11
                off=p.y-67
                p.x=s*(58+.2*dv)-(w+off)*sin(t)
                p.y=(d+off)*cos(t)
        m.active='Foot'+tag
        workboot(s,s*88,0,(1.32,1.32,.952),coffee,'work',boots,-15)
        bicep(s,tag,flesh,a,b,.99)
        m.active='Shoulder'+tag
        start=len(m.parts)
        for j,(v,r) in enumerate([(269,46),(300,51),(332,53)]):
            cylinder('Sleeve',linen if j%2 else spun,94*s,0,v,v+33,r)
        rim('Cuff',spun,s*94,0,361,53,53,7)
        rim('Lining',linen,s*94,0,365,43,43,6)
        rotate(start,(s*94,0,271),'Y',-s*19)
        forearm(s,tag,flesh,b,c,.99)
        m.active='Elbow'+tag
        start=len(m.parts)
        rope('Patch',bruise,[(131*s,28,418,14),(137*s,34,441,20),(140*s,39,465,11)])
        needlework(reflect(s,[(108,23,435),(117,41,437),(135,52,439),(152,43,441),(167,28,446)]),
                       coffee,.93,(.09,0,-1),5)
        rotate(start,(s*136,16,435),'Z',-s*49)
        m.active='Wrist'+tag
        start=len(m.parts)
        bead('Palm',flesh,148*s,28,508,37,21,33)
        for j in range(4):
            a1=s*(149+15*(j-1.5))
            a2=s*(149+31*(j-1.5))
            v=585-(1.3-j)**2*6
            rope('Finger',flesh,[(a1,26,511,14),(a1,28,528,12),(a2,21,v-24,11),
                 (a2+3,15,v-12,9),(a2+4,1,v,9)],n=11)
            bead('Tip',flesh,a2+4,1,v,9,9,9)
        rope('Thumb',flesh,reflect(s,[(133,30,497,15),(116,31,506,14),(94,32,534,11),(87,39,547,9)]),n=12)
        bead('Tip',flesh,87*s,39,547,9,9,9)
        rotate(start,(s*145,27,485),'Y',s*18)
        rotate(start,(s*145,27,485),'Z',s*5)
        m.keys['Shoulder'+tag]=[(f,((106 if s==1 else 90)+x*.38,-s*3,13*s) if f<=73 or f in (89,113,145,157,201,265)
              else ((97 if s>0 else 105),0,4*s) if f in [79,82,103,107] else
              (46,-29*s,-12*s) if f in [75,85] else (132,-36*s,-17*s) if f in [94,98] else (x,y,z),d)
              for f,(x,y,z),d in m.keys['Shoulder'+tag]]
        m.keys['Elbow'+tag]=[(f,(x*.43,y,z),d) for f,(x,y,z),d in m.keys['Elbow'+tag]]
        m.keys['Wrist'+tag]=[(f,(x*.64-18,y,z+8*s),d) for f,(x,y,z),d in m.keys['Wrist'+tag]]
    m.keys['Ribcage']=[(f,(x-17,y,z),d) for f,(x,y,z),d in m.keys['Ribcage']]
    m.keys['Head']=[(f,(x+14,y+9+6*sin((f-1)*tau/48),z),d) for f,(x,y,z),d in m.keys['Head']]
    present('Zombie',span=1115)

if name=='zombie':zombie()
