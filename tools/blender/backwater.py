"""The wild growth at the edge of Mirewatch and Scarlett's flower drone."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
from vault import *

moss=skin('Peat','46551f',.06,.63,'b9b557',22,.54)
spruce=skin('Reeds','293f16',.05,.63,'91ac42',25,.42)
rush=skin('Grass','819338',.04,.59,'e7dc50',24,.59)
olive=skin('Flank','79804c',.03,.7,'c9c490',31,.54)
fall=skin('Rye','bfa53c',.11,.53,'e2dd88')
bark=skin('Pod','704225',.03,.58,'dc9f66')
mint_leaf=skin('Willow','8da046',.04,.52,'d6f179')

def hover(center,scale=1):
    flex('Pelvis','Root',center,[(f,(tilt,r,z),(0,dy*scale,dz*scale)) for f,tilt,r,z,dy,dz in [
        (1,0,0,0,0,0),(13,3,4,1,6,31),(25,0,0,0,0,0),(37,-3,-4,-1,-6,-19),(49,0,0,0,0,0),
        (52,-6,8,7,20,18),(55,-16,0,11,41,47),(58,-11,-8,7,26,21),(61,-6,0,0,13,14),
        (64,-7,-9,-6,11,6),(67,-12,0,-8,32,29),(70,-7,8,-4,7,19),(73,0,0,0,0,0),
        (76,18,-6,6,-39,62),(79,-27,0,7,84,-12),(83,-24,8,11,69,8),(87,4,0,4,-3,29),
        (89,0,0,0,0,0),(94,26,1,0,-32,83),(98,35,4,-1,-81,99),(103,-41,4,0,121,14),
        (107,-34,-6,-4,95,9),(110,-7,4,1,33,21),(113,0,0,0,0,0),(125,-16,0,0,0,34),
        (145,0,0,0,0,0),(148,24,6,-13,-58,39),(153,-6,-4,8,14,18),
        (157,0,0,0,0,0),(201,0,0,0,0,0),(205,19,7,2,-17,48),
        (211,43,31,9,-33,-36),(216,63,45,16,-57,-92),(222,76,39,7,-81,-151),
        (227,82,29,0,-79,-126),(231,80,23,0,-78,-153),(233,0,0,0,0,0),(265,0,0,0,0,0)]])

def wings(s,suffix,pivot,amplitude=24,span=12,phase=0):
    frames=sorted(set(list(range(1,203,max(2,span//4)))+[73,79,89,98,103,107,145,149,157,201]))
    flex('Wing'+suffix,'Pelvis',pivot,[(f,(4*sin((f-1)*tau/24),
           s*(-amplitude*(1-cos((f-1)*tau/span+phase))+(-32 if f in (79,103) else 0)),
           7*s*sin((f-1)*tau/24))) for f in frames]+[(206,(0,-51*s,-10*s)),
           (211,(0,-16*s,0)),(218,(0,6*s,4*s)),(231,(0,9*s,0)),(233,0),(265,0)])

def mothling():
    hover((0,0,407),.76)
    for j in range(8):
        r=144-j*14.5
        v=343+j*52
        turn('Segment',bark,[(v-43,r*.83,r*.8),(v-21,r,r*.91),(v+16,r,r*.92),
            (v+26,r*.92,r*.91),(v+75,3 if j==7 else r*.56,r*.64 if j!=7 else 5)],
            y=-j*9,n=18,warp=lambda x,y,v,t:(x,y,v+(22 if j!=7 else 0)*cos(t)**6))
    for j in range(5):
        for i in range(3 if j<3 else 2 if j<4 else 1):
            x=(i-(1 if j<3 else .5 if j==3 else 0))*(55-j*3)
            y=139-j*13-abs(x)*.35
            v=373+j*53
            a=len(m.parts)
            turn('Seed',brass,[(v-20,24,24),(v-10,25,26),(v+17,26,26),(v+34,13,15)],x,y,12)
            cylinder('Seed well',coffee,x,y,v-21,v-15,18,12)
            rim('Lip',honey,x,y,v-21,21,21,3.43)
            rotate(a,(x,y,v),'X',-91)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        wings(s,tag,(133,0,282),13,16)
        rows=[]
        for i in range(27):
            u=i/26
            row=[]
            for j in range(41):
                t=j*pi/40
                w=65+202*u**1.09
                x=s*(122+w*sin(t)**.81+44*u*u*sin(t)**2)
                y=(106+132*u)*cos(t)
                v=254+u*390+u*(-104*sin(t*3)-34*cos(t)**5)-32*sin(t)**2
                row.append((x,y,v))
            rows.append(row)
        panel('Wing',olive,rows)
        for k in (0,11,20,31,40):
            rope('Vein',moss,[r[k] for r in rows],4.7,6,1)
        rope('Border',moss,rows[-1],7.34,9,1)
        for i,k in [(9,6),(14,14),(19,9),(16,23),(12,35)]:
            x,y,v=rows[i][k]
            bead('Spot',moss,x,y,v,16,12,26)
        bead('Shoulder',spruce,s*112,0,288,76,133,84,18)
    m.active='Pelvis'
    for i in range(9):
        a=len(m.parts)
        tuft('Ruff',moss,[(0,71,229,33),(0,139,281,54),(0,151,356,1)],rush)
        rotate(a,(0,0,290),'Z',i*40)
    flex('Head','Pelvis',(0,0,268),[(1,0),(25,(0,11,7)),(49,0),(61,12),(73,0),
       (79,-7),(89,0),(103,14),(113,0),(145,0),(149,19),(157,0),(201,0),(223,22),(265,0)])
    bead('Cowl',spruce,0,-17,173,149,117,109,27)
    bead('Mask',bone,0,89,168,121,103,102,26)
    for s in [-1,1]:
        tuft('Hood',spruce,reflect(s,[(0,85,87,17),(81,47,51,47),(137,19,130,52),
               (130,46,220,53),(27,67,275,29)]),moss,depth=1.87)
        for a,y,v,r in [(69,149,134,29),(86,147,200,20)]:
            bead('Socket',ivory,s*a,y,v,r*1.26,r,r*1.38,16)
            bead('Eye',shell,s*a,y+r*.64,v,r*.91,r*.87,r*1.04,17)
            stud('Catchlight',pale,s*(a+6),y+r*1.44,v-6,r*.22)
    bead('Throat',coffee,0,171,224,39,23,35)
    bead('Lip',bark,0,188,241,21,11,9)
    spike('Beak',paper,(0,171,141),(0,218,208),31,(0,23,-8))
    for s in [-1,1]:bead('Naris',coffee,16*s,209,168,6,6,9)
    present('Delving Daphodilus',span=1240,root=None)

if name=='delvingDaphodilus':mothling()

def bush(kind):
    drone=kind=='drone'
    flex('Rootstock','Root',(0,0,680),[(f,(a,z,0),(0,y,d)) for f,a,z,y,d in [
      (1,0,0,0,0),(49,0,0,0,0),(52,4,12,3,6),(55,0,18,6,15),(58,-2,9,5,11),
      (61,0,0,0,0),(64,4,-12,3,11),(67,1,-19,6,15),(70,-2,-7,5,6),(73,0,0,0,0),
      (75,6,-7,0,0),(79,-16,0,41,7),(85,2,1,18,0),(89,0,0,0,0),
      (94,2,-8,0,5),(98,11,6,-21,7),(103,-17,1,62,8),(109,-6,2,23,5),(113,0,0,0,0),
      (145,0,0,0,0),(149,12,-6,-11,28),(157,0,0,0,0),(201,0,0,0,0),
      (207,14,13,-8,9),(214,66,11,-51,3),(221,95,4,-85,0),(231,93,3,-87,0),(233,0,0,0,0),(265,0,0,0,0)]])
    for s in (-1,1):
        flex('Rootlet'+str(s),'Rootstock',(s*61,0,694),
            [(1,0),(49,0),(55,32*s),(61,0),(67,-32*s),(73,0),
             (89,0),(98,13*s),(103,-13*s),(113,0),(201,0),(215,32*s),(233,0),(265,0)])
        for j in (-1,1):
            k=s*(1 if j==1 else 1.19)
            p=[(34*k,j*18,653,35),(75*k,j*48,712,46),(95*k,j*71,744,39),(126*k,j*98,777,31),
             (149*k,j*114,813,21),(159*k,j*121,833,6)]
            tuft('Boot',bark if drone else moss,p,wood if drone else spruce,depth=.97)
    m.active='Rootstock'
    c=bark if drone else moss
    if drone:
        for j in range(23):
            t=j*tau/23
            stud('Moss',moss if j%2 else rush,83*sin(t),83*cos(t),670+13*cos(t*6),rng.uniform(12,24))
    bead('Clump',c,0,0,688,91,94,85,24)
    turn('Stem',c,[(553,67,62),(581,52,53),(622,65,68),(685,88,83)])
    rim('Lip',wood if drone else rush,0,0,555,62,59,11)
    if not drone:
        a=len(m.parts)
        disk('Nozzle',bronze,0,83,625,36,51)
        disk('Flange',brass,0,117,625,54,23)
        disk('Dark',coffee,0,127,625,41,12)
        for s in (-1,1):
            for j in range(2):
                dx,dz=(s*13,37) if not j else (37,s*13)
                pill('Grille',brass,(-dx if j else dx,134, -dz+625 if not j else dz+625),
                    (dx,134,dz+625),5)
        screws(0,129,625,48,10,3.74)
        rotate(a,(0,0,625),'Z',-48)
    flex('Shoot','Rootstock',(0,0,571),[(1,0),(14,(4,-3,0)),(37,(-3,3,0)),(49,0),
        (55,(-7,-14,9)),(61,2),(67,(-8,16,-9)),(73,0),(75,16),(79,-32),(83,-27),
        (89,0),(94,12),(98,25),(103,-43),(107,-39),(113,0),(145,0),(149,19),(154,-9),
        (157,0),(201,0),(211,11),(221,-36),(231,-23),(233,0),(265,0)])
    stem=[(0,0,631,51),(3,-11,512,34),(-36,-74,427,32),(-57,-121,329,29),
          (-39,-93,247,27),(-9,-33,208,24),(0,11,198,35)]
    start=len(m.parts)
    rope('Stalk',rush if drone else moss,stem,n=23)
    for obj in m.parts[start:]:weights(obj,'Rootstock',lambda v:(420-v.co.z-479)/95)
    for j in range(4 if drone else 2):
        s=1 if j%2 else -1
        v=509-j*92 if drone else 544-j*32
        y=-91 if j>1 else -12
        x=-39 if j else 0
        rope('Stem',moss,[(x,y,v+21,9),(x+s*61,y+8,v-61,7),(x+s*116,y-7,v-60,4)],n=8)
        leaf('Leaf',rush if j else moss,olive,(x+51*s,y,v-45),(x+96*s,y+6,v-64),
            (x+148*s,y-11,v-18),35,16)
    flex('Bud','Shoot',(0,0,214),[(1,0),(26,(7,-6,5)),(49,0),(55,4),(61,0),(67,-3),
        (73,0),(75,-11),(79,39),(83,41),(89,0),(98,-14),(103,51),(108,36),(113,0),
        (145,0),(149,-11),(157,0),(201,0),(212,-27),(221,18),(231,0),(265,0)])

def carnivore():
    bush('carnivore')
    bead('Bloom',bone,0,54,177,137,108,116,24)
    start=len(m.parts)
    for j in range(8):
        a=len(m.parts)
        bead('Sepal',moss,0,-27,216,48,36,93,16)
        rotate(a,(0,-13,180),'Y',j*45)
    bead('Throat',coffee,0,131,173,98,61,87,21)
    beet=skin('Tongue','c23349',.021,.37,'ff9983',16,.24)
    for side in (-1,1):
        flex('Lip'+str(side),'Bud',(0,72,171),[(1,0),(21,4*side),(49,0),(61,7*side),
            (73,0),(77,31*side),(80,-11*side),(89,0),(98,42*side),(103,-16*side),
            (106,-5*side),(113,0),(145,0),(149,9*side),(157,0),(201,0),(211,18*side),
            (221,-5*side),(231,-5*side),(233,0),(265,0)])
        rope('Lip',carmine,[(89*sin(t),169,173-side*71*cos(t)) for t in
            [pi*(j/24-.5) for j in range(25)]],19,12,2)
        for k in range(8):
            t=pi*((k+.5)/8-.5)
            spike('Fang',ivory,(83*sin(t),185,173-side*69*cos(t)),
                (62*sin(t),189,173-side*37*cos(t)),9,(0,7,0),9)
        for layer in range(2):
            for j in range(6):
                a=len(m.parts)
                y=33+layer*47
                v=167-side*93
                path=[(0,y-61,v+side*40,15),(0,y-28,v-side*8,47),(0,y+46,v-side*27,57),
                      (0,y+101,v-side*4,44),(0,y+116,v+side*9,21)]
                tuft('Peony',paper if not layer else vellum,path,cream,(0,0,side))
                rotate(a,(0,y,173),'Y',(j-2.5)*30+layer*11)
        for j in range(5):
            a=len(m.parts)
            path=[(0,-27,177-side*39,21),(0,12,177-side*107,52),
                 (0,69,177-side*141,64),(0,135,177-side*144,52),(0,158,177-side*122,13)]
            tuft('Petal',bone if j%2 else paper,path,vellum,(0,0,side),.39)
            rotate(a,(0,50,173),'Y',(j-2)*41)
    flex('Tongue','Lip-1',(0,158,207),[(1,0),(22,(4,12,4)),(49,0),(73,0),
       (76,(16,-11,0),(0,55,0)),(81,-14,(0,-36,0)),(89,0),(98,16,(0,101,0)),
       (103,-17,(0,-47,0)),(113,0),(145,0),(149,-12),(157,0),(201,0),(213,12),(231,-5),(265,0)])
    rope('Tongue',beet,[(0,99,203,18),(0,178,194,19),(-11,203,187,23),
          (-21,235,208,21),(-31,271,215,15),(-39,283,207,3)],n=15,axis=(0,0,1),depth=.69)
    rotate(start,(0,46,177),'X',13)
    present('Choking Blossom',feet=('Rootlet1','Rootlet-1'),root='Rootstock')

if name=='chokingBlossom':carnivore()

def drone():
    bush('drone')
    m.active='Shoot'
    for j in range(3):
        path=[]
        for i in range(18):
            u=i/17
            a=5*pi*u+j*tau/3
            path.append((38*sin(a)-44*sin(pi*u),42*cos(a)-108*sin(pi*u)**2,
                563-390*u,15-11*u))
        rope('Vines',moss if j else wood,path,n=10)
    m.active='Bud'
    lime=skin('Grass','6a7711',.08,.59,'cfc75d')
    # Curved pod. Lengthwise ridges converge on the beak.
    sections=[(-51,181,61,49),(-31,164,108,73),(17,161,131,92),(82,166,134,103),
        (164,199,119,98),(211,221,96,85),(263,255,67,68),
        (312,296,39,48),(369,349,12,24),(382,374,4,5)]
    m.oval('Pitcher',lime,[(0,y,420-v,w,h) for y,v,w,h in sections],25)
    for j in range(-3,4):
        t=j*.43
        path=[(sin(t)*(w+2),y,v-cos(t)*h,.21*h) for y,v,w,h in sections]
        tuft('Leaf',rush if j%2 else lime,path,olive,axis=(sin(t),.33,cos(t)),depth=.43)
    for s in [-1,1]:
        side=[(s*w,y,v+14,21 if i<6 else 13 if i<8 else .61)
              for i,(y,v,w,h) in enumerate(sections) if i>2]
        rope('Beak',bark,side,n=10)
        for j in range(5):
            x=s*(132-10*j);y=86+j*37;v=184+14*j
            if j>2:x-=s*(j-2)*11
            bead('Slit',spark,x+s*13,y+5,v+11,21,17,15,12)
            spike('Tooth',boots,(x+s*16,y-15,v-6),(x+s*19,y-19,v+32),8,(s*6,5,5))
        tuft('Stem',spruce,reflect(s,[(11,19,191,12),(73,-61,75,11),(136,-67,95,8),
            (173,-52,126,2)]),moss)
        leaf('Sprig',moss,rush,(93*s,-60,82),(146*s,-87,88),(191*s,-88,147),37,16)
    flex('Mandible','Bud',(0,42,232),[(1,0),(33,-3),(49,0),(61,-7),(73,0),(76,-27),
        (79,3),(89,0),(98,-36),(103,4),(113,0),(149,-9),(157,0),(201,0),(218,-32),(231,-20),(265,0)])
    m.oval('Jaw',bark,[(0,y,420-v-h*.47,w*.92,h*.69) for y,v,w,h in sections[:-1]],22)
    for s in [-1,1]:
        for j in range(5):
            x=125-14*j;y=86+j*41;v=231+14*j
            spike('Tooth',brass,(s*(x-13),y,v+19),(s*(x+5),y+14,v-24),11)
    m.active='Bud'
    for x,y,v in [(-69,36,78),(0,12,69),(68,29,52),(19,136,74)]:
        rope('Flower stem',spruce,[(0,50,102),(x,y,v)],5)
        stud('Stamen',spark,x,y,v,14)
        for j in range(5):
            t=tau*j/5
            bead('Buttercup',sunlight,x+21*sin(t),y+11*cos(t),v+12*cos(t),15,11,14,11)
    present('Bramble Drone',feet=('Rootlet1','Rootlet-1'),root='Rootstock')

if name=='brambleDrone':drone()

def dryad():
    shoulder=(89,0,368);elbow=(121,7,477);wrist=(128,38,568)
    skeleton(hips=491,chest=441,neck=325,shoulder=shoulder,elbow=elbow,wrist=wrist,
        hip=47,knee=(55,16,657),ankle=(85,0,766),style='claws')
    m.active='Head'
    a=len(m.parts)
    human(mint_leaf,moss,rush,spark,mask=moss,eye=13,male=False,ear=1.19,mouth='frown')
    rescale(a,(0,0,97),1.34)
    for obj in m.parts[a:]:
        for vt in obj.data.vertices:vt.co.z-=137
    for s in [-1,1]:
        spike('Ear',olive,(s*61,2,249),(s*98,-3,217),20,(s*8,0,6))
        paths=[[(42,27,191,14),(86,16,137,19),(152,3,102,14),(197,8,113,12),
                 (239,25,94,7),(249,43,72,1.13)],
               [(99,12,137,16),(105,-26,87,14),(82,-39,52,7),(91,-43,19,.58)],
               [(145,9,107,13),(182,1,83,9),(198,4,38,.9)],
               [(106,-31,86,12),(147,-32,58,6),(156,-33,24,.47)],
               [(158,3,109,10),(189,6,137,7),(213,8,132,1)],
               [(82,-39,57,7),(55,-55,68,6),(38,-67,55,.41)]]
        for path in paths:tuft('Branch',wood,reflect(s,path),brass,depth=.92)
        for x in (171,186,214,229):
            for j in range(3):
                v=rng.uniform(137,212)
                tuft('Moss',moss,reflect(s,[(x+j*3,12,105,3.62),(x-j*4,15,131,4),
                      (x+2*j,18,v,.76)]),rush)
        tuft('Brow',fall,reflect(s,[(7,82,224,3),(29,79,213,8),(62,51,184,1)]))
    for j in range(11):
        t=j*tau/11
        y=cos(t);x=sin(t)
        leaf('Hair',rush,moss,(0,-32,143),(x*62,y*67-23,179),
            (x*82,75*y-27,270-85*y),31,18)
    m.active='Ribcage'
    cylinder('Neck',olive,0,0,277,385,34)
    turn('Bodice',moss,[(316,48,36),(346,82,59),(386,83,61),(431,57,48),
            (469,49,42),(516,68,63)])
    for s,tag in [(1,'.R'),(-1,'.L')]:
        for j in range(3):
            tuft('Bark',bark,reflect(s,[(74,-29,324+j*19,11),(72,33,367+j*16,19),
                (43,62,399+j*13,23),(0,62,429+j*15,19),(-39,39,481+j*7,5)]),wood)
        bicep(s,tag,olive,shoulder,elbow,.846)
        m.active='Shoulder'+tag
        for j in range(32):
            x=90+rng.uniform(-40,38)
            y=rng.uniform(-36,36)
            stud('Lichen',moss if j%2 else rush,s*x,y,324+abs(x-90)*.54+abs(y)*.37,rng.uniform(8,19))
        forearm(s,tag,wood,elbow,wrist,1)
        m.active='Elbow'+tag
        for j in range(3):
            tuft('Bark',bark,reflect(s,[(137-j*20,8,452+j*10,7),(141-j*13,43,489+j*14,17),
                (123+j*12,61,517+j*17,17),(102+j*18,57,579,4)]),wood)
        m.active='Wrist'+tag
        hand(s,128*s,38,562,.836,olive,closed=True)
        m.active='Thigh'+tag
        rope('Thigh',olive,reflect(s,[(47,0,491,39),(54,0,556,42),(55,16,659,31)]),n=19)
        m.active='Shin'+tag
        rope('Shin',olive,reflect(s,[(55,16,638,35),(73,4,694,38),(85,0,786,32)]),n=16)
        for j in range(3):
            tuft('Bark',wood,reflect(s,[(43+j*21,-13,650,12),(94+j*8,8,675,17),
             (103-j*19,43,717,16),(59+j*21,22,787,18)]),bark)
        m.active='Foot'+tag
        bead('Foot',bark,85*s,31,790,54,91,46,22)
        for j in range(4):
            x=85+s*(j-1.5)*21
            tuft('Root',wood,reflect(s,[(80,16,744,17),(x,72,785,22),
                  (x+12,107,801,19),(x+13,121,825,6.65)]),bark)
            stud('Lichen',rush,s*x,78,766,14)
    m.active='Ribcage'
    for s in (-1,1):
        for height in (351,371,391):
            tuft('Bark',wood,reflect(s,[(79,-9,height,16),(58,-51,height+12,18),
                (24,-62,height+38,15),(0,-53,height+55,9)]),bark,(0,-1,0))
    m.active='Pelvis'
    for k in range(3):
        for j in range(10):
            a=len(m.parts)
            length=68+37*k
            leaf('Kilt',rush if k<2 else moss,olive,(0,42,449+16*k),
               (0,71+15*k,481+32*k),(0,83+27*k,457+22*k+length),36,17)
            rotate(a,(0,0,460),'Z',j*36+18*k)
    present('Bayou Briar')

if name=='bayouBriar':dryad()
