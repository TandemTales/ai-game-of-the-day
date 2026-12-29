"""The hired gun, the spring clockworks and two visitors from the river."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
from backwater import *

def weathercoat(mat,edging,waist=499,length=263,w=176,d=142,base=86):
    for s,tag in [(1,'.R'),(-1,'.L')]:
        flex('Flap'+tag,'Pelvis',(s*53,0,waist),[(1,0),(23,-3),(49,0),(55,-12+s*11),
            (61,0),(67,-12-s*11),(73,0),(79,-9),(89,0),(98,-7),(103,-14+s*6),
            (113,0),(125,-11),(145,0),(149,-11),(157,0),(165,5),(177,0),(189,-9),
            (201,0),(213,-18),(221,-9),(231,-5),(233,0),(245,-12),(265,0)])
        rows=[]
        for j in range(16):
            u=j/15
            width=base+(w-base)*u**1.09
            depth=.81*base+(d-.81*base)*u**.97
            a=.119+(.31*u)
            rows.append([(s*width*sin(t),depth*cos(t)-20*u,waist+length*u+u*8*cos(t*4))
                for t in [a+(pi-a-.084*u)*k/27 for k in range(28)]])
        panel('Coat',mat,rows)
        for j in (0,-1):rope('Edge',edging,[row[j] for row in rows],4)
        rope('Edge',edging,rows[-1],3.28)
        for bone in ('Thigh','Shin'):
            m.keys[bone+tag]=[(f,(x*.53,y,z),offset) for f,(x,y,z),offset in m.keys[bone+tag]]

def hired_gun():
    coat=skin('Oilskin','5d5139',.07,.6,'d6a875',29,.47)
    trim=skin('Worn edge','917444',.11,.52,'f5c476')
    crown=skin('Hide','704422',.06,.58,'d69255',21,.49)
    tone=skin('Peach','d6886b',.03,.57,'ffba85',46,.07)
    shoulder=(97,0,354);elbow=(137,-2,439);wrist=(169,46,531)
    skeleton(hips=498,chest=425,neck=246,shoulder=shoulder,elbow=elbow,wrist=wrist,
          hip=51,knee=(72,11,676),ankle=(83,0,772),style='gun')
    m.active='Head'
    a=len(m.parts)
    human(tone,auburn,ginger,coffee,male=False,curl=True)
    bead('Smile',carmine,0,56,139,15,5.6,6.1)
    for s in (-1,1):tuft('Lip',blush,reflect(s,[(0,59,141,4),(9,58,140,4),(18,53,132,1)]))
    bead('Teeth',ivory,0,60,137,12,2.7,2.8)
    rescale(a,(0,0,104),1.51)
    for part in m.parts[a:]:
        for vt in part.data.vertices:vt.co.z-=96
    for s in [-1,1]:
        tuft('Temple',auburn,reflect(s,[(43,62,135,31),(74,37,185,23),(89,16,229,21),
             (69,39,261,12),(47,35,251,1)]),ginger)
    for j in range(7):
        x=28+7*sin(j*2)
        y=-71-j*10
        bead('Plait',auburn,x,y,208+26*j,34-j*2,38-j*2,32,18)
        tuft('Plait',ginger,[(x-22,y-14,195+26*j,8),(x+8,y-32,209+26*j,14),
             (x+18,y-13,221+26*j,8)],auburn,(0,-1,0))
    loop_belt('Band',gold,28,-117,333,351,31,31)
    a=len(m.parts)
    western(0,0,171,207,172,126,crown)
    rotate(a,(0,0,171),'Y',7)
    rotate(a,(0,0,171),'X',-14)
    m.active='Ribcage'
    cylinder('Neck',tone,0,0,210,349,36)
    turn('Coat',coat,[(285,43,45),(311,91,63),(358,106,73),
        (394,93,72),(441,74,62),(486,76,63),(517,85,63)])
    fold([(-56,47,271),(0,78,412),(56,47,271)],(0,92,326),canvas,ivory)
    for s in [-1,1]:
        fold(reflect(s,[(51,-45,260),(101,22,254),(65,65,298),(28,91,388),
            (0,86,416),(44,54,271)]),(s*66,71,301),coat,trim,trim,3.4)
        fold(reflect(s,[(56,61,299),(88,33,345),(18,87,416),(36,81,348)]),
            (s*47,91,352),coat,trim,trim,2.35)
    for side in [1,-1]:
        rope('Bandolier',hide,[(-78,0,291,19),(-72,52*side,336,17),(-9,91*side,400,19),
             (54,58*side,451,19),(73,0,462,19)],depth=.43)
        for j in range(6):
            x=-53+j*18;v=358+j*16;y=side*(108-.54*abs(x))
            a=len(m.parts)
            cylinder('Cartridge',bronze,x,y,v-21,v+12,9)
            rim('Lip',honey,x,y,v-19,9,9,2)
            loop_belt('Band',boots,x,y,v-13,v+5,11,11)
            rotate(a,(x,y,v),'Y',47)
    weathercoat(coat,trim,484,276,183,153,93)
    m.active='Pelvis'
    loop_belt('Belt',hide,0,0,472,509,98,82)
    buckle(0,87,491,30,21,brass)
    wallet(1,97,56,557,87,39,109,-33)
    bead('Seat',coat,0,0,532,104,77,54)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        m.active='Thigh'+tag
        rope('Riding pants',coat,reflect(s,[(49,1,492,49),(61,0,578,51),(73,12,686,37)]),n=17)
        m.active='Shin'+tag
        cylinder('Binding',hide,79*s,1,658,784,41)
        rim('Band',russet,79*s,0,672,43,44,9)
        m.active='Foot'+tag
        workboot(s,83*s,0,.96,boots,'plain')
        bicep(s,tag,coat,shoulder,elbow,1.04)
        forearm(s,tag,coat,elbow,wrist,1.15)
        x=169*s
        m.active='Elbow'+tag
        start=len(m.parts)
        loop_belt('Cuff',coat,x,46,477,531,44,47)
        for z in [477,527]:rim('Edge',trim,x,46,z,44,47,3)
        rotate(start,(x,46,531),'Y',-17*s)
        rotate(start,(x,46,531),'X',27)
        m.active='Wrist'+tag
        hand(s,x,46,526,1,tone,closed=True)
    m.active='Wrist.R'
    a=len(m.parts)
    pill('Handle',boots,(161,16,549),(166,99,563),14)
    block('Frame',iron,166,87,586,42,48,68,5)
    cylinder('Chamber',shade,166,88,566,631,29)
    cylinder('Barrel',iron,172,98,614,762,14,9)
    cylinder('Ramrod',steel,172,83,616,708,6,9)
    for z in [634,749,759]:rim('Steel',tin,172,98,z,14,14,2.21)
    for j in range(6):
        t=tau*j/6
        cylinder('Chamber',steel,166+23*sin(t),88+23*cos(t),579,624,8)
    rotate(a,(163,77,561),'X',24)
    present('Hired Gun',span=1120)

if name=='hiredGun':hired_gun()
def piston_rig(height=428):
    flex('Body','Root',(0,0,height),[(f,(pitch,roll,yaw),(0,dy,dz)) for f,pitch,roll,yaw,dy,dz in [
      (1,0,0,0,0,0),(25,2,2,3,2,8),(49,0,0,0,0,0),
      (52,-2,3,3,7,0),(55,1,-3,5,2,0),(58,2,-3,1,4,0),(61,0,0,0,0,0),
      (64,-2,-3,-3,7,0),(67,1,3,-5,2,0),(70,2,3,-1,4,0),(73,0,0,0,0,0),
      (76,7,-4,-7,-22,2),(79,-9,6,11,73,6),(84,-7,1,6,48,3),(89,0,0,0,0,0),
      (94,7,0,-8,-4,28),(98,19,0,4,-13,51),(103,-18,0,1,61,-5),(107,-9,0,-3,42,0),
      (113,0,0,0,0,0),(145,0,0,0,0,0),(149,19,-7,-8,-52,29),(157,0,0,0,0,0),
      (201,0,0,0,0,0),(208,29,18,3,-51,28),(215,67,41,6,-73,3),(222,112,73,3,-81,9),
      (231,127,76,11,-69,8),(233,0,0,0,0,0),(265,0,0,0,0,0)]])

def piston_leg(tag,x,y,v,s,travel=1):
    flex(tag,'Body',(x,y,v),[(f,(r*s*travel,0,0),(0,0,z*travel))
       for f,r,z in [(1,0,0),(25,0,-10),(49,0,0),(52,14,26 if s>0 else 0),
          (55,22,31 if s>0 else 0),(58,15,9 if s>0 else 0),(61,0,0),
          (64,-14,26 if s<0 else 0),(67,-22,31 if s<0 else 0),(70,-15,9 if s<0 else 0),
          (73,0,0),(76,8,-23),(79,4,36),(89,0,0),(94,7,51),(98,11,-42),(103,-7,51),
          (107,3,33),(113,0,0),(145,0,0),(149,3,11),(157,0,0),
          (201,0,0),(213,13,24),(222,36,36),(231,29,41),(233,0,0),(265,0,0)]])

def flange(x,y,v,r):
    loop_belt('Flange',brass,x,y,v-19,v+17,r,r)
    for j in range(10):
        t=tau*j/10
        stud('Bolt',honey,x+r*sin(t),y+r*cos(t),v,r*.086)

def axle(x,y,v,r,top):
    cylinder('Cable',iron,x,y,v,top,r*.7)
    for j in range(5):
        rim('Ring',brass,x,y,v+(top-v)*(j+.5)/5,r,r,r*.13)

def brass_sole(x,y,r):
    turn('Foot',brass,[(749,r*.65,r*.68),(763,r*.88,r*.86),(778,r,r),
            (819,r,r),(828,r*.96,r*.96),(834,r*.93,r*.93)],x,y,18)
    rim('Sole',bronze,x,y,832,r*.92,r*.91,4)
    for j in [-1,0,1]:
        bead('Plate',gold,x+r*.56*j,y+r*.71,804,r*.32,r*.34,30,12)

def quakes():
    weather=skin('Weathered brass','896637',.47,.49,'21ae91',6,.56)
    piston_rig()
    bead('Boiler',weather,0,-26,453,219,282,223,28)
    bead('Cowl',brass,0,86,396,237,192,201,32)
    for j in range(14):
        t=j*tau/14
        stud('Rivet',brass,221*sin(t),2,409-199*cos(t),13)
    disk('Bow',brass,0,181,431,206,111,44)
    ring('Gasket',bronze,0,238,431,197,14)
    disk('Face',weather,0,240,432,179,33,32)
    screws(0,248,431,201,17,10)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        x=96*s
        disk('Eye',coffee,x,253,405,48,36)
        bead('Glass',onyx,x,271,405,38,27,40)
        ring('Bezel',brass,x,271,405,40,6)
        for j in [1,-1]:
            rope('Brass',gold,[(x+38*j,288,405),(x,301,405),(x,282,405+38*j)],4.46,n=8)
        tuft('Lid',brass,reflect(s,[(3,282,378,18),(43,289,357,22),
             (112,294,318,18),(164,259,323,6)]),honey)
        for j in (1,-1):
            x=s*142
            medallion(x,265,477+j*17,21,bronze)
            rope('Whisker',brass,reflect(s,[(138,267,477+17*j,13),(223+33*j,308,497+31*j,11),
                (270+37*j,344,529+43*j,10),(298+36*j,316,621+40*j,3.21)]),n=11)
        flex('Fin'+tag,'Body',(s*217,22,455),[(1,0),(22,(0,-13*s,-22*s)),(49,0),
            (55,(22,0,18*s)),(61,0),(67,(-22,0,-21*s)),(73,0),
            (79,(11,3,-37*s)),(89,0),(98,(37,-21*s,6)),(103,(-11,22*s,35*s)),(113,0),
            (145,0),(149,(18,22,29*s)),(157,0),(201,0),(222,(11,27,-25*s)),(231,19),(265,0)])
        fold(reflect(s,[(195,-36,456),(367,-124,356),(351,-118,446),
            (362,-141,542),(222,-46,501)]),(s*325,-71,454),brass,gold,gold,6)
        for j in range(-2,3):
            pill('Rib',gold,(s*244,-39,459),(s*352,-107,452+j*39),5)
        bead('Hub',bronze,s*219,-23,465,37,68,53)
        a=len(m.parts)
        medallion(s*237,-21,464,53,brass)
        rotate(a,(s*237,-21,464),'Z',-s*90)
        pill('Hinge',gold,(s*237,-32,465),(s*291,-82,459),14)
    m.active='Body'
    bead('Muzzle',coffee,0,254,513,136,63,52,23)
    rope('Pout',milk,[(-130,307,541),(-91,326,491),(0,334,462),(91,326,491),(130,307,541)],15,14)
    rope('Lip',milk,[(-124,309,541,18),(-84,313,534,23),(0,315,521,29),
        (84,313,534,23),(124,309,541,18)],n=14)
    loop_belt('Strap',brass,0,-23,462,498,226,297,32)
    block('Grille',brass,0,-288,489,211,54,132,19)
    for j in range(-2,3):block('Vent',coffee,37*j,-314,482,19,17,87,7)
    a=len(m.parts)
    turn('Stack',brass,[(42,49,51),(93,46,47),(165,48,51),(342,87,87)],0,-176)
    for v in (132,201):rim('Band',bronze,0,-176,v,48+max(0,v-165)*.21,48+max(0,v-165)*.21,5.16)
    flange(0,-176,58,74)
    cylinder('Pipe',coalblack,0,-176,36,52,47)
    rotate(a,(0,-176,342),'X',34)
    for s in [-1,1]:
        for j in [-1,1]:
            x=138*s;y=j*161
            tag='Post'+str(s)+str(j)
            piston_leg(tag,x,y,601,j*s,.79)
            bead('Socket',bronze,x,y,595,71,84,67,19)
            axle(x,y,633,43,787)
            flange(x,y,648,64)
            brass_sole(x,y,70)
    present('Quakes',span=1260,feet=tuple('Post'+str(s)+str(j) for s in [-1,1] for j in [-1,1]),root='Body')

if name=='quakes':quakes()

def sidewinder():
    shell=skin('Marrow','eccea0',.09,.48,'fff6db',23,.6)
    hover((0,0,425),.69)
    bead('Thorax',bronze,0,0,453,61,73,56,15)
    loop_belt('Cuirass',bone,0,0,401,481,51,62,12)
    for j in range(6):
        v=469+j*42
        r=41-j*4.45
        turn('Spine',shell,[(v,r*.72,r*.76),(v+14,r*.9,r*.8),
               (v+44,r,r),(v+48,r*.63,r*.71)],y=-j*6,n=12)
        rim('Plate',brass,0,-j*6,v+43,r,r,2.3)
    spike('Needle',steel,(0,-32,728),(0,-47,837),12)
    rope('Neck',shell,[(0,0,437,36),(0,17,411,32),(0,59,381,36),(0,61,358,31)],n=17)
    flex('Mask','Pelvis',(0,0,397),[(1,0),(25,(-4,4,-7)),(49,0),(55,14),(67,9),
        (73,0),(75,-8),(79,23),(89,0),(97,-12),(103,37),(113,0),
        (145,0),(149,14),(157,0),(201,0),(216,13),(231,22),(265,0)])
    row_ring('Mask',shell,smooth([(0,-132,25,2,2),(0,-149,52,7,11),(0,-162,102,9,11),
       (0,-155,135,18,19),(0,-118,177,29,25),(0,-66,213,36,46),(0,-4,246,49,68),
       (0,22,284,64,68),(0,30,317,68,71),(0,49,351,57,68),
       (0,61,379,44,59),(0,83,405,26,42),(0,99,420,7,19)],3),n=24)
    rope('Smile',coffee,[(-47,100,367),(-31,115,389),(0,126,408),(31,115,389),(47,100,367)],3)
    bead('Crown',boots,0,63,254,6,6,13)
    for s in [-1,1]:
        tuft('Socket',coal,reflect(s,[(12,119,372,2),(24,113,352,12),
            (45,95,335,13),(58,73,317,2)]),None,(s*.6,.8,0))
        stud('Ember',spark,s*34,115,348,3.94)
        for j in range(2):
            a=len(m.parts)
            bead('Whorl',boots,s*(19-j*4),83+j*15,285+j*18,6,7,10)
            rotate(a,(s*19,75,286),'Y',-s*23)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        wings(s,tag,(34,-8,454),15,8)
        for j in range(2):
            fold(reflect(s,[(36,-23,442),(127,-169,411+66*j),(229,-259,415+117*j),
                   (181,-154,452+82*j),(74,-70,453+29*j)]),
                    (144*s,-117,432+76*j),blade,steel,honey,1.8,offset=(0,-11,0))
        flex('Talon'+tag,'Pelvis',(34*s,39,453),
             [(1,0),(25,(3,-6*s,0)),(49,0),(61,(13,-21*s,0)),(73,0),(75,19),(79,78),
             (84,41),(89,0),(98,-31),(103,84),(107,68),(113,0),(145,0),(149,11),
             (157,0),(201,0),(217,45),(231,13),(265,0)])
        medallion(s*35,55,457,23,bronze)
        path=reflect(s,[(35,56,451,11),(76,109,521,9),(115,158,599,8),
            (119,196,667,7),(108,204,719,1.44)])
        rope('Thorn',bronze,path,n=9)
        for i,p in enumerate(smooth(path,3)[2:-3]):
            spike('Thorn',brass,p[:3],(p.x+16*s*(-1)**i,p.y+11,p.z+11),5,n=6)
    present('Sidewinder',span=1110,root=None)

if name=='sidewinder':sidewinder()

def stripes(label,a,b,profile,x=0,y=0,count=7,swirl=.18,hem=6,tilt=0):
    # One continuous chart around the cloth. Interpolated dye matches
    # stripes in Cycles and the low draw-call vertex-color material.
    rows=[]
    n=count*2
    for i,p in enumerate(profile):
        u=i/(len(profile)-1)
        v,w,d=p
        row=[]
        for j in range(n):
            for k in [0,.06,.33,.66,.94]:
                t=(j+k)*tau/n
                phase=t+u*swirl
                amp=1+.071*sin(phase*7)+.041*sin(phase*4+.41)
                row.append(pos(x+w*sin(phase)*amp,y+d*cos(phase)*amp,
                       v+u**2*(hem*(.4*sin(23*t)+.61*sin(t*9))+tilt*cos(t))))
        rows.append(row)
    mat=m.material(label,'ffffff',.08,.68)
    obj=m.loft(label,mat,rows,smooth=True)
    dye=mat.node_tree.nodes.new('ShaderNodeVertexColor')
    dye.layer_name='Dye'
    mat.node_tree.links.new(dye.outputs['Color'],mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    data=obj.data.color_attributes.new(name='Dye',type='BYTE_COLOR',domain='POINT')
    for vt in obj.data.vertices:
        tint=a if (vt.index//5)%2 else b
        data.data[vt.index].color=tint.diffuse_color
    return obj

def ferryman():
    cloth=skin('Rain hat','403743',.19,.51,'ffc161',19,.71)
    bluegrey=skin('Soot','444859',.08,.68,'858281')
    flax=skin('Old canvas','a18b7c',.04,.68,'e9c797')
    a=(97,0,388);b=(149,31,482);c=(174,103,528)
    skeleton(hips=502,chest=440,neck=292,shoulder=a,elbow=b,wrist=c,
       hip=42,knee=(51,2,667),ankle=(57,0,783),style='staff')
    m.active='Head'
    bead('Head',coal,0,0,223,126,121,115,28)
    for s in [-1,1]:
        bead('Light',pale,s*34,121,225,15.6,15,17,17)
    def crumple(x,y,v,t):
        wave=1+.026*sin(5*t+v*.024)+.07*sin(t*3-v/92)
        return x*wave,y*wave,v+8*sin(t*3)-86*max(0,cos(t))**2
    turn('Sou-wester',cloth,[(57,40,39),(68,89,84),(102,119,104),(143,117,113),
        (187,129,127),(209,161,154),(249,181,167),(271,177,171),
        (261,167,158),(197,113,118)],0,-16,56,crumple)
    rim('Hem',hide,0,-16,267,181,169,6,crumple)
    for s in [-1,1]:
        start=len(m.parts)
        ring('Eyelet',brass,s*89,78,145,13,4)
        rotate(start,(s*89,72,145),'Z',s*-33)
    for i in range(5):
        for j in range(2):
            rope('Net',brass,[(-72+19*i-14*k,-97-19*k,78+18*i+23*j+28*k)
              for k in range(4)],2.83)
    for j in [1,2]:
        x=-112+51*j
        bead('Float',canvas,x,-155,162+21*j,19,21,32)
        loop_belt('Stripe',carmine,x,-155,156+21*j,168+21*j,21,21)
    m.active='Ribcage'
    stripes('Shirt',bluegrey,flax,[(278,73,63),(318,101,82),(394,112,97),(481,106,93)])
    stripes('Capelet',flax,bluegrey,[(273,67,74),(287,89,88),(351,117,105),
        (404,163,145)],swirl=-.154,hem=17,tilt=-10)
    rim('Collar',cloth,0,0,282,88,92,18)
    m.active='Pelvis'
    stripes('Oilstained',bluegrey,flax,[(438,96,88),(503,113,97),(594,139,122),
            (642,156,137),(691,166,152)],swirl=-.08,hem=44)
    for j in range(3):
        rope('Rope',brass if j else boots,[((119+6*sin(p))*sin(t),(106+6*sin(p))*cos(t),
            463+6*cos(p)) for t in (i*tau/200 for i in range(201)) for p in [32*t+tau*j/3]],7,7,1)
    for x in (-59,-77):
        rope('Tail',brass,[(x-11,86,456,11),(x,94,498,8),(x+12,127,604,12)],n=8)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        bicep(s,tag,bluegrey,a,b,1.31)
        forearm(s,tag,cloth,b,c,1.42)
        m.active='Elbow'+tag
        start=len(m.parts)
        stripes('Cuff',bluegrey,flax,[(443,43,41),(474,45,47),(523,66,71)],s*151,44,count=4)
        rotate(start,(149*s,31,482),'X',44)
        m.active='Wrist'+tag
        bead('Mitten',coalblack,s*174,131,556,42,37,53)
        bead('Thumb',coalblack,s*147,159,539,24,29,31)
        m.active='Shin'+tag
        cylinder('Boot',coalblack,s*58,0,655,778,42)
        rim('Cuff',cloth,s*58,0,698,46,46,6)
        m.active='Foot'+tag
        workboot(s,s*57,0,.9,coalblack,'plain')
        for group in ('Thigh','Shin'):
            m.keys[group+tag]=[(f,(x*.32,y,z),p) for f,(x,y,z),p in m.keys[group+tag]]
    m.active='Wrist.R'
    x=181
    cylinder('Gaff',boots,x,153,193,792,14,16)
    for z in (203,723,780):rim('Ferule',copper,x,153,z,16,16,4)
    rope('Boat hook',bronze,[(x,153,207,17),(x,154,166,14),(188,158,132,16),
        (213,162,107,17),(253,163,117,12),(270,161,154,8),(274,161,181,.54)],n=13)
    m.keys['Wrist.R']=[(f,(a-24 if 72<f<113 else a,b,c),p) for f,(a,b,c),p in m.keys['Wrist.R']]
    # The long pole needs room at the back of the swing. Reach across
    # the lane by rotating the torso while the right elbow stays out.
    m.keys['Shoulder.R']=[(f,rot,(0,0,0)) for f,rot in [
        (1,(0,0,0)),(22,(2,-3,0)),(49,(0,0,0)),(55,(-20,-7,0)),(61,(0,0,0)),
        (67,(16,-7,0)),(73,(0,0,0)),(76,(14,-16,-4)),(79,(53,-13,-39)),
        (83,(57,-15,-32)),(89,(0,0,0)),(94,(8,-32,8)),(98,(11,-39,8)),
        (103,(62,-17,-53)),(107,(54,-19,-47)),(113,(0,0,0)),
        (145,(0,0,0)),(149,(-21,-24,4)),(157,(0,0,0)),(201,(0,0,0)),
        (207,(-15,-16,12)),(216,(20,-28,5)),(231,(12,-25,0)),(233,(0,0,0)),(265,(0,0,0))]]
    m.keys['Elbow.R']=[(f,(v,0,0),(0,0,0)) for f,v in [
        (1,0),(49,0),(55,8),(61,0),(67,7),(73,0),(76,28),(79,11),(83,12),
        (89,0),(94,43),(98,51),(103,4),(107,4),(113,0),(145,0),(149,14),
        (157,0),(201,0),(221,14),(231,3),(233,0),(265,0)]]
    def gaff_arc(rig):
        # Keep the point forward, even at the apex of the elbow swing.
        bone=rig.pose.bones['Wrist.R']
        targets=[(1,0),(49,0),(55,-13),(61,-8),(67,-6),(73,0),
            (76,9),(79,-48),(83,-46),(89,0),(93,12),(98,17),(103,-66),(108,-59),
            (113,0),(145,0),(149,-16),(157,0),(201,0),(211,28),(218,42),(231,46),(233,0),(265,0)]
        keys=[]
        euler=None
        for (f,a),(t,b) in zip(targets,targets[1:]):
            for frame in range(f,t):
                scene.frame_set(frame)
                u=(frame-f)/(t-f)
                swing=a+(b-a)*u*u*(3-2*u)
                matrix=bone.parent.matrix.to_3x3().inverted()@Matrix.Rotation(radians(swing),3,'X')
                euler=matrix.to_euler('XYZ',euler) if euler else matrix.to_euler()
                keys.append((frame,euler))
        for f,ang in keys:
            bone.rotation_euler=ang
            bone.keyframe_insert('rotation_euler',frame=f)
    present('River Dweller',span=1170,adjust=gaff_arc)

if name=='riverDweller':ferryman()
