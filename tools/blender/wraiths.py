"""Restless spirits of the manor, unsleeping ones, and the poison of the vault."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from dockworks import *
import math

fog=skin('Pewter','98a2ad',.04,.73,'e4dbd2',34,.44)
deep=skin('Deep fog','526477',.03,.71,'dbecfe',36,.41)
ash=skin('Hair','586682',.13,.56,'edd9bb',37,.57)
mist=skin('Curls','c1c4cc',.02,.55,'fff0d6',56,.39)
haze=skin('Haze','accaee',.07,.48,'d3efff',28,.53)
aqua=skin('Haint','26bfc1',.24,.41,'7fbffe',19,.32)
shroud=skin('Shroud','35455d',.02,.72,'97abc8',49,.83)
edge=skin('Frayed denim','627387',.05,.78,'bdd1df',31,.67)

def shreds(mat,lip,a,b,top,w,d,n=9,wear=60,dy=-3,x0=0,y0=0):
    def torn(x,y,v,t):
        u=(v-a)/(b-a)
        k=1+u*(.062*cos(t*n)+.044*sin(t*4))
        return (x-x0)*k+x0,(y-y0)*k+y0+u*dy,v+u**3*wear*(
            .86*abs(sin(t*n/2))-.34+.46*sin(2*t+.6)+.16*sin(t*13))
    turn('Strips',mat,[(a,top,top*.87),(a+(b-a)*.35,w*.51+top*.49,d*.52+top*.4),
        (a+(b-a)*.81,w*.89,d*.91),(b,w,d),(b-5,w*.95,d*.94),
        (b-25,w*.79,d*.82)],x0,y0,n*9,torn)
    rope('Hem',lip,[torn(x0+w*sin(t),y0+d*cos(t),b,t) for t in [i*tau/(n*9) for i in range(n*9+1)]],2.6,6,1)
    for j in range(n):
        t=(j+.62)*tau/n
        p=torn(x0+w*.89*sin(t),y0+d*.88*cos(t),b,t)
        spike('Rag',lip,p,(p[0]+18*sin(t),p[1]+17*cos(t),p[2]+wear*.82),w*.094,(13,-5,0),8)

def claws(s,x,y,v,mat,nail,scale=1):
    a=len(m.parts)
    bead('Palm',mat,x,y,v+19,27,18,36,16)
    for j in range(4):
        p=x+s*(j-1.5)*11
        delta=(j-1.5)*7*s
        b=v+94-(j-1.1)**2*4
        rope('Finger',mat,[(p,y,v+39,8),(p+delta,y+4,v+58,8),
           (p+delta*1.37,y+18,b-11,6.8),(p+delta,y+26,b,5.1)],n=8)
        spike('Nail',nail,(p+delta,y+26,b),(p+delta-3*s,y+43,b+13),6,(-2,3,4),8)
    rope('Thumb',mat,[(x-s*17,y,v+7,12),(x-s*37,y+12,v+24,11),
        (x-41*s,y+29,v+45,8),(x-s*38,y+36,v+52,5)])
    spike('Nail',nail,(x-38*s,y+36,v+50),(x-s*25,y+41,v+66),6)
    rescale(a,(x,y,v),scale)

def shift_parts(start,x=0,y=0,v=0):
    for obj in m.parts[start:]:
        for q in obj.data.vertices:q.co+=Vector((x,y,-v))
        obj.data.update()

def gaunt(tone=deep,shade=ash,glow=pale,flames=False,marble=False):
    m.active='Head'
    row_ring('Skull',tone,[(0,-9,18,13,13),(0,-11,27,47,59),(0,-16,44,63,76),
         (0,-15,67,72,84),(0,-8,96,71,79),(0,-3,116,67,73),(0,-2,124,59,72),
         (0,6,139,53,62),(0,10,152,48,61),(0,27,169,42,49),
         (0,41,185,28,37),(0,53,190,19,23)],29)
    bead('Chin',tone,0,64,178,24,26,16,19)
    for s in [-1,1]:
        a=len(m.parts)
        x=29*s
        bead('Socket',coalblack,x,65,108,26,11,17)
        bead('Lumen',glow,x,74,107,14,8,8.7)
        rope('Cheekbone',tone,reflect(s,[(22,63,122,7),(41,58,119,11),
            (53,50,122,13),(42,54,145,5),(36,41,158,3)]))
        rope('Furrow',shade,reflect(s,[(14,72,125,1.1),(29,70,127,3.1),(52,63,118,.7)]))
        tuft('Brow',tone,reflect(s,[(3,74,99,8),(15,77,96,12),
           (39,73,88,14),(53,59,95,7),(59,48,105,2)]),shade)
        rotate(a,(x,69,106),'Z',-s*22)
        rotate(a,(x,69,106),'Y',-s*13)
        bead('Ear',tone,68*s,-2,122,15,18,23)
        bead('Ear',shade,72*s,9,122,9,8,11)
        if flames:spike('Tip',tone,(62*s,2,133),(101*s,-49,85),17)
        rope('Frown',shade,reflect(s,[(14,77,131,1),(29,74,143,2.4),(34,62,164,1)]))
        rope('Jaw',tone,reflect(s,[(53,27,137,5),(51,21,149,9),(28,53,179,11),(11,61,186,4)]))
        bead('Wing',tone,12*s,76,131,9,7,7)
        bead('Nostril',charcoal,s*12,82,134,4,2,3)
    rope('Bridge',tone,[(0,64,88,5),(0,76,99,8),(0,85,119,9),(0,93,130,11),
          (0,89,137,5)],n=12)
    rope('Mouth',coal,[(-28,72,164,2),(-14,78,154,5),(0,79,152,6),(14,78,154,5),(28,72,164,2)])
    rope('Lip',tone,[(-27,73,170,2),(-14,78,162,5),(0,80,161,6),(17,76,164,4),(26,68,171,2)])
    for j in range(2):
        rope('Crease',shade,[(-31,58,71-j*11,1),(0,70,75-j*12,2.1),(32,58,71-j*11,1)])
    bead('Coiffure',cloud if marble else shroud if flames else ash,0,-29,57,76,91,62,25)
    if marble:return
    if flames:
        for i in range(13):
            t=i*tau/13;u=sin(t);b=cos(t);h=41+27*cos(t*4)+17*cos(t*7)
            tuft('Flame',aqua if i%3 else deep,[(u*54,b*68-13,87,15),(u*74,b*84-23,41,23),
                (u*88+7,b*78-39,-9,21),(u*79-12,b*74-61,-h,13),
                (u*95+3,b*61-97,-h-53,1)],haze,(u,b,0),depth=.78)
        for i in range(-2,3):
            tuft('Inner flame',aqua,[(i*21,19,39,29),(i*29,-17,-42,24),
                (i*18+13,-42,-95+21*abs(i),13),(i*23,-83,-158+26*abs(i),1)],ice)
    else:
        for j in range(2):
            for i in range(13):
                t=(i-6)*.224+pi+.063*j;s=sin(t);b=cos(t)
                h=74+43*j+19*cos(t*5.6)
                tuft('Waves',ash,[(s*39,b*51-17,h-62,18),(s*69,b*72-25,h-39,24),
                    (s*78+11,b*91-29,h-12,14),(s*71+16,b*92-41,h+4,11),
                    (s*64+29,b*94-63,h-6,1)],mist,(s,b,0),.7)
        for i in range(6):
            tuft('Wave',mist if i==1 else ash,[(-54+5*i,23,38+4*i,16),(-29,59,19+9*i,22),
                (18,84,18+10*i,19),(53,61,24+11*i,12),(79,18,49+i*8,7),
                (74,-9,68+i*6,1)],haze,depth=.6)
        for i in [0,1]:
            tuft('Lock',ash,[(-12,73,31+12*i,16),(-48,68,54+6*i,21),
                (-75,31,76+12*i,12),(-71,9,108+6*i,3)],mist)
            tuft('Lock',edge,[(31,59,14+9*i,16),(39,77,35+8*i,19),
                (-16,77,56+13*i,13),(-37,71,82+7*i,1)],haze)

def bare_foot(s,x,y,tone,nail,k=1):
    a=len(m.parts)
    bead('Heel',tone,x,y-11,801,28,34,33)
    rope('Arch',tone,[(x,y-13,791,27),(x,y+34,799,28),(x+s*8,y+67,812,21)],
         n=15,depth=1.43,axis=(1,0,0))
    for i in range(5):
        t=x+(i-2)*s*14
        b=y+106-i*6
        pill('Toe',tone,(t,y+48,813),(t+6*s,b,818),11-i*.7)
        bead('Nail',nail,t+6*s,b-3,814,8-i*.5,14,7)
        rope('Tendon',tone,[(x+s*(i-2)*5,y,751,2),(x+s*(i-2)*8,y+22,784,4),(t,b-12,807,2)])
    rescale(a,(x,y,836),k)
    rotate(a,(x,y,836),'Z',-17*s)

def wraith_vest(waist,neck,tone,slant=0):
    m.active='Ribcage'
    rope('Neck',tone,[(0,1,neck-38,36),(0,17,neck+11,35),
          (0,27,neck+43,39),(0,22,neck+72,52)],n=20)
    for s in [-1,1]:
        rope('Tendon',tone,reflect(s,[(34,1,neck-29,9),(26,51,neck+24,9),(8,51,neck+66,4)]))
    turn('Wrap',shroud,[(neck+36,39,42),(neck+55,82,52),(neck+84,92,59),
         (neck+134,79,48),(waist-16,65,44),(waist+31,74,63)],0,0,32)
    for s in (-1,1):
        tuft('Tatter',edge,reflect(s,[(73,-42,neck+61,26),(68,-3,neck+40,24),
            (58,49,neck+61,25),(33,61,neck+110,21),(8,55,neck+143,12),
            (4,64,neck+173,1)]),haze,depth=.37)
        for j in range(3):
            v=neck+135+j*23
            rope('Wrinkle',edge,reflect(s,[(65,25,v-25,2),(49,45,v-9,8),(13,54,v,2)]))

def vengeful():
    a=(78,0,267);b=(117,13,384);c=(157,98,485)
    skeleton(hips=474,chest=381,neck=198,shoulder=a,elbow=b,wrist=c,hip=47,
         knee=(59,21,610),ankle=(79,0,784),style='claws')
    wraith_vest(437,198,fog)
    start=len(m.parts)
    gaunt(fog,deep)
    shift_parts(start,y=42,v=41)
    m.active='Ribcage'
    for s in (-1,1):
        fold(reflect(s,[(22,-29,237),(66,-27,248),(96,-32,295),(57,-61,340),
               (38,-63,382),(1,-53,302)]),(s*51,-74,301),edge,deep,None,3)
        spike('Rag',edge,(s*47,-58,325),(s*67,-69,408),16,(9,0,5))
        rope('Throat',deep,reflect(s,[(6,61,287,6),(27,47,264,7),(42,13,169,4)]))
        tag='.R' if s>0 else '.L'
        m.keys['Elbow'+tag]=[(f,(x+16 if f<=73 or f in (89,113,145,157,201,265) else x,y,z),d)
                                 for f,(x,y,z),d in m.keys['Elbow'+tag]]
    m.keys['Ribcage']=[(f,(x-16,y,z),d) for f,(x,y,z),d in m.keys['Ribcage']]
    m.keys['Head']=[(f,(x+12,y,z),d) for f,(x,y,z),d in m.keys['Head']]
    m.active='Pelvis'
    bead('Hip',deep,0,0,472,81,64,61)
    shreds(shroud,edge,396,482,73,107,92,10,64)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        m.active='Thigh'+tag
        x=58*s
        shreds(deep,edge,457,602,44,56,58,7,39,25,x)
        m.active='Shin'+tag
        bead('Knee',fog,x,25,611,33,39,38)
        rope('Shin',fog,[(x,24,614,29),(s*67,-8,680,37),(s*74,-4,753,22),
             (s*79,0,793,26)],n=16)
        m.active='Foot'+tag
        bare_foot(s,s*79,0,fog,ash,1.05)
        bicep(s,tag,fog,a,b,.77)
        forearm(s,tag,fog,b,c,.8)
        claws(s,c[0]*s,c[1],c[2],fog,ash,1.13)
        wisp=blown_glass(.11)
        tuft('Wisp',wisp,reflect(s,[(135,69,511,8),(194,62,459,17),
             (182,58,415,14),(213,46,385,9),(196,31,347,1)]),None,depth=.9)
    present('Vengeful Ghost')

if name=='vengefulGhost':vengeful()

def chain(x,y,v,k=1):
    rope('Shackle',weld,[(x+9*k*sin(t),y,v+17*k*cos(t))
           for t in [j*tau/18 for j in range(19)]],5*k,7,1)

def swing(arm):
    # Sample the cuff's travel in world space. Follow the wrist with a
    # damped pendulum so the loose links stay below it during attacks.
    for tag in ['.R','.L']:
        bone=arm.pose.bones['Chain'+tag]
        parent=bone.parent
        bone.rotation_mode='QUATERNION'
        previous=None
        velocity=Vector((0,0,0))
        pendulum=Vector((0,0,0))
        sign=1 if tag=='.R' else -1
        for f in range(1,266):
            scene.frame_set(f)
            p=bone.head.copy()
            if previous is not None and f not in (49,73,89,113,145,157,177,201,233):
                delta=p-previous
                velocity=.78*velocity-.25*pendulum-.26*delta
                pendulum+=velocity
                if pendulum.length>61:pendulum=pendulum.normalized()*61
            else:
                pendulum*=0
                velocity*=0
            previous=p
            direction=Vector((-11*sign+pendulum.x,-31+pendulum.y,-100))
            if f>210 and f<233:direction.z=-max(11,p.z+403)*.18
            rotation=Vector((0,0,-1)).rotation_difference(direction)
            basis=parent.matrix.to_quaternion().inverted() @ rotation
            bone.rotation_quaternion=basis
            bone.keyframe_insert('rotation_quaternion',frame=f)

def prisoner():
    a=(88,0,315);b=(154,11,389);c=(201,99,486)
    skeleton(hips=487,chest=411,neck=257,shoulder=a,elbow=b,wrist=c,style='claws')
    m.keys['Pelvis']=[(f,(x*.73,y,z),(0,dy,dz))
       for f,x,y,z,dy,dz in [(1,0,0,0,0,0),(13,4,3,6,2,29),(25,0,0,0,0,0),
       (38,-3,0,-6,-8,-14),(49,0,0,0,0,0),(55,-16,7,-9,32,21),(61,-6,0,0,12,28),
       (67,-17,-9,8,31,14),(73,0,0,0,0,0),(76,17,-13,-18,-37,34),
       (79,-14,5,16,47,-16),(83,-6,5,2,31,-9),(89,0,0,0,0,0),(98,21,-11,-23,-47,35),
       (103,-19,0,14,61,7),(107,-13,0,12,41,-7),(113,0,0,0,0,0),(145,0,0,0,0,0),
       (149,24,0,-17,-69,29),(157,0,0,0,0,0),(201,0,0,0,0,0),
       (207,41,23,0,-61,46),(215,82,51,2,-72,-23),(223,112,64,1,-88,-137),
       (231,117,72,7,-83,-144),(233,0,0,0,0,0),(265,0,0,0,0,0)]]
    wraith_vest(469,257,deep)
    start=len(m.parts)
    gaunt(deep,shroud,pale,True)
    rescale(start,(0,0,152),.79)
    shift_parts(start,y=21,v=82)
    m.active='Ribcage'
    # Two oblique rows of alternating flat and edge-on links.
    for s in (-1,1):
        for d in (-1,1):
            for j in range(10):
                i=len(m.parts);z=289+j*22
                x=s*(75-16*j)
                y=d*(47+24*sin(j*pi/9)+5*s)+7
                chain(x,y,z,1.09)
                rotate(i,(x,y,z),'Z',83*(j%2))
                rotate(i,(x,y,z),'Y',34*s)
            for j in range(2):
                i=len(m.parts);x=77*s;y=9+17*j
                chain(x,d*y,285,1.04)
                rotate(i,(x,d*y,285),'Z',83*(j%2))
                rotate(i,(x,d*y,285),'X',77*d)
    m.active='Pelvis'
    shreds(edge,haze,447,561,71,119,109,10,65,-31)
    for s in [-1,1]:
        fold(reflect(s,[(5,61,433),(64,27,421),(93,45,469),
          (123,27,557),(74,51,523),(54,72,551),(26,76,502)]),
             (s*51,94,476),deep,edge,None,2)
        for j in range(5):
            i=len(m.parts)
            x=s*(3+j*21);y=95-j*6;v=443+j*15
            chain(x,y,v)
            rotate(i,(x,y,v),'Z',73*(j%2))
            rotate(i,(x,y,v),'Y',-48*s)
    rope('Waist',deep,[(-73,41,441),(-19,61,453),(21,62,464),(71,49,467)],14)
    skirt_rig(485,'Vapor')
    path=[(0,0,482,65),(-13,-37,538,91),(0,-57,588,94),(23,-97,659,79),
          (-24,-137,715,59),(12,-171,767,35),(-13,-153,814,6)]
    rope('Mist',deep,path,n=26)
    for j in range(13):
        t=j*tau/13
        u=sin(t);p=cos(t)
        path2=[]
        for i,(x,y,v,r) in enumerate(path):
            f=t+.72*i
            path2.append((x+r*sin(f),y+r*cos(f),v+19+17*u,r*.26+3 if i<6 else 1))
        if j%2:
            path2=path2[:-2]+[(u*136,-161,661+u*31,29),(u*174,-173,612+u*31,14),
                              (u*142,-171,572+u*37,1)]
        tuft('Swirl',fog if j%3 else haze,path2,haze,(u,p,.23),.67)

    for s,tag in [(1,'.R'),(-1,'.L')]:
        bicep(s,tag,edge,a,b,1.02)
        forearm(s,tag,deep,b,c,1.05)
        claws(s,s*c[0],c[1],c[2],deep,shroud,1.12)
        m.active='Elbow'+tag
        x=s*187
        p=len(m.parts)
        cylinder('Shackle',iron,x,71,428,489,44)
        for j in range(9):
            t=j*tau/9
            stud('Rivet',weld,x+44*sin(t),71+44*cos(t),459,7)
        for v in (428,489):rim('Lip',cast,x,71,v,44,44,5)
        rotate(p,(x,71,459),'Y',-16*s)
        rotate(p,(x,71,459),'X',45)
        flex('Chain'+tag,'Elbow'+tag,(x,46,490),[])
        for j in range(10):
            i=len(m.parts)
            v=493+j*23
            chain(x,46,v,1.18)
            rotate(i,(x,46,v),'Z',12+73*(j%2))
    present('Chained Spirit',span=1160,root=None,adjust=swing)

if name=='chainedSpirit':prisoner()

sack=skin('Hessian','d9ad7c',.015,.76,'f7e1bc',64,.94)
flax=skin('Linen','efd7ab',.018,.81,'fff6ec',47,.52)
patch=skin('Thread','b58652',.08,.53,'632e15',53,.62)

def needlework(points,thread=patch,k=1,axis=(1,0,0),gap=3):
    cord=smooth(points,5)
    rope('Seam',thread,points,1.74*k,7)
    for i in range(1,len(cord)-1,gap):
        p=cord[i]
        a=Vector(axis)*8*k
        pill('Stitch',thread,p-a,p+a,2.19*k,7)

def doll():
    a=(88,0,362);b=(129,4,452);c=(155,22,524)
    skeleton(hips=489,chest=416,neck=296,shoulder=a,elbow=b,wrist=c,
          hip=43,knee=(45,12,659),ankle=(45,1,775),style='spell')
    china=skin('Bisque','f3dbba',.07,.48,'fff1dc',26,.32)
    lacquer=skin('Jet','140e13',.13,.33,'291d2e',31,.33)
    m.active='Head'
    bead('Hood',flax,0,-21,168,126,141,145,32)
    mask=len(m.parts)
    row_ring('Mask',china,[(0,73,54,36,22),(0,79,71,72,40),(0,82,122,98,53),
        (0,84,163,97,59),(0,88,193,91,55),(0,91,229,76,47),(0,93,254,62,42),
        (0,98,282,41,30),(0,99,296,21,18)],32)
    for s in [-1,1]:
        start=len(m.parts)
        bead('Socket',patch,s*49,128,173,31,13,25,23)
        bead('Shadow',lacquer,s*49,133,174,29,13,22,24)
        for i in range(3):
            spike('Lash',coal,(s*(71+i*2),139,164+i*8),
                  (s*(83+i*4),143,156+i*11),2)
        rope('Tear',coalblack,reflect(s,[(48,144,194,3),(51,140,213,1),
              (46,145,233,1.4),(39,126,268,.51)]),n=6)
        rotate(start,(49*s,129,174),'Z',-s*14)
        rope('Brow',patch,reflect(s,[(15,145,153,1),(43,132,124,3),(73,119,129,.6)]))
        rope('Crack',bronze,reflect(s,[(31,140,142,1.25),(41,134,115,1.1),(38,128,108,1.5),
            (61,106,83,.61)]))
        path=reflect(s,[(0,85,39),(61,74,56),(97,68,92),(112,57,153),
            (106,60,206),(83,63,248),(56,69,280),(0,62,301)])
        rope('Face binding',flax,path,13,11)
        needlework([(x,y+13,v) for x,y,v in path],thread=patch,k=.73,axis=(.91,.16,.27*s),gap=2)
    rope('Bridge',china,[(0,135,179,7),(0,142,198,8),(0,149,208,9),(0,142,214,4)])
    for s in [-1,1]:
        stud('Nostril',patch,7*s,152,212,2.7)
        rope('Lip',blush,reflect(s,[(0,140,236,3),(9,138,233,4),(22,136,237,.6)]))
    rope('Lip',blush,[(-16,136,240,1),(0,138,244,4),(16,136,240,1)])
    rope('Line',coffee,[(-18,137,236),(-6,139,238),(3,141,238),(18,136,237)],1.5)
    rescale(mask,(0,57,162),(1,.85,.97))
    needlework([(0,88,47),(0,31,29),(0,-18,23),(0,-96,47),
       (0,-144,91),(0,-161,168),(0,-149,226),(0,-99,284),(0,-45,308)],gap=2)
    m.active='Ribcage'
    cylinder('Neck',china,0,0,263,342,48)
    bead('Yoke',flax,0,0,342,90,75,61)
    rim('Facing',patch,0,0,368,79,69,5)
    rim('Collar',patch,0,0,311,84,83,4)
    for s in [-1,1]:
        tuft('Bow',flax,reflect(s,[(0,93,335,7),(28,88,321,17),(47,76,336,21),(4,92,334,7)]),canvas)
    ring('Swing',brass,0,98,341,9,3)
    turn('Bell',brass,[(345,8,8),(351,13,13),(361,15,15),(372,23,23),(379,22,22)],0,97)
    stud('Clapper',gold,0,96,384,8)

    skirt_rig(381)
    tier(flax,canvas,343,647,71,149,146,12,.076,17)
    for i in range(52):
        def hem(t):
            k=1+.915*(.076*cos(12*t+.3*sin(t*3))+.033*sin(4*t))
            return (136.5*k*sin(t),133*k*cos(t),618+8*(sin(t*12)+cos(t*6)))
        rope('Running stitch',patch,[hem((i+q)*tau/52) for q in (0,.35,.71)],1.42,6,1)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        m.active='Thigh'+tag
        x=s*44
        cylinder('Drawer',flax,x,6,512,658,36)
        m.active='Shin'+tag
        turn('Leg',flax,[(636,41,47),(682,38,43),(713,34,40),(727,36,42),
             (737,28,36),(754,31,33),(777,25,31)],x,3)
        m.active='Foot'+tag
        bead('Slipper',flax,x,23,801,36,67,32)
        bead('Sole',canvas,x,33,822,36,69,13)
        loop_belt('Cuff',canvas,x,2,765,793,34,39)
        for k in [-1,1]:
            rope('Bow',canvas,[(x,42,784),(x+k*23,49,776),(x+k*12,57,795),(x,47,784)],4)
        m.active='Shoulder'+tag
        bead('Puff',flax,s*96,0,372,49,61,52,24)
        pill('Sleeve',flax,(s*98,0,371),(s*129,6,454),23)
        for i in range(8):
            t=tau*i/8
            bead('Pleat',flax,s*96+41*sin(t),47*cos(t),374,12,17,39)
        m.active='Elbow'+tag
        pill('Sleeve',flax,(s*127,4,446),(s*142,14,488),25)
        pill('Arm',china,(s*141,14,477),(s*157,24,531),17)
        x=144*s
        start=len(m.parts)
        cylinder('Cuff',canvas,x,14,474,498,31)
        rim('Thread',patch,x,14,490,32,32,2.6)
        rotate(start,(x,14,481),'Y',-22*s)
        m.active='Wrist'+tag
        hand(s,157*s,24,524,.77,china)
        m.keys['Thigh'+tag]=[(f,(x*.66,y,z),d) for f,(x,y,z),d in m.keys['Thigh'+tag]]
    present('Curious Spirit')

if name=='curiousSpirit':doll()

ink=skin('Obsidian','16141e',.07,.55,'907378',38,.54)
straw=skin('Straw','e2b478',.04,.74,'f8d498',39,.72)

def mantle():
    a=(108,0,292);b=(147,1,389);c=(161,48,494)
    skeleton(hips=486,chest=361,neck=244,shoulder=a,elbow=b,wrist=c,hip=71,
         knee=(81,17,615),ankle=(83,0,768),style='claws')
    m.active='Head'
    bead('Cowl',sack,0,-3,144,132,152,133,31)
    bead('Shadow',ink,0,99,151,105,78,102,30)
    for j in range(2):
        path=[]
        for i in range(81):
            t=i*tau/80
            k=1+.046*sin(t*20)
            path.append((k*(101+j*16)*sin(t),119-j*33+23*cos(t),155-(103+j*12)*k*cos(t),
                          12+6*j+3*cos(t*20)))
        rope('Ruching',straw if j==0 else sack,path,n=11,steps=1)
    for i in range(21):
        t=i*tau/21
        tuft('Gather',sack,[(107*sin(t),125+20*cos(t),154-106*cos(t),8),
            (126*sin(t),97+21*cos(t),151-118*cos(t),18),
            (131*sin(t),57,147-129*cos(t),22),(129*sin(t),-12,141-124*cos(t),10)],
            straw,(sin(t),0,cos(t)))
    needlework([(0,91,33),(0,21,12),(0,-61,20),(0,-122,63),
            (0,-154,133),(0,-134,214),(0,-82,255)],boots,1.22,gap=2)
    beak=skin('Beak','39303a',.27,.52,'e7bc99',22,.43)
    rope('Mandible',ink,[(0,147,164,59),(0,214,183,45),(0,278,216,29),
        (0,336,252,9),(0,353,286,1)],n=18)
    rope('Bill',beak,[(0,118,138,86),(0,176,141,76),(0,229,155,61),
        (0,288,190,42),(0,329,229,25),(0,351,277,12),(0,352,301,1)],n=18)
    for s in [-1,1]:
        rope('Edge',ink,reflect(s,[(67,159,180,4.6),(54,220,186,6),
              (34,268,202,4),(19,320,236,3),(9,343,264,1)]))
        bead('Socket',ink,s*65,151,105,21,18,23)
        stud('Eye',shamrock,s*69,167,104,7)
        bead('Naris',coal,s*41,221,127,9,17,7)
    m.active='Ribcage'
    turn('Habit',sack,[(225,91,81),(262,127,96),(309,119,92),
          (354,98,86),(391,92,81),(414,97,84)],n=33)
    for s in [-1,1]:
        tuft('Fold',sack,reflect(s,[(81,-35,246,41),(99,31,246,53),
              (65,86,273,57),(33,89,342,32),(8,89,399,8)]),straw,depth=.53)
    needlework([(0,-94,242),(0,-97,282),(0,-92,322),(0,-87,354),(0,-82,393)],boots,1.21,gap=2)
    skirt_rig(398)
    shreds(patch,straw,396,696,87,159,144,11,77,-9)
    shreds(sack,straw,387,634,94,178,163,10,87,-14)
    for i in range(17):
        t=i*tau/17
        x=sin(t);y=cos(t)
        tuft('Fold',sack,[(x*86,y*79,384,12),(x*119,y*102-6,459,26),
             (x*152,y*128-13,594,39),(x*181,y*147-17,663+41*y,22),
             (x*188,y*179-11,724+42*y+19*x,2)],straw,(x,y,0),depth=.61)
    m.active='Ribcage'
    for i in [-1,0,1]:
        rim('Cord',coffee,0,0,397+10*i,105,101,8,lambda x,y,v,t:(x,y,v+sin(t*4+i)*6))
    stud('Knot',coffee,27,113,394,22)
    for s in [-1,1]:
        rope('End',coffee,[(27,113,396),(27+s*23,123,437),
            (22+s*38,148,492),(31+s*35,164,546+s*22)],7)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        m.active='Thigh'+tag
        cylinder('Leg',ink,81*s,0,486,630,29)
        m.active='Shin'+tag
        pill('Shin',ink,(81*s,17,594),(83*s,0,799),32)
        m.active='Foot'+tag
        bare_foot(s,s*83,0,ink,coal)
        for i in [-1,0,1]:
            x=s*83+i*29
            rope('Talons',ink,[(x,31,799,18),(x,76,789,16),(x,121,801,13),(x,149,834,1)])
        m.active='Shoulder'+tag
        rope('Sleeve',sack,[(96*s,0,274,56),(128*s,0,317,54),
               (144*s,1,365,48),(147*s,11,404,49)],n=19)
        needlework([(147*s,-3,248),(174*s,0,290),(188*s,0,338),(193*s,0,384)],
              boots,1.1,axis=(.27,1,0),gap=2)
        m.active='Elbow'+tag
        p=len(m.parts)
        shreds(sack,patch,359,491,43,64,71,8,31,0,s*147,7)
        rotate(p,(s*147,1,389),'X',21)
        rotate(p,(s*147,1,389),'Y',-9*s)
        m.active='Wrist'+tag
        claws(s,c[0]*s,c[1],c[2]-16,ink,coal,1.13)
        for bone in ('Thigh','Shin'):
            m.keys[bone+tag]=[(f,(x*.54,y,z),d) for f,(x,y,z),d in m.keys[bone+tag]]
    for tag,s in [('.R',1),('.L',-1)]:
        m.keys['Shoulder'+tag]=[(f,(x-14,-17*s,z) if f in (79,82,103,107) else (x,y,z),d)
             for f,(x,y,z),d in m.keys['Shoulder'+tag]]
    present('Lurker in the Halls')

if name=='lurkerInTheHalls':mantle()

def stripe_layers(n,blend,outline=True,slope=.6):
    # Tailored black and cream bias-cut wool, separate woven panels along the bias.
    for j in range(n):
        cloth=ink if j%2==0 else flax
        rows=[]
        for k in range(25):
            u=k/24
            t=tau*(j/n+u*slope)
            row=[blend(u,t+tau*i/(4*n)) for i in range(5)]
            rows.append(row)
        panel('Bias cut',cloth,rows)
        if outline:
            rope('Edge',sack if j%2 else coalblack,rows[-1],4.6,n=7,steps=2)
            rope('Seam',canvas if j%2 else wool,[row[0] for row in rows],2.3,n=6,steps=1)

def silent_one():
    a=(119,0,303);b=(164,5,412);c=(203,43,512)
    skeleton(hips=522,chest=380,neck=251,shoulder=a,elbow=b,wrist=c,
            hip=39,knee=(51,12,668),ankle=(55,0,772),style='spell')
    mulberry=m.material('Embers','ff1748',.04,.34,1.18)
    m.active='Head'
    bead('Mask',ink,0,34,193,107,133,137,26)
    for s in [-1,1]:
        bead('Lamp',mulberry,s*49,157,207,10,8,8)
    def cowl(u,t):
        r=sin(min(pi*.5,3.1*u**.78))*(1+.049*sin(t*6))*(.77+.54*u)
        k=5+143*r
        x=sin(t)*k
        y=cos(t)*(k+23*r)+8
        z=12+u*(344-195*max(cos(t-.57),0)**8+26*sin(t*5))+127*u*u*max(-cos(t),0)
        return x,y,z
    stripe_layers(16,cowl,True,-.286)
    m.active='Ribcage'
    bead('Body',ink,0,0,389,119,86,173)
    skirt_rig(409)
    def under(u,t):
        r=(90+65*u)*(1+.066*sin(9*t))
        return sin(t)*r,cos(t)*r-11,298+u*(369+33*sin(t*4)+27*sin(t*9))
    stripe_layers(18,under,True,.023)
    m.active='Ribcage'
    def lap(u,t):
        k=max(0,cos(t-.37))
        r=(121+6*sin(pi*u)+72*u)*(1+.033*sin(9*t))
        return sin(t)*r,cos(t)*r+15,238+u*(241+137*k-84*cos(t*2+1)+17*sin(t*6))
    stripe_layers(16,lap,True,.201)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        m.active='Shoulder'+tag
        pill('Arm',ink,(s*112,0,301),(s*164,6,410),32)
        m.active='Elbow'+tag
        p=len(m.parts)
        def sleeve(u,t):
            r=39+13*u
            return r*sin(t)+s*157,r*cos(t)+11,327+u*(165+21*cos(t*3))
        stripe_layers(8,sleeve,True,.18)
        rotate(p,(s*157,6,373),'Y',-s*16)
        m.active='Wrist'+tag
        claws(s,c[0]*s,40,498,ink,coalblack,1.02)
        m.active='Thigh'+tag
        pill('Leg',ink,(s*38,0,490),(s*51,11,681),39)
        m.active='Shin'+tag
        x=s*55
        cylinder('Shin',ink,x,6,644,782,27)
        stud('Glint',mulberry,x,34,685,5)
        m.active='Foot'+tag
        p=len(m.parts)
        rope('Shoes',ink,[(x,0,744,27),(x,4,774,31),(x,21,798,34),
           (x,49,812,23),(x,87,813,14),(x,117,789,11),(x,116,762,8),(x,103,758,1)],n=16)
        spike('Heel',ink,(x,-12,780),(x,-21,836),17)
        rim('Silver',ash,x,0,759,27,27,3)
        rotate(p,(x,0,779),'Z',-s*37)
        for bone in ['Thigh','Shin']:
            m.keys[bone+tag]=[(f,(x*.57,y,z),d) for f,(x,y,z),d in m.keys[bone+tag]]
        m.keys['Shoulder'+tag]=[(f,(46,-9*s,4*s) if 79<=f<=82 else
             (61,-9*s,7*s) if 103<=f<=107 else (x,y,z),d) for f,(x,y,z),d in m.keys['Shoulder'+tag]]
        m.keys['Elbow'+tag]=[(f,(11,0,0) if 79<=f<=82 or 103<=f<=107 else r,d)
             for f,r,d in m.keys['Elbow'+tag]]
    present('Silent One')

if name=='silentOne':silent_one()

stone=skin('Travertine','b6a588',.02,.66,'f9f6e3',24,.47)
cloud=skin('Limestone','e3dcd5',.04,.64,'ffecc4',20,.49)
carve=skin('Crevice','796656',.04,.64,'b5a892',22,.54)

def laurel():
    loop_belt('Circlet',brass,0,-6,52,78,88,116)
    for i in range(14):
        t=tau*i/14
        p=len(m.parts)
        x=-88*sin(t);y=-6+116*cos(t)
        medallion(x,y,66,10,gold)
        rotate(p,(x,y,66),'Z',math.degrees(math.atan2(116*sin(t),88*cos(t))))
    for s in (-1,1):
        rope('Crest',gold,reflect(s,[(0,93,-11,1),(13,91,21,8),(11,94,37,8),(29,91,54,8),(61,74,66,4)]))
    medallion(0,111,52,20,sunlight)
    gem(0,103,29,13,23,brass)
    for s in (-1,1):
        paths=[[(47,21,50,25),(89,20,16,24),(113,5,-35,18),
                (135,-9,-74,12),(137,-17,-129,8),(163,-26,-161,1)],
            [(72,19,38,23),(113,17,8,17),(166,6,-11,13),(218,21,-53,11),
                (264,12,-71,9),(309,24,-62,1)],
            [(111,-3,-28,13),(83,6,-61,11),(83,9,-98,10),(59,-1,-131,1)],
            [(168,11,-14,11),(186,6,-49,11),(211,-7,-93,9),(215,-14,-137,2)],
            [(156,13,-11,11),(189,16,15,9),(238,13,23,8),(253,17,5,1)],
            [(118,4,-58,12),(100,-15,-83,7),(63,-23,-77,1)],
            [(143,-17,-99,9),(171,-20,-107,8),(187,-26,-139,1)],
            [(241,14,-69,9),(251,-7,-95,8),(278,4,-105,2)]]
        for p in paths:tuft('Antler',cast,reflect(s,p),weld,depth=.87)
        for i in range(8):stud('Burr',weld,s*(58+i*6),35,41-i*7,5)

def arrogance():
    skeleton(hips=576,chest=477,neck=290,shoulder=(84,0,414),elbow=(104,-14,492),
       wrist=(24,-56,529),hip=56,knee=(62,4,691),ankle=(79,0,771),style='axe')
    p=len(m.parts)
    gaunt(stone,carve,cream,marble=True)
    bead('Muzzle',stone,0,73,155,31,14,10)
    rope('Scowl',carve,[(-29,79,159),(-15,87,152),(0,88,151),(15,87,152),(29,79,159)],2.7)
    bead('Chin',stone,0,74,183,23,25,15)
    for i in range(13):
        t=tau*(i-6)/20
        x=68*sin(t);y=-73*cos(t)
        for j in range(2):
            z=115+34*j+7*sin(i*3)
            tuft('Curl',cloud,[(x*.7,y*.86,z-37,29),(x,y-4,z-12,23),
                (x+11,y+6,z+11,16),(x-7,y-2,z+18,12),(x-11,y,z+4,1)],cream,
                (sin(t),-cos(t),0),.72)
    for s in [-1,1]:
        stud('Eye',charcoal,s*27,84,103,4)
        tuft('Brow',mist,reflect(s,[(7,81,88,4),(24,86,86,8),(47,68,84,5),(62,51,93,1)]),cloud)
        rope('Furrow',carve,reflect(s,[(23,73,134,2.1),(33,69,153,2),(27,71,171,1)]))
    for j in range(6):
        tuft('Tuft',cloud,[(16*j-39,-18,44,13),(18*j-47,8,16,17),
            (16*j-56,27,19,12),(18*j-52,36,42,9)],cream)
    laurel()
    rescale(p,(0,0,0),(.82,.856,.85))
    rotate(p,(0,0,124),'X',17)
    shift_parts(p,y=18,v=166)
    # The king keeps his hands clasped and attacks with a bow of the crown.
    for bone,quick,heavy in [('Head',-41,-55),('Ribcage',-21,-37)]:
        m.keys[bone]=[(f,(quick,0,z*.15) if 79<=f<=82 else (heavy,0,z*.15) if 103<=f<=107
               else (x,y,z),d) for f,(x,y,z),d in m.keys[bone]]
    m.active='Ribcage'
    rope('Neck',stone,[(0,-4,239,34),(0,1,280,29),(0,1,341,26),(0,0,386,39)],n=19)
    turn('Torso',stone,[(356,41,42),(371,69,51),(395,93,58),(425,89,54),
        (507,68,49),(569,69,58)],n=28)
    for s in (-1,1):
        rope('Tendon',stone,reflect(s,[(26,4,274,6),(13,19,343,8),(52,27,385,10)]))
        bead('Pectoral',stone,s*37,36,413,48,25,27)
        p=(s*84,2,404);q=(s*111,-27,497);r=(s*21,-83,542)
        bead('Deltoid',stone,*p,29,34,34)
        rope('Arm',stone,[(*p,25),(s*101,-9,449,24),(*q,21),
            (s*81,-64,524,25),(*r,14)],n=19)
        start=len(m.parts)
        loop_belt('Band',brass,s*98,-9,428,451,31,33)
        for i in range(9):stud('Stud',gold,98*s+29*sin(i*tau/9),-9+32*cos(i*tau/9),439,4)
        rotate(start,(s*97,-9,438),'Y',-13*s)
        bead('Hand',stone,14*s,-91,543+s*7,26,19,17)
        for i in range(4):
            pill('Finger',stone,(s*(21-8*i),-104,539+s*13),(-s*i*7,-105,549+s*11),6)
    for side in [1,-1]:
        for j in range(5):
            path=[(-63,-4,384,23),(-65+10*j,(58+2*j)*side,402+3*j,21),
               (-36+9*j,(63+3*j)*side,435+7*j,21),(6+11*j,(64+3*j)*side,472+11*j,19),
               (49+3*j,47*side,504+9*j,18),(65,3,541,17)]
            if side<0:path=[(x,y+(9 if i==3 else 0),v,r) for i,(x,y,v,r) in enumerate(path)]
            tuft('Toga',flax,path,canvas,(0,side,0),.46)
    for j in range(4):
        x=-47-10*j
        rope('Drape',flax,[(x,59,414,13),(x,47,381,12),
            (x,0,371,18),(x,-46,388,14),(x,-61,416,13)],n=14)
    bead('Pleat',flax,-57,54,402,32,23,26)
    medallion(-65,70,396,28,brass)
    screws(-65,79,396,24,15,4)

    m.active='Pelvis'
    bead('Hip',stone,0,0,569,82,61,67)
    loop_belt('Cincture',brass,0,0,524,557,91,79)
    medallion(0,89,542,31,brass)
    for i in range(12):
        angle=tau*i/12
        stud('Petal',gold,31*sin(angle),92,542+31*cos(angle),6)
        stud('Rivet',honey,89*sin(angle),79*cos(angle),541,4)
    skirt_rig(542)
    tier(flax,gold,546,689,84,116,114,10,.039,9)
    for j in range(3):
        tuft('Drape',flax,[(26-j*22,74,560,14),(12-j*19,91,592+j*11,23),
             (-54,88,633+j*13,26),(-99,61,658+j*15,19),(-112,26,683+j*8,4)],canvas)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        m.active='Thigh'+tag
        pill('Thigh',stone,(51*s,0,577),(62*s,4,696),28)
        m.active='Shin'+tag
        x=79*s
        bead('Knee',stone,62*s,4,692,26,22,26)
        pill('Leg',stone,(62*s,4,684),(x,0,792),23)
        for z in (715,743,772):
            loop_belt('Gaiter',brass,(62+(z-687)*.165)*s,0,z-7,z+8,28,29)
        m.active='Foot'+tag
        p=len(m.parts)
        bare_foot(s,x,0,stone,cloud,.78)
        rotate(p,(x,0,836),'Z',17*s)
        bead('Sandal',boots,x,27,828,34,86,12)
        for j in range(3):
            z=793+j*9
            rope('Sandal',brass,[(x+33*cos(t),j*24+14,z+18-27*sin(t))
                for t in [i*pi/12 for i in range(13)]],6)
        rotate(p,(x,0,836),'Z',-s*23)
        for bone in ['Thigh','Shin']:
            m.keys[bone+tag]=[(f,(x*.6,y,z),d) for f,(x,y,z),d in m.keys[bone+tag]]
    present('Arrogance',span=1130)

if name=='arrogance':arrogance()

rot=skin('Tarnished bone','c19967',.13,.58,'ffe4c9',32,.62)
dust=skin('Mottled bronze','93633b',.11,.69,'e5b175',28,.75)
peat=skin('Silt','42332a',.08,.71,'b2955d',41,.63)
mahogany=skin('Mane','65391e',.07,.54,'d98236',22,.47)

def bicolor(mesh,a,b,edge_fn):
    # Blend across the painted divide with a single skinned surface in both render paths.
    mat=m.material('Painted ceramic','ffffff',.09,.57)
    mesh.materials[0]=mat
    tree=mat.node_tree
    ink=tree.nodes.new('ShaderNodeVertexColor')
    ink.layer_name='Dye'
    tree.links.new(ink.outputs['Color'],tree.nodes.get('Principled BSDF').inputs['Base Color'])
    dye=mesh.color_attributes.new(name='Dye',type='BYTE_COLOR',domain='POINT')
    for q in mesh.vertices:
        x,y,z=q.co
        k=max(0,min(1,.5+edge_fn(x,y,420-z)))
        shade=Vector(a.diffuse_color).lerp(Vector(b.diffuse_color),k)
        dye.data[q.index].color=shade*(1+.053*sin(x*1.29+y)+.081*cos(z*.74-x*.81))
        dye.data[q.index].color[3]=1

def malice_head():
    m.active='Head'
    skull=row_ring('Skull',bone,[(0,-27,35,38,44),(0,-19,49,83,95),(0,-8,84,101,109),
         (0,0,117,104,116),(0,1,157,97,104),(0,4,172,91,98),
         (0,13,197,85,90),(0,19,219,71,80),(0,33,248,69,81),
         (0,36,268,54,67),(0,50,288,48,57),(0,68,294,33,40)],47)
    bicolor(skull.data,mahogany,canvas,lambda x,y,v:.23*(x+5*cos(y*.154)+6*sin(v*.146)))
    bead('Gums',coffee,0,101,235,65,43,49,26)
    for s,mat,tint in [(1,canvas,rot),(-1,mahogany,dust)]:
        p=len(m.parts)
        x=s*47
        bead('Socket',coffee,x,96,164,39,28,35)
        bead('Fossa',coalblack,x,112,166,28,18,22)
        bead('Ember',garnet if s<0 else gold,x,124,162,15,10,13)
        stud('Pin',pale,x,133,161,4)
        tuft('Brow',mat,reflect(s,[(3,126,159,12),(18,130,148,22),
             (56,119,128,21),(81,107,118,15),(99,79,94,3)]),tint)
        rope('Cheekbone',mat,reflect(s,[(14,123,185,13),(54,112,194,19),
             (80,88,188,21),(91,68,166,11)]))
        rotate(p,(x,94,166),'Z',-18*s)
        rope('Jaw',mat,reflect(s,[(71,59,208,19),(63,91,241,15),
             (48,117,259,21),(14,131,280,16),(0,126,281,9)]))
        tuft('Gum',mat,reflect(s,[(0,139,214,17),(27,136,217,16),
             (51,107,211,12),(68,98,205,5)]),tint)
        spike('Horn',bone,(s*77,6,101),(s*93,-27,-42),38,(s*32,9,-6),17)
        stud('Cuff',tint,s*82,11,89,39)
        for j in range(5):
            x=s*(5+10*j);y=143-1.08*j*j;v=233-.77*j*j
            spike('Fang',bone,(x,y,v-10),(x,y+8,v+9+4*(j%2)),6,(1,1,2),8)
            spike('Tooth',rot,(x,y,v+38-j*2.9),(x,y+9,v+18-j),6)
    shape=[(0,137,163),(23,131,184),(19,137,211),(0,161,222),
         (-19,144,211),(-17,131,188)]
    fold(shape,(0,166,202),rot,canvas,canvas,2)
    for s in [-1,1]:
        bead('Socket',coffee,s*11,154,204,7,9,12)
    for i in range(11):
        t=-i*pi/10
        x=sin(t);b=cos(t)
        for j in range(2):
            v=87+j*69+15*cos(t*4)
            tuft('Mane',mahogany,[(66*x,76*b-22,v-41,31),(104*x,103*b-24,v,27),
                (108*x,108*b-41,v+24,21),(117*x,104*b-48,v+65,15),
                (124*x,87*b-82,v+77,1)],dust,(x,b,0))
    for i in range(5):
        t=i/4
        tuft('Comb',mahogany,[(-1-37*t,18,56,18),(-14-37*t,6,31+t*7,17),
           (-34-39*t,-33,32+12*t,20),(-61-23*t,-61,41+11*t,18),
           (-103,-97,85+23*t,6),(-114,-129,87+29*t,1)],dust)
        tuft('Curl',mahogany,[(-83,31,138+14*i,22),(-114,11,149+i*13,16),
               (-129,-25,175+i*12,8),(-119,-69,149+i*19,1)],dust)
    for j in range(11):
        x=12*(j-5)
        tuft('Beard',mahogany,[(x,114-abs(x)*.59,242+21*cos(x*.03),13),
             (x+6,126-abs(x)*.44,284,17),(x-6,139-abs(x)*.81,306+9*cos(j),13),
             (x+10,127,342-abs(x)*.7+17*sin(j),1)],dust)
    for pts in [[(12,85,78),(26,99,102),(22,109,117),(37,118,129)],
        [(94,36,108),(81,62,132),(92,57,151),(81,51,167)]]:
        rope('Crack',coffee,pts,1.8,6,1)

def malice():
    a=(92,12,309);b=(164,23,435);c=(212,146,543)
    skeleton(hips=483,chest=379,neck=259,shoulder=a,elbow=b,wrist=c,
             hip=67,knee=(94,35,608),ankle=(106,2,742),style='claws')
    p=len(m.parts)
    malice_head()
    rescale(p,(0,0,128),.871)
    shift_parts(p,y=127,v=47)
    m.active='Ribcage'
    rope('Neck',dust,[(0,-8,358,72),(0,1,285,79),(0,69,237,67),(0,118,221,55)],n=23)
    turn('Rags',dust,[(253,63,72),(293,103,81),(365,97,67),(401,84,70),
        (446,91,74),(473,83,77)],n=24)
    for s in [1,-1]:
        tuft('Shoulder',dust,reflect(s,[(31,-29,267,42),(79,-4,270,52),
             (91,42,296,38),(62,59,352,24),(73,63,398,1)]),peat)
        fold(reflect(s,[(101,-18,267),(126,14,303),(97,14,293),(83,15,329),
              (46,46,271),(12,15,266)]),(s*69,47,263),dust,peat)
        for i in range(3):
            rope('Ribs',rot,reflect(s,[(3,78,356+i*25,4),(39,74,351+i*24,8),
               (71,52,338+i*25,7),(91,8,311+i*26,2)]))
    needlework([(0,-72,253),(0,-81,292),(0,-72,343),(0,-70,399),(0,-76,461)],peat,gap=2)
    m.active='Pelvis'
    bead('Seat',peat,0,0,494,109,89,66,22)
    shreds(mahogany,boots,439,547,85,142,109,10,64)
    loop_belt('Waist',coffee,0,0,437,481,107,91)
    buckle(0,91,462,32,20,weld)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        m.active='Thigh'+tag
        x=s*94
        row_ring('Breeches',peat,reflect(s,[(62,7,481,56,69),(76,18,539,63,63),
             (82,22,563,49,51),(94,32,597,50,51),(94,38,634,41,49)]))
        m.active='Shin'+tag
        bead('Knee',peat,x,33,608,49,54,53)
        row_ring('Trousers',peat,reflect(s,[(94,34,612,42,46),(98,28,642,44,55),
            (100,9,673,57,58),(106,0,701,48,44),(106,0,728,41,44)]))
        m.active='Foot'+tag
        m.keys['Foot'+tag]=[(f,(x+12,y,z),d) for f,(x,y,z),d in m.keys['Foot'+tag]]
        workboot(s,s*106,0,1.13,peat,'metal',cast,-23)
        loop_belt('Strap',boots,s*106,0,670,721,59,62)
        buckle(s*106,61,697,28,17,weld)
        bicep(s,tag,rot,a,b,1.06)
        forearm(s,tag,rot,b,c,.96)
        claws(s,c[0]*s,c[1],c[2],rot,coffee,1.33)
        m.keys['Elbow'+tag]=[(f,(x+18 if f<=73 or f in (89,113,145,157,201,265) else x,y,z),d)
           for f,(x,y,z),d in m.keys['Elbow'+tag]]
        m.keys['Wrist'+tag]=[(f,(x-14,y-21*s,55*s) if 75<=f<=108
            else (x,y+21*s,-19*s),d) for f,(x,y,z),d in m.keys['Wrist'+tag]]
        m.keys['Thigh'+tag]=[(f,(15+x*.82,y,z),d) for f,(x,y,z),d in m.keys['Thigh'+tag]]
        m.keys['Shin'+tag]=[(f,(-27+x*.61,y,z),d) for f,(x,y,z),d in m.keys['Shin'+tag]]
    m.keys['Ribcage']=[(f,(x-21,y,z),d) for f,(x,y,z),d in m.keys['Ribcage']]
    m.keys['Head']=[(f,(x+14,y,z),d) for f,(x,y,z),d in m.keys['Head']]
    present('Malice')

if name=='malice':malice()

def ribbon_arm(j,side,path,tint,gum,dim):
    # Each arm has three independently moving sections. Each cup follows
    # the same station on the centerline as the underlying skin.
    phase=j*1.73
    names=['Tentacle'+str(j)+'.'+str(i) for i in range(3)]
    for i,k in enumerate([0,2,4]):
        def pose(f):
            wave=sin((f-1)*tau/24+phase-i*.96)
            strength=(1 if f<49 else 1.52)*6
            x=strength*wave
            y=side*strength*cos((f-1)*tau/24+phase-i*.64)
            z=wave*7+4*cos(phase)
            for peak,w,amount in [(76,3,-17),(80,5,34),(97,6,-23),(104,6,42),(149,4,-17)]:
                u=max(0,1-abs(f-peak)/w)*amount
                x+=u*((1.39-j*.13+.22*side) if i==0 else (.38 if j%2 else -.26) if i==1 else -.35)
                y+=side*u*(-.59 if i==0 else .38)
                z+=side*u*(.71 if j//2==1 else -.47 if j//2==2 else .1)
            if 201<f<233:
                u=min(1,(f-201)/18)
                y+=side*u*11
                x+=u*(19+17*wave)
            return x,y,z
        flex(names[i],'Pelvis' if i==0 else names[i-1],path[k][:3],
             [(f,pose(f)) for f in range(1,266,3)])
    a=len(m.parts)
    m.active=names[0]
    rope('Arm',tint,path,n=16,steps=6)
    samples=smooth(path,6)
    def skin_arm(obj):
        groups=[obj.vertex_groups[0],obj.vertex_groups.new(name=names[1]),obj.vertex_groups.new(name=names[2])]
        center=[pos(*q[:3]) for q in samples]
        for v in obj.data.vertices:
            k=min(range(len(center)),key=lambda i:(v.co-center[i]).length_squared)
            u=max(0,min(2,(k-6)/12))
            b=min(1,int(u));w=u-b
            if b==1:groups[0].add([v.index],0,'REPLACE')
            groups[b].add([v.index],1-w,'REPLACE')
            groups[b+1].add([v.index],w,'REPLACE')
    skin_arm(m.parts[a])
    for k in range(4,len(samples)-3,3):
        x,y,v,r=samples[k]
        q=samples[k+1]-samples[k-1]
        tangent=q.xyz.normalized()
        preferred=Vector((-.54*side,.74,1.24))
        normal=(preferred-tangent*tangent.dot(preferred)).normalized()
        tip=Vector((x,y,v))+normal*(r*.83)
        g=len(m.parts)
        stud('Cup',gum,*tip,r*.372)
        stud('Pit',dim,*(tip+normal*(r*.26)),r*.213)
        for obj in m.parts[g:]:skin_arm(obj)

def revulsion():
    hover((0,0,254),.47)
    iris=skin('Chrysalis','bfd21c',.47,.37,'ebff53',42,.35)
    gum=skin('Gum','cd6473',.11,.37,'ffbeae',29,.26)
    tint=skin('Mauve','ae699b',.15,.47,'ffb5ee',24,.67)
    dim=skin('Mulberry','6e3159',.07,.52,'fba18b')
    bead('Mantle',tint,0,-21,156,129,151,122,29)
    for i in range(36):
        t=tau*i/36
        p=rng.uniform(.21,1.86)
        x=124*sin(t)*sin(p);y=143*cos(t)*sin(p)-21;v=156-117*cos(p)
        if y>28 and v>93:continue
        r=rng.uniform(9,21)
        stud('Wart',tint if i%3 else gum,x,y,v,r)
    for s in [-1,1]:
        for i in (0,1):
            spike('Tendril',tint,(s*103,-24,135-i*31),(s*(197-i*29),-134,97-i*49),15,(11*s,8,17))
            tuft('Tendril',tint,reflect(s,[(97,9,146-47*i,14),(134,21,117-53*i,12),
                (169-11*i,24,106-57*i,9),(184-18*i,16,81-51*i,7),(173-25*i,6,67-44*i,2)]),gum)
        a=len(m.parts)
        x=65*s
        bead('Socket',gum,x,92,125,62,59,66,22)
        bead('Socket',dim,x,118,125,56,46,59,22)
        bead('Compound',coffee,x,131,125,43,37,47,20)
        for j in range(-3,4):
            for k in range(-3,4):
                dx=j*13;z=k*14+j%2*6
                if dx*dx+z*z>44*44:continue
                y=131+37*sqrt(max(.02,1-(dx/46)**2-(z/46)**2))
                stud('Ocellus',iris,x+dx,y,125+z,8)
        stud('Highlight',pale,x+11,172,111,5)
        rotate(a,(x,92,125),'Z',-32*s)
    rope('Beak',coffee,[(0,118,163,37),(0,172,183,36),(0,197,203,25),
           (0,212,236,11),(0,208,252,2)],n=15)
    rope('Jaw',cast,[(0,122,212,23),(0,161,242,13),(0,168,268,2)])
    for j in range(8):
        s=1 if j%2==0 else -1
        d=j//2
        p=d*1.44+s*.36
        path=[
          [(86,28,186,43),(141,27,276,49),(214,23,327,41),(273,9,314,32),
           (309,-58,223,22),(276,-87,157,14),(317,-62,165,2)],
          [(66,-52,211,51),(104,-98,343,56),(191,-156,401,43),(289,-193,413,31),
           (304,-286,489,23),(253,-316,522,15),(209,-286,511,9),(213,-249,478,2)],
          [(24,71,211,44),(77,111,358,56),(159,169,399,44),(218,220,438,37),
           (204,311,533,25),(142,313,584,18),(107,277,617,9),(87,223,627,2)],
          [(41,-36,206,44),(61,-71,349,63),(41,-44,447,57),(98,-16,559,44),
           (128,41,653,38),(117,107,724,31),(81,142,775,23),(96,187,798,14),(148,205,773,9),(136,228,746,2)]
        ][d]
        rows=[(x*s+5*i*cos(p),y+(i*9*s if d==0 else 5*i*s),z+i*(18+11*sin(p))*s*(1 if d!=3 else .19),r*(1-.014*i))
            for i,(x,y,z,r) in enumerate(path)]
        ribbon_arm(j,s,rows,tint,gum,dim)
    present('Revulsion',span=1190,root=None)

if name=='revulsion':revulsion()

def sneer(tone,lip,freckle,hair):
    m.active='Head'
    bead('Frown',tone,0,5,171,117,115,126,31)
    bead('Chin',tone,0,55,253,118,111,71,26)
    bead('Chin',tone,0,114,245,91,72,44)
    bead('Mouth',coffee,0,138,216,67,48,31,23)
    rope('Lip',lip,[(-67,151,229,6),(-43,174,226,11),(5,182,224,13),
           (42,172,223,9),(61,151,225,7)],n=15)
    for j in range(-3,4):
        x=14*j
        y=186-j*j*1.38
        block('Tooth',bone,x,y,208+abs(j)*2,11,12,14-2*(j%3),3)
    for s in [-1,1]:
        bead('Ear',tone,s*109,14,161,24,19,38)
        bead('Ear',lip,s*122,27,162,11,9,21)
        x=s*67
        bead('Cheek',tone,x,83,185,54,53,68)
        a=len(m.parts)
        bead('Socket',freckle,s*54,116,144,41,16,26)
        eyeball(s,s*53,129,145,26,carmine,-21)
        tuft('Brow',tone,reflect(s,[(4,142,127,17),(34,136,113,31),
             (66,119,103,27),(94,97,109,15),(105,69,129,4)]),lip)
        rotate(a,(x,91,143),'Z',-21*s)
        rope('Fold',lip,reflect(s,[(15,149,180,11),(49,148,187,11),
          (69,143,202,11),(81,133,224,5)]))
        rope('Bag',tone,reflect(s,[(33,132,166,7),(69,133,162,8),(91,96,151,2)]))
        bead('Nose',tone,s*24,156,166,21,25,18)
        bead('Nostril',freckle,s*19,181,174,9,3,6)
    bead('Nose',tone,0,148,151,21,27,38)
    bead('Nose tip',lip,0,169,159,28,29,22)
    for i in range(17):
        x=rng.uniform(-87,87);v=rng.uniform(246,275)
        r=rng.uniform(1.54,4.35)
        y=114+72*sqrt(max(.01,1-(x/91)**2-((v-245)/44)**2))
        stud('Freckle',freckle,x,y,v,r)
    bead('Hair',hair,0,-26,79,126,112,67,27)
    for i in range(21):
        t=i*tau/21;u=sin(t);b=cos(t)
        for k in range(2):
            z=26+k*27-13*cos(t*6)-15*b
            tuft('Tangle',hair,[(29*u,25*b-14,z+23,24),
                (69*u+11*cos(t*3),74*b-4,z+4,26),(93*u,91*b-8,z+19,24),
                (111*u-14*cos(t*4),119*b-13,z+37,18),(114*u-9,123*b-21,z+66-18*b,14),
                (109*u+8*cos(t*4),129*b-36,z+91-41*b,1)],ginger,(u,b,.31),.76)

def disgust():
    a=(179,0,348);b=(228,10,429);c=(264,72,507)
    skeleton(hips=542,chest=437,neck=279,shoulder=a,elbow=b,wrist=c,
        hip=112,knee=(117,6,663),ankle=(118,0,776),style='claws')
    tone=skin('Olive','ad9465',.04,.62,'ecd785',29,.68)
    lip=skin('Lip','bb8f64',.06,.46,'ffb284')
    shirt=skin('Flannel','563b36',.02,.74,'d3a68a',39,.69)
    apron=skin('Hide','98542d',.07,.59,'cec19e',17,.77)
    p=len(m.parts)
    sneer(tone,lip,mahogany,auburn)
    shift_parts(p,y=44,v=13)
    m.active='Ribcage'
    bead('Neck',tone,0,17,292,127,116,91,23)
    turn('Shirt',shirt,[(232,107,103),(257,141,129),(286,176,146),(347,194,161),
        (413,218,183),(491,218,192),(566,209,183),(589,187,160)],
        n=37,warp=lambda x,y,v,t:(x,y+.106*(v-301),v))
    for s in [-1,1]:
        bead('Roll',tone,s*53,124,314,73,42,37)
    rope('Edge',peat,[(-140,92,313),(-96,140,359),(0,179,363),(96,140,359),(140,92,313)],6)
    # A hanging hide apron, tattered and rolled around the belly.
    rows=[]
    for k in range(19):
        u=k/18
        row=[]
        for j in range(41):
            t=(j-20)*(.043+.033*min(1,u*3))
            y=184+62*sin(u*pi*.89)+11*sin(u*22+abs(t))*u
            v=369+u*312+18*(1-u)*cos(t*2)-u**2*61*abs(t)+u**4*(14*cos(t*14)+12*sin(t*25))
            row.append((sin(t)*(174+56*min(1,u*3)),y*cos(t)+17*sin(u*pi),v))
        rows.append(row)
    panel('Apron',apron,rows)
    for k in (0,1,-1):rope('Welt',dust,rows[k],4.2,7,1)
    for i in (0,-1):rope('Latch',dust,[row[i] for row in rows],6)
    for j in (3,7,12,18,25,28,33,38):
        x,y,v=rows[-1][j]
        spike('Tear',apron,(x,y,v-13),(x+9,y+11,v+31),14)
    rope('Belt',boots,[(-213,0,419),(-150,-106,429),(0,-156,434),(150,-106,429),(213,0,419)],17)
    a0=len(m.parts)
    buckle(0,-165,432,36,21,weld)
    rotate(a0,(0,-165,432),'Z',180)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        m.active='Ribcage'
        rope('Strap',apron,reflect(s,[(141,-126,434,22),(135,-117,331,23),
            (116,-61,251,23),(114,22,241,22),(121,115,287,21),(124,144,364,21),
            (128,151,419,19)]),n=13,depth=.51)
        buckle(s*122,134,332,24,15,brass)
        stud('Button',brass,s*124,169,374,11)
        m.active='Shoulder'+tag
        rope('Sleeve',shirt,reflect(s,[(137,4,302,51),(181,0,321,72),
            (208,0,372,64),(223,4,398,68),(227,0,425,57)]),n=19)
        p=len(m.parts)
        loop_belt('Cuff',shirt,s*221,0,377,425,68,71)
        rim('Roll',peat,s*221,0,386,67,71,9)
        rim('Roll',shirt,s*221,0,419,69,71,9)
        rotate(p,(s*221,0,401),'Y',-28*s)
        forearm(s,tag,tone,b,c,1.53)
        hand(s,s*c[0],c[1],c[2],1.55,tone,False,True)
        m.active='Pelvis'
        bead('Drawers',peat,s*95,1,578,134,167,132,23)
        m.active='Thigh'+tag
        cylinder('Leg',peat,s*111,0,549,661,96)
        m.active='Shin'+tag
        turn('Cuff',peat,[(608,92,91),(641,106,101),(669,96,104),(677,81,91),
              (692,92,99),(713,83,92),(735,71,82)],s*118,8)
        m.active='Foot'+tag
        workboot(s,118*s,0,1.24,boots,'metal',peat,-24)
        loop_belt('Cuff',peat,118*s,0,693,731,78,91)
    present('Disgust')

if name=='disgust':disgust()
