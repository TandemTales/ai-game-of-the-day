"""Cloth, leather, wings and poison. Build with -- grimma / scarlett / fairy."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
from brawlers import *

def riding_boot(s,x,mat,tint,accent=brass,wing=None):
    tag='.R' if s>0 else '.L'
    m.active='Shin'+tag
    start=len(m.parts)
    turn('Calf',mat,[(589,29,36),(594,36,39),(611,37,40),(643,35,39),
          (661,31,34),(689,27,33),(714,25,28),(725,24,26),(741,23,27)],x,-4,24)
    rim('Rim',tint,x,-4,597,37,40,2.4)
    for j,v in enumerate([645,699]):
        a=len(m.parts)
        w=40-j*8
        loop_belt('Strap',tint,x,-4,v-11,v+11,w,w+3,22)
        for q in (v-11,v+11):rim('Trim',mat,x,-4,q,w,w+3,2)
        buckle(x,1+w,v,12.5,12,accent)
        rotate(a,(x,-4,v),'Z',-s*27)
        rotate(a,(x,-4,v),'Y',s*6)
    if wing:
        a=len(m.parts)
        for q in (-1,1):
            pts=[(x,42,644),(x+q*22,35,611),(x+q*38,8,558),
                 (x+q*8,36,582),(x,42,595)]
            shaped_face('Guard',tint,pts,2,12)
            rope('Edge',accent,pts[2:]+pts[:1],2.34)
            tuft('Leaf',wing,[(x+q*3,44,629,1),(x+q*10,40,611,8),
                 (x+q*21,31,598,6),(x+q*27,25,584,.6)])
        rotate(a,(x,0,600),'Z',s*-11)
    rotate(start,(x,0,694),'Y',-s*6)
    m.active='Foot'+tag
    start=len(m.parts)
    workboot(s,x+5*s,-4,(.697,.746,.63),mat,'plain',tint,-8)
    turn('Ankle',mat,[(717,23,25),(722,26,29),(733,24,28),(740,27,31),
        (743,28,30),(754,24,27),(776,28,31),(787,29,32)],x+5*s,-5,23)
    for v in [739,759]:rim('Fold',tint,x+5*s,-5,v,26,29,4.11)
    for z in [774,789]:
        a=len(m.parts)
        loop_belt('Instep',tint,x+5*s,7,z-7,z+8,30,40)
        rotate(a,(x,7,z),'X',-29)
    block('Heel',mat,x+4*s,-26,817,59,49,38,8)

def breeches(s,tag,mat,accent,k=1):
    m.active='Thigh'+tag
    def folds(x,y,v,t):
        return (x+.84*sin(4*t),y+1.51*cos(4*t+v/14),v+8*sin(t*3+v*.042))
    row_ring('Breeches',mat,reflect(s,[(36,-4,347,45*k,49),(39,-5,375,48*k,56),
        (40,0,405,47*k,52),(45,0,454,41*k,48),(55,3,507,36*k,43),
        (60,6,534,31*k,39),(61,7,554,29*k,35),(63,6,571,26*k,31),
        (65,4,584,26*k,30)]),25,folds)
    seam('Seam',accent,reflect(s,[(80,4,381),(84,4,418),(85,2,450),
        (88,2,484),(89,1,512),(89,2,535),(88,4,563)]),1.8,True)
    m.active='Shin'+tag
    row_ring('Knee',mat,reflect(s,[(59,5,526,21*k,29),(60,5,542,30*k,34),
        (61,5,553,29*k,33),(62,4,561,32*k,35),(63,2,567,31*k,36),
        (65,0,576,28*k,33),(68,-2,589,33*k,35),(70,0,612,31*k,33)]),28,folds)

def jacket(mat,trim,detail,high=True,zipper=False,neck=138):
    m.active='Ribcage'
    if high:
        turn('Funnel neck',mat,[(neck,26,29),(neck+5,32,32),(neck+14,30,33),(neck+22,32,32),
            (neck+30,33,35),(neck+42,49,39),(neck+55,49,39)],0,0,27)
        for v in (neck+9,neck+18):rim('Fold',trim,0,0,v,31,33,2.3)
    turn('Jacket',mat,[(151,30,36),(160,49,41),(168,67,45),(181,70,49),(200,64,57),
        (219,62,64),(231,61,61),(245,57,54),(255,54,48),(277,47,40),
        (291,46,41),(305,48,43),(324,56,44),(340,62,48),(355,69,47)],0,0,38)
    for s in (-1,1):
        bead('Shaped leather',mat,s*24,32,218,36,36,34,26)
        seam('Panel',trim,reflect(s,[(31,36,162),(47,41,193),(54,50,218),
             (49,44,241),(39,37,254),(32,32,293),(38,35,324),(41,39,343)]),2.1)
        seam('Back',trim,reflect(s,[(4,-37,167),(45,-43,194),(54,-32,216),
             (44,-36,252),(29,-35,287),(36,-37,324)]),1.98)
    seam('Back seam',trim,[(0,-44,169),(0,-52,181),(0,-65,214),
              (0,-50,253),(0,-42,278),(0,-46,330)],1.97)
    path=[(0,46,175),(0,55,195),(0,64,220),(0,56,242),
          (0,44,266),(0,43,299),(0,45,320),(0,55,345)]
    rope('Closure',detail,path,3.5 if zipper else 2.56)
    if zipper:
        for x,y,v in smooth(path,5):pill('Zipper tooth',chrome,(-3,y+3,v),(3,y+3,v),1.3,6)
        ring('Zip pull',steel,0,60,199,6.42,2.2)
    else:
        for y,v in [(59,198),(66,215),(64,231),(53,249),(46,265),(42,282),(42,301)]:
            stud('Button',detail,0,y+3,v,3.2)

def plague_mask(mat,rim_tint,metal,plume,red):
    m.active='Head'
    bead('Helmet',mat,0,-10,76,44,61,62,32)
    loop_belt('Rim',rim_tint,0,-10,60,69,45,63,34)
    for j in range(9):
        a=j*tau/9
        path=[]
        for k in range(9):
            b=k*pi/16
            path.append((45*sin(a)*sin(b),-10+61*cos(a)*sin(b),76-63*cos(b)))
        rope('Seam',rim_tint,path,2.47,7,2)
        stud('Rivet',brass,*path[7],3)
    rim('Binding',metal,0,-10,53,42,57,2.49)
    bead('Hood',rim_tint,0,-13,117,32,37,36)
    m.oval('Beak',metal,[(0,y,420-v,w,h) for y,v,w,h in [
         (0,86,33,46),(27,82,41,44),(43,81,42,41),(55,84,34,39),
         (63,94,25,31),(83,105,18,22),(99,121,13,17),(111,139,8,12),(117,155,4,7),(119,163,1,.66)]],33)
    for s in [-1,1]:
        a=len(m.parts)
        disk('Eye',coffee,21*s,57,81,16,13)
        ring('Eye rim',brass,21*s,64,81,13,2.37)
        bead('Goggle',bronze,21*s,64,81,10.52,6,10.4,18)
        bead('Glint',honey,25*s,68,77,2.61,1.6,3.1)
        rotate(a,(21*s,55,81),'Z',-s*32)
        rope('Shield border',rim_tint,reflect(s,[(0,33,39),(29,34,50),(41,35,78),
          (36,43,100),(20,71,111),(13,90,123),(6,109,145),(0,119,162)]),2.88)
        for p in [(33,49,63),(37,46,81),(30,58,93),(18,81,108),(12,97,119)]:
            stud('Stud',steel,s*p[0],*p[1:],1.83)
        for j in range(3):
            tuft('Hair',red,[(s*34,-15+j*7,61,6),(s*(44-j*2),-9+j*10,100,8.5),
              (s*(37+j*2),3+j*7,126,6),(s*(55-9*j),14+j*10,130+j*17,.6)],plume)
    rope('Spine',steel,[(0,33,38),(0,55,41),(0,70,68),(0,86,86),(0,103,109),
             (0,113,133),(0,119,163)],1.52)
    flex('Feathers','Head',(-11,-58,83),[(1,0),(15,(4,-5,4)),(35,(-3,3,-1)),(49,0),
        (55,-17),(61,1),(67,-22),(73,0),(79,(-21,1,13)),(86,5),(89,0),(98,14),
        (103,(-31,-19,14)),(113,0),(125,-36),(145,0),(149,19),(157,0),
        (162,-11),(173,-8),(177,0),(189,-36),(201,0),(213,-31),
        (221,(-32,-46,-72)),(231,(-27,-53,-88)),(233,0),(245,8),(259,-3),(265,0)])
    bead('Knot',red,-23,-58,78,28,27,26)
    for j in range(13):
        a=j*.52
        x=-59+sin(a)*35
        y=-138+27*cos(a)
        v=77+48*sin(a)+4*j
        tuft('Flume',red if j%3 else carmine,[(-19,-63,82,8),(-38+sin(a)*21,-84,76+33*sin(a),17),
            (x,-111,59+38*sin(a),16-j*.29),(x*1.25,y,69+42*sin(a)+j*2.3,9),
            (x*1.33,y-13,v,.5)],plume,axis=(cos(a),0,sin(a)))
    for j in range(6):
        x=-53+16*j
        tuft('Plume',red if j%2 else carmine,[(-21,-67,71,13),(x*.87,-99,97,15),
            (x,-115,128,17),(x+5*sin(j*3.4),-114,165-j*5,11),(x-15+13*sin(j*2),-99,217-j*10,.52)],plume,axis=(0,-1,0))

def watcher_axe(mat,red):
    x=154;y=30
    start=len(m.parts)
    cylinder('Haft',boots,x,y,395,572,12)
    for j in range(15):
        rim('Grip',russet,x,y,403+j*8,12,12,1.91,lambda a,b,v,t:(a,b,v+4*sin(t)))
    for v,r in [(393,15),(405,14),(523,16)]:
        cylinder('Pommel',brass,x,y,v,v+11,r)
        rim('Edge',bronze,x,y,v+1,r,r,2.2)
    pts=[(50,-63),(45,-28),(36,-15),(22,-18),(10,-32),(-3,-16),(-27,-7),
         (-40,-15),(-35,29),(-19,27),(-2,29),(24,42),(44,64),(57,35),(65,2),(60,-31)]
    base=564
    def panel(title,tint,pts,depth,scale=1):
        shaped_face(title,tint,[(x+a*scale,y+depth,base+b*scale) for a,b in pts],2,depth*2)
    panel('Axe head',mat,pts,12)
    panel('Edge',steel,[(50,-63),(44,-31),(43,4),(44,64),(57,39),(65,2),(60,-35)],9)
    panel('Inlay',red,[(39,-22),(28,-10),(13,-16),(7,-25),(0,-10),(-27,1),(-31,-2),
                      (-28,20),(-7,18),(23,26),(33,35),(36,11)],13)
    for j in [-1,1]:
        b=y+j*14
        rope('Eye socket',brass,[(x+a,b,base+c) for a,c in [
            (-17,6),(-3,-3),(13,-3),(27,6),(12,14),(-2,15),(-17,6)]],2.1)
        bead('Eye',honey,x+5,b,base+6,9,4,8)
        bead('Iris',coffee,x+5,b+4*j,base+6,2.61,2,7)
    rotate(start,(x,30,440),'Y',-14)
    rotate(start,(x,30,440),'Z',-26)
    rotate(start,(x,30,440),'X',13)

def split_coat(mat,edge,trim,lining):
    for s,tag in ((1,'.R'),(-1,'.L')):
        # Each coat-tail is a cloth panel with a tapered curved edge and
        # separate leg-following weights. Drape cups the rear hip.
        flex('Train'+tag,'Pelvis',(s*46,-29,331),[(1,0),(26,-2),(49,0),
             (55,-23-13*s),(61,-7),(67,-23+13*s),(73,0),(79,-14-9*s),
             (89,0),(97,-2),(103,-21+13*s),(113,0),(119,-6),(125,-27),
             (145,0),(149,-13),(157,0),(162,-26+8*s),(173,-24+8*s),(177,0),
             (189,-40+15*s),(201,0),(206,-17),(217,16),(222,22),(229,21),(233,0),
             (246,-3),(265,0)])
        rows=[]
        for j in range(19):
            row=[]
            t=j/18
            a=.37+t*2.52
            y=cos(a);x=s*sin(a)
            height=710-202*max(y,0)**3-62*sin(t*pi*2)**2-28*t
            for k in range(11):
                f=k/10
                w=63+96*f**.97
                d=49+78*f
                r=1+(.019+.026*f)*cos(a*17)
                row.append((x*r*w+28*s*f*max(y,0),d*y*r-64*f*f,326+(height-326)*f))
            rows.append(row)
        verts=[pos(*p) for row in rows for p in row]
        front=len(verts)
        verts.extend([p.lerp(Vector((0,-33,p.z)),.043) for p in verts[:]])
        faces=[]
        for i in range(18):
            for j in range(10):
                a=i*11+j
                face=(a,a+1,a+12,a+11)
                faces.extend([face,tuple(v+front for v in reversed(face))])
        edgepath=[i*11 for i in range(19)]+list(range(199,209))+[i*11+10 for i in reversed(range(18))]+list(reversed(range(1,10)))
        for a,b in zip(edgepath,edgepath[1:]+edgepath[:1]):faces.append((a,b,b+front,a+front))
        m.mesh('Coat-tail',lining,verts,faces,smooth=True)
        rope('Gilt braid',trim,rows[0],2.43,8,3)
        rope('Gilt braid',trim,rows[-1],2.43,8,3)
        rope('Hem',trim,[row[-1] for row in rows],2.93,8,3)
        for i in (5,9,15):stud('Fastener',brass,*rows[i][-1],4.3)
    m.active='Pelvis'
    turn('Apron',mat,[(317,60,48),(329,67,57),(347,79,62),
                 (380,90,71),(399,95,76)],0,0,36)
    for s in [-1,1]:
        for i in range(2):
            path=[(9*s,62,336),(38*s,69,358+i*34),(78*s,51,384+i*32),
                (90*s,4,398+i*27),(79*s,-50,379+i*28),(47*s,-66,359+i*32),(23*s,-59,336)]
            rope('Guard plate',edge,path,18 if i==0 else 12,n=12,depth=.44)
            rope('Gilt braid',trim,[(a,b,c+13) for a,b,c in path],2.38)

def grimma():
    shoulder=(77,0,190);elbow=(111,0,281);wrist=(149,24,388)
    skeleton(hips=363,chest=303,neck=138,shoulder=shoulder,elbow=elbow,wrist=wrist,
          hip=39,knee=(62,5,553),ankle=(87,0,741),style='axe')
    mat=skin('Witch leather','30252a',.22,.51,'c49467',18,.58)
    edging=skin('Plum binding','45343b',.25,.47,'927154',31,.52)
    gunmetal=skin('Pewter','756357',.65,.42,'ffe4c6',37,.52)
    train=skin('Wine','811b2b',.07,.56,'e7442e',42,.66)
    skin_color=skin('Almond','d09874',.02,.55,'ffdfaa',31,.14)
    plague_mask(mat,edging,gunmetal,scarlet,carmine)
    jacket(mat,edging,gunmetal)
    gem(0,43,173,9,13,brass)
    for s in [-1,1]:
        rope('Harness',edging,reflect(s,[(65,27,205),(60,26,181),
               (54,6,155),(53,-19,163),(55,-38,202),(44,-42,231)]),6,n=8,depth=.65)
        stud('Strap',brass,s*53,-36,184,3.9)
    m.active='Pelvis'
    split_coat(mat,edging,brass,train)
    start=len(m.parts)
    loop_belt('Belt',boots,0,0,309,338,71,60,38)
    for v in [310,335]:rim('Seam',coffee,0,0,v,71,60,2.5)
    for j in range(11):
        t=.3+j*tau/11
        stud('Punch',coffee,71*sin(t),60*cos(t),322,2.83)
    buckle(-23,61,322,17,13,brass)
    rotate(start,(0,0,322),'Y',-11)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        start=len(m.parts)
        breeches(s,tag,mat,edging)
        riding_boot(s,s*79,mat,edging)
        rotate(start,(39*s,0,363),'Y',-s*2.5)
        m.bones['Shin'+tag]=pos(70*s,5,553)
        m.bones['Foot'+tag]=pos(103*s,0,741)
        bicep(s,tag,skin_color,shoulder,elbow,.691)
        forearm(s,tag,skin_color,elbow,wrist,.75)
        x=149*s
        start=len(m.parts)
        turn('Bracer',mat,[(340,17,21),(342,25,25),(348,24,24),
              (375,18,19),(391,19,21),(401,18,20)],x,24,25)
        rim('Edge',edging,x,24,344,24,26,2)
        loop_belt('Tie',edging,x,24,364,382,22,23)
        buckle(x+s*11,44,372,8,7,brass)
        hand(s,x+s*4,26,399,.815,mat,closed=s>0)
        rotate(start,(x,24,388),'Y',s*-14)
        rotate(start,(x,24,388),'X',6)
        if s>0:watcher_axe(gunmetal,train)
    present('Grimma the Feared')

if name=='grimma':grimma()

def side_part(skin,hair,light,iris,blush,fae=False):
    m.active='Head'
    start=len(m.parts)
    human(skin,hair,light,iris,mask=blush,eye=13,male=False,nose=.804,
          brow=1,curl=False,mouth='smile' if fae else None)
    for obj in m.parts[start:]:
        if obj.name.partition('.')[0] in ('Lid','Sclera','Iris','Pupil','Catchlight','Eyelid'):
            for p in obj.data.vertices:
                p.co.z=315+.707*(p.co.z-315)+.13*(abs(p.co.x)-19)
                p.co.y-=.28
        if fae and obj.name.startswith('Sclera'):
            obj.data.materials[0]=brass
        if obj.name.startswith('Cheek'):
            for p in obj.data.vertices:p.co.y-=5
    if not fae:
        rope('Lips',carmine,[(-13,56,137,.8),(-6,59,137,2.2),(0,60,138,2.7),(6,59,137,2.2),(13,56,137,.8)])
        bead('Lip',blush,0,58,141,8,3,2.6)
    bead('Locks',hair,0,-13,70,58,66,66,29)
    for j in range(13):
        t=(j-6)*.242
        a=57*sin(t);b=-65*cos(t)-12
        v=176+abs(j-6)*2+8*cos(t*3)+rng.uniform(-12,9)
        x=sin(t)*10
        tuft('Bob',hair,[(a*.29,b*.33,17+abs(j-6)*2,10),(a*.7,b*.78,37+abs(j-6),17),(a,b,70,21),(a+x,b-2,109,18),
           (a+x*1.7,b+6,141,15),(a+x*.2,b+3,v-7,10),(a-x*.3,b+8,v+8,.54)],light,
             axis=(sin(t),-cos(t),0))
    for s in [-1,1]:
        if fae:
            x=s*70
            # A pointed ear and two charms on each side.
            shaped_face('Ear',skin,[(s*41,10,93),(s*73,13,76),(s*62,18,102),
                         (s*62,16,111),(s*49,19,123),(s*42,19,117)],2.45,13)
            rope('Pinna',blush,reflect(s,[(52,22,114,2),(58,21,98,4),(69,16,84,1)]))
            gem(53*s,24,132,6,11,shamrock)
            stud('Earring',honey,s*52,24,121,4.1)
        for j in range(4):
            x=s*(34+j*5)
            y=18-j*8
            v=143+7*j
            tuft('Fringe',hair,[(s*25,28,32,23),(x,y+24,73,18),
                (x+s*7,y+16,101,9),(x+s*5,y+13,v-16,11),(x+s*12,y+17,v+11,.41)],light,(.55*s,.83,0))
        for i in range(4):
            dx=17*i
            tuft('Bangs',hair,[(s*5+9,24-dx,24+i,15),(s*20+11,55-i*4,47-i*5,16),
                (s*38+5,54-i*5,83-i*6,15),(s*53,36-i*3,96-i*4,8),
                (s*62,14-i*2,79-i*3,.9)],light,(s*.37,1,0))
        if fae:
            for i,(x,y,v) in enumerate([(25,46,35),(42,42,54),(55,39,77),(60,30,121),
                                  (59,29,136),(59,24,151),(48,-51,129),(52,-52,104),(39,-55,69)]):
                stud('Gold bead',gold,x*s,y,v,4.6 if i%2 else 5.64)
                stud('Shimmer',pollen,x*s,y+3.8,v-2,1.86)
    for j in range(3):
        tuft('Side sweep',hair,[(16+j*4,13,21,14),(15+j*5,51,40,19),
             (-6+j*3,61,68-j*9,17),(-32,54+j*2,89-j*12,11),(-50,34,114-j*10,.24)],light)
    for j in range(7):
        a=(j-3)*.41
        tuft('Lock',hair,[(11,11,11,7),(17+17*sin(a),20-57*sin(a),18+7*abs(a),9),
              (32+18*cos(a),20-64*sin(a),49,12),(50,5-48*sin(a),75,.5)],light,(.5,0,1))
    rescale(start,(0,0,0),(.947,.9,.887))
    return start

def ivy_wing(s,scale,vein,dark,light):
    flex('Wing'+('.R' if s==1 else '.L'),'Ribcage',(s*12,-48,217),[
      (1,(0,0,-6*s)),(7,(-3,3*s,-34*s)),(13,(2,-2*s,8*s)),(20,(-4,5*s,-41*s)),
      (28,(1,-3*s,6*s)),(36,(-4,4*s,-35*s)),(44,(2,-2*s,5*s)),(49,(0,0,-6*s)),
      (55,(-6,6*s,-45*s)),(61,(1,-5*s,12*s)),(67,(-5,6*s,-49*s)),(73,(0,0,-6*s)),
      (77,(4,2*s,-48*s)),(80,(-4,1*s,8*s)),(89,(0,0,-6*s)),(97,(-2,-4*s,-57*s)),
      (103,(6,-3*s,15*s)),(110,(-6,4*s,-37*s)),(113,(0,0,-6*s)),
      (117,(-3,5*s,-51*s)),(121,(3,-2*s,19*s)),(125,(-3,4*s,-48*s)),
      (129,(4,-4*s,14*s)),(133,(-4,5*s,-55*s)),(137,(3,-4*s,19*s)),
      (145,(0,0,-6*s)),(149,(-12,9*s,-57*s)),(157,(0,0,-6*s)),
      (162,(2,6*s,41*s)),(173,(2,5*s,42*s)),(177,(0,0,-6*s)),(182,(-3,4*s,-45*s)),
      (189,(2,-7*s,11*s)),(194,(-2,3*s,-54*s)),(201,(0,0,-6*s)),(206,(2,4*s,-42*s)),
      (215,(-15,-3*s,19*s)),(222,(-5,-3*s,23*s)),(231,(-6,-2*s,23*s)),
      (233,(0,0,-6*s)),(241,(-4,3*s,-53*s)),(247,(5,-8*s,24*s)),
      (255,(1,-4*s,7*s)),(265,(0,0,-6*s))])
    for w,(dx,dy,dv,width) in enumerate([(188,-81,-177,59),(159,-58,82,33),(102,-95,97,29)]):
        def point(t,u):
            f=sin(t*pi)**.86 if 0<=t<=1 else 0
            r=u*width*f**1.24
            return (s*(14+dx*t+(-dv)*r/218),-48+dy*t-12*f+9*f*u*u,219+dv*t+dx*r/218+(7 if w else -2)*f)
        rows=[]
        for j in range(25):
            row=[pos(*point(.002+.996*j/24,(i-5)*.2)) for i in range(11)]
            rows.append(row+[(x,y-3,z) for x,y,z in row[::-1]])
        m.loft('Wing',scale,rows,smooth=True)
        for edge in (-1,0,1):
            path=[point(j/24,edge) for j in range(25)]
            rope('Margin',vein,path,2.82 if edge else 3.19,8,1)
            rope('Lattice',vein,[(x,y-3,v) for x,y,v in path],1.84,7,1)
            if edge:
                for j in range(1,5 if not w else 4):
                    t=j*(.186 if not w else .209)
                    pts=[]
                    for k in range(9):
                        x,y,v=point(t+.138*k/8,edge*k/8)
                        pts.append((x,y+1,v))
                    rope('Vein',dark,pts,1.7 if not w else 1.18,7,1)
                    rope('Lattice',dark,[(x,y-4,v) for x,y,v in pts],1.21,n=6,steps=1)
                    for k in range(3 if not w else 1):
                        x,y,v=point(t+.023*k,.43*edge)
                        stud('Mote',light,x,y+2,v,2.14-k*.32)

def leaf(title,mat,trim,top,mid,tip,r=19,depth=9):
    a,b,c=Vector(top),Vector(mid),Vector(tip)
    u=Vector((c.z-a.z,0,a.x-c.x)).normalized()
    v=Vector((0,1,0))
    path=smooth([a,b,c],5)
    rows=[]
    for i,p in enumerate(path):
        f=.86*sin(i*pi/10)**.85+.15*(1-i/10)+.01
        rows.append([pos(*(p+u*r*f*sin(j*tau/12)+v*depth*f*cos(j*tau/12))) for j in range(12)])
    m.loft(title,mat,rows,smooth=True)
    for k in (3,9):rope('Trim',trim,[(row[k].x,row[k].y,420-row[k].z) for row in rows],1.84,n=6,steps=1)
    rope('Vein',trim,[(row[0].x,row[0].y,420-row[0].z) for row in rows],.94,n=5,steps=1)

def fairy():
    shoulder=(73,0,185);elbow=(98,5,266);wrist=(135,17,378)
    skeleton(hips=370,chest=307,neck=136,shoulder=shoulder,elbow=elbow,wrist=wrist,
         hip=39,knee=(64,3,555),ankle=(88,0,742),style='spell')
    green=skin('Willow','9a9f42',.041,.54,'fff095',22,.14)
    line=skin('Olive','676623',.01,.51)
    green_leaf=skin('Bough','537220',.04,.56,'deec65',47,.57)
    canopy=skin('Iridescence','bee237',.19,.41,'fbffac',18,.44)
    glow=m.material('Dew','feff9c',.04,.22,1.26)
    olive=skin('Thicket','36432b',.07,.57,'b3a558',27,.37)
    mat=skin('Graphite','2e2830',.23,.42,'b19770',21,.67)
    trimming=skin('Walnut','524244',.13,.44,'e7c578',21,.64)
    onyx=skin('Pitch','221d22',.08,.44,'c19a5c',43,.37)
    lock=skin('Lock','403437',.09,.53,'dabc71',42,.37)
    start=side_part(green,onyx,lock,gold,line,True)
    rotate(start,(0,0,136),'Y',-7)
    rotate(start,(0,0,136),'X',-6)
    jacket(mat,trimming,trimming)
    m.active='Pelvis'
    turn('Hip',olive,[(318,56,48),(343,76,56),(368,85,57),(395,81,58),(418,72,52)],0,-2,34)
    for side in [0,pi]:
        start=len(m.parts)
        leaf('Leaf',mat,brass,(-4,53,341),(0,76,407),(3,88,475),39,8)
        for s in (-1,1):
            for j,(t,shade) in enumerate([(1.36,mat),(.97,green_leaf),(.63,mat)]):
                first=len(m.parts)
                leaf('Leaf',shade,brass,(s*6,51,313),(s*9,79,365),(s*6,100,440-j*12),29,7)
                rotate(first,(0,0,316),'Z',s*t*57)
        leaf('Leaf',green_leaf,brass,(0,60,318),(0,84,372),(0,93,422),21,8)
        rotate(start,(0,0,310),'Z',side*57.29578)
    loop_belt('Girdle',brass,0,0,306,324,62,57,38)
    medallion(0,55,317,17,shamrock)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        breeches(s,tag,olive,olive)
        riding_boot(s,s*78,mat,trimming,brass,green_leaf)
        bicep(s,tag,green,shoulder,elbow,.621)
        forearm(s,tag,mat,elbow,wrist,.724)
        m.active='Elbow'+tag
        start=len(m.parts)
        x=s*98
        cylinder('Glove',mat,x,4,248,292,24)
        for v in (246,264,282):rim('Fold',trimming,x,5,v,24,25,3.2)
        rotate(start,(x,4,265),'Y',-s*17)
        m.active='Wrist'+tag
        start=len(m.parts)
        x=s*135
        cylinder('Cuff',mat,x,17,361,398,19)
        for v in (365,381,390):rim('Edge',trimming,x,17,v,19,20,3.7)
        hand(s,x,17,391,.781,mat,closed=s>0)
        if s>0:
            a=len(m.parts)
            cylinder('Wand',brass,x,18,397,494,7.7)
            stud('Knob',honey,x,18,401,12.2)
            for v in (483,494):cylinder('Foil',gold,x,18,v,v+7,12)
            turn('Crystal',shamrock,[(499,8,8),(516,17,17),(542,6,6),(552,.9,.9)],x,18,7)
            for j in range(5):
                t=tau*j/5
                rope('Filigree',honey,[(x+sin(t)*r,18+cos(t)*r,v) for r,v in
                     [(8,496),(17,516),(6,542),(0,552)]],1.16,n=6)
            rotate(a,(x,18,427),'Y',-33)
        rotate(start,(x,17,378),'X',18)
        ivy_wing(s,canopy,brass,olive,glow)
    m.active='Ribcage'
    gem(0,-65,211,17,21,shamrock)
    present('The Green Fairy')

if name=='fairy':fairy()

def blossom(x,y,v,k,tint,dark):
    start=len(m.parts)
    disk('Receptacle',dark,x,y,v,28,13)
    for j in range(8):
        a=tau*j/8
        q=len(m.parts)
        tuft('Petal',tint,[(x,y,v,4),(x,y+4,v-12,9),(x,y+7,v-26,13),
             (x,y+11,v-33,10),(x,y+12,v-35,3)],dark)
        rotate(q,(x,y,v),'Y',360*j/8)
    stud('Disk',brass,x,y+15,v,9)
    for j in range(8):
        t=tau*j/8;stud('Stamen',honey,x+7*sin(t),y+21,v+7*cos(t),3.54)
    rescale(start,(x,y,v),k)

def floral_pack(leaf_mat,green,bloom,petal):
    m.active='Ribcage'
    block('Harness',boots,0,-64,252,132,53,129,19)
    bead('Tank',brass,0,-117,268,64,60,67,28)
    disk('Vent',bronze,0,-161,265,44,24)
    disk('Recess',iron,0,-174,265,36,6)
    for v in [242,257,272,287]:
        block('Louvre',brass,0,-182,v,66 if 252<v<282 else 55,13,7,3)
    ring('Spinner',brass,0,-179,265,38,3.6)
    for x in (-64,64):
        cylinder('Canister',brass,x,-96,212,291,18)
        for v in (211,224,273,289):rim('Gasket',bronze,x,-96,v,19,19,3)
        cylinder('Neck',bronze,x,-96,202,214,10)
        rope('Connector',brass,[(x,-96,207),(x,-96,192),(x*.72,-96,186),(x*.48,-98,222)],7)
    loop_belt('Collar',brass,0,-114,201,226,38,39)
    for v in (202,217):rim('Binding',bronze,0,-114,v,39,39,4.1)
    flex('Bloom','Ribcage',(0,-117,206),[(1,0),(13,(1,6,-7)),(32,(-6,-9,4)),(49,0),
            (55,(13,-9,22)),(61,-4),(67,(16,10,-11)),(73,0),(75,-11),(79,-24),
            (84,-5),(89,0),(94,(10,-8,14)),(98,(15,-9,16)),(103,(-33,17,-14)),
            (113,0),(121,(24,7,4)),(125,(-37,16,18)),(134,(-26,8,6)),(145,0),
            (149,(35,-18,0)),(157,0),(164,5),(174,9),(177,0),(189,26),(201,0),
            (207,22),(216,(-14,27,-31)),(226,(-30,36,-33)),(231,(-17,27,-36)),
            (233,0),(241,7),(247,(-5,-27,-24)),(254,(12,9,7)),(265,0)])
    rope('Vine',green,[(0,-116,209,13),(-18,-117,180,16),(-66,-131,158,11),(-109,-123,137,12)])
    for i in range(6):
        a=i*tau/6
        start=len(m.parts)
        tuft('Leaf',leaf_mat,[(-41,-121,169,6),(-65,-128,146,17),
              (-102,-128,148,19),(-139,-124,171,12),(-145,-113,197,.5)],green,axis=(0,0,1))
        rotate(start,(-50,-124,169),'Z',i*60)
    start=len(m.parts)
    x=-119;y=-104;v=118
    turn('Bell',bloom,[(98,47,46),(112,43,42),(127,38,35),
           (145,29,29),(158,12,12)],x,y,32)
    cylinder('Nectar',carmine,x,y,93,106,46,36)
    for j in range(13):
        a=j*tau/13
        ca=cos(a);sa=sin(a)
        tuft('Petal',bloom if j%3!=1 else petal,[(x+r*ca,y+r*sa,t,w) for r,t,w in
           [(21,140,6),(41,118,12),(47,92,14),(55,85,14),(66,92,9),(62,111,.35)]],
           petal,axis=(ca,sa,0))
        if j%2==0:
            pill('Filament',brass,(x+13*ca,y+13*sa,104),(x+25*ca,y+25*sa,70),1.6,7)
            stud('Pollen',honey,x+25*ca,y+25*sa,70,3.75)
    rotate(start,(x,y,v),'Y',-29)
    rotate(start,(x,y,v),'X',-43)

def scarlett():
    shoulder=(76,0,213);elbow=(111,2,301);wrist=(152,21,407)
    skeleton(hips=399,chest=337,neck=145,shoulder=shoulder,elbow=elbow,wrist=wrist,
             hip=52,knee=(83,5,559),ankle=(97,0,742),style='spell')
    mat=skin('Dark leather','30292a',.16,.52,'af8375',23,.49)
    trim=skin('Binding','523c31',.21,.51,'bd9474',36,.57)
    green=skin('Forest','40412a',.01,.77,'9a8864',47,.85)
    leaf_mat=skin('Leaves','648020',.03,.67,'d6be52',32,.55)
    cotton=skin('Ecru','c2ac99',.017,.71,'fff1dc',36,.82)
    blush=skin('Rose','d17860',.03,.57,'f78b79',51,.11)
    fair=skin('Peach','edb08c',.02,.61,'ffe6cf',44,.08)
    red=skin('Mahogany','883122',.1,.52,'f67f45',28,.41)
    sheen=skin('Russet','bc4836',.06,.47,'ffb773',38,.31)
    bloom=skin('Roseate','ac1246',.06,.54,'ff733e',26,.5)
    petal=skin('Bloom','dc1558',.04,.47,'ff9360',24,.52)
    nectar=m.material('Nectar','fe136b',.29,.21,.3)
    iris=skin('Iris','427874',.23,.29,'98fadb')
    hand_color=skin('Buckskin','ddc8a1',.08,.59,'fff6d5',22,.81)
    face=side_part(fair,red,sheen,iris,blush)
    rescale(face,(0,0,0),(.936,.935,.986))
    for s in (-1,1):
        a=len(m.parts)
        lens(s*23,42,22,20.8,shell)
        rotate(a,(s*22,42,22),'Z',-s*18)
        rotate(a,(0,45,22),'X',-34)
        rope('Strap',boots,reflect(s,[(34,43,22),(54,32,37),(58,-11,51),(44,-46,58),
              (16,-66,59),(0,-65,61)]),7,n=9,depth=.58,axis=(s,0,0))
    m.active='Ribcage'
    cylinder('Neck',fair,0,-3,121,201,29)
    a=len(m.parts)
    jacket(mat,trim,chrome,False,True)
    rescale(a,(0,0,310),(1.096,1.165,.961))
    row_ring('Throat',fair,[(0,6,134,28,28),(0,15,154,32,32),(0,17,166,38,37),
        (0,22,173,36,37),(0,37,185,21,22),(0,55,195,6,7)],22)
    turn('Hood',cotton,[(139,36,39),(146,69,61),(161,74,66),(189,72,67),
           (204,66,62),(232,58,52)],0,-36,31,
         lambda x,y,v,t:(x,y+4*sin(t*8),v+min(40,(v-138)*.51)*cos(t+pi)))
    for s in [-1,1]:
        rope('Hood',cotton,reflect(s,[(6,55,201,7),(24,48,178,13),(51,13,166,18),
            (57,-18,149,23),(36,-48,150,22),(0,-62,155,17)]),n=16)
        rope('Strap',boots,reflect(s,[(53,33,350),(66,34,275),(61,48,234),
             (62,42,191),(73,21,175),(75,-17,173),(72,-48,203),(66,-57,279)]),12,10,5,.66)
        buckle(s*65,50,218,9,12,brass)
        rope('Drawstring',cream,reflect(s,[(38,47,171),(36,55,187),(35,63,204)]),1.88)
    floral_pack(leaf_mat,green,bloom,petal)
    grip_hose('Ribcage','Elbow.L',[
       (-64,-93,290),(-75,-98,363),(-95,-84,386),(-128,-69,390),(-143,-13,369)],6.2,32)
    m.active='Pelvis'
    turn('Overalls',green,[(315,55,42),(338,70,52),(360,76,57),
         (398,83,63),(429,79,57),(444,53,43)],0,-3,31)
    loop_belt('Belt',boots,0,0,338,371,79,60,31)
    for v in (338,369):rim('Trim',coffee,0,0,v,78,59,2.76)
    buckle(0,61,353,18,13,brass)
    wallet(1,76,23,398,28,29,74,-8)
    def vial(x,y,v,r):
        cylinder('Vial',nectar,x,y,v-21,v+21,r)
        for a in [-23,18]:cylinder('Cap',brass,x,y,v+a,v+a+7,r+2)
        cylinder('Stopper',boots,x,y,v-27,v-19,r*.74)
        rim('Ring',bronze,x,y,v+7,r+1,r+1,2.78)
        pill('Glint',pollen,(x+3,y+r,v-12),(x+3,y+r,v+2),1.11,6)
    for j in range(3):vial(-38-j*20,-76+j*4,386+j*2,9)
    for j in range(2):vial(44+j*19,76-j*5,394,9.5)
    blossom(52,91,379,.8,petal,bloom)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        a=len(m.parts)
        loose_pants(s,tag,green,.95,86,boots)
        for obj in m.parts[a:]:
            if obj.name.partition('.')[0] in ('Cargo pocket','Pocket flap','Seam','Snap'):
                for p in obj.data.vertices:
                    p.co+=Vector((8*s,6,-9))
            if obj.name.startswith(('Selvedge','Waxed stitch')):
                for p in obj.data.vertices:p.co.x-=10*s
        workboot(s,99*s,0,(.929,.839,.938),boots,'work',boots)
        bicep(s,tag,cotton,shoulder,elbow,.89)
        start=len(m.parts)
        x=111*s
        turn('Sleeve',cotton,[(232,26,31),(260,33,37),(269,34,36),
             (278,29,37),(284,31,34),(306,27,32)],x,2,24)
        loop_belt('Fold',cotton,x,2,278,305,36,42)
        for v in (280,299):rim('Rolled cuff',cotton,x,2,v,35,38,5)
        rotate(start,(x,2,301),'Y',-s*22)
        forearm(s,tag,fair,elbow,wrist,.77)
        m.active='Elbow'+tag
        start=len(m.parts)
        tint=brass if s<0 else trim
        turn('Bracer',tint,[(335,26,31),(345,26,30),(388,21,24),(404,21,23)],x,2,27)
        for v,r in [(338,29),(391,23),(404,22)]:
            cylinder('Band',trim if s>0 else bronze,x,2,v-4,v+4,r+2)
            rim('Lip',brass,x,2,v,r+1,r+2,2)
        if s<0:
            vial(x,31,371,10)
            disk('Connector',bronze,x,-25,369,13,16)
        else:
            for j in range(3):stud('Fastener',brass,x,31-j*2,351+j*16,5)
        rotate(start,(x,2,301),'Y',-s*21)
        rotate(start,(x,2,301),'X',11)
        m.active='Wrist'+tag
        start=len(m.parts)
        hand(s,s*152,21,405,.843,hand_color)
        rotate(start,(s*152,21,404),'Y',s*-15)
        rotate(start,(s*152,21,404),'X',9)
    present('Scarlett Glumpkin')

if name=='scarlett':scarlett()
