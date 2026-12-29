"""Figures of the Gatorglass Vault. Paper folds and clockwork joints."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
from river_kings import *

paper=skin('Paper','e6c49c',.05,.73,'ffefc5',69,.4)
vellum=skin('Paper white','ffedc7',.08,.65,'fffadd',72,.39)
parchment=skin('Crease','be9566',.06,.65,'ffda94',65,.47)
gilt=skin('Gilt edge','d99133',.47,.31,'ffda6d',43,.71)

def fold(points,center,tint=paper,ridge=parchment,edge=None,width=1.66,offset=(0,-6,0)):
    """Tented paper polygon. A second, inset peak closes the back."""
    vertices=[pos(*p) for p in points]
    vertices.extend((pos(*center),pos(*(Vector(center)+Vector(offset)*3.85))))
    n=len(points)
    faces=[]
    for j in range(n):
        a=j;b=(j+1)%n
        faces.extend([(a,b,n),(b,a,n+1)])
    part=m.mesh('Fold',tint,vertices,faces,smooth=False)
    if ridge:
        for p in points:pill('Crease',ridge,p,center,width*.55,6)
    if edge:
        for p,q in zip(points,points[1:]+points[:1]):pill('Leaf edge',edge,p,q,width,6)
    return part

def four_point(x,y,v,w,h,tint=paper,accent=gilt,depth=25,axis=1):
    a=Vector((x,y,v))
    center=(x,y+depth*axis,v)
    pts=[(x+w*sin(t)*(1 if j%2==0 else .43),y,v+h*cos(t)*(1 if j%2==0 else .43))
        for j in range(8) for t in [j*pi/4]]
    return fold(pts,center,tint,accent,offset=(0,-axis*depth*.39,0))

def samurai():
    m.active='Head'
    bead('Shade',coffee,0,0,174,81,68,79,12)
    for s in [-1,1]:
        stud('Glint',spark,s*21,67,189,5.19)
        stud('Core',pale,s*21,71,188,2.44)
    # Fold the temple facings around the sides of the hood.
    for s in (-1,1):
        fold(reflect(s,[(41,64,105),(59,9,82),(76,-33,166),(58,11,230),
            (43,59,208)]),(89*s,41,157),vellum,parchment,parchment,offset=(-6*s,0,0))
        fold(reflect(s,[(38,72,140),(53,13,108),(71,26,201),(36,82,168)]),(76*s,59,139),
            paper,parchment,parchment,offset=(-6*s,0,0))
    for ring,y,w,phase in [(0,-49,136,0),(1,-2,124,.38)]:
        for j in range(8):
            t=j*tau/8+phase
            r=w+9*cos(j*2)
            a=len(m.parts)
            fold([(-49,y+8,146),(-41,y,92),(0,y-19,158-r),
                 (44,y+3,95),(48,y+13,149),(0,y+19,184)],(0,y+43,93),
                 paper if ring==0 else vellum,parchment,parchment)
            rotate(a,(0,0,158),'Y',t*180/pi)
    # The front points framing the black opening of the mask.
    for s in (-1,1):
        fold(reflect(s,[(31,50,143),(67,35,98),(64,76,175),
             (99,65,246),(35,57,225)]),(53*s,101,200),vellum,parchment,parchment)
        fold(reflect(s,[(6,63,212),(44,50,206),(68,57,275),(24,50,254)]),
            (39*s,80,234),paper,parchment)
    fold([(-77,62,128),(0,57,76),(78,62,128),(0,107,192)],(0,121,129),
        vellum,parchment,gilt,2.1)
    fold([(-49,67,176),(0,106,213),(48,67,176),(41,80,230),(0,80,294),
        (-41,80,230)],(0,105,235),paper,parchment,parchment,2)
    four_point(0,-60,148,107,137,vellum,parchment,53,-1)

def surf_pattern(x,y,v,k=1):
    for row in range(3):
        for j in range(3-row):
            w=k*14
            a=x+(j-(2-row)*.5)*22*k
            z=v-11*row*k
            rope('Sumi',coffee,[(a+w*sin(t),y,z-.69*w*cos(t)) for t in
                 [(i-4)*.269 for i in range(9)]],k*1.94,n=7,steps=2)

def crane_charm(x,y,v,k=1):
    start=len(m.parts)
    fold([(-38,6,1),(0,22,-3),(35,4,-2),(0,2,16)],(0,19,6),gilt,honey)
    for s in [-1,1]:
        fold([(0,21,4),(s*21,0,-8),(s*39,6,-18),(s*19,12,9)],
               (s*21,19,2),gilt,honey)
    fold([(-27,1,-10),(-48,0,-19),(-42,0,-8)],(-41,4,-13),gilt,honey)
    fold([(-21,12,-1),(0,0,-38),(13,12,-1)],(0,20,-1),gold,honey)
    for obj in m.parts[start:]:
        for vert in obj.data.vertices:
            vert.co=pos(x,y,v)+k*(vert.co-pos(0,0,0))

def paper_guard(s,tag):
    m.active='Shoulder'+tag
    x=s*107
    bead('Joint',parchment,x,0,322,49,49,49,9)
    a=len(m.parts)
    turn('Pauldrons',paper,[(271,31,32),(316,63,66),(365,84,69)],x,0,8)
    rim('Band',gilt,x,0,365,84,69,4)
    fold(reflect(s,[(46,49,289),(159,39,247),(139,63,355),(83,79,334)]),(105*s,96,310),
        vellum,parchment,gilt)
    fold(reflect(s,[(121,51,333),(159,39,247),(196,41,320),(161,56,353)]),
         (154*s,71,317),vellum,parchment,gilt)
    surf_pattern(s*151,72,322,.612)
    rotate(a,(x,0,323),'Y',s*6)
    for j in range(2):
        a=len(m.parts)
        if j:m.active='Elbow'+tag
        v=341+65*j
        q=s*(136+26*j)
        turn('Bracer',paper,[(v,38,44),(v+51,45,52),(v+101,62,62)],q,12*j,8)
        fold(reflect(s,[(97+23*j,33,v+9),(166+27*j,31,v+11),(203+21*j,46,v+98),
             (148+25*j,52,v+76),(93+26*j,45,v+97)]),(s*(141+j*26),72+j*11,v+51),
             vellum if j else paper,parchment,parchment)
    m.active='Wrist'+tag
    turn('Cuff',vellum,[(477,34,42),(511,39,49),(535,41,46)],s*179,38,7)
    hand(s,s*183,36,520,1,gilt)

def hakama():
    m.active='Pelvis'
    turn('Hakama',parchment,[(401,78,71),(443,82,72),(506,114,95),(604,126,103),
         (663,146,108)],n=11)
    for s in [-1,1]:
        for j in range(2):
            a=len(m.parts)
            fold(reflect(s,[(3,69,432),(76,45,447),(177,77,691),
                 (44,108,663)]),(s*79,134,601),paper,parchment,gilt,3)
            surf_pattern(s*117,114,656,1.02)
            if j:rotate(a,(0,0,511),'Z',180)
        for j in range(2):
            a=len(m.parts)
            fold(reflect(s,[(43,51,429),(88,-36,430),(158,-16,592),
                (68,118,558)]),(s*107,68,511),vellum,parchment,gilt,2)
            if j:rescale(a,(0,0,430),(1.03,1.027,.62))
        fold(reflect(s,[(9,85,449),(42,44,431),(92,87,688),(0,141,650)]),
             (s*43,143,599),paper,parchment,gilt)
    fold([(-34,73,431),(-13,76,437),(52,147,605),(-23,158,653)],(16,157,573),
         vellum,parchment,gilt,2.2)
    fold([(-71,-86,431),(69,-86,431),(73,-117,633),(0,-97,708),(-76,-117,633)],
        (0,-129,619),paper,parchment,gilt,3,offset=(0,13,0))
    loop_belt('Obi',charcoal,0,0,407,453,94,87)
    for j in range(3):
        rim('Silk',coalblack,0,0,411+j*17,93,85,7,
            lambda x,y,v,t:(x,y,v+6*sin(t*2+j)))
    bead('Knot',dark,16,86,429,25,16,16,11)
    for j in [0,1]:
        rope('Sash',coalblack,[(27,94,428,14),(42+j*16,101,467,13),
              (44+j*26,119,525-j*18,14)],n=7,depth=.33)
    rope('Thread',gilt,[(-19,88,418),(-19,112,450),(-19,139,503)],2.54)
    for j in range(8):stud('Chain',gilt,-19,92+j*6,418+11*j,3.34)
    crane_charm(-19,130,503,1.12)

def paper_master():
    shoulder=(101,0,311);elbow=(149,11,408);wrist=(183,36,519)
    skeleton(hips=469,chest=399,neck=237,shoulder=shoulder,elbow=elbow,
       wrist=wrist,hip=67,knee=(81,7,647),ankle=(92,0,769),style='spell')
    samurai()
    m.active='Ribcage'
    turn('Cape',vellum,[(257,84,74),(320,101,83),(387,87,76)],n=8)
    turn('Kimono',paper,[(207,61,56),(249,99,71),(301,112,75),(405,90,73),
         (441,75,61)],n=11)
    for s in [1,-1]:
        fold(reflect(s,[(-77,51,239),(-105,62,306),(30,81,406),(76,78,422)]),
           (7*s,86 if s==1 else 94,351),vellum,parchment,parchment)
    for j in range(3):
        four_point(0,-84,280+j*77,51,57,vellum,parchment,43,-1)
    hakama()
    for j in range(2):four_point(0,-107-j*21,491+j*82,60,71,vellum,parchment,45,-1)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        paper_guard(s,tag)
        m.active='Thigh'+tag
        turn('Breeches',paper,[(441,51,53),(582,72,73),(663,76,81),(715,54,61)],s*79,6,9)
        m.active='Shin'+tag
        turn('Greaves',vellum,[(594,62,69),(641,78,83),(714,57,61),(763,41,42)],s*83,7,8)
        for j in range(5):
            a=len(m.parts)
            fold(reflect(s,[(38,61,628),(114,71,623),(127,57,717),(42,67,701)]),
                (s*85,93,675),paper,parchment,parchment)
            rotate(a,(s*83,1,660),'Z',j*72)
        m.active='Foot'+tag
        workboot(s,92*s,0,1,vellum,'plain',paper,-9)
        m.keys['Thigh'+tag]=[(f,(x*.51,y,z),offset) for f,(x,y,z),offset in m.keys['Thigh'+tag]]
        m.keys['Shin'+tag]=[(f,(x*.54,y,z),offset) for f,(x,y,z),offset in m.keys['Shin'+tag]]
    present('Origami Master')

if name=='origamiMaster':paper_master()

def timepiece(x,y,v,k=1):
    start=len(m.parts)
    disk('Watch',brass,x,y,v,27,13,26)
    disk('Face',canvas,x,y+7,v,22,4,25)
    ring('Lip',gold,x,y+9,v,23,3)
    for j in range(12):
        t=j*tau/12
        pill('Index',coffee,(x+16*sin(t),y+10,v-16*cos(t)),
             (x+20*sin(t),y+10,v-20*cos(t)),1.38,6)
    pill('Hour',coffee,(x,y+11,v),(x+8,y+11,v-6),1.87,6)
    pill('Minute',coal,(x,y+13,v),(x-6,y+13,v+14),1.36,6)
    stud('Pin',bronze,x,y+14,v,3)
    ring('Loop',brass,x,y,v-30,5,2.4)
    rescale(start,(x,y,v),k)

def gear(x,y,v,r,n):
    disk('Boss',brass,x,y,v,r*.37,13,20)
    ring('Rim',brass,x,y,v,r,7)
    for j in range(n):
        a=len(m.parts)
        block('Tooth',brass,x,y,v-r-6,r*.23,11,16,1.36)
        if j%3==0:pill('Spoke',gold,(x,y,v),(x,y,v-r),4)
        rotate(a,(x,y,v),'Y',j*360/n)
    stud('Spindle',gold,x,y+6,v,9)

def professor(tone,shadow,silver,hat):
    m.active='Head'
    bead('Hair',charcoal,0,-17,192,70,68,50,25)
    row_ring('Face',tone,[(0,0,148,49,48),(0,2,177,57,59),(0,5,196,55,62),
        (0,6,216,51,58),(0,4,224,49,57),(0,12,238,42,50),
        (0,19,251,36,48),(0,31,269,29,42),(0,45,282,21,35),
        (0,58,296,13,19),(0,64,299,5,12)],32)
    for j in range(9):
        t=(j-4)*.39
        x=56*sin(t);y=-39-33*cos(t)
        tuft('Swept back',silver,[(x*.61,y*.72,163,15),(x,y,192,19),
            (x,y-5,224,14),(x*.71,y-6,245,4)],tin,(sin(t),-cos(t),0))
    for s in [-1,1]:
        for j in range(5):
            tuft('Wings',silver,reflect(s,[(32,33,151+j*13,12),(53,22,173+j*10,19),
                (68,-17,190+j*10,15),(74,-44,183+j*10,10),(80,-66,160+j*10,.61)]),tin,(s,.54,0))
        bead('Temple',tone,49*s,26,215,14,17,26)
        a=len(m.parts)
        bead('Ear',shadow,59*s,2,212,13,14,24)
        tuft('Pinna',tone,reflect(s,[(59,10,225,6.4),(71,11,203,9),
             (65,12,195,7),(54,15,207,2.8)]))
        rotate(a,(s*60,8,212),'Z',s*29)
        bead('Cheekbone',tone,s*32,45,223,19,20,16,17)
        tuft('Brow',silver,reflect(s,[(8,69,197,5),(21,66,186,9),
            (39,64,174,8),(53,42,175,.4)]),tin)
        rope('Bag',shadow,reflect(s,[(19,63,222),(30,66,226),(45,57,221)]),2.28)
        rope('Crow feet',shadow,reflect(s,[(26,57,223),(38,64,231),(44,57,228)]),1.3)
        rope('Grin',coffee,reflect(s,[(0,69,254,5),(19,69,250,6),
                (29,68,243,5),(43,55,228,.78)]),n=9)
        for j in range(5):
            a=len(m.parts)
            block('Tooth',ivory,s*(j*6+3),73-.31*j*j,253-.67*j*j,5.58,3.8,7.5,1.14)
            rotate(a,(s*(j*6+3),73,253-.67*j*j),'Y',-s*j*7)
        x=23*s
        ring('Glasses',brass,x,75,209,14,3.5)
        disk('Tinted glass',shell,x,74,209,12.94,3)
        bead('Lens',shell,x,75,209,12,6,12,23)
        stud('Reflection',ivory,x+4,80,204,2.38)
        rope('Arms',brass,reflect(s,[(36,73,207),(51,55,202),(62,17,207),(62,4,212)]),2.85)
    rope('Arch',brass,[(-10,76,207),(0,81,203),(10,76,207)],3)
    rope('Nose',shadow,[(0,68,211,12),(0,84,222,15),
        (0,103,230,12),(0,114,241,9),(0,117,250,3)],n=18)
    for s in [-1,1]:
        bead('Wing',tone,s*11,77,224,8,10,8,13)
        stud('Nostril',boots,s*9,85,230,3.71)
    for j in range(-2,3):
        tuft('Goatee',silver,[(6*j,72,283,7),(j*5,84,302,7),(j*3,94,319,6),
            (j*1.2,98,335-abs(j)*3,.37)],steel)
    start=len(m.parts)
    topper(0,0,166,82,81,143,hat,coalblack)
    for part in m.parts[start:]:
        for vt in part.data.vertices:
            p=vt.co
            if p.z<273:
                p.z+=max(0,1-(p.z-251)/25)*abs(p.x)*.093

    x=-60
    cylinder('Gauge',bronze,x,23,70,142,16)
    for z in (74,83,119,133):rim('Band',brass,x,23,z,17,17,2.41)
    timepiece(x,41,91,.65)
    timepiece(x+15,41,70,.47)
    pill('Key',brass,(x,23,112),(-108,23,112),5)
    for j in [-1,1]:ring('Winder',brass,-115,23,112+j*11,12,4)
    rope('Hose',copper,[(-59,24,80),(-47,-7,62),(-38,-12,37),(-54,8,28),
          (-64,24,44),(-59,21,80)],3)

def clockwork(coat):
    block('Pack',bronze,0,-65,396,106,59,101,12)
    block('Inset',coffee,0,-92,396,91,12,89,5)
    cylinder('Tank',brass,46,-79,343,447,15)
    for v in (351,369,431,443):rim('Flange',bronze,46,-79,v,16,16,4.3)
    rope('Coolant',copper,[(46,-79,444),(46,-76,461),(32,-76,468),
          (14,-75,468),(8,-75,455),(9,-75,433)],7.9)
    for j,(x,z,r) in enumerate([(0,392,26),(-38,423,10),(-38,361,11)]):
        a=len(m.parts)
        flex('Spring'+str(j),'Ribcage',(x,-108,z),
            [(frame,(0,(frame-1)*(1.25 if j==0 else -1.875),0)) for frame in range(1,266,24)])
        gear(x,-107,z,r,18 if not j else 12)
        rotate(a,(x,-107,z),'X',180)
    m.active='Ribcage'
    block('Strap',coat,0,-63,506,78,18,19,5)
    for s in [-1,1]:stud('Button',gold,26*s,-77,507,5.8)

def professor_coat(coat,trim,waistcoat,tie):
    m.active='Ribcage'
    turn('Waistcoat',waistcoat,[(247,35,42),(282,61,41),(311,69,46),(362,56,41),
        (422,44,36),(468,50,45),(501,49,49)],n=33)
    for s in [-1,1]:
        fold(reflect(s,[(44,13,353),(-6,50,399),(-9,55,481),(21,54,507),(43,17,464)]),
          (s*34,44,440),waistcoat,boots)
        rope('Braiding',hide,reflect(s,[(33,26,316),(29,47,361),(0,54,396)]),1.65)
    for j in range(3):stud('Button',brass,-8,55,405+j*27,6.2)
    for j in range(4):
        def flounce(x,y,v,t):return x*(1+.119*sin(t*6)),y+6*sin(t*6),v+6*cos(t*6+.2*j)
        turn('Cravat',tie,[(282+22*j,15,16),(303+22*j,25,14),(317+22*j,37-j*6,21)],
            y=41+6*(3-j),n=46,warp=flounce)
    for s in [-1,1]:
        fold(reflect(s,[(31,39,326),(46,10,278),(94,-20,246),
            (54,-54,224),(4,-46,240)]),(s*52,26,271),coat,trim,trim,3)
        fold(reflect(s,[(36,37,291),(70,27,328),(54,41,361),(33,58,408)]),
            (s*38,59,328),coat,trim,trim,2)
    panel_rows=[]
    for j in range(13):
        t=j/12
        a=.72+.25*cos(t*tau)
        w=58+13*abs(t-.68)+13*sin(1.38*pi*t)
        d=49+17*sin(pi*t)
        panel_rows.append([(w*sin(q),d*cos(q),281+181*t)
            for q in [a+(tau-2*a)*i/40 for i in range(41)]])
    panel('Coat',coat,panel_rows)
    for j in (0,-1):
        rope('Edge',trim,[row[j] for row in panel_rows],3)
        for i in (8,10,12):stud('Snap',gold,*panel_rows[i][1 if j==0 else -2],4.79)
    rope('Chain',brass,[(7,59,440),(-4,60,456),(-24,57,466),(-39,57,451)],1.63)
    for j in range(9):stud('Bead',gold,-5*j+7,61,441+19*sin(j*.36)+j*.85,2.11)
    timepiece(-33,59,480,.69)
    clockwork(coat)
    loop_belt('Binding',coat,0,0,416,441,51,49)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        flex('Coat'+tag,'Pelvis',(s*41,0,461),[(1,0),(18,2),(49,0),(55,-16+s*14),
             (61,-3),(67,-16-s*14),(73,0),(79,-9*s),(89,0),(98,-11),(103,-8*s),
             (113,0),(125,-9),(145,0),(149,-11),(157,0),(162,-5),(177,0),(189,-22),
             (201,0),(213,-14),(221,8),(231,0),(233,0),(245,-14),(265,0)])
        rows=[]
        for j in range(16):
            t=j/15
            w=54+63*t
            d=55+36*t
            v=430+328*t
            rows.append([(s*w*sin(q),d*cos(q)-18*t,v+10*sin(5*q)*t)
                 for q in [.57+.4*t+u*(2.56-.42*t)/24 for u in range(25)]])
        panel('Skirts',coat,rows)
        for j in (0,-1):rope('Edge',trim,[p[j] for p in rows],3.18)
        rope('Edge',trim,rows[-1],3.19)

def tom():
    coat=skin('Plum','601946',.09,.56,'c74884',51,.63)
    trim=skin('Welt','89205d',.08,.57,'d16fb0',47,.56)
    waistcoat=skin('Port','351f25',.06,.58,'745049')
    tie=skin('Ruffles','c1919f',.04,.69,'ffeae7')
    silver=skin('Silver fox','c4aa87',.08,.56,'f7e3c3')
    hat=skin('Violet','2e2445',.04,.57,'8e72ad',35,.44)
    shoulder=(71,0,303);elbow=(99,-4,399);wrist=(138,31,489)
    skeleton(hips=481,chest=410,neck=249,shoulder=shoulder,elbow=elbow,wrist=wrist,
        hip=23,knee=(27,8,636),ankle=(24,0,780),style='claws')
    professor(clay,blush,silver,hat)
    professor_coat(coat,trim,waistcoat,tie)
    for s,tag in ((1,'.R'),(-1,'.L')):
        bicep(s,tag,coat,shoulder,elbow,.754)
        m.active='Shoulder'+tag
        rope('Piston',copper,reflect(s,[(84,19,314),(107,22,332),(113,21,355),
                  (116,14,374),(121,12,410)]),5.9)
        loop_belt('Brace',brass,s*115,18,348,365,11,12)
        forearm(s,tag,coat,elbow,wrist,.85)
        m.active='Elbow'+tag
        rope('Piston',copper,reflect(s,[(121,12,400),(132,13,414),(152,29,432),(159,37,478)]),5.4)
        x=s*138
        start=len(m.parts)
        loop_belt('Cuff',coat,x,29,445,493,29,33)
        for z in [447,489]:rim('Band',trim,x,29,z,30,34,3.11)
        block('Clip',brass,x+s*24,45,459,24,21,17,4)
        rotate(start,(x,29,489),'Y',-s*19)
        rotate(start,(x,29,489),'X',17)
        m.active='Wrist'+tag
        loop_belt('Joint',brass,x,31,488,508,19,20)
        start=len(m.parts)
        bead('Palm',iron,x,31,517,21,27,29)
        block('Palm plate',brass,x+s*19,31,518,12,43,31,4)
        for j in range(4):
            y=31+(j-1.5)*13.6
            dv=3.43*abs(j-2)
            points=[(x,y,533-dv),(x+5*s,y,553-dv),(x-3*s,y+1,575-dv),(x-17*s,y+3,587-dv)]
            for k,(p,q) in enumerate(zip(points,points[1:])):
                pill('Clockwork finger',brass if k!=1 else bronze,p,q,6.21,9)
                stud('Hinge',iron,*p,7.61)
                stud('Pin',gold,p[0]+s*6,p[1],p[2],2.63)
        for p,q in [((-10,18,518),(-25,26,532)),((-25,26,532),(-30,30,552))]:
            a,b=[(x+s*h,31+f,z) for h,f,z in (p,q)]
            pill('Thumb',brass,a,b,8.3)
            stud('Pin',iron,*a,9)
        rotate(start,(x,31,507),'Z',s*39)
        m.active='Thigh'+tag
        rope('Trousers',waistcoat,reflect(s,[(22,1,469,29),(27,1,515,32),(29,6,574,28),(28,9,641,22)]),n=20)
        m.active='Shin'+tag
        turn('Trousers',waistcoat,[(616,22,21),(639,23,28),(680,25,31),
            (718,23,29),(759,21,26),(783,24,29)],27*s,4)
        for z in (633,645,759,774):
            rim('Fold',dark,s*27,4,z,22,27,3)
        m.active='Foot'+tag
        a=len(m.parts)
        workboot(s,s*26,0,.586,coalblack,'plain',tip=-35)
        spike('Toe',coalblack,(s*45,44,819),(s*102,107,831),20,(0,4,3))
        rescale(a,(s*26,0,836),(.89,1,1.02))
    present('Tinkering Tom')

if name=='tinkeringTom':tom()
