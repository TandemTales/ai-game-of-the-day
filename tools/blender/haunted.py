"""Three visitors from the haunted bayou and the mirror realm."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
from levee import *

def rose(x,y,v,tint,leaf_mat,k=1):
    start=len(m.parts)
    bead('Rose',purple,x,y,v,26,18,25)
    for j in range(7):
        t=j*tau/7
        a=len(m.parts)
        tuft('Petal',tint,[(x-16,y,v+3,4),(x-14,y+5,v-15,10),(x,y+12,v-21,10),
               (x+21,y+14,v-16,6),(x+23,y+10,v-6,.32)],purple)
        rotate(a,(x,y,v),'Y',j*51)
    rope('Bud',tint,[(x+r*sin(t),y+16+t*.62,v+r*cos(t)) for t in (i*pi/6 for i in range(21))
            for r in [17-1.41*t]],4.6,n=8,steps=2)
    leaf('Leaf',leaf_mat,leaf_mat,(x,y,v+6),(x-31,y+6,v+3),(x-49,y+6,v-23),15)
    rescale(start,(x,y,v),k)

def worthington_head(frost,shadow,blond,hair,hat,foliage):
    m.active='Head'
    bead('Hair',hair,0,-34,155,80,71,72,35)
    # Large porcelain face, sculpted lids, narrow parted mouth.
    row_ring('Face',frost,[(0,0,94,29,31),(0,0,102,43,49),(0,0,126,61,67),
       (0,0,153,63,67),(0,2,171,61,65),(0,9,190,53,61),(0,15,208,44,57),
       (0,26,222,32,48),(0,45,233,21,33),(0,49,236,11,19)],38)
    for s in [-1,1]:
        x=s*27
        bead('Ear',frost,s*60,-2,180,12,12,21)
        start=len(m.parts)
        bead('Lid',shadow,x,64,161,19,7.21,16,23)
        tuft('Lashes',coal,reflect(s,[(8,72,162,1),(19,72,168,2),
              (32,72,169,3),(44,71,166,1.94),(53,68,163,1)]))
        for j in range(6):
            a=(24+j*4)*s
            spike('Lash',coal,(a,72,168),(a+4*s,77,174-j*.68),1.38,n=6)
        tuft('Brow',hair,reflect(s,[(15,71,129,.74),(24,69,133,3.1),
             (39,65,136,2.5),(51,59,143,.68)]))
        rotate(start,(x,65,161),'Z',-s*22)
        rope('Crack',shadow,reflect(s,[(47,45,172),(52,43,180),(43,56,183),
               (44,56,191),(35,63,198)]),.71,n=6)
    bead('Bridge',frost,0,65,169,8,10,17)
    bead('Nose',frost,0,77,180,10,10,7)
    for s in [-1,1]:stud('Nostril',shadow,s*4,85,182,2.2)
    bead('Lips',shadow,0,72,201,10.5,7,14)
    bead('Voice',coal,0,77,201,9,6,12)
    bead('Lip',frost,0,79,211,8,4,3)
    for s in (-1,1):
        for j in range(6):
            tuft('Marcel',blond,reflect(s,[(32,32-j*13,91,17),(65,31-j*12,102+j*5,24),
                (84,14-j*10,126+j*6,21),(91,-11-j*12,132+j*8,19),(74,-53-j*10,151+j*9,10)]),hair,(s,.36,0))
        for j in range(5):
            x=30+j*5
            path=reflect(s,[(x,43-j*7,101+j*7,13),(58,38-j*6,120+j*8,18),
               (83,21-j*11,147+j*6,17),(91,1-j*12,164+j*6,13),
               (75,-34-j*9,170+j*6,11),(44,-67-j*4,191+j*6,8)])
            tuft('Lock',blond,path,hair,axis=(s,.54,0))
        for j in range(2):
            tuft('Ringlet',blond,reflect(s,[(91-7*j,16,143,12),(95-11*j,21,164,10),
                (91-17*j,25,184+j*10,9),(106-19*j,31,203+j*16,7),
                (111-23*j,28,217+j*12,4),(96-33*j,22,222+j*17,.45)]),hair)
        tuft('Wave',blond,reflect(s,[(s*15,56,111,8),(35,55,105,15),
               (54,54,124,16),(78,35,137,16),(102,17,157,5)]),hair)
    for j in range(7):
        t=(j-3)*.48
        x=68*sin(t);y=-62-46*cos(t)
        bead('Chignon',blond,x,y,167+rng.uniform(-17,16),29,31,31,21)
        tuft('Wave',blond,[(x+36,y-8,163,14),(x+13,y-17,173,18),
          (x-16,y-16,168,17),(x-34,y-2,150,5)],hair,(0,-1,0))
    start=len(m.parts)
    loop_belt('Brim',hat,0,-6,79,92,125,124,48)
    for j in range(5):rim('Straw',foliage,0,-6,81,121-j*10,121-j*9,2.8)
    turn('Boater',hat,[(20,71,67),(23,84,79),(29,86,83),(82,89,89)],0,-6,45)
    for j in range(7):rim('Twine',foliage,0,-6,21,68-j*9,68-j*9,1.88)
    loop_belt('Ribbon',onyx,0,-6,51,76,92,90,41)
    rose(-51,82,52,velvet,foliage,1.02)
    rose(-82,58,65,velvet,foliage,.76)
    rotate(start,(0,0,68),'Y',9)
    rotate(start,(0,0,68),'X',14)

def lace(x,y,v,w,r,count=18):
    for j in range(count):
        t=tau*j/count
        a=len(m.parts)
        tuft('Ruff',ivory,[(x,y+w,v,6.5),(x,y+w+r*.47,v+11,r*.21),
           (x,y+w+r,v+r*.79,r*.26),(x,y+w+r+4,v+r*.96,r*.11)],cream)
        for s in [-1,1]:
            stud('Pearl',cream,x+s*r*.13,y+w+r+3,v+r*.75,2.61)
        rotate(a,(x,y,v),'Z',j*360/count)

def spirit_silk(dress,light,sea,mist):
    # Each strand carries the light from deep navy, through sea green
    # to the phosphorescent core. Brush the ends across a common arc.
    skirt_rig(375)
    oil=skin('Deepwater','174864',.14,.44,'68acb6')
    foam=m.material('Foam','8cfbea',.04,.35,.34)
    shades=[dress,light,oil,skin('Current','21627b'),skin('Current','27748b'),
       skin('Current','308c94'),sea,skin('Current','52c4c4'),mist,foam]
    ombre=m.material('Spirit silk','ffffff',.13,.44)
    nodes=ombre.node_tree.nodes
    dye=nodes.new('ShaderNodeVertexColor')
    dye.layer_name='Dye'
    shader=nodes.get('Principled BSDF')
    shader.inputs['Emission Strength'].default_value=.135
    for input in ('Base Color','Emission Color'):
        ombre.node_tree.links.new(dye.outputs['Color'],shader.inputs[input])
    def strand(rows,bright=0,normal=(0,1,0),roundness=.73):
        rope('Wisp',ombre,rows,n=14,steps=8,axis=normal,depth=roundness)
        mesh=m.parts[-1].data
        attr=mesh.color_attributes.new(name='Dye',type='BYTE_COLOR',domain='POINT')
        for vt in mesh.vertices:
            value=max(0,min(len(shades)-1,(-vt.co.z-92)/31+bright))
            idx=min(len(shades)-2,int(value))
            a=Vector(shades[idx].diffuse_color)
            b=Vector(shades[idx+1].diffuse_color)
            attr.data[vt.index].color=a.lerp(b,value-idx)
    strand([(0,0,370,52),(0,-21,458,62),(0,-58,536,108),(6,-79,619,96),
        (-23,-81,676,72),(-40,-59,722,43),(0,-9,767,34),(24,24,794,24),
        (1,19,820,14),(3,23,831,6),(38,25,828,.34)],0,roundness=.97)
    for j in range(14):
        t=tau*j/14
        x=sin(t);y=cos(t)
        traj=[(0,0,377,27,54),(0,-25,445,23,65),(0,-61,517,38,95),
              (7,-78,581,37,99),(-9,-76,652,31,83),(-44,-62,705,23,59),
              (-32,-39,736,15,48),(17,12,774,11,26),(27,24,797,8,16),(2,19,817,6,12),(-3,17,828,4,10),(10,17,832,3,5),(38,18,829,.4,2)]
        if j%3==2:
            traj=traj[:5]+[(8,-75,683,23,113),(37,-72,724,12,92),(24,-61,754,.32,77)]
        rows=[(a+sin(t+i*.183)*d,b+cos(t+i*.183)*d,v,r) for i,(a,b,v,r,d) in enumerate(traj)]
        strand(rows,j%2,(x,y,0))
    for j in range(6):
        s=(-1)**j; a=j//2
        bend=[(69*s,-11-56*a,461,18),(91*s,-2-56*a,519,26),
             (119*s,-26-53*a,582,20),(125*s,-53-46*a,657,13),
             ((89+14*a)*s,-71-38*a,709,9),((98+14*a)*s,-77-39*a,729,4),
             ((115+14*a)*s,-78-41*a,723,.41)]
        strand(bend,-1+a,(s,0,0))
    for j in range(11):
        t=tau*j/11-.13
        x=sin(t);y=cos(t)
        rows=[(x*41,42*y,379,11),(x*69,67*y-14,441,27),(x*91,93*y-36,487,31),
            (x*124-8,123*y-44,538,26),(x*139-6,137*y-68,582,13),
            (x*119-10,121*y-73,615,.4)]
        if j%3==2:
            rows=rows[:3]+[(x*107+7,109*y-53,549,35),(x*135+34,129*y-66,604,23),
             (x*153+27,157*y-83,638,16),(x*148+9,146*y-77,667,7),
             (x*136+14,141*y-71,658,.3)]
        if j%3==1:
            rows[-2:]=[(x*129,124*y-36,561,9),(x*138-9,131*y-38,593,.41)]
        strand(rows,-1+j%3,(x,y,0),.51)
        strand([(a+x*r*.42,b+y*r*.42,v,r*.16) for a,b,v,r in rows],j%3,(x,y,0))
    for s in [-1,1]:
        for j in range(3):
            strand(reflect(s,[(68,-25-j*40,467,18),(88,-18-j*50,527,31),(103,-27-j*47,591,26),
                (118+5*j,-53-j*42,637+j*16,19),(144,-71-j*38,655+j*21,13),
                (138,-73-j*34,683+j*19,8),(114,-70-j*30,687+j*20,.43)]),j//2,(s,0,0))
    tier(light,dress,354,431,47,93,91,11,.095,11,-2)
    tuft('Placket',dress,[(0,48,391,29),(0,76,423,28),(-3,83,467,33),
            (12,93,521,21),(42,75,578,.3)],light)
    for s in (-1,1):
        for j in range(3):
            tuft('Sprig',light,reflect(s,[(0,99,448+j*18,1),(7,99,435+j*18,3.2),
                (18,98,433+j*18,3.3),(23,95,442+j*18,.4)]))

def lady():
    frost=m.material('Porcelain','ade2d8',.06,.47,.12)
    shadow=skin('Shadow','295577',.16,.54,'78b1cc')
    blond=skin('Ash blonde','e4c797',.05,.49,'fff5cc')
    hair=skin('Ringlets','c3a16b',.04,.54,'f2daaa')
    hat=skin('Sage straw','686c38',.04,.68,'cfd189',35,.7)
    foliage=skin('Sage','495332',.03,.68,'7ea85a')
    dress=skin('Peacock silk','234b67',.12,.54,'5279a1')
    light=skin('Braid','315676',.18,.51,'6f99b3')
    sea=m.material('Sea light','399ba5',.08,.34,.17)
    mist=m.material('Crepuscule','72dddc',.13,.41,.26)
    shoulder=(62,0,294);elbow=(99,0,352);wrist=(155,22,403)
    skeleton(hips=403,chest=345,neck=216,shoulder=shoulder,elbow=elbow,wrist=wrist,style='spell')
    worthington_head(frost,shadow,blond,hair,hat,foliage)
    m.active='Ribcage'
    cylinder('Neck',frost,0,0,190,287,24)
    turn('Jacket',dress,[(249,39,33),(270,57,43),(289,62,47),(315,59,51),
        (344,46,42),(359,41,37),(378,47,42),(395,63,53)])
    for s in [-1,1]:
        bead('Fold',dress,s*21,23,311,33,32,31,21)
        rope('Seam',light,reflect(s,[(40,-27,274),(36,-39,302),(27,-34,329),(23,-33,355),
            (32,-35,384)]),2.12)
        rope('Seam',light,reflect(s,[(51,29,290),(48,39,312),(38,36,336),(29,30,358),
            (31,31,377)]),2.2)
        for j in range(4):
            bead('Button',light,s*11,51-5*min(j,2),322+17*j,5.7,5,5.7)
    lace(0,0,252,26,52,19)
    lace(0,0,236,23,36,15)
    rim('Neckband',ivory,0,0,246,28,28,6)
    bead('Brooch',gold,0,62,269,14,11,19)
    bead('Sapphire',blue,0,68,269,9,9,16)
    stud('Catchlight',ivory,2,76,263,2.3)
    for s,tag in ((1,'.R'),(-1,'.L')):
        bicep(s,tag,dress,shoulder,elbow,.669)
        start=len(m.parts)
        m.active='Shoulder'+tag
        x=65*s
        turn('Puff',dress,[(265,14,12),(274,26,29),(290,34,31),
            (307,34,28),(317,20,22)],x,0,48,
            lambda a,b,v,t:(a+2.8*cos(9*t)*sin(t),b+2.8*cos(9*t)*cos(t),v))
        loop_belt('Band',light,x,0,312,325,23,25)
        rotate(start,(x,0,291),'Y',-s*28)
        forearm(s,tag,dress,elbow,wrist,.738)
        x=155*s
        start=len(m.parts)
        loop_belt('Cuff',dress,x,22,373,403,19,22)
        rim('Fold',light,x,22,401,22,25,3.66)
        lace(x,22,405,12,15,10)
        bead('Palm',frost,x,22,428,18,12,27)
        for j in range(4):
            a=x+(j-1.5)*8.25
            rope('Finger',frost,[(a,24,439,5.11),(a+(j-1.5)*6,31,453,4.8),
             (a+(j-1.5)*8-s*7,37,468+j*2,3.71),(a+(j-1.5)*8-s*10,38,473+j*2,.94)],n=8)
        rope('Thumb',frost,[(x-8*s,22,421,9),(x-25*s,30,441,6),
              (x-24*s,38,458,4.6),(x-18*s,39,460,1.4)],n=9)
        rotate(start,(x,22,403),'Y',-s*48)
        rotate(start,(x,22,403),'X',22)
    spirit_silk(dress,light,sea,mist)
    present('Lady Worthington',feet=('Skirt',))

if name=='ladyWorthington':lady()

def tomcat_rig():
    """Four legs, with the paws tracing alternating planted and airborne arcs.
    Work in the sagittal plane. Solve the elbow or stifle for the wrist goal
    before baking the relative bone rotations to an ordinary FK track.
    """
    from math import acos,degrees
    center=(0,0,480)
    fore=[(111,159,467),(134,148,609),(145,240,742)]
    hind=[(104,-179,432),(116,-101,564),(138,-201,740)]
    poses=[(1,0,0),(12,-1,1),(25,0,0),(37,1,-1),(49,0,0),
      (52,1,2),(55,0,3),(58,-1,1),(61,0,0),(64,1,-2),(67,0,-3),(70,-1,-1),
      (73,0,0),(76,13,-8),(79,-9,14),(82,-6,9),(85,5,4),(89,0,0),
      (94,-12,-4),(98,14,-2),(101,19,2),(103,3,7),(107,-12,2),
      (110,-5,0),(113,0,0),(117,-17,-3),(122,-11,-5),(126,17,2),(130,18,2),
      (134,20,-4),(139,-13,-3),(145,0,0),(148,14,5),(154,-6,-1),(157,0,0),
      (161,-13,3),(171,-11,2),(177,0,0),(184,18,1),(195,-6,-2),(201,0,0),
      (206,9,-4),(213,12,-3),(218,8,-1),(223,-10,0),(231,-10,0),(233,0,0),
      (241,10,-9),(248,14,7),(257,10,-3),(265,0,0)]
    def ko(f):return min(1,max(0,(f-206)/16)) if f<233 else 0
    def dip(f):
        if 49<=f<=73:return sin((f-49)*pi/6)**2*12
        return {76:-16,79:19,94:25,98:3,101:-25,103:-13,107:23,117:33,122:12,
             139:19,161:29,171:21,184:10}.get(f,0)
    flex('Trunk','Root',center,[(f,(tilt,ko(f)*99,yaw+ko(f)*12),(0,0,-dip(f)))
               for f,tilt,yaw in poses])
    flex('Head','Trunk',(0,171,401),[(f,(-tilt*.84-18*ko(f),3*sin(f*.33),yaw*1.37))
           for f,tilt,yaw in poses])
    flex('Jaw','Head',(0,338,414),[(f,(-23 if f in (76,79,98,101,103,122,126,130,134,148)
          else -2-abs(2*sin(f/8)),0,0)) for f,tilt,yaw in poses])
    flex('Belfry','Trunk',(0,218,537),[(f,(-tilt*1.63,11*sin(f/3),0)) for f,tilt,yaw in poses])
    for j,a in enumerate([(-14,-268,397),(-71,-390,336),(-128,-425,213)]):
        flex('Tail'+str(j),'Trunk' if j==0 else 'Tail'+str(j-1),a,
            [(f,(4*cos(f*.27+j)+tilt*.39,7*sin(f*.21+j),14*sin(f*.189-j)))
                  for f,tilt,yaw in poses])
    for i,(p,b,c) in enumerate([fore,hind]):
        def angle(a,b):return atan2(b[1]-a[1],b[2]-a[2])
        def length(a,b):return sqrt((b[1]-a[1])**2+(b[2]-a[2])**2)
        l=length(p,b);r=length(b,c)
        initial=angle(p,b);secondary=angle(b,c)
        for s,end in [(1,'.R'),(-1,'.L')]:
            tag=('Fore' if i==0 else 'Hind')+end
            upper=[];lower=[];paw=[]
            for f,tilt,yaw in poses:
                a=radians(tilt)
                y=p[1]*cos(a)+(p[2]-480)*sin(a)
                v=480+(p[2]-480)*cos(a)-p[1]*sin(a)+dip(f)
                goal=c[1];base=c[2]
                foot=0
                if 49<=f<=73:
                    phase=((f-49)/24+(.5 if (i==0)==(s<0) else 0))%1
                    goal+=61*(1-4*phase if phase<=.5 else -1+4*(phase-.5))
                    arc=max(0,-sin(phase*tau))
                    base-=76*arc
                    foot=arc*33*cos(phase*tau)
                if not i:
                    strikes={76:(166,118,-42),79:(236,186,19),82:(210,78,-11)} if s==1 else {}
                    strikes.update({98:(102,137,-31),101:(149,213,41),103:(194,132,19),107:(84,21,-12),
                       126:(-20,181,-42),130:(21,157,-49),134:(66,148,-24),148:(-28,71,-32),
                       184:(74,113,-21),195:(15,54,11),241:(131,138,21),248:(153,152,-21)})
                    if f in strikes:
                        dy,dv,foot=strikes[f];goal+=dy;base-=dv
                if ko(f):
                    goal-=(57-s*32)*ko(f);base-=121*ko(f);foot+=36*ko(f)
                dy=goal-y;dv=base-v
                dist=min(l+r-.1,max(abs(l-r)+.1,sqrt(dy*dy+dv*dv)))
                bend=1 if i else -1
                alpha=atan2(dy,dv)+bend*acos((l*l+dist*dist-r*r)/(2*l*dist))
                beta=alpha-bend*acos((dist*dist-l*l-r*r)/(2*l*r))
                upper.append((f,degrees(alpha-initial)-tilt))
                lower.append((f,degrees(beta-secondary-alpha+initial)))
                paw.append((f,foot-degrees(beta-secondary)))
            flex('Upper'+tag,'Trunk',(s*p[0],*p[1:]),upper)
            flex('Lower'+tag,'Upper'+tag,(s*b[0],*b[1:]),lower)
            flex('Paw'+tag,'Lower'+tag,(s*c[0],*c[1:]),paw)
    return fore,hind

def topper(x,y,v,w,d,h,hat,band):
    turn('Top hat',hat,[(v-h,w*.96,d*.95),(v-h+3,w,d),
        (v-h*.83,w*.91,d*.91),(v-h*.54,w*.78,d*.8),
        (v-19,w*.7,d*.76),(v-3,w*.72,d*.77),(v,w*.66,d*.7)],x,y,38)
    rim('Crown',hat,x,y,v-h+2,w,d,3.3)
    loop_belt('Silk',band,x,y,v-.23*h,v,w*.75,d*.8,38)
    def curve(a,b,c,t):return a,b,c+12*cos(t)**2
    turn('Brim',hat,[(v-9,w*.75,d*.81),(v-14,w*.97,d*.99),
        (v-12,w*1.04,d*1.01),(v-4,w*1.07,d*1.04),(v+1,w,d),(v+5,w*.61,d*.66)],x,y,44,curve)
    rim('Binding',hat,x,y,v-7,w*1.05,d*1.01,3.81,curve)

def saber(fur,tawny,stripe,mane,chin,hat,band,tattoo=False):
    m.active='Head'
    eye=spark if tattoo else m.material('Catseye','c8be22',.29,.22,.29)
    bead('Cheek',fur,0,254,369,148,123,121,35)
    bead('Crown',stripe,0,255,316,128,107,83,31)
    bead('Nasal',fur,0,360,376,33,46,49,23)
    for s in [-1,1]:
        tuft('Ear',stripe,reflect(s,[(89,231,301,52),(110,246,272,47),(132,253,232,27),
            (149,250,207,5)]),fur)
        tuft('Conch',blush,reflect(s,[(91,255,296,24),(113,269,268,25),(134,267,232,3)]),clay)
        for j in range(3):
            spike('Tuft',chin,(98*s,289,280-j*8),(s*(135-6*j),290,276-j*12),9)
        for j in range(6):
            w=167+22*sin(j*.6)
            tuft('Ruff',stripe if j in (1,4) else fur,reflect(s,[(91,272,309+j*18,34),
                  (129,287,309+j*22,28),(162,263,319+j*25,17),(w,231,329+j*28,1)]),mane)
            tuft('Whorl',tawny if j%2 else fur,reflect(s,[(65,311,319+j*21,22),
                  (127,306,333+j*20,28),(171,288,347+j*24,.36)]),mane)
        for j in range(3):
            tuft('Stripe',stripe,reflect(s,[(78,345,360+j*27,19),(98,341,368+j*22,16),
                (123,330,358+j*22,12),(144,317,343+j*25,2)]),fur)
        a=len(m.parts)
        x=53*s
        bead('Liner',coal,x,359,355,39,16,24,23)
        bead('Iris',eye,x,368,356,32,16,21,22)
        bead('Pupil',coal,x-s*7,383,351,8,6,21,19)
        stud('Shine',pale,x+s*2,388,350,4.78)
        rotate(a,(x,360,355),'Y',-s*29)
        rotate(a,(x,360,355),'Z',-s*18)
        tuft('Brow',stripe,reflect(s,[(11,366,352,17),(39,378,330,20),
             (80,360,306,29),(112,333,306,10)]),fur,depth=.84)
        tuft('Brow',tawny,reflect(s,[(18,390,355,5),(42,397,331,17),
             (77,378,310,21),(115,332,312,1.4)]),chin,depth=.75)
        tuft('Bridge',fur,reflect(s,[(42,337,244,9),(31,353,282,14),
            (22,368,316,11),(12,383,347,2.8)]),mane)
        bead('Muzzle',chin,s*41,385,420,58,50,37,28)
        tuft('Muzzle',chin,reflect(s,[(43,419,400,17),(76,396,409,26),
                  (112,372,437,18),(117,354,461,1.83)]),tawny)
        for j in range(3):
            for k in range(2):
                stud('Freckle',boots,s*(31+14*j-6*k),434-1.6*j,411+10*k+3*j,2.32)
            rope('Whisker',canvas,reflect(s,[(41,418,409+j*8,3.3),(93,437,394+j*14,3.6),
                 (156,441,390+j*24,2.37),(206+j*12,428,407+j*30,.45)]),n=7)
        spike('Fang',bone,(s*56,404,443),(s*46,414,522),14,(9*s,11,0),17)
    shaped_face('Nose',gold if tattoo else blush,[(-32,435,388),(-17,441,381),(0,442,385),(18,441,381),
         (32,435,388),(0,439,415)],4,18)
    for s in (-1,1):
        rope('Nostril',coffee,reflect(s,[(8,442,397),(12,442,390),(20,440,389)]),2.79)
    m.active='Jaw'
    bead('Jaw',stripe,0,334,449,83,73,38,25)
    bead('Chin',tawny,0,380,470,42,32,27,19)
    bead('Mouth',coffee,0,381,441,67,43,19)
    for j in range(-2,3):
        spike('Goatee',fur,(j*14,399,466),(j*19,406,501-abs(j)*6),11)
    m.active='Head'
    a=len(m.parts)
    if tattoo:return
    topper(0,254,241,91,97,207,hat,band)
    bead('Lucky fish',gold,0,333,208,28,13,16)
    shaped_face('Tail',gold,[(16,338,207),(40,336,195),(38,335,218)],3,11)
    stud('Fish eye',stripe,-16,344,204,3.61)
    for j in range(3):
        for k in [-1,1]:stud('Scale',honey,-7+j*8,346-j*.71,207+k*4,2.68)
    rotate(a,(0,254,241),'Y',8)
    rotate(a,(0,254,241),'X',-6)

def tabby_limb(i,leg,s,end,fur,tawny,stripe,mane):
    tag=('Fore' if not i else 'Hind')+end
    m.active='Upper'+tag
    a,b,c=[Vector(v) for v in reflect(s,leg)]
    bead('Shoulder',fur,*a,76,101,94,21)
    def section(label,p,q,r,u):
        rope(label,fur,[(*p,r),(*p.lerp(q,.22),r*1.11),
             (*p.lerp(q,.53),r*1.04),(*p.lerp(q,.91),u),(*q,u*.96)],n=22)
        for k in range(10):
            t=tau*k/10
            v=Vector([sin(t),cos(t),(p.y-q.y)/(q.z-p.z)*cos(t)]).normalized()
            tuft('Coat',mane if k%2 else fur,[(*(p.lerp(q,.14)+v*r*.87),21),
             (*(p.lerp(q,.39)+v*r*1.04),19),(*(p.lerp(q,.6)+v*r*.99),14),
             (*(p.lerp(q,.8)+v*(u+6)),.46)],None,v)
    section('Haunch',a,b,72 if not i else 91,56)
    bead('Joint',fur,*b,56,71,63,19)
    if i:
        x,y,v=a.lerp(b,.44)
        start=len(m.parts)
        loop_belt('Iron band',steel,x,y,v-43,v+44,108,119)
        for z in (v-44,v+43):rim('Binding',shade,x,y,z,108,118,5)
        for t in (.71,1.84):
            for dv in (-23,22):stud('Bolt',gold,x+110*s*sin(t),122*cos(t)+y,v+dv,9)
        rotate(start,(x,y,v),'X',35)
    else:
        for j in range(2):
            tuft('Mark',stripe,reflect(s,[(141,99,481+j*56,8),(181,119,490+j*56,11),
              (200-j*7,152,497+j*49,13),(193,184,512+j*44,9),(166,218,537+j*38,.46)]),
              fur,(s,0,0))
    m.active='Lower'+tag
    section('Leg',b,c,62,46)
    bead('Joint',fur,*c,46,48,47)
    x,y,v=b.lerp(c,.88)
    a0=len(m.parts)
    loop_belt('Cuff',brass,x,y,v-23,v+26,61,65)
    for z in (v-23,v+25):rim('Cuff edge',gold,x,y,z,63,67,5)
    for j in range(8):
        t=j*tau/8
        stud('Stud',bronze,x+63*sin(t),67*cos(t)+y,v,15)
        stud('Stud',gold,x+71*sin(t),75*cos(t)+y,v,12)
    rotate(a0,(x,y,v),'X',14 if not i else -11)
    m.active='Paw'+tag
    x,y,v=c
    bead('Paw',tawny,x,y+21,790,70,81,44,26)
    for j in [-1,0,1]:
        u=x+j*43
        d=y+61-8*abs(j)
        bead('Knuckle',tawny,u,d,793,35,46,42,17)
        rope('Claw',steel,[(u,d+11,804,21),(u,d+42,793,19),
             (u,d+63,807,13),(u,d+69,831,2.41)],n=13)
    stud('Pad',coffee,x,y+3,810,21)

def pelt(mesh,tint,dark,highlight):
    # Use the same linear colors on the print and in the exported mesh.
    mat=m.material('Mackerel tabby','ffffff',.03,.62)
    mesh.materials[0]=mat
    nodes=mat.node_tree.nodes
    dye=nodes.new('ShaderNodeVertexColor')
    dye.layer_name='Dye'
    mat.node_tree.links.new(dye.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])
    data=mesh.color_attributes.new(name='Dye',type='BYTE_COLOR',domain='POINT')
    for vt in mesh.vertices:
        x,y,z=vt.co
        y+=15*sin(x*.029)+2*cos(z*.083)+4*sin(x*.21-y*.18)
        mask=cos(y*.085)*.5+.5
        mask*=max(0,min(1,(z+72)/109))
        darken=max(0,min(1,(mask-.59)*3))
        base=Vector(tint.diffuse_color)
        light=max(0,min(.89,(-z-15)*.005))
        value=base.lerp(Vector(highlight.diffuse_color),light).lerp(Vector(dark.diffuse_color),darken)
        data.data[vt.index].color=value*(1+.064*cos(x+y)+.124*sin(x*.78-y*.7))
        data.data[vt.index].color[3]=1

def tomcat():
    fur=skin('Sable','a27b55',.052,.67,'fff4cc',35,.48)
    stripe=skin('Chocolate','442d27',.05,.61,'c89972')
    tawny=skin('Wheat','d0a577',.05,.56,'ffebbb',32,.47)
    mane=skin('Warm buff','ad8359',.06,.62,'ffd49f',26,.58)
    chin=skin('Muzzle','f7d79e',.03,.71,'ffffdc')
    hat=skin('Top hat','1a1a38',.06,.54,'7576a6',48,.41)
    band=skin('Satin','29367b',.05,.48,'8fa4d7',49,.37)
    legs=tomcat_rig()
    start=len(m.parts)
    saber(fur,tawny,stripe,mane,chin,hat,band)
    for obj in m.parts[start:]:
        for v in obj.data.vertices:v.co.y+=35
    m.active='Trunk'
    body=smooth([(-313,417,67,65),(-284,435,112,98),(-217,442,149,137),
        (-132,462,153,148),(-56,485,142,132),(36,475,146,139),
        (121,477,167,149),(170,455,157,151),(229,412,115,111)],14)
    back=m.oval('Back',fur,[(0,y,420-v,w,h) for y,v,w,h in body],68)
    pelt(back.data,fur,stripe,tawny)
    for s in [-1,1]:
        for j in range(6):
            y=-249+j*67
            v=[341,317,321,349,344,327][j]
            tuft('Flank',stripe,reflect(s,[(39,y,v+8,22),(76,y+5,v+21,17),
                  (114,y+18,v+46,10),(149,y+22,v+109,1)]),fur,(s,0,0),.39)
    for s in (-1,1):
        for j in range(5):
            tuft('Bib',mane,reflect(s,[(79,142,404+j*29,62),(108,187,473+j*28,34),
                (78,191,536+j*21,17),(57,218,558+j*20,1.37)]),tawny)
        tuft('Bib',fur,reflect(s,[(37,229,445,61),(58,232,512,59),(39,225,583,41),
           (18,218,641,27),(0,209,674,1)]),mane)
    loop_belt('Collar',hat,0,179,448,484,149,121)
    for s in [-1,1]:
        for j in range(2):
            a=len(m.parts)
            bead('Bow',band if j else night,s*52,281-j*19,528+j*43,34,24,43,22)
            rotate(a,(s*52,281,528),'Y',s*(10+j*24))
    bead('Knot',hat,0,282,535,26,22,31)
    m.active='Belfry'
    ring('Clasp',gold,0,294,538,15,4)
    bead('Bell',gold,0,295,576,35,35,35,23)
    rim('Bell lip',bronze,0,295,576,35,35,3)
    stud('Slit',coal,0,329,582,6)
    rope('Chime',coal,[(0,330,582),(0,326,595),(0,318,601),(0,302,610)],1.8)
    for i,leg in enumerate(legs):
        for s,end in [(1,'.R'),(-1,'.L')]:tabby_limb(i,leg,s,end,fur,tawny,stripe,mane)
    # Continuous weighted tail. Paint the rings along the curve.
    rows=[(0,-226,407,45),(-34,-315,367,52),(-65,-385,330,54),(-97,-433,267,55),
          (-142,-437,197,51),(-175,-407,155,54),(-173,-351,146,55),(-149,-306,162,48),(-123,-290,178,26)]
    m.active='Tail0'
    obj=rope('Tail',mane,rows,n=22,steps=10)
    for tag in ['Tail1','Tail2']:obj.vertex_groups.new(name=tag)
    for v in obj.data.vertices:
        level=min(2,max(0,(v.co.z-41)/115))
        for j in range(3):
            w=max(0,1-abs(j-level))
            obj.vertex_groups[j].add([v.index],w,'REPLACE')
    # Let a few locks break the silhouette of every ring.
    curve=smooth(rows,5)
    for i in range(3,36,3):
        a,b,c=curve[i-1:i+2]
        tangent=Vector(c[:3])-Vector(a[:3])
        normal=Vector((1,0,0)).cross(tangent.normalized())
        tint=stripe if i%6==0 else tawny
        for j in range(10):
            t=j*tau/10
            axis=normal*cos(t)+Vector((sin(t),0,0))
            k=0 if i<9 else 1 if i<16 else 2
            m.active='Tail'+str(k)
            tuft('Tuft',tint,[(*(Vector(q[:3])+axis*q.w*mul),r)
                    for q,mul,r in [(a,.88,18),(b,1,22),(c,1,17),(curve[i+3],1.03,1.61)]],None,
                    (axis.x,axis.y,-axis.z))
    present('Mr. Nibbles',span=1250,feet=tuple('Paw'+p+s for p in ('Fore','Hind') for s in ('.R','.L')),root='Trunk')

if name=='mrNibbles':tomcat()

def looking_glass(radius=94,y=8,v=120):
    # Paint a second horizon on the spherical crown. A cool under-light
    # bouncing from below the diagonal crack keeps the sphere legible at 32px.
    mirror=m.material('Mirage','ffffff',.71,.193)
    nodes=mirror.node_tree.nodes
    dye=nodes.new('ShaderNodeVertexColor')
    dye.layer_name='Dye'
    shader=nodes.get('Principled BSDF')
    shader.inputs['Emission Strength'].default_value=.17
    for k in ('Base Color','Emission Color'):
        mirror.node_tree.links.new(dye.outputs['Color'],shader.inputs[k])
    rings=[]
    for i in range(53):
        t=pi*(i-26)/52
        r=max(.03,cos(t))*radius
        rings.append((0,y,v+sin(t)*radius,r,r))
    sphere=row_ring('Mirror',mirror,rings,74)
    shade=[Vector(color(t)) for t in ('9d7f65','402f21','261c18','0e131c','252d3b','84a0b3','caeaff','e9f3fb','631e32')]
    attr=sphere.data.color_attributes.new(name='Dye',type='BYTE_COLOR',domain='POINT')
    for vt in sphere.data.vertices:
        x,dy,z=(vt.co-pos(0,y,v))/radius
        h=min(7.99,max(0,3.71-z*4+x*1.15+.34*sin(dy*5)))
        k=int(h)
        c=shade[k].lerp(shade[k+1],h-k)
        attr.data[vt.index].color=c
    def surf(a,b,offset=0):return (a,y+sqrt(max(1,(radius+offset)**2-a*a-b*b)),v+b)
    for side in [1,-1]:
        start=len(m.parts)
        for coords in [
          [(-84,26),(-71,33),(-56,26),(-38,39),(-27,62),(-14,72),(4,85),(29,74),(43,56),(66,42),(85,21)],
          [(-36,-7),(-38,15),(-49,32)],[(-26,62),(2,63),(15,45),(22,23),(36,7)],
          [(2,63),(4,84)],[(22,24),(31,30),(49,28),(66,42)],[(47,27),(69,4),(78,-31)],
          [(43,56),(57,58),(59,69)],[(-70,34),(-64,13),(-66,-21)]]:
            rope('Fracture',iron,[surf(a,b,.36) for a,b in coords],.92,6,5)
            rope('Silvering',blade,[surf(a+1,b,.18) for a,b in coords],.45,6,5)
        if side==-1:rotate(start,(0,y,v),'Z',180)
    for i in range(3):
        start=len(m.parts)
        tuft('Window',flare,[(*surf(a,b,1.63),r) for a,b,r in
           [(0,-72,.54),(14,-59,2),(34,-41,6),(51,-21,3),(68,11,.24)]])
        tuft('Window',pale,[(*surf(a,b,2.48),r) for a,b,r in
           [(44,-54,.37),(35,-37,3.47),(19,-26,.21)]])
        rotate(start,(0,y,v),'Z',120*i)

def panel(label,mat,rows,inside=False):
    h=len(rows);w=len(rows[0])
    faces=[]
    for i in range(h-1):
        for j in range(w-1):
            a=i*w+j
            face=(a,a+1,a+w+1,a+w)
            faces.append(face[::-1] if inside else face)
    return m.mesh(label,mat,[pos(*p) for row in rows for p in row],faces,smooth=True)

def court(outer,lining,ribbon):
    def drape(r,t,q=0):
        dx=68+123*r+q
        dy=68+123*r+q
        flutes=1+.053*r*sin(10*t+.62)+.019*cos(5*t)
        return dx*sin(t)*flutes,(dy*cos(t))*flutes-12*r,390+353*r+4*sin(5*t)*r
    skirt_rig(390)
    def warp(x,y,v,t):return x,y-21*(v-390)/386,v+5*sin(t*4)
    turn('Silk',lining,[(367,54,51),(401,57,51),(450,75,69),(580,113,99),
       (746,177,147),(760,179,152),(763,177,150)],n=72,warp=warp)
    rows=[]
    for i in range(24):
        r=i/23
        angle=.184*r
        rows.append([drape(r,angle+(tau-angle*2)*j/120) for j in range(121)])
    obj=panel('Robe',outer,rows)
    weights(obj,'Pelvis',lambda v:.65*max(0,1-(30-v.co.z)/84))
    for j in [0,-1]:
        rope('Hem',ribbon,[r[j] for r in rows],3.15,8,2)
    rope('Hem',ribbon,[drape(.984,.184+(tau-.368)*j/120,1.4) for j in range(121)],4,8,1)
    rope('Fold',outer,rows[-1],5.6,9,1)

def arm_drape(s,tag,a,b,c,mat,dark,ribbon):
    bicep(s,tag,mat,a,b,1.04)
    forearm(s,tag,dark,b,c,.786)
    m.active='Elbow'+tag
    # Scoop out the cuff and fold the back under from the wrist.
    def curve(t,r,inner=0):
        xoff=(53+12*r-inner)*sin(t)
        yoff=(50+38*r-inner)*cos(t)
        v=334+90*r+r*r*(119*(.34-cos(t)*.68)-inner*.42)
        x=s*(140+40*r+xoff+18*r*cos(t))
        return x,r*38+yoff,v
    rows=[[curve(tau*j/47,i/14) for j in range(48)] for i in range(15)]
    lining=[[curve(tau*j/47,i/14,5) for j in range(48)] for i in range(15)]
    panel('Sleeve',mat,rows)
    panel('Lining',dark,lining,True)
    rope('Cuff',ribbon,rows[-1],3.3,9,2)
    rope('Trim',dark,lining[-1],2.92,9,2)
    m.active='Shoulder'+tag
    p=Vector(reflect(s,[a])[0])
    q=Vector(reflect(s,[b])[0])
    rope('Sleeve',mat,[(*p,44),(*p.lerp(q,.6),41),(*q,49)],n=28)
    bead('Fold',mat,*q,52,49,48,21)
    m.active='Wrist'+tag
    x=s*c[0];y=c[1];v=c[2]
    start=len(m.parts)
    bead('Palm',coalblack,x,y,v+15,25,24,32)
    for j in range(4):
        u=x+(j-1.5)*12
        length=v+51-abs(1.32-j)*3.75
        rope('Glove',coalblack,[(u,y,v+21,8),(u,y+11,length-7,8),
            (u+(j-2)*3,y+16,length+12,6.6)],n=8)
        rope('Finger cap',steel,[(u+(j-2)*2,y+16,length+7,7.5),
            (u+(j-2)*4,y+18,length+16,7.8),(u+(j-2)*4,y+23,length+26,5.8)],n=9)
    rope('Thumb',coalblack,[(x-s*13,y,v+11,12),(x-s*26,y+21,v+26,9),
        (x-s*34,y+31,v+43,8)],n=10)
    pill('Cap',steel,(x-s*31,y+28,v+36),(x-s*36,y+34,v+49),8)
    rotate(start,(x,y,v),'Y',-s*22)

def mirage():
    red=skin('Vermilion','b31721',.06,.58,'ff5842',53,.65)
    lining=skin('Cherry','761025',.05,.56,'bc5457')
    ribbon=skin('Pewter white','e6d8bc',.45,.34,'fff7dc')
    shoulder=(79,0,286);elbow=(140,-5,350);wrist=(196,57,449)
    skeleton(hips=415,chest=350,neck=171,shoulder=shoulder,elbow=elbow,
        wrist=wrist,hip=56,knee=(64,6,573),ankle=(68,0,767),style='spell')
    for tag in ('.R','.L'):
        for group in ('Thigh','Shin','Foot'):
            bone=group+tag
            m.keys[bone]=[(f,(x*.237,y,z),offset) for f,(x,y,z),offset in m.keys[bone]]
    m.active='Head'
    looking_glass()
    m.active='Ribcage'
    turn('Robe',red,[(229,47,42),(248,61,54),(259,87,59),(277,96,69),
        (304,95,71),(350,73,65),(377,60,58),(398,62,60)],n=48)
    for s in [-1,1]:
        rope('Lapels',red,reflect(s,[(79,-19,260,18),(66,44,266,21),
            (43,64,302,19),(0,68,366,12)]),n=14)
    # Stand-up fan collar with garnet lining and a silver piping edge.
    def wing(t,r,inner=0):
        c=cos(t)
        w=59+36*r+48*r*r-inner
        d=52+30*r+40*r*r-inner
        x=w*sin(t);y=d*c-r*34
        v=251-89*r+96*max(0,c)**5+13*cos(2*t)
        return x,y,v
    rows=[[wing(tau*j/72,i/15) for j in range(73)] for i in range(16)]
    panel('Collar',coalblack,rows)
    panel('Lining',lining,[[wing(tau*j/72,i/15,5) for j in range(73)] for i in range(16)],True)
    rope('Piping',red,rows[-1],5.21,9,2)
    for s in [-1,1]:
        rope('Collarbone',coalblack,reflect(s,[(128,24,153,5),(80,62,186,11),
             (41,76,241,12),(19,82,298,10),(0,75,366,2)]))
        rope('Edge',ribbon,reflect(s,[(131,29,152),(83,69,183),(48,88,234),
             (23,92,291),(0,82,357)]),2.73)
        for j in range(4):
            h=j*17+210
            tuft('Ray',steel,reflect(s,[(6+j*3,-68,361,2),(9+j*13,-82,306,5),
                (14+j*17,-72,h+8,7),(14+j*17,-72,h,.5)]),ribbon,(0,-1,0))
    for s,tag in [(1,'.R'),(-1,'.L')]:
        arm_drape(s,tag,shoulder,elbow,wrist,red,lining,ribbon)
        m.active='Shin'+tag
        cylinder('Leg',coalblack,s*68,0,568,787,34)
        m.active='Foot'+tag
        workboot(s,s*68,0,.774,coalblack,'plain')
    m.active='Pelvis'
    loop_belt('Waist',lining,0,0,355,401,72,72)
    for v in (358,383):
        loop_belt('Belt',steel,0,0,v,v+19,74,75)
        rim('Edge',ribbon,0,0,v,75,75,2.1)
    gem(0,84,379,27,34,chrome)
    court(red,lining,ribbon)
    m.keys['Skirt']=[(f,(x*.46,y*.56,z),offset) for f,(x,y,z),offset in m.keys['Skirt']]
    present('Mirror Master')

if name=='mirrorMaster':mirage()
