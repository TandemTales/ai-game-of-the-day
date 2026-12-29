"""The living tattoos of the King of Thieves, plus his enigmatic understudy."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
from wraiths import *

jade=skin('Jade fur','4e763c',.13,.56,'b8b762',29,.71)
sage=skin('Sage','738747',.07,.53,'e1d591',24,.53)
noir=skin('Ink','201c15',.04,.66,'95734f',32,.64)
viridian=skin('Viridian','147364',.04,.61,'91ad65',30,.68)
turquoise=skin('Turquoise','20a387',.21,.46,'79deaf',19,.38)
fern=skin('Fern','31492b',.06,.52,'ba9d59',24,.64)
pads=tuple('Paw'+p+s for p in ('Fore','Hind') for s in ('.R','.L'))

def resize_rig(k):
    x,y,z=k
    rescale(0,(0,0,420),k)
    for tag,v in m.bones.items():
        if tag=='Root':continue
        m.bones[tag]=Vector((v.x*x,v.y*y,v.z*z))
        m.keys[tag]=[(f,a,(dx*x,dy*y,dz*z)) for f,a,(dx,dy,dz) in m.keys[tag]]

def whorl(s,x,y,v,r,direction=-1,width=1):
    # Lay a tapering curl around the ellipsoidal haunch.
    p=[]
    for i in range(54):
        angle=tau*(i/32+.53)*direction
        k=.93-i*.0168
        depth=sqrt(1-k*k)
        p.append((x+s*r*depth,y+1.12*r*k*cos(angle),v+1.22*r*k*sin(angle),width*r*(.089*k+.04)))
    rope('Curl',noir,p,n=9,steps=1)
    rope('Foil',honey,[(a+s*radius,b,c,radius*.24) for a,b,c,radius in p[:40]],n=7,steps=1)

def forelegs(legs,rat=False):
    for i,leg in enumerate(legs):
        for s,end in [(1,'.R'),(-1,'.L')]:
            tag=('Hind' if i else 'Fore')+end
            m.active='Upper'+tag
            a,b,c=[Vector(v) for v in reflect(s,leg)]
            rw=(132 if rat else 101) if i else 88
            if rat and not i:rw=77
            origin=a.lerp(b,.23)
            if i:origin.y-=38
            if rat and i:origin.x+=s*9
            bead('Haunch',jade,*origin,rw,rw*1.12,rw*1.22,26)
            rope('Foreleg',jade,[(*a,rw*.77),(*a.lerp(b,.37),rw*.86),(*b,42 if rat else 59)],n=21)
            if i or not rat:
                x,y,v=origin
                whorl(s,x,y,v,rw,1 if i else -1)
                for j in (-1,1):
                    t=[n*.11 for n in range(12)]
                    rope('Swirl',noir,[(x+s*rw*sin(a),y+j*rw*.95*cos(a),v+rw*.62,
                        (1.2-a)*rw*.098) for a in t],steps=1,n=7)
            if rat and not i:
                whorl(s,*origin,rw,-1,1.1)
            wide=46 if rat else 67
            bead('Hinge',jade,*b,wide,wide*1.13,wide*1.24,18)
            m.active='Lower'+tag
            r=31 if rat else 51
            rope('Foreleg',jade,[(*b,wide*.94),(*b.lerp(c,.26),wide*.89),(*b.lerp(c,.64),r*.98),
                       (*c,r)],n=20)
            bead('Cuff',jade,*c,r,r,r,18)
            if not rat:
                bicolor(m.parts[-2].data,jade,noir,
                    lambda x,y,z:.16*(9-abs(((z-y*.17+sin(x*.038)*13)%48)-23)))
            m.active='Paw'+tag
            p=len(m.parts)
            x,y,v=c
            bead('Arch',jade,x,y+7,772,49,69,59,17)
            bead('Paw',jade,x,y+41,794,72,87,42,18)
            for k in range(4):
                t=x+(k-1.5)*33
                d=y+81-8*abs(k-1.5)
                bead('Knuckle',sage if not rat else jade,t,d,798,24,46,34,16)
                rope('Talon',bone if not rat else gold,[(t,d+16,794,14),(t,d+38,789,15),
                     (t,d+55,801,11),(t,d+69,833,2)],n=9)
            if rat:rescale(p,(x,y,783),(.76,.86,.94))

def ink_tail(points,tint,rat=False):
    m.active='Tail0'
    shape=rope('Tail',tint,points,n=17,steps=10)
    # Use the rest path to find the nearest joint, including for the gold bands.
    samples=smooth(points,9)
    center=[pos(*q[:3]) for q in samples]
    def bind(obj):
        for tag in ['Tail1','Tail2']:obj.vertex_groups.new(name=tag)
        for v in obj.data.vertices:
            k=min(range(len(center)),key=lambda i:(center[i]-v.co).length_squared)
            u=max(0,min(2,(k-7)/18))
            for j in range(3):obj.vertex_groups[j].add([v.index],max(0,1-abs(u-j)),'REPLACE')
    bind(shape)
    for i in range(11,len(samples)-1,8 if rat else 10):
        ring=rope('Ring',gold,[(*q[:3],q.w+2.8) for q in samples[i-1:i+2]],n=16,steps=1)
        bind(ring)
    for i in range(3):
        m.bones['Tail'+str(i)]=pos(*points[2*i][:3])

def tattoo_tiger():
    legs=tomcat_rig()
    p=len(m.parts)
    saber(jade,sage,noir,jade,canvas,None,None,tattoo=True)
    shift_parts(p,y=38,v=-38)
    m.bones['Jaw']=pos(0,350,376)
    m.keys['Jaw']=[(f,(x-12,y,z),d) for f,(x,y,z),d in m.keys['Jaw']]
    m.active='Jaw'
    bead('Mouth',coffee,0,401,399,61,58,35)
    for t in range(-2,3):
        spike('Teeth',bone,(t*17,458,411),(t*17,461,390),8)
    tuft('Goatee',canvas,[(0,422,419,36),(0,444,447,39),(0,416,488,27),
                          (0,385,503,1)],bone)
    m.active='Head'
    for s in (-1,1):
        tuft('Crest',viridian,reflect(s,[(7,285,213,29),(51,238,188,46),(79,151,203,36),
             (73,87,257,3)]),turquoise,(0,0,1))
        for j in range(8):
            v=225+j*39;w=94+66*sin(j*.39)
            path=[(w*.43,229,v-12,41),(w*.87,207,v-37*cos(j*.67),41),
                (w+7,168,v+7,39),(w*.96,124,v+41,25),(w*.89,84+28*sin(j),v+71+28*cos(j),1)]
            tuft('Jade mane',viridian if j%3 else twill,reflect(s,path),turquoise,(s,0,.41),.89)
            tuft('Lock',viridian,reflect(s,[(w*.73,247,v-14,21),(w*.97,221,v,31),
                (w+17,206,v+23,14),(w+24,188,v+7,1)]),turquoise,(s,0,.4))
        for j in range(2):
            tuft('Flame',noir,reflect(s,[(19,376,266+j*16,4),(44,361,247+j*17,8),
                (72,358,252+j*20,15),(94,337,240+j*26,2)]),gold)
    m.active='Trunk'
    body=smooth([(-332,463,38,43),(-306,457,105,119),(-237,458,157,158),
        (-132,462,156,162),(-27,467,149,156),(78,477,166,162),(165,457,186,197),
        (223,401,157,153),(258,366,106,111)],16)
    obj=m.oval('Back',jade,[(0,y,420-v,w,h) for y,v,w,h in body],84)
    bicolor(obj.data,jade,noir,
       lambda x,y,v:.15*(13.2-abs(((y+13*sin(v*.04)+5*cos(x*.045))%58)-29))+.003*(478-v))
    for s in [-1,1]:
        tuft('Bib',jade,reflect(s,[(61,219,428,67),(69,251,488,51),(41,238,604,36),
            (0,152,638,1)]),sage)
        for j in range(4):
            y=-156+68*j
            tuft('Gilt',gold,reflect(s,[(24,y,313,3),(73,y-4,334,3),
                 (111,y+17,371,2),(131,y+6,424,1)]),None,(s,0,.63),.66)
    forelegs(legs)
    ink_tail([(0,-239,427,52),(-8,-331,396,42),(-36,-426,386,36),
       (-73,-517,356,39),(-90,-580,279,34),(-97,-581,183,34),(-114,-515,139,32),
       (-121,-446,151,35),(-111,-423,192,29),(-97,-442,216,7)],fern)
    resize_rig((.98,1.17,.89))
    present('Tattoo Tiger',span=1480,feet=pads,root='Trunk')

if name=='tattooTiger':tattoo_tiger()

def tattoo_rat():
    legs=tomcat_rig()
    m.active='Trunk'
    bead('Rump',jade,0,-142,493,219,242,211,32)
    bead('Torso',jade,0,92,479,175,246,161,32)
    for s in [-1,1]:
        for j in range(4):
            y=-269+j*114;v=358-(21 if j in (1,2) else 0)
            tuft('Curl',noir,reflect(s,[(7,y+6,v-16,12),(92,y+23,v+6,19),
                (127,y+33,v+19,17),(159,y+48,v+72,9),(173,y+76,v+101,1)]),gold,(s,0,.74))
        for j in (0,1):
            path=[]
            for n in range(21):
                u=n/20
                a=u*1.26+.24*j
                x=s*(.14+.204*cos(u*pi*2.4+j*.23)+.09*j)
                k=sqrt(1-x*x)
                path.append((x*219,-142-242*k*sin(a),493-211*k*cos(a),1.2+10*sin(u*pi)))
            tuft('Swash',noir,path,gold,(0,-.8,.5))
    m.active='Head'
    bead('Cheek',jade,0,255,465,139,154,144,29)
    rope('Muzzle',jade,[(0,271,456,116),(0,371,465,89),
         (0,459,506,62),(0,522,524,35)],n=24)
    stud('Nose',gold,0,524,517,33)
    for s in [-1,1]:
        bead('Nostril',coffee,s*17,548,515,9,6,13)
        p=len(m.parts)
        x=s*86
        bead('Socket',fern,x,365,449,43,40,37)
        bead('Shadow',noir,x,396,449,43,31,31)
        bead('Eye',spark,x,414,449,29,18,16)
        stud('Glint',pale,x+7,431,440,6)
        tuft('Brow',jade,reflect(s,[(43,435,445,11),(77,426,423,21),(126,377,415,23),
            (171,291,362,1)]),sage)
        rope('Edge',noir,reflect(s,[(59,432,441,5),(86,425,428,8),(123,393,425,2)]))
        rotate(p,(x,389,449),'Y',-24*s)
        rotate(p,(x,389,449),'Z',-23*s)
        p=len(m.parts)
        x=126*s
        bead('Ear',sage,x,246,331,86,38,113,26)
        bead('Ear',dust,x,260,332,67,32,94,24)
        bead('Bowl',mahogany,x,286,361,51,13,52,21)
        rope('Rim',sage,[(x+71*sin(u),282,329-91*cos(u)) for u in [j*tau/28 for j in range(29)]],10)
        rotate(p,(x,260,330),'Y',33*s)
        rotate(p,(x,260,330),'Z',-29*s)
        for j in range(4):
            rope('Whisker',honey,reflect(s,[(33,486,524+j*9,3),(91,501,512+j*12,3),
                (169,483,491+j*25,2),(229,428,533+j*37,.4)]),n=7)
        for j in range(3):
            tuft('Cheek',jade,reflect(s,[(89,330,466+j*31,34),(133,292,473+j*32,23),
                 (153,216,486+j*29,4)]),sage,(s,.35,0))
        tuft('Crest',jade,reflect(s,[(3,322,358,21),(22,297,329,25),(43,229,308,28),(39,117,325,1)]),sage,(0,.51,.87))
        rope('Swirl',noir,reflect(s,[(9,445,441,5),(34,396,384,11),
              (57,342,361,12),(37,329,337,11),(14,339,345,9),(23,351,363,1)]),n=11)
    m.active='Jaw'
    bead('Lip',fern,0,439,571,59,71,24)
    for s in [-1,1]:
        block('Incisor',bone,s*12,493,558,17,24,39,4)
    m.bones['Jaw']=pos(0,352,526)
    m.active='Trunk'
    forelegs(legs,True)
    ink_tail([(0,-302,507,34),(8,-414,573,36),(18,-539,604,29),
         (21,-631,661,26),(13,-719,696,21),(8,-806,678,17),
         (-6,-872,621,11),(-13,-906,550,2)],fern,True)
    for s in ['.R','.L']:
        for tag,angle in [('UpperFore',-18),('LowerFore',42),('PawFore',-24),
                          ('UpperHind',19),('LowerHind',-32),('PawHind',13)]:
            m.keys[tag+s]=[(f,(x+angle*.88,y,z),delta) for f,(x,y,z),delta in m.keys[tag+s]]
    resize_rig((.881,.931,.81))
    present('Tattoo Rat',span=1910,feet=pads,root='Trunk')

if name=='tattooRat':tattoo_rat()

def serpent():
    # The coils wind in three dimensions. Carry a moving coordinate frame
    # along the spine and draw the ink flourishes in its surface coordinates.
    tags=['Saddle','Spine','Neck','Head']
    path=[(-174,-381,796,3),(-173,-281,816,19),(-134,-126,795,44),(-86,-19,743,66),
          (-161,82,727,79),(-56,152,719,100),(92,125,697,106),(146,-19,666,102),
          (19,-123,622,99),(-78,-65,578,97),(-108,65,515,93),(-34,142,452,89),
          (61,103,389,81),(95,6,336,76),(61,-101,277,74),(-17,-129,189,73),
          (-39,-84,130,75),(-19,4,96,79),(0,81,121,74)]
    span=9
    curve=smooth(path,span)
    for i,(tag,k) in enumerate(zip(tags,[6,9,13,17])):
        def pose(frame):
            f=frame
            kick={76:-9,79:33,83:27,87:7,94:-11,98:-16,101:6,103:44,107:31,110:11,
                 149:-24,153:-14,206:-9,214:37,222:54,231:52}.get(f,0)
            w=sin((f-1)*tau/24-i*.39)
            if i==0:return (max(0,kick*.12),kick*.88 if 214<=f<=231 else 0,0)
            strength=1.9 if f<49 else 6.3 if f<73 else 1.36
            return (kick*[-.1,-.76,-.56,.82][i]+strength*w,
               strength*cos(f*tau/24-i),strength*1.77*w)
        points=[1,7,13,19,25,31,37,43,49,52,55,58,61,64,67,70,73,76,79,83,87,89,
            94,98,101,103,107,110,113,145,149,153,157,201,206,214,222,231,233,265]
        flex(tag,'Root' if i==0 else tags[i-1],path[k][:3],[(f,pose(f)) for f in points])
    m.active='Saddle'
    centers=[Vector(q[:3]) for q in curve]
    u=Vector((1,0,0))
    fields=[]
    for i,q in enumerate(curve):
        direction=(centers[min(len(curve)-1,i+1)]-centers[max(i-1,0)]).normalized()
        u=(u-direction*direction.dot(u)).normalized()
        v=direction.cross(u)
        fields.append((u,v))
    def surf(i,t,r=0):
        u,v=fields[i]
        return centers[i]+(u*cos(t)+v*sin(t))*(curve[i].w+r)
    def station(obj,index):
        groups=[obj.vertex_groups[0]]
        for tag in tags[1:]:groups.append(obj.vertex_groups.new(name=tag))
        for q in obj.data.vertices:
            k=index(q)
            f=max(0,min(3,(k/span-7.1)/3.66))
            for z,g in enumerate(groups):
                if z==0 or abs(z-f)<1:g.add([q.index],max(0,1-abs(z-f)),'REPLACE')
    body=m.loft('Coils',fern,[[pos(*surf(i,t*tau/40)) for t in range(40)] for i in range(len(curve))],smooth=True)
    station(body,lambda q:q.index//40)
    bicolor(body.data,fern,noir,lambda x,y,v:sin((.4*x+y+.23*v)*.043+2*sin(v*.023))*1.14-.61)
    dye=body.data.color_attributes['Dye'].data
    for q in body.data.vertices:
        i,j=divmod(q.index,40)
        phase=tau*j/40
        a=i*.26+phase*2+.4*sin(i*.12)
        u=.5+.5*cos(j*pi*.5)
        scute=cos(i*pi*.6+u*1.42)
        shade=Vector(jade.diffuse_color).lerp(Vector(sage.diffuse_color),u*.19)
        shade*=.81+.13*scute-.17*u+.061*cos(i*.72-j)
        black=max(0,min(1,(sin(a)-.26)*1.8))
        dye[q.index].color=shade.lerp(Vector(noir.diffuse_color),black)
        dye[q.index].color[3]=1
    for l in [0,1,2]:
        for first in [10,53,92,123]:
            points=[]
            for j in range(35):
                i=first+j
                t=l*tau/3+j*.071+.19*cos(j*.24)
                points.append((*surf(i,t,-1),max(.4,sin(pi*j/34)*7)))
            a=rope('Gilding',gold,points,n=8,steps=1)
            station(a,lambda q:first+q.index//8)
    for j,(u,t) in enumerate([(47,-.3),(54,1.2),(65,3.3),(97,4),(115,1),(135,2),(140,5)]):
        path2=[]
        track=[]
        for i in range(59):
            a=i*tau/42
            k=1-i*.0164
            b=u+k*6*cos(a)
            track.append(b)
            d=t+k*.91*sin(a)
            p=surf(int(b),d).lerp(surf(int(b)+1,d),b-int(b))
            path2.append((*p,3+9*k))
        coil=rope('Curls',brass,path2,n=9,steps=1)
        station(coil,lambda q:track[min(len(track)-1,q.index//9)])
    m.active='Head'
    bead('Head',fern,0,88,129,106,123,84,27)
    bead('Snout',jade,0,184,169,86,81,51,23)
    bead('Maw',noir,0,172,204,79,82,29,23)
    bead('Jaw',olive,0,162,218,73,75,24,22)
    for s in [-1,1]:
        p=len(m.parts)
        x=s*66
        bead('Socket',noir,x,173,136,42,23,36,18)
        bead('Eye',spark,x,184,136,31,19,24,18)
        bead('Pupil',noir,x,199,136,5,5,21,9)
        stud('Light',pale,x+4,201,129,6)
        tuft('Brow',jade,reflect(s,[(13,211,139,9),(54,205,111,21),
             (100,171,86,26),(137,119,55,1)]),sage)
        rotate(p,(x,173,136),'Y',-s*21)
        rotate(p,(x,173,136),'Z',-s*28)
        bead('Nose',noir,s*32,257,166,9,11,9)
        spike('Fang',gold,(s*41,234,207),(s*36,239,279),17,(s*7,10,-1))
        for j in range(3):
            tuft('Scale',fern,reflect(s,[(53,162,142+j*21,24),(101,108,143+j*18,14),
                (123,75,112+j*21,1)]),olive,(s,.36,0))
    for j in range(5):
        spike('Crown',jade,(0,101-j*33,71),(0,53-j*39,4+j*5),29)
    present('Tattoo Snake',root='Saddle',feet=('Saddle',),span=1110)

if name=='tattooSnake':serpent()

pin=skin('Pinstripe','8d7965',.03,.58,'bd845c',79,.31)
waistcoat=skin('Worsted','342d2b',.04,.63,'826959',43,.55)
pith=skin('Pith','b3a564',.03,.57,'ffdf92',21,.32)
acid=m.material('Wildfire','ffe81f',.27,.17,.86)

def masks():
    m.active='Head'
    def divide(x,y,v):return .2*(x+14*sin(v*.08)+7*cos(y*.18+v*.067)+9*cos(v*.21))
    mask=row_ring('Mask',pith,smooth([(0,-15,39,54,56),(0,-9,62,88,86),
         (0,-8,110,97,97),(0,4,151,88,84),(0,11,180,83,78),(0,19,221,71,70),
         (0,26,241,57,62),(0,41,261,33,43),(0,42,265,21,36)],7),64)
    bicolor(mask.data,coalblack,pith,divide)
    bead('Hair',peat,0,-51,123,105,91,111,26)
    for s,tint in [(1,pith),(-1,coalblack)]:
        bead('Ear',tint,s*89,0,179,23,21,37)
        bead('Pinna',carve,s*95,17,179,14,7,19)
        a=len(m.parts)
        x=39*s
        bead('Socket',peat,x,81,154,31,13,17)
        bead('Ember',acid,x,87,154,24,15,11)
        stud('Spark',pale,x+7,101,152,3.6)
        tuft('Furrow',tint,reflect(s,[(6,96,170,5),(25,95,176,8),
            (49,91,173,11),(72,72,161,3)]),None)
        tuft('Brow',peat,reflect(s,[(10,98,136,4),(31,98,129,11),
             (66,89,122,8),(71,75,127,3)]),charcoal)
        rotate(a,(x,87,154),'Z',-s*14)
        for j in range(6):
            t=s*(j*.245+.332);u=sin(t);b=cos(t)
            tuft('Crown',peat,[(11*u-16,28*b-17,45,31),
                (88*u-28,88*b-31,37+4*j,36),(109*u,91*b-39,69+4*j,22),
                (148*u,83*b-58,91+4*j,1)],mahogany,(u,b,0))
    for j in range(9):
        t=(j-4)*.294
        x=98*sin(t);y=-125*cos(t)-13
        for i in range(2):
            v=78+68*i+14*cos(j*6.23)
            tuft('Nap',peat,[(x*.61,y*.63,v-45,31),(x-21,y*.91,v,36),
                (x,y,v+38,26),(x+31,y+14,v+75,3)],mahogany,(sin(t),-cos(t),0))
    for j in range(5):
        x=j*19
        tuft('Fringe',peat,[(37-x,16,68-j*8,25),(-2-x*.51,61+5*j,17+11*j,23),
            (-37-x*.5,84,24+15*j,18),(-71-x*.27,89-4*j,52+12*j,13),
            (-99+6*cos(j),54,87+14*j,7),(-94,23,104+j*14,1)],mahogany)
    for j in range(4):
        tuft('Tuft',peat,[(8,48,78-j*7,15),(37,76,68-j*13,24),
            (84,73,64-j*12,19),(108,37,97-j*19,9),(117,21,108-j*24,1)],mahogany)
    tuft('Cowlick',peat,[(3,53,56,22),(39,17,37,28),(43,-17,16,14),(21,-81,3,1)],mahogany)
    rope('Bridge',pith,[(4,81,133,7),(4,97,156,8),(4,97,178,13),
          (4,112,189,14),(4,99,195,11)])
    for s in [-1,1]:
        stud('Nostril',coffee,4+13*s,109,194,4)
    rope('Mouth',coffee,[(-38,83,226),(-21,91,220),(0,93,219),(27,89,221),(36,81,223)],3.6)
    for j in range(5):
        v=104+j*31
        tuft('Smoke',coalblack,[(2-13*sin(j*.8),86,v,5),(-36,79,v+12,11),
               (-82,48,v+1,12),(-96,31,v+13,6),(-103,11,v+6,1)],charcoal)
        tuft('Smoke',charcoal,[(-14+13*cos(j),85,v+12,5),(-38,81,v+17,11),
              (-64,79,v+25,6),(-92,47,v+9,1)],peat)

def shapeshifter():
    a=(93,0,324);b=(124,8,428);c=(153,49,521)
    skeleton(hips=513,chest=421,neck=241,shoulder=a,elbow=b,wrist=c,
         hip=48,knee=(60,6,644),ankle=(61,0,774),style='claws')
    masks()
    m.active='Ribcage'
    cylinder('Neck',pith,0,0,219,304,43)
    rows=[(252,55,49),(275,73,51),(299,101,64),(329,98,63),
         (397,79,60),(433,74,63),(476,88,63),(518,104,71)]
    turn('Coat',waistcoat,rows,n=40)
    for j in range(27):
        t=tau*j/27
        rope('Seam',pin,[(w*sin(t),d*cos(t),v) for v,w,d in rows],1.2,6,2)
    bead('Vest',waistcoat,0,48,371,68,38,87,23)
    shaper=[(-71,48,282),(0,83,449),(71,48,282)]
    fold(shaper,(0,83,319),sage,olive)
    fold([(-69,43,287),(0,93,477),(69,43,287)],(0,94,389),charcoal,ink)
    for s in [-1,1]:
        fold(reflect(s,[(21,91,338),(51,87,314),(43,58,264),(0,78,304)]),
            (s*31,102,299),rush,sage)
        fold(reflect(s,[(34,49,254),(75,54,306),(58,76,318),(79,68,335),
           (0,83,425),(16,91,344)]),(s*44,96,324),waistcoat,pin,pin,2)
        tuft('Coat tails',waistcoat,reflect(s,[(58,44,393,34),(47,53,436,44),
            (71,44,494,41),(95,29,544,3)]),pin)
    fold([(-12,98,314),(0,97,309),(12,98,314),(8,98,343),(17,102,392),
          (0,101,403),(-17,102,392),(-8,98,343)],(0,109,334),ink,coalblack)
    fold([(-87,69,363),(-74,83,334),(-62,79,347),(-48,83,332),(-45,91,366)],
         (-61,86,356),rush,canvas)
    bead('Waistcoat',waistcoat,0,63,421,37,31,67)
    for j in range(4):stud('Button',brass,-5,93-(j-1.3)**2*1.5,394+j*24,6)
    for j in range(16):
        t=j/15
        ring('Watch chain',brass,-7-t*67,92+7*t-38*t*t,450+33*sin(pi*t),4.5,1.6,11)
    block('Strap',waistcoat,0,-62,444,116,14,23,7)
    for s in [-1,1]:stud('Button',brass,s*47,-71,444,6)
    m.active='Pelvis'
    bead('Seat',waistcoat,0,0,508,89,64,54)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        x=61*s
        m.active='Thigh'+tag
        row_ring('Pants',waistcoat,[(44*s,0,484,42,56),(48*s,2,531,53,54),
                (51*s,7,563,46,53),(x,1,618,51,56),(x,6,660,43,49)])
        m.active='Shin'+tag
        turn('Trouser',waistcoat,[(614,43,54),(637,49,55),(671,44,47),
             (702,51,56),(719,47,53),(739,52,56),(757,47,52)],x,4)
        loop_belt('Cuff',ink,x,2,743,764,48,57)
        m.active='Foot'+tag
        workboot(s,x,0,.81,peat,'work',peat,-14)
        bicep(s,tag,waistcoat,a,b,1.06)
        forearm(s,tag,waistcoat,b,c,1.02)
        p=len(m.parts)
        m.active='Elbow'+tag
        cylinder('Shirt',sage,s*153,49,510,534,31)
        rim('Lip',waistcoat,s*153,49,515,37,37,6)
        rotate(p,(s*153,49,522),'X',23)
        m.active='Wrist'+tag
        hand(s,s*153,55,532,.87,fall,closed=True)
    present('Shapeshifter')

if name=='shapeshifter':shapeshifter()
