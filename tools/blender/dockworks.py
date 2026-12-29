"""Mechanical visitors from Mirewatch's dry docks and the vault."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
from mirewatch import *

def blown_glass(strength=.52):
    pane=m.material('Mica','ffedd6',.23,.22)
    pane['transparent']=True
    graph=pane.node_tree
    trans=graph.nodes.new('ShaderNodeBsdfTransparent')
    trans.inputs[0].default_value=(.98,.98,.99,1)
    facing=graph.nodes.new('ShaderNodeLayerWeight')
    gain=graph.nodes.new('ShaderNodeMath')
    gain.operation='MULTIPLY_ADD'
    gain.inputs[1].default_value=strength
    gain.inputs[2].default_value=.21
    graph.links.new(facing.outputs['Facing'],gain.inputs[0])
    mix=graph.nodes.new('ShaderNodeMixShader')
    graph.links.new(gain.outputs['Value'],mix.inputs[0])
    graph.links.new(trans.outputs[0],mix.inputs[1])
    graph.links.new(graph.nodes.get('Principled BSDF').outputs[0],mix.inputs[2])
    graph.links.new(mix.outputs[0],graph.nodes.get('Material Output').inputs['Surface'])
    return pane

def clock_leg(path,s,tint=gold,dark=iron,k=1):
    for j in range(len(path)-1):
        p,q=path[j:j+2]
        stud('Knee',dark,*p,(24 if j!=2 else 19)*k)
        stud('Hinge',brass,p[0]+s*16*k,p[1]+6,p[2],13*k)
        stud('Pin',honey,p[0]+s*26*k,p[1]+6,p[2],5*k)
        pill('Axle',dark,p,q,12*k,9)
        a=Vector(p);b=Vector(q)
        rope('Shield',tint,[(*a.lerp(b,t),k*r) for t,r in [(.14,18),(.21,19),
             (.61,16),(.82,17),(.86,18)]],n=9,steps=2)

def stiletto_eye(s,x,y,v,r=55):
    stone=skin('Jet','123239',.53,.19,'33727a',53,.38)
    a=len(m.parts)
    bead('Eye socket',brass,x,y,v,r*1.34,r*.78,r*1.37,23)
    bead('Eye',stone,x,y+r*.26,v,r*1.04,r*.87,r*1.18,17)
    for j in range(5):
        for i in range(5):
            xx=(j-2)*r*.31;dz=(i-2)*r*.36+(j%2)*r*.14
            yy=y+r*.26+r*.866*sqrt(max(.002,1-(xx/(r*1.04))**2-(dz/(r*1.18))**2))
            bead('Facet',stone,x+xx,yy,v+dz,r*.158,r*.061,r*.171,8)
    stud('Glint',pale,x+11,y+r*1.15,v-14,6)
    rotate(a,(x,y,v),'Z',-s*31)

def stingy():
    hover((0,0,322),.76)
    # Rock back so the sting clears the jaws during the lunge.
    tilt={76:-8,79:21,83:14,94:-11,98:-17,103:32,107:18}
    m.keys['Pelvis']=[(f,(tilt.get(f,x),y,z),delta) for f,(x,y,z),delta in m.keys['Pelvis']]
    mica=blown_glass(.33)
    bead('Thorax',coffee,0,31,321,133,149,141,25)
    bead('Plating',gold,0,36,254,107,128,87,21)
    bead('Head',brass,0,202,328,144,128,111,24)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        m.active='Pelvis'
        x=s*82
        stiletto_eye(s,x,286,321,65)
        tuft('Brow',gold,reflect(s,[(3,343,333,21),(52,327,271,26),
            (106,308,243,23),(137,277,258,5.7)]),honey)
        rope('Antenna',bronze,reflect(s,[(32,246,235,9),(63,259,139,11),
               (133,283,101,13),(196,309,138,2)]))
        for j in range(6):stud('Segment',brass,s*(32+j*7),245+j*3,234-j*19,11.31)
        spike('Fang',gold,(s*36,298,394),(s*21,353,459),16,(s*17,11,0))
        a=len(m.parts)
        gear(s*146,0,335,44,18)
        rotate(a,(s*146,0,335),'Z',-s*90)
        wings(s,tag,(s*106,0,282),16,8)
        for j in [0,1]:
            rows=reflect(s,[(116,22,281,14),(213,-77,242+87*j,44-j*21),
                   (323-j*45,-233,172+169*j,78-j*39),(402-j*78,-362,101+j*243,62-j*36),
                   (422-j*93,-438,61+j*271,2)])
            rope('Mica',mica,rows,n=14,axis=(s*.67,.71,.31),depth=.084)
            for sign in (-1,1):
                rope('Spar',ivory,[(x+sign*r*.351*s,y+sign*r*.35,v+sign*r*.82,r*.039+2.1)
                          for x,y,v,r in rows],n=6)
            rope('Vein',honey,[(x,y,v) for x,y,v,r in rows],2.47,n=6)
            for i in (1,2,3):
                x,y,v,r=rows[i]
                pill('Fork',ivory,(x,y,v),(x+37*s,y-32,v+r*.5),2.21,6)
        for j in range(3):
            flex('Leg'+str(j)+tag,'Pelvis',(s*76,94-j*78,401),[(1,0),(17,9*s),(49,0),
               (55,(s*(13-7*j),-8*s,0)),(67,(-s*(13-7*j),-8*s,0)),(73,0),
               (79,(-29,-29*s,0)),(89,0),(98,4),(103,(-33,-32*s,0)),(113,0),
               (145,0),(149,17),(157,0),(201,0),(212,32),(230,17),(265,0)])
            d=j*46;t=221-j*163
            path=reflect(s,[(79,101-j*91,396),(154+d,t*.62,422),
              (186+d,t*.79,532-j*11),(209+d,t,671-18*j)])
            clock_leg(path,s,brass,bronze,.856)
            spike('Claw',bronze,path[-1],(s*(211+d),t+22,765-11*j),12,(s*9,4,-3))
    flex('Sting','Pelvis',(0,-14,391),[(1,0),(21,-7),(49,0),(55,7),(61,0),(67,-4),(73,0),
        (76,13),(79,83),(82,94),(89,0),(98,12),(103,77),(107,91),(113,0),
        (145,0),(149,-18),(157,0),(201,0),(213,37),(231,84),(265,0)])
    start=len(m.parts)
    for j in range(6):
        r=57+22*sin(j*.7)-j*j*1.35
        v=366+j*58
        turn('Abdomen',gold if j%2 else coffee,[(v-11,r*.79,r*.79),
             (v+3,r,r),(v+52,r,r),(v+73,r*.81,r*.82)],n=25)
    spike('Sting',steel,(0,0,701),(0,28,822),28,(0,-15,-14))
    rotate(start,(0,0,366),'X',-39)
    present('Stingy',span=1330,root=None)

if name=='stingy':stingy()

def automa():
    piston_rig(218)
    mica=blown_glass(.27)
    patina=skin('Tarnish','b88135',.54,.41,'e8be60',20,.49)
    # The iron coil is a continuous helical tube, skinned between shell and boot.
    for s,tag in [(1,'.R'),(-1,'.L')]:
        x=s*165
        m.active='Body'
        bead('Socket',bronze,x,-11,286,64,68,54)
        flange(x,-11,313,59)
        frames=[(1,0,0),(13,0,41),(25,0,-21),(37,0,42),(49,0,0),
            (52,75,93 if s>0 else 55),(55,144,86 if s>0 else -43),
            (58,107,-18),(61,0,0),(64,-75,93 if s<0 else 55),
            (67,-144,86 if s<0 else -43),(70,-107,-18),(73,0,0),
            (76,-23,68),(79,12,-21),(83,0,82),(89,0,0),(94,8,97),
            (98,13,138),(103,0,-87),(107,-44,118),(113,0,0),
            (145,0,0),(149,81,61),(157,0,0),(201,0,0),(207,74,141),
            (213,91,212),(223,162,134),(231,127,178),(233,0,0),(265,0,0)]
        flex('Foot'+tag,'Body',(x,-11,779),
            [(f,(0,s*3*sin((f-1)*tau/24),0),(0,dy*s,dz)) for f,dy,dz in frames])
        path=[(x+45*sin(t*tau*10),-11+45*cos(t*tau*10),322+450*t) for t in [i/160 for i in range(161)]]
        weights(rope('Return spring',tin,path,10,10,1),'Body',lambda q:(q.co.z+329)/402)
        turn('Foot',patina,[(741,33,33),(748,42,42),(761,51,51),(767,51,51),
               (770,65,65),(826,65,65),(833,62,62)],x,-11,28)
        rim('Lip',bronze,x,-11,831,62,62,6)
        rim('Lip',gold,x,-11,768,61,61,6)
        for j in range(8):stud('Plug',brass,x+64*sin(j*pi/4),-11+64*cos(j*pi/4),796,8)
    m.active='Body'
    bead('Boiler',coffee,0,-41,216,193,224,116,24)
    # Overlapping scales arch over the abdomen.
    for j in range(4):
        start=len(m.parts)
        bead('Scute',patina,0,-105-j*24,128+39*j,144+j*13,153-4*j,87-j*3,22)
        rim('Edge',brass,0,-105-j*24,128+39*j,144+j*13,153-4*j,7)
        rotate(start,(0,-118,144),'X',19)
    disk('Gearbox',bronze,0,-251,238,52,69,29)
    gear(0,-287,238,37,15)
    stud('Rod',honey,0,-297,238,9)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        for j in range(3):
            x=161-24*j;v=192+28*j;y=69-j*91
            flex('Pincer'+str(j)+tag,'Body',(s*x,y,v),[(1,0),(25,(6,-8*s,0)),(49,0),
                (55,((17-14*j)*s,0,0)),(67,((14*j-17)*s,0,0)),(73,0),
                (76,(9,-19*s,-8*s)),(79,(51,8*s,17*s)),(89,0),
                (98,(22,-37*s,-6*s)),(103,(79,8*s,16*s)),(113,0),
                (145,0),(149,(61,-28*s,-11*s)),(157,0),(201,0),(219,-18),(231,-3),(265,0)])
            a=len(m.parts)
            p=x+34+j*36
            path=reflect(s,[(x,y,v),(p,y+59-j*50,v+29),(p+19,y+108-j*92,v+94)])
            clock_leg(path,s,patina,bronze,1.28)
            t,h,k=path[-1]
            stud('Cuff',bronze,t,h,k,29)
            spike('Hook',brass,path[-1],(t-32*s,h+21,k+69),24,(s*19,9,4))
        m.active='Body'
        spike('Fang',gold,(55*s,224,225),(31*s,306,359),32,(27*s,29,-1))
        stud('Dowel',brass,s*48,224,231,37)
    bead('Snout',bronze,0,109,212,173,138,95,24)
    a=len(m.parts)
    turn('Bell',mica,[(17,17,19),(23,49,61),(37,83,91),(69,115,132),
          (103,144,162),(139,157,182),(164,161,191)],0,77,32)
    loop_belt('Binding',patina,0,77,151,181,164,197,32)
    for j in range(20):stud('Rivet',honey,165*sin(tau*j/20),77+198*cos(tau*j/20),165,8)
    rotate(a,(0,77,165),'X',-11)
    for j,(x,y,v,r,b) in enumerate([(0,146,114,47,0),(91,93,123,36,-90),(-91,93,123,36,90),
                                      (0,37,88,42,0),(47,159,143,23,-90),(-47,159,143,23,90)]):
        flex('Pinion'+str(j),'Body',(x,y,v),[(1+i*22,((1 if b<0 else -1)*i*86,0,0) if b else (0,(1 if j%2 else -1)*i*113,0))
             for i in range(13)])
        a=len(m.parts)
        gear(x,y,v,r,15)
        rotate(a,(x,y,v),'Z',b)
    m.active='Body'
    disk('Monocle',bronze,0,245,178,63,77,26)
    disk('Glass',coalblack,0,288,178,47,17,29)
    ring('Monocle',brass,0,283,178,56,9)
    bead('Iris',carmine,0,296,178,34,23,34)
    stud('Core',garnet,0,317,178,11)
    stud('Glint',cream,13,316,158,6)
    present('Automa-Tick',root='Body')

if name=='automatick':automa()

def spider_legs(mat=brass,dark=iron,thin=False):
    feet=[]
    for s,tag in ((1,'.R'),(-1,'.L')):
        for j,(x,y,w,q,v) in enumerate([(122,112,339,488,413),(155,67,562,202,378),
                                         (163,-37,466,-226,282),(129,-122,275,-489,246)]):
            leg='Blade'+str(j)+tag
            feet.append(leg)
            a=s if j%2==0 else -s
            flex(leg,'Body',(s*x,y,463),[(1,0),(25,(a*1.7,s*2,0)),(49,0),
              (52,(a*9,-s*(6 if a>0 else 0),-a*5*s)),(55,(a*14,-s*(9 if a>0 else 0),-a*12*s)),
              (58,(a*11,-s*(4 if a>0 else 0),-a*7*s)),(61,0),
              (64,(-a*9,-s*(6 if a<0 else 0),a*5*s)),(67,(-a*14,-s*(9 if a<0 else 0),a*12*s)),
              (70,(-a*11,-s*(4 if a<0 else 0),a*7*s)),(73,0),
              (76,(8,-s*7,s*5)),(79,(39 if j==0 else 11-j*4,s*-3,-s*6)),(89,0),
              (98,(18-j*7,-16*s,11*s)),(103,(62-j*21,-4*s,-13*s)),(107,(24-j*7,0,-5*s)),(113,0),
              (145,0),(149,(17*a,-9*s,0)),(157,0),(201,0),(214,(a*15,s*29,s*7)),
              (225,(a*24,s*37,s*27)),(231,(a*19,s*42,s*18)),(233,0),(265,0)])
            path=reflect(s,[(x,y,456),(x*1.43,y*1.5,436),
               (w*.71,q*.567,v),(w*.843,q*.768,513),(w*.96,q*.934,665)])
            clock_leg(path,s,mat,dark,.95 if thin else 1.75)
            stud('Toe',dark,*path[-1],16 if thin else 27)
            spike('Needle',mat if thin else dark,path[-1],(s*w,q,836),18 if thin else 28,(s*6,q*.021,-1))
        m.active='Body'
    return feet

def scroll(s,x,y,v,mat,radius,project):
    p=[]
    for j in range(49):
        a=j*tau/42
        r=radius*(1-j*.018)
        p.append((*project(x+s*r*cos(a),y+s*r*sin(a),v),r*.046+3.8))
    rope('Arabesque',mat,p,n=7,steps=1)

def tickles():
    piston_rig(407)
    dark=skin('Blackened brass','493427',.63,.42,'ffdc90',23,.43)
    ruby=skin('Garnet','bd0c22',.54,.23,'ff5966',31,.41)
    legs=spider_legs(brass,dark)
    bead('Head',dark,0,144,394,183,155,161,26)
    bead('Thorax',dark,0,-138,319,207,237,224,28)
    for j in (-1,0,1):
        a=len(m.parts)
        loop_belt('Band',bronze,0,-138,297,341,208,239,39)
        for i in range(22):
            t=tau*i/22
            stud('Bolt',brass,211*sin(t),-138+239*cos(t),319,8)
        rotate(a,(0,-138,319),'Y',j*90 if j>=0 else 0)
        if j<0:
            rescale(a,(0,-138,319),(1,224/237,237/224))
            rotate(a,(0,-138,319),'X',90)
    for s in [-1,1]:
        for p in (-1,1):
            def back(x,y,v):
                return x,y,318-226*sqrt(max(.012,1-(x/211)**2-((y+138)/240)**2))
            scroll(s*p,101*s,-138+114*p,0,gold,68,back)
            rope('Vine',gold,[back(x*s,-138+y*p,0) for x,y in
                     [(36,209),(53,183),(98,177),(154,126),(167,78),(142,48)]],7)
    a=len(m.parts)
    bead('Eye plate',brass,0,253,357,155,61,128,23)
    for x,v,r in ((0,377,39),(42,312,25),(-42,312,25),(82,364,26),(-82,364,26)):
        y=252+61*sqrt(1-(x/155)**2-((v-357)/128)**2)
        bead('Socket',bronze,x,y,v,r*1.27,r*.6,r*1.27,20)
        ring('Gold',gold,x,y+3,v,r*1.16,r*.11)
        stud('Ruby',ruby,x,y+9,v,r)
        stud('Caustic',pollen,x+r*.38,y+r*.91,v-r*.46,3.6)
    for s in (1,-1):
        rope('Scroll',bronze,reflect(s,[(8,285,290),(37,279,261),(86,268,271),(127,271,316),(114,284,331)]),6)
        spike('Brow',gold,(0,301,325),(s*106,272,265),14,(s*7,3,-29))
    rotate(a,(0,253,357),'X',19)
    for s,tag in ((1,'.R'),(-1,'.L')):
        x=s*74
        flex('Fang'+tag,'Body',(x,262,441),[(1,0),(25,(11,-s*7,0)),(49,0),
            (55,(7,5*s,0)),(67,(-6,-3*s,0)),(73,0),(76,(15,-21*s,0)),(79,(42,11*s,0)),
            (89,0),(98,(13,-32*s,0)),(103,(52,13*s,0)),(113,0),
            (145,0),(149,(31,-17*s,0)),(157,0),(201,0),(218,-13),(231,-4),(265,0)])
        stud('Pivot',brass,x,262,441,32)
        fold(reflect(s,[(46,269,454),(89,267,451),(112,316,508),(83,346,557),
             (56,421,705),(54,323,554),(41,304,516)]),(s*86,367,544),gold,brass,honey,6)
        stud('Pin',dark,s*78,347,513,11)
        rope('Point',bronze,reflect(s,[(67,273,458,8),(77,363,536,6),(56,422,688,1)]))
        m.active='Body'
        rope('Spiral',bronze,reflect(s,[(12,304,397),(36,308,433),(65,308,421),(59,311,406),(51,315,412)]),4.5)
    present('Tickles',1420,feet=legs,root='Body')

if name=='tickles':tickles()

cast=skin('Sooty plate','574338',.54,.53,'d29b65',27,.71)
weld=skin('Edge','906745',.51,.5,'ffd493',32,.54)
sole=skin('Oxblood','822b21',.19,.45,'bb5d4c',30,.61)

def valve(x,y,v,r,mat=brass):
    ring('Wheel',mat,x,y,v,r,r*.147)
    for j in range(3):
        t=tau*j/3
        pill('Spoke',mat,(x,y,v),(x+sin(t)*r,y,v+cos(t)*r),r*.112)
    disk('Hub',bronze,x,y,v,r*.27,21)
    stud('Rivet',gold,x,y+12,v,r*.151)

def rattle(s,tag,shoulder,elbow,wrist,shield=False):
    def side(q):return s*q[0],*q[1:]
    a,b,c=map(side,(shoulder,elbow,wrist))
    m.active='Shoulder'+tag
    stud('Pivot',iron,*a,37)
    x,y,v=a
    bead('Pad',cast,x+13*s,y,v-7,44,40,38,20)
    stud('Pin',brass,x+42*s,y+17,v-11,9)
    pill('Sleeve',cast,a,b,23,15)
    m.active='Elbow'+tag
    stud('Pivot',weld,*b,28)
    pill('Sleeve',cast,b,c,28,13)
    stud('Cuff',weld,*c,37)
    x,y,v=c
    m.active='Wrist'+tag
    hand(s,x,y,v,1.19,cast,True,True)
    if shield:
        # Kept on the forearm during the full block and counter animation.
        m.active='Elbow'+tag
        p=len(m.parts);v-=19
        x-=44;y+=13
        disk('Guard',cast,x,y,v,127,47,36)
        ring('Welt',weld,x,y+19,v,126,13)
        ring('Welt',weld,x,y-19,v,126,13)
        ring('Collar',iron,x,y+21,v,100,6)
        valve(x,y+45,v,48,weld)
        for j in range(6):
            t=j*tau/6+.51
            xx=x+96*sin(t);zz=v+96*cos(t)
            stud('Bolt',weld,xx,y+27,zz,16)
            stud('Nut',brass,xx,y+39,zz,7)
        for j in (-1,1):
            block('Latch',weld,x+111,y,v+j*44,27,67,23,4)
            stud('Rivet',brass,x+114,y+31,v+j*44,7)
        rotate(p,(x,y,v),'Z',62)

def bernie():
    shoulder=(133,0,344);elbow=(204,17,423);wrist=(199,61,483)
    skeleton(hips=518,chest=421,neck=301,shoulder=shoulder,elbow=elbow,wrist=wrist,
         hip=82,knee=(107,26,631),ankle=(122,0,773),style='claws')
    # Draw the shield across the breast in Bulwark Stance. Punch on the near side.
    for bone,pose,quick,heavy in [
       ('Shoulder.R',(19,-7,3),(58,-12,3),(67,-8,-1)),('Elbow.R',(23,0,0),(-6,0,-1),(2,0,0)),
       ('Shoulder.L',(53,-16,-46),(-14,1,-12),(-21,4,-8)),('Elbow.L',(13,-26,-34),(1,0,0),(7,0,0))]:
        m.keys[bone]=[(f,pose if 162<=f<=173 else quick if 79<=f<=82 else heavy if 103<=f<=107 else r,d)
                     for f,r,d in m.keys[bone]]
    m.active='Pelvis'
    bead('Base',cast,0,0,495,128,116,94)
    m.active='Ribcage'
    bead('Boiler',cast,0,0,424,158,147,157,32)
    for j in range(4):
        p=len(m.parts)
        for s in (-1,1):
            x=s*75
            rope('Weld',weld,[(x*(1-i*i*.03),128*(1-i*i*.03),424+i*23) for i in range(-5,6)],2.6)
        rotate(p,(0,0,424),'Z',90*j)
    a=len(m.parts)
    loop_belt('Apron',weld,0,0,405,443,162,151,41)
    rotate(a,(0,0,424),'Y',90)
    loop_belt('Strap',weld,0,0,482,518,146,143)
    for j in range(19):
        t=tau*j/19
        stud('Stud',brass,145*sin(t),143*cos(t),501,8)
    for s in (-1,1):
        for i in range(3):
            t=(i-1)*pi/7
            stud('Stud',brass,0,s*147*cos(t),424+151*sin(t),10)
    m.active='Head'
    turn('Head',cast,[(162,79,83),(186,87,89),(242,96,95),(281,104,104),
          (303,104,104),(311,97,97)],n=34)
    rim('Jaw',weld,0,0,299,104,104,5)
    for s in (-1,1):
        st=len(m.parts)
        bead('Socket',coffee,s*45,86,244,38,16,21)
        bead('Coals',shamrock,s*45,97,244,24,10,14)
        stud('Glint',pale,s*37,105,244,5)
        rotate(st,(s*45,87,244),'Y',-23*s)
        rope('Brow',weld,reflect(s,[(1,113,244,5),(43,94,223,14),(88,72,205,11)]))
        stud('Bolt',brass,s*91,49,283,8)
    bead('Vent',coffee,0,99,288,53,11,18)
    for i in range(-2,3):
        block('Grille',weld,16*i,110,289+2*i*i,6,8,33-i*i*3)
    rope('Frown',brass,[(-56,99,305),(-34,114,278),(0,113,270),(34,114,278),(56,99,305)],6)
    p=len(m.parts)
    loop_belt('Hat brim',cast,0,0,183,207,147,147)
    rim('Edge',weld,0,0,192,148,148,6)
    turn('Chimney',cast,[(22,78,78),(29,85,85),(61,78,78),(119,73,73),
          (164,82,82),(189,84,84)],n=34)
    cylinder('Soot',coffee,0,0,19,24,72)
    rim('Edge',weld,0,0,23,78,78,6)
    loop_belt('Band',weld,0,0,151,179,88,88)
    for j in range(11):
        t=j*tau/11
        stud('Bolt',brass,88*sin(t),88*cos(t),167,7)
    rotate(p,(0,0,201),'Y',-4)
    rotate(p,(0,0,201),'X',-5)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        m.active='Thigh'+tag
        a=(s*83,0,539);b=(s*107,27,631);c=(s*122,0,746)
        pill('Thigh',cast,a,b,24)
        stud('Hip',weld,s*88,4,568,39)
        m.active='Shin'+tag
        stud('Knee',cast,*b,33)
        stud('Knee',brass,s*126,48,630,16)
        pill('Shin',cast,b,c,19)
        m.active='Foot'+tag
        workboot(s,s*122,0,.83,sole,'metal',sole,-28)
        loop_belt('Spat',weld,s*122,0,706,731,37,42)
        screws(s*122,36,718,11,2,5)
        rattle(s,tag,shoulder,elbow,wrist,s<0)
    present('Bulwark Bernie')

if name=='bulwarkBernie':bernie()

def sentroid():
    # The tread follows a pair of straight runs and two semicircular idlers.
    # Both tracks can share each link's bone in the side-scrolling game.
    piston_rig(631)
    m.keys['Body']=[(f,(0,0,0),(0,0,0)) if f<=201 else (f,r,d) for f,r,d in m.keys['Body']]
    aged=skin('Gun carriage','aa9a8c',.55,.5,'fff8f4',20,.72)
    tire=skin('Hard rubber','362b28',.22,.6,'9d8180',24,.59)
    block('Chassis',aged,0,0,657,361,401,158,16)
    block('Front',cast,0,189,658,229,54,118,9)
    medallion(0,217,653,37,brass)
    for j in range(6):
        block('Fin',iron,(j-2.5)*29,-213,648,19,29,82,4)
    for s in (-1,1):
        x=s*174
        block('Belt',tire,x,0,713,111,326,206,17)
        for i in [-1,0,1]:
            y=i*155;a=len(m.parts)
            disk('Roller',tire,x,y,713,102,123)
            disk('Plate',aged,x,y+64,713,76,22)
            ring('Lip',weld,x,y+75,713,61,7)
            rotate(a,(x,y,713),'Z',-90*s)
            a=len(m.parts);v=713
            flex('Axle'+str(s)+'-'+str(i),'Body',(x,y,v),[(1,0),(49,0),(73,-180),(74,0),(265,0)])
            stud('Hub',brass,x+s*78,y,v,31)
            for j in range(6):
                t=tau*j/6
                stud('Bolt',brass,x+s*76,y+47*sin(t),v+47*cos(t),6)
            m.active='Body'
    count=32
    w=155;r=108;c=4*w+tau*r
    def path(d):
        q=d%c
        if q<2*w: y,z,a=-w+q,-r,0
        elif q<2*w+pi*r:
            a=(q-2*w)/r
            y,z=w+r*sin(a),-r*cos(a)
        elif q<4*w+pi*r:y,z,a=3*w+pi*r-q,r,pi
        else:
            a=pi+(q-4*w-pi*r)/r
            y,z=-w+r*sin(a),-r*cos(a)
        return y,z,-a*180/pi-(d//c)*360
    for j in range(count):
        d=j*c/count
        y,z,a=path(d)
        keys=[(1,0)]
        for f in range(49,74):
            yy,zz,aa=path(d+(f-49)*c*.25/24)
            keys.append((f,aa-a,(0,yy-y,z-zz)))
        keys.extend([(74,0),(265,0)])
        flex('Link'+str(j),'Body',(0,y,713+z),keys)
        a0=len(m.parts)
        for s in (-1,1):
            x=s*173
            block('Link',cast,x,y,713+z,137,39,22,3)
            block('Tread',aged,x,y,702+z,94,35,9,3)
            stud('Pin',iron,x+64*s,y,713+z,6)
        rotate(a0,(0,y,713+z),'X',a)
    flex('Deck','Body',(0,0,586),[(1,0),(25,(0,0,15)),(49,0),(55,(-2,0,3)),(61,0),
        (67,(-2,0,-3)),(73,0),(76,0),(79,9),(83,3),(89,0),(98,(1,0,-17)),
        (103,4),(107,9),(113,0),(145,0),(149,16),(157,0),(265,0)])
    turn('Deck',aged,[(448,149,146),(467,208,206),(481,269,268),(491,272,270),
          (566,267,267),(581,246,248),(588,181,184)],n=42)
    rim('Rim',weld,0,0,571,268,268,5)
    for i in range(12):
        t=tau*i/12
        stud('Bolt',brass,266*sin(t),266*cos(t),533,23)
    cylinder('Turret',cast,0,0,383,464,150)
    for i in range(20):
        t=tau*i/20
        p=len(m.parts)
        block('Ridge',aged,0,152,419,26,24,76,4)
        rotate(p,(0,0,419),'Z',t*180/pi)
    cylinder('Deck',aged,0,0,357,383,167)
    cylinder('Stem',cast,0,0,267,358,69)
    for v in (283,319,354):rim('Band',brass,0,0,v,71,71,10)
    flex('Sensor','Deck',(0,0,225),[(1,0),(13,(4,0,29)),(36,(-1,0,-57)),(49,0),
        (55,(4,0,-8)),(67,(-3,0,11)),(73,0),(76,7),(79,-28,(0,29,-11)),
        (84,3,(0,-14,0)),(89,0),(98,(-7,0,19),(0,-3,-21)),(103,-27,(0,31,-14)),
        (106,2,(0,-28,11)),(113,0),(145,0),(149,(12,0,14)),(157,0),
        (201,0),(217,36),(231,9),(233,0),(265,0)])
    bead('Scanner',aged,0,0,169,157,157,151,32)
    loop_belt('Band',weld,0,0,158,204,161,161,32)
    cylinder('Crown',weld,0,0,13,35,48)
    for j in range(11):
        t=tau*j/11
        stud('Rivet',brass,162*sin(t),162*cos(t),181,14)
    a=len(m.parts)
    disk('Housing',cast,0,136,169,63,52,34)
    ring('Ring',brass,0,162,169,55,8)
    bead('Glass',brass,0,163,169,46,31,46)
    bead('Flame',garnet,0,188,169,34,10,34)
    stud('Spark',sunlight,0,197,169,14)
    rotate(a,(0,0,169),'X',26)
    present('Sentroid',root='Body',feet=['Link'+str(i) for i in range(count)])

if name=='sentroid':sentroid()

def brass_pipe(a,b,r=12):
    pill('Axle',bronze,a,b,r,12)
    for t in [.12,.27,.46,.67,.84]:
        p=Vector(a).lerp(Vector(b),t)
        bead('Grommet',weld,*p,1.2*r,1.19*r,.47*r,13)

def teletype():
    shoulder=(68,0,322);elbow=(94,6,436);wrist=(144,16,502)
    china=skin('Porcelain','f3dfb8',.31,.33,'fffeda',27,.31)
    brain=skin('Cortex','bf534b',.21,.38,'ff997b',18,.56)
    skeleton(hips=471,chest=389,neck=229,shoulder=shoulder,elbow=elbow,wrist=wrist,
        hip=39,knee=(56,10,592),ankle=(59,0,759),style='spell')
    m.active='Head'
    turn('Helmet',china,[(153,75,64),(163,79,73),(184,72,84),(219,54,74),
       (245,43,57),(249,41,48)],0,0,31)
    bead('Crown',blown_glass(.18),0,-21,126,87,96,88,32)
    bead('Brain',carmine,0,-21,123,66,77,59,24)
    for s in (-1,1):
        for j in range(5):
            v=94+j*12
            path=[]
            for i in range(15):
                t=i*pi/14+.02
                path.append((s*(10+j*11+6*sin(i*2.52)),(-21+(71-4*j)*cos(t)),
                    123-(62-j*6)*sin(t)+6*cos(j+i*1.36),10+3*sin(i)))
            rope('Wrinkle',brain,path,n=8,steps=2)
        a=len(m.parts)
        medallion(s*77,3,184,26,brass)
        rotate(a,(s*77,3,184),'Z',-90*s)
        bead('Eye',coffee,36*s,68,187,18,14,20)
        bead('LED',shamrock,36*s,78,186,12,9,14)
        stud('Glint',pale,37*s,86,184,6)
        stud('Base',brass,s*54,39,111,16)
        pill('Aerial',steel,(s*54,39,111),(s*84,74,21),5)
        stud('Pearl',steel,s*84,74,21,14)
    for i in [-1,0,1]:block('Slit',iron,11*i,72,224,6,8,16,2.5)
    m.active='Ribcage'
    brass_pipe((0,0,225),(0,0,296),22)
    hose=rope('Data',bronze,[(0,-71,171),(0,-105,221),(0,-93,272),(0,-63,329)],11,13)
    weights(hose,'Head',lambda p:(p.co.z-120)/142)
    for t in range(8):
        obj=bead('Collar',brass,0,-64-40*sin(t*pi/7),186+t*18,14,14,7,14)
        weights(obj,'Head',lambda p:(p.co.z-120)/142)
    bead('Cabinet',steel,0,-6,346,74,64,72,23)
    disk('Reactor',bronze,0,-61,346,48,35)
    ring('Seal',weld,0,-80,346,41,7)
    ring('Face',weld,0,37,357,63,7)
    starfruit=m.material('Citrine','afec39',.47,.22,.28)
    loops=[]
    for j,(y,w,d) in enumerate([(26,64,59),(59,59,61),(91,33,39),(96,28,34)]):
        row=[]
        for i in range(6):
            t=tau*i/6+j*.062
            row.append(pos(sin(t)*w,y,359+cos(t)*d))
        loops.append(row)
    m.loft('Beacon',starfruit,loops)
    for i in range(6):
        q=loops[1][i];p=loops[2][i];b=loops[2][(i+1)%6]
        for end in [p,b]:
            pill('Citrine',honey,(q.x,q.y,420-q.z),(end.x,end.y,420-end.z),1.8,6)
    gem(0,95,359,22,26,shamrock)
    for v in [275,291,413]:
        loop_belt('Seal',weld,0,0,v-7,v+8,49,51)
    brass_pipe((0,0,402),(0,0,463),25)
    m.active='Pelvis'
    bead('Hip',china,0,0,477,64,52,44)
    loop_belt('Belt',weld,0,0,435,456,63,51)

    for s,tag in [(1,'.R'),(-1,'.L')]:
        m.active='Thigh'+tag
        x=s*56
        a=(39*s,0,476);b=(x,10,592);c=(x,0,766)
        brass_pipe(a,b,14)
        bead('Hip',weld,*a,24,23,26)
        row_ring('Armor',china,[(s*49,0,477,18,18),(s*53,2,491,29,37),
             (x,4,535,24,34),(x,4,558,19,23)])
        m.active='Shin'+tag
        brass_pipe(b,c,13)
        stud('Pivot',weld,*b,21)
        row_ring('Armor',china,[(x,9,616,20,19),(x,4,630,27,29),
             (x-6*s,14,667,29,31),(x-6*s,22,709,11,13),(x-6*s,28,727,2,3)])
        m.active='Foot'+tag
        stud('Pivot',brass,x,0,754,20)
        workboot(s,x,0,.52,china,'metal',china,-24)
        m.active='Shoulder'+tag
        def flip(p):return (s*p[0],p[1],p[2])
        a,b,c=map(flip,(shoulder,elbow,wrist))
        brass_pipe(a,b,12)
        stud('Dowel',weld,*a,31)
        turn('Shell',china,[(292,12,11),(307,24,27),(326,31,36),(341,29,37)],
                      s*81,0,18)
        stud('Rivet',brass,s*86,33,327,7)
        m.active='Elbow'+tag
        pill('Forearm',bronze,b,c,16)
        stud('Joint',brass,*b,19)
        rope('Gauntlet',china,[(s*95,6,432,19),(s*112,9,454,25),(s*133,13,488,16)],n=13)
        m.active='Wrist'+tag
        stud('Pivot',weld,*c,16)
        x=s*153
        bead('Palm',china,x,19,528,19,23,30)
        for i in [-1,0,1]:
            t=19+i*14
            p=(x+3*s,t,541);q=(x+16*s,t+6*i,568-7*abs(i));u=(x+8*s,t+9*i,589-9*abs(i))
            pill('Finger',china,p,q,8)
            stud('Knuckle',weld,*p,8)
            stud('Joint',weld,*q,8)
            pill('Tip',china,q,u,7)
            stud('Tip',china,*u,7)
        pill('Thumb',china,(x-9*s,26,523),(x-37*s,51,552),8)
        stud('Tip',weld,x-37*s,51,552,9)
    present('Telematron')

if name=='telematron':teletype()

def bambo():
    piston_rig(469)
    soot=skin('Titanium','52463e',.46,.51,'cfb998',16,.61)
    smoke=skin('Gas','92b338',.18,.43,'deff50',8,.64)
    # Riveted bathysphere and pilot's hatch
    bead('Bowl',soot,0,0,444,177,184,193,34)
    for axis in 'ZY':
        p=len(m.parts)
        loop_belt('Weld',weld,0,0,432,456,182 if axis=='Z' else 197,189,40)
        for i in range(29):
            t=i*tau/29
            stud('Rivet',brass,(182 if axis=='Z' else 197)*sin(t),189*cos(t),444,4.3)
        if axis=='Y':rotate(p,(0,0,444),'Y',90)
    def slope(x,y,v,t):
        r=1+.21*sin(t*2)**2*sin((v-258)*pi/210)
        return x*r,y*r,v+25*cos(t*4)*(v-258)/135
    turn('Saddle',shell,[(261,104,117),(284,116,121),(311,135,138),(344,156,159),(375,166,172)],
         warp=slope,n=48)
    rim('Edge',brass,0,0,375,166,172,7,slope)
    rim('Lip',brass,0,0,266,111,117,8,slope)
    for s in (-1,1):
        for d in (-1,1):
            rope('Vine',gold,[(s*x,d*y,v) for x,y,v in [(34,144,322),(62,139,317),
                (98,131,328),(111,108,318),(95,114,307),(86,125,316)]],4)
    for s in [-1,1]:
        a=len(m.parts)
        medallion(s*177,19,384,43,garnet)
        rotate(a,(s*177,19,384),'Z',-s*90)
    disk('Cap',weld,0,189,401,61,31)
    valve(0,218,401,46)
    cylinder('Mana',shamrock,177,-39,334,442,14)
    for v in [337,439]:cylinder('Clasp',weld,177,-39,v-9,v+8,22)
    rope('Pipe',bronze,[(150,-27,492),(171,-11,483),(181,-39,440)],8)
    rope('Pipe',bronze,[(177,-39,336),(166,-42,313),(127,-31,306)],6)
    p=len(m.parts)
    cylinder('Smoke stack',soot,-118,-66,112,321,33)
    for v in [112,135,268,307]:
        cylinder('Band',weld,-118,-66,v-6,v+6,39)
        rim('Lip',brass,-118,-66,v-6,37,37,3.5)
    rotate(p,(-118,-66,311),'Y',-6)
    flex('Exhaust','Body',(-137,-66,108),[(f,(17*sin(f*.42),17*sin(f*.27),8*cos(f*.42)))
        for f in range(1,266,4)])
    tuft('Vapour',smoke,[(-137,-66,107,13),(-136,-83,82,19),(-171,-97,67,22),
        (-193,-101,45,19),(-235,-106,47,11),(-236,-111,23,3)],shamrock,depth=.84)
    # A separate pair of driven rocker arms supports each side.
    feet=[]
    for s,tag in [(1,'.R'),(-1,'.L')]:
        for d in (-1,1):
            a=s*d;t='Rocker'+str(d)+tag
            feet.append(t)
            X=s*(331 if d>0 else 276)
            path=[(s*118,103*d,502),(s*268,232*d,341 if d>0 else 398),
                  (X,281*d,566),(X+s*26,334*d,836)]
            flex(t,'Body',path[0],[(1,0),(25,(0,-s*1.6,0)),(49,0),
                 (52,(12*a,-9*s if a>0 else 0,-s*8*a)),(55,(16*a,-12*s if a>0 else 1,-s*9*a)),
                 (58,(12*a,-6*s if a>0 else 1,-s*7*a)),(61,0),
                 (64,(-12*a,-9*s if a<0 else 0,s*8*a)),(67,(-16*a,-13*s if a<0 else 1,s*9*a)),
                 (70,(-12*a,-6*s if a<0 else 1,s*7*a)),(73,0),(76,(6,-4*s,0)),(79,(9,4*s,0)),
                 (89,0),(98,(18,-11*s,0)),(103,(-9,16*s,0)),(113,0),(145,0),(149,(4,-14*s,9*s)),
                 (157,0),(201,0),(217,(-29*d,-17*s,3)),(231,(-14*d,17*s,17)),(265,0)])
            for j,r in enumerate([44,28,24]):
                x,y,v=path[j]
                if j<2:
                    pill('Arm',soot,(x,y,v),path[j+1],22 if j==0 else 17,9)
                    rope('Lip',weld,[(x+14*s,y+6,v),
                        (path[j+1][0]+14*s,path[j+1][1]+6,path[j+1][2])],4,7)
                bead('Joint',weld,x,y,v,r,r,r,15)
                stud('Bolt',brass,x+s*r*.59,y+d*r*.65,v,r*.6)
            spike('Levee spade',soot,path[2],path[3],19)
    flex('Scythe','Body',(116,82,329),[(1,0),(24,(8,0,5)),(49,0),(55,11),(67,-9),(73,0),
         (76,(13,-12,-19)),(79,(-2,9,53)),(82,(-7,17,64)),(85,(9,-7,22)),(89,0),
         (98,(24,-17,-23)),(101,(13,-9,11)),(103,(-5,14,64)),
         (107,(-12,31,72)),(110,(8,-12,32)),(113,0),(145,0),(149,31),(157,0),(201,0),(219,-36),(231,4),(265,0)])
    path=[(116,82,327),(151,111,256),(207,166,149)]
    for i in range(2):
        pill('Shaft',weld,path[i],path[i+1],15)
        stud('Bolt',brass,*path[i],22)
    outer=[(207,167,133),(304,209,187),(368,264,272),(398,321,374)]
    inner=[(195,178,198),(277,232,231),(346,279,288),(396,321,374)]
    bevel=[((x+i)*.5+4,(y+j)*.5+10,(z+k)*.5-5) for (x,y,z),(i,j,k) in zip(outer,inner)]
    for j in range(3):
        for edge,tint in [(outer,soot),(inner,steel)]:
            rimpoints=[edge[j],edge[j+1],bevel[j+1],bevel[j]]
            fold(rimpoints,sum((Vector(p) for p in rimpoints),Vector((0,0,0)))/4,tint,None,None,1,(0,-2,0))
    rope('Grind',chrome,inner,4)
    rope('Back',weld,outer,3.7)
    stud('Bolt',weld,*path[2],24)
    stud('Rivet',brass,222,179,144,13)

    m.active='Body'
    bead('Coat',carmine,0,0,253,79,68,62)
    rim('Collar',scarlet,0,0,208,64,58,11)
    for s in (-1,1):
        pill('Sleeve',carmine,(s*56,16,241),(s*64,94,269),19)
        bead('Palm',iron,s*58,98,253,24,28,14)
        for i in [-1,0,1]:bead('Fingers',charcoal,s*58+i*12,119,264,7,13,16,12)
    flex('Pilot','Body',(0,0,216),[(1,0),(14,(0,0,19)),(36,(4,0,-28)),(49,0),
         (55,(5,2,-3)),(67,-7),(73,0),(76,9),(79,(-8,0,9)),(89,0),
         (98,(-14,0,16)),(103,7),(113,0),(145,0),(149,13),(157,0),
         (201,0),(212,42),(226,-36),(231,-13),(233,0),(265,0)])
    bead('Noggin',soot,0,14,164,58,61,66,24)
    for s in [1,-1]:
        spike('Ear',cast,(38*s,0,177),(91*s,-15,155),21,(0,4,-4))
        medallion(s*28,67,155,25,shamrock)
        tuft('Horn',brass,reflect(s,[(38,-7,102,15),(63,-6,79,14),
             (64,0,48,10),(37,13,15,1)]),honey)
    bead('Helmet',weld,0,5,128,63,63,51,25)
    rim('Edge',brass,0,5,131,65,66,6)
    rope('Band',brass,[(0,69,132),(0,58,101),(0,24,79),(0,-18,79),(0,-57,129)],7)
    stud('Rivet',gold,0,68,111,6)
    rope('Grin',coal,[(-46,59,181,6),(-29,69,196,14),(0,66,204,15),
                       (29,69,196,14),(46,59,181,6)],n=9)
    for t in range(-4,5):
        block('Grin',canvas,9*t,79-abs(t)*1.21,197-t*t*.69,7,6,9,1.6)
    present('Bambo',span=1163,root='Body',feet=feet)

if name=='bambo':bambo()
