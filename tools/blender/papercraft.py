"""Folded messengers of the Origami Master.
The waves are clipped to each sheet before creasing, with no UV texture files.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
from brimstone import *

stock=skin('Kozo','ffe9cd',.022,.71,'fffbd7',47,.18)
mountain=skin('Edge','fff4ce',.13,.51,'ffffef')
sun=skin('Brushed leaf','e6a943',.62,.33,'ffdf84',32,.48)
ox=skin('Glazed mulberry','790d13',.33,.19,'ff4332')
for surface in (stock,paper,vellum):
    base=surface.node_tree.nodes['Principled BSDF']
    base.inputs['Emission Color'].default_value=(1,.67,.4,1)
    base.inputs['Emission Strength'].default_value=.116
    ramp=next(node.color_ramp for node in surface.node_tree.nodes if node.type=='VALTORGB')
    ramp.elements[0].color=(.71,.53,.34,1)
shimmer=m.material('Horizon','ffeeda',.07,.34,.43)

def sheet(a,b,c,shade=stock,n=0,limit=.82,tint=gilt,edge=gilt,width=2.69):
    """Lay out a seigaiha repeat, contracting toward the apex.
    The two surfaces and their wavelets sit on opposite sides of the wing.
    """
    a,b,c=[pos(*v) for v in (a,b,c)]
    u=b-a
    v=c-a
    normal=u.cross(v).normalized()
    points=[p+normal*k for k in (-1,1) for p in (a,b,c)]
    m.mesh('Washi',shade,points,[(0,2,1),(3,4,5),(0,1,4,3),(1,2,5,4),(2,0,3,5)])
    if edge:
        for start,end in [(a,b),(b,c),(c,a)]:
            m.spindle('Foil',edge,start,end,width,7)
    if not n:return
    vertices=[];polys=[]
    height=v.cross(u.normalized()).length/u.length
    slope=v.dot(u)/u.length_squared
    span=1/n
    for row in range(int(2*n*height*limit)+2):
        y=(row-.32)*span*.5
        for i in range(-n,n*3):
            x=span*(i+row%2*.5)
            for ring in range(3):
                r=span*(.49-.111*ring)
                radius=span*.0185
                for face in [-1,1]:
                    prior=None
                    for j in range(19):
                        t=pi*(.064+j*.872/18)
                        t1=x+cos(t)*r
                        t2=y+sin(t)*r
                        hu=t2/height
                        hx=t1-hu*slope
                        if hx<.009 or hu<.017 or hx+hu>.99 or hu>limit:
                            prior=None
                            continue
                        if row>0 and sin(t)*r < span*.06:continue
                        ix=len(vertices)
                        for k in [-1,1]:
                            dy=sin(t)*radius*k/height
                            vertices.append(a+u*(hx+cos(t)*radius*k-dy*slope)+v*(hu+dy)+normal*face*1.6)
                        if prior is not None:
                            polys.append((prior,prior+1,ix+1,ix))
                        prior=ix
    if polys:m.mesh('Seigaiha',tint,vertices,polys,smooth=False)

def palm(p,q,radius,tip=0,tint=stock,axis=(0,0,1),cuts=4,accent=parchment,twist=0):
    """A folded closed tube, useful for faceted tails, toes and talons."""
    a=Vector(p)
    b=Vector(q)
    normal=(b-a).normalized()
    u=normal.cross(Vector(axis))
    if u.length<.02:u=normal.orthogonal()
    u.normalize()
    v=u.cross(normal)
    ring=[cos(t)*u+sin(t)*v for j in range(cuts) for t in [tau*j/cuts+twist]]
    near=[a+radius*d for d in ring];far=[b+max(tip,.25)*d for d in ring]
    faces=[tuple(range(cuts)),tuple(reversed(range(cuts,2*cuts)))]
    for i in range(cuts):
        j=(i+1)%cuts
        faces.append((i,i+cuts,j+cuts,j))
        if accent:pill('Crease',accent,near[i],far[i],max(.7,min(1.93,radius*.058)),6)
    m.mesh('Pleat',tint,[pos(*w) for w in near+far],faces)
    return near,far

def paper_crane():
    hover((0,0,586),.94)
    # Fold the keel in opposite directions, high at the back and deep in front.
    fold([(0,229,568),(156,81,639),(99,-180,662),(0,-265,611),(-99,-180,662),
          (-156,81,639)],(0,91,748),stock,parchment,parchment,2.1,(0,-17,-65))
    for s in [-1,1]:
        pts=reflect(s,[(0,233,563),(57,135,488),(127,-98,562),(0,-265,611),
                       (0,87,746),(112,132,659)])
        fold(pts,(97*s,71,634),stock,parchment,parchment,2.3,(-20*s,0,0))
        sheet((s*67,198,562),(s*108,-233,602),(0,87,746),paper,2,.46,edge=parchment)
        fold(reflect(s,[(21,261,583),(52,115,485),(152,113,659),(0,91,748)]),
             (s*55,182,570),vellum,parchment,mountain,2.7,offset=(0,-22,0))
        fold(reflect(s,[(0,91,748),(129,93,626),(0,-265,611)]),(s*42,-183,652),
             stock,parchment,mountain,offset=(0,0,-15))
    flex('Tail','Pelvis',(0,-100,572),[(1,0),(23,7),(49,0),(55,11),(67,9),(73,0),(79,17),
           (89,0),(95,-9),(103,21),(113,0),(149,-21),(157,0),(201,0),(221,-28),(233,0),(265,0)])
    palm((0,-70,648),(0,-436,139),97,23,stock,accent=mountain)
    palm((0,-435,141),(0,-516,14),24,.3,sun,accent=honey)
    flex('Neck','Pelvis',(0,143,592),[(1,0),(12,4),(27,-2),(49,0),(55,8),(67,11),
         (73,0),(76,13),(79,-8),(84,-3),(89,0),(95,19),(103,-14),(113,0),(149,27),
         (157,0),(201,0),(211,15),(218,-36),(231,-61),(233,0),(265,0)])
    # A thin reverse fold tapers from the chest to the golden bill.
    for s in [-1,1]:
        fold(reflect(s,[(1,266,345),(1,312,379),(0,224,633),(0,91,748),(46,112,502)]),
             (s*59,221,458),stock,parchment,mountain,1.82,(-s*10,0,0))
    fold([(0,247,330),(53,278,357),(0,335,376),(-53,278,357)],(0,294,421),
          vellum,sun,mountain,2.2,(0,2,-19))
    fold([(0,244,335),(53,278,357),(0,458,493),(-53,278,357)],(0,335,376),
        stock,parchment,mountain,2.44,offset=(0,-6,6))
    for s in [-1,1]:
        sheet((s*53,278,357),(0,299,421),(0,458,493),sun,edge=honey)
        sheet((s*53,278,357),(0,335,376),(0,458,493),sun,edge=honey)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        wings(s,tag,(68*s,71,572),22,24)
        p=(s*84,174,587);r=(s*252,-111,535);tip=(448*s,-161,171)
        fold([p,r,tip,(s*289,-165,535)],(s*213,-129,462),stock,parchment,mountain,2.44,offset=(0,16,0))
        fold([p,(s*59,-33,452),tip,r],(s*167,-31,451),vellum,parchment,mountain,2.04,offset=(0,-15,0))
        fold([p,(s*53,153,477),r,(s*153,128,659)],(s*112,116,585),
                vellum,parchment,mountain,1.6,(-14*s,-17,0))
        sheet(p,r,tip,stock,3,.675,edge=sun,width=3.5)
        sheet((s*55,-128,489),(s*294,-192,541),tip,stock,3,.76,edge=sun)
        sheet((s*65,-7,522),(s*282,-180,533),tip,vellum,0,.58,edge=parchment,width=2.4)
        sheet((s*66,143,511),p,r,vellum,edge=parchment)
    present('Origami Crane',span=1182,root=None)

if name=='origamiCrane':paper_crane()

def dragon_head():
    flex('Head','Pelvis',(0,163,504),[(1,0),(12,5),(27,2),(38,-3),(49,0),(55,13),(67,21),
         (73,0),(76,11),(79,26),(84,18),(89,0),(94,-12),(98,-17),(103,32),(107,21),
         (113,0),(149,-13),(157,0),(201,0),(206,16),(211,13),(218,-13),(231,-16),(233,0),(265,0)])
    fold([(0,104,284),(83,95,427),(82,310,487),(0,421,528),(-82,310,487),(-83,95,427)],
          (0,302,418),stock,parchment,mountain,2.5,(0,-26,44))
    fold([(0,291,369),(86,190,517),(0,98,562),(-86,190,517)],
          (0,357,486),stock,mountain,parchment,2.2,(0,-76,0))
    # A double reversed keel down the snout.
    fold([(0,133,177),(53,212,388),(0,371,481),(-53,212,388)],(0,216,305),
         stock,sun,mountain,2.2,(0,-24,8))
    for s in [1,-1]:
        palm((s*46,209,456),(s*119,67,288),53,0,vellum,accent=parchment)
        palm((s*53,220,448),(s*162,44,369),48,0,stock,accent=mountain)
        palm((s*63,226,487),(s*166,43,502),47,0,stock,accent=parchment)
        palm((s*41,219,497),(s*142,156,572),43,0,paper)
        palm((s*27,293,426),(s*99,160,268),41,0,vellum,accent=gilt)
        fold(reflect(s,[(0,388,462),(60,345,421),(115,185,449),(81,220,504),
                  (11,360,534)]),(55*s,319,491),paper,parchment,mountain,2.4,(0,-14,6))
        i=len(m.parts)
        x=s*51
        bead('Kohl',coffee,x,346,459,21,14,26)
        bead('Eye',ox,x,355,459,18,15,24)
        bead('Pupil',noir,x,367,458,8,6,16)
        stud('Glint',shimmer,x+6,373,453,4)
        rotate(i,(x,347,457),'Y',-36*s)
        rotate(i,(x,347,457),'Z',-34*s)
        fold(reflect(s,[(9,399,452),(42,337,395),(119,193,366),(91,318,413),(27,396,473)]),
             (s*69,352,408),vellum,parchment,mountain,1.9,(0,-8,6))
        fold(reflect(s,[(36,393,495),(75,334,464),(139,203,463),(77,254,537),(30,381,529)]),
             (s*78,336,495),stock,parchment,mountain,2.2,(0,-11,6))
        fold(reflect(s,[(0,340,413),(39,395,480),(0,468,547),(0,436,488)]),
             (s*23,411,486),stock,sun,mountain,2.,(0,-14,2))
        palm((s*39,394,508),(s*37,389,559),15,.2,stock)
    fold([(-51,356,515),(0,452,511),(51,356,515),(0,302,508)],(0,368,521),
         parchment,None,parchment,1.97,(0,0,-11))
    flex('Jaw','Head',(0,288,532),[(1,0),(22,4),(37,9),(49,0),(55,11),(62,6),
         (67,5),(73,0),(76,-9),(80,27),(85,16),(89,0),(98,-19),(104,29),(109,17),
         (113,0),(149,22),(157,0),(201,0),(213,26),(231,27),(233,0),(265,0)])
    fold([(0,229,494),(72,291,523),(0,403,642),(-72,291,523)],(0,324,623),stock,
         parchment,mountain,2,(0,1,-22))
    sheet((0,404,639),(56,308,533),(-56,308,533),parchment,edge=mountain)
    for s in [-1,1]:
        palm((23*s,378,616),(26*s,374,582),11,0,vellum)
    palm((0,395,624),(0,405,652),19,0,stock)
    m.keys['Jaw']=[(f,(x-6,y,z),d) for f,(x,y,z),d in m.keys['Jaw']]

def dragon():
    hover((0,0,539),.83)
    fold([(0,245,499),(134,176,562),(146,-97,515),(0,-228,476),
          (-146,-97,515),(-134,176,562)],(0,82,746),stock,parchment,mountain,2.14,(0,-48,-94))
    for s in [-1,1]:
        fold(reflect(s,[(0,260,535),(101,176,450),(129,59,571),(0,77,746)]),
             (s*51,213,581),stock,parchment,mountain,1.6,(-s*19,-13,0))
        fold(reflect(s,[(0,-254,576),(97,-203,412),(141,-106,545),(0,-42,732)]),
             (s*63,-157,518),stock,parchment,mountain,2.1,(-s*17,21,0))
    for j in range(3):
        a=-10-j*69
        palm((0,a,534),(0,a-119,290+43*j),67,0,stock,accent=mountain)
    serpent=[(0,-126,539,97),(-116,-255,462,74),(-182,-327,378,72),(-214,-352,278,58),
             (-202,-358,176,43),(-174,-392,96,23),(-117,-467,14,.57)]
    for j,(a,b) in enumerate(zip(serpent,serpent[1:])):
        flex('Fin'+str(j),'Fin'+str(j-1) if j else 'Pelvis',a[:3],
           [(f,(x*.73,y+.7*cos(j*pi*.43)*x,z)) for f,x,y,z in [(1,0,0,0),(17,3,4,2),
             (36,-4,-5,-2),(49,0,0,0),(55,2,4,2),(61,-3,-5,1),(67,3,4,0),
             (73,0,0,0),(78,5,-2,1),(89,0,0,0),(98,-6,3,0),(103,7,-4,0),
             (113,0,0,0),(149,-11,3,2),(157,0,0,0),(201,0,0,0),(222,-12,8,1),
             (231,-16,6,3),(233,0,0,0),(265,0,0,0)]])
        base,_=palm(a[:3],b[:3],a[3],b[3]+.5,tint=sun if j==5 else stock,axis=(1,0,0),
              accent=mountain,twist=pi*.236)
        for p,q in zip(base,base[1:]+base[:1]):pill('Gold edge',sun,p,q,3)
        if j>0:
            bead('Pleat',stock,*a[:3],a[3]*.7,a[3]*.7,a[3]*.7,6)
            palm(a[:3],serpent[j-1][:3],a[3]*.73,.85,paper,axis=(1,0,0),twist=pi*.236)
    dragon_head()
    for s,tag in [(1,'.R'),(-1,'.L')]:
        wings(s,tag,(122*s,21,513),18,24)
        a=(s*84,102,558);b=(s*247,93,537);c=(s*225,-72,327);d=(s*382,-185,663)
        sheet(a,b,c,stock,2,.7,tint=sun)
        sheet(d,b,c,stock,4,.57,tint=sun)
        sheet(a,d,c,vellum,3,.63,tint=sun)
        fold([a,b,d],(s*215,-15,581),paper,parchment,mountain,2.35,(0,5,-10))
        for fore,p,q,r,label in [(True,(s*103,155,554),(s*152,188,634),(s*196,245,735),'Fore'),
                       (False,(s*108,-101,530),(s*159,-193,627),(s*179,-293,731),'Rear')]:
            k=1 if fore else -1
            flex(label+tag,'Pelvis',p,[(f,(z*k,d*s,0)) for f,z,d in [(1,0,0),(23,6,-3),
                 (49,0,0),(55,9*s,3),(67,-9*s,5),(73,0,0),(76,-9,-13),(79,71,-10),
                 (83,36,-12),(89,0,0),(93,23,-14),(98,39,-11),(103,86,-2),(107,38,-8),
                 (113,0,0),(149,26,-24),(157,0,0),(201,0,0),(218,32,16),
                 (231,23,24),(233,0,0),(265,0,0)]])
            palm(p,q,61,51,stock,accent=mountain)
            x,y,v=q
            fold([(x-82,y,v+19),(x,y-76,v-2),(x+82,y,v-13),(x,y+81,v+8)],
                 (s*125,y,v-136),stock,mountain,parchment,1.82,(5*s,0,42))
            flex(label+'paw'+tag,label+tag,q,[(1,0),(23,6),(49,0),(73,0),(76,37),
                 (79,-18),(86,14),(89,0),(98,37),(103,-18),(113,0),(201,0),(231,43),(265,0)])
            palm(q,r,49,29,stock,accent=parchment)
            palm((s*146,y,v-7),(s*219,y-71,v+67),51,.7,vellum,accent=parchment)
            for j in range(-1,2):
                x,y,v=r
                a=(x+42*j,y+53,v+9-abs(j)*12)
                b=(x+57*j,y+86,v+48-abs(j)*16)
                c=(x+61*j,y+107,v+96-abs(j)*5)
                palm(r,a,24,23,stock)
                palm(a,b,19,14,sun,accent=gilt)
                palm(b,c,14,0,sun,accent=gilt)
    present('Origami Dragon',span=1192,root=None)

if name=='origamiDragon':dragon()

def frog_toe(x,y,v,s):
    for j in [-1,0,1]:
        a=(x+s*(j*86+8),y+84-j*j*14,813)
        b=(a[0]+j*s*35,y+125-abs(j)*19,835)
        palm((x,y,v),a,31,19,stock,accent=parchment)
        palm(a,b,19,1,sun,accent=gilt)
        if j<1:
            sheet((x,y,v),(x+s*(j*86+8),y+76,814),(x+s*(j*86+77),y+81,815),
                paper,edge=parchment,width=2.42)

def frog_head():
    flex('Head','Body',(0,121,291),[(1,0),(16,4),(34,-3),(49,0),(53,3),
           (57,-8),(60,6),(65,-8),(70,3),(73,0),(76,-7),(80,4),(88,1),
           (89,0),(94,3),(98,5),(103,11),(108,4),(113,0),(149,7),(157,0),
           (201,0),(213,14),(226,-12),(233,0),(265,0)])
    fold([(0,-152,102),(212,-14,174),(222,201,209),(0,396,249),
        (-222,201,209),(-212,-14,174)],(0,132,71),stock,parchment,parchment,2.01,(0,-21,52))
    for s in [-1,1]:
        fold(reflect(s,[(0,24,101),(201,-28,127),(252,95,179),(217,234,208),
              (0,399,249)]),(s*103,109,157),stock,parchment,mountain,2.2,(0,-16,16))
        fold(reflect(s,[(0,67,82),(99,158,153),(235,222,205),(0,393,247)]),
            (s*73,215,161),vellum,parchment,mountain,2.46,(0,-11,5))
        fold(reflect(s,[(0,397,247),(222,245,195),(235,112,225),(116,185,231)]),
             (s*153,299,203),stock,parchment,mountain,2.7,(0,-18,7))
        fold(reflect(s,[(215,142,203),(207,18,140),(103,-147,136),(147,-58,307)]),
           (s*212,52,244),paper,parchment,mountain,2.31,(-15*s,0,-3))
        i=len(m.parts)
        x=s*137
        bead('Orbit',parchment,x,209,142,58,51,61)
        bead('Socket',coffee,x,234,142,52,43,52,24)
        bead('Eye',ox,x,248,141,48,44,47,24)
        bead('Pupil',noir,x,274,142,29,19,34,23)
        stud('Glint',shimmer,x+11,292,132,8.4)
        stud('Glint',shimmer,x-12,291,157,2.74)
        rotate(i,(x,232,139),'Z',-s*13)
        fold(reflect(s,[(26,331,158),(116,287,42),(229,139,18),(203,124,71),(163,268,109)]),
            (s*163,266,86),vellum,gilt,sun,4.93,(0,-9,2))
        fold(reflect(s,[(37,177,75),(107,40,163),(207,1,145),(201,-67,112)]),
            (s*125,0,53),stock,parchment,mountain,3,(0,12,8))
    # A hinged mouth sits between two layers of folded paper.
    sheet((0,382,248),(231,208,195),(-231,208,195),coffee,edge=coffee,width=5.1)
    fold([(0,379,263),(229,209,200),(-229,209,200)],(0,243,306),coffee,coffee,
        coffee,3.7,(0,0,-18))
    flex('Chin','Head',(0,160,224),[(1,0),(23,7),(49,0),(55,-4),(67,2),(73,0),
         (77,-18),(80,8),(89,0),(96,-36),(99,-39),(103,9),(113,0),
         (149,-22),(157,0),(201,0),(213,2),(231,8),(265,0)])
    fold([(0,376,313),(238,212,189),(184,88,260),(0,95,355),(-184,88,260),
           (-238,212,189)],(0,264,402),stock,parchment,mountain,3.5,(0,8,-35))
    sheet((0,373,308),(229,213,194),(-229,213,194),boots,edge=paper,width=4.14)
    for s in [1,-1]:
        fold(reflect(s,[(0,376,313),(238,212,189),(196,238,261),(0,264,402)]),
              (s*114,315,294),stock,parchment,mountain,2.82,(0,-14,-1))

def frog():
    piston_rig(457)
    # Keep the feet on the floor on the first and last exposure of each hop.
    def hop(f):
        if 49<f<73:return 112*max(0,sin(pi*((f-50)%12)/10))
        if 76<=f<=83:return 84*sin(pi*(f-76)/7)
        if 97<=f<=107:return 123*sin(pi*(f-97)/10)
        return 0
    def jump(arm):
        body=arm.pose.bones['Body']
        for f in list(range(49,73,2))+list(range(73,114,2)):
            scene.frame_set(f)
            body.location.z+=hop(f)
            body.keyframe_insert('location',frame=f,index=2)
    fold([(0,241,263),(182,153,262),(235,1,333),(163,-186,346),
          (0,-257,343),(-163,-186,346),(-235,1,333),(-182,153,262)],(0,-67,693),stock,
          parchment,mountain,3.1,(0,0,-138))
    fold([(0,235,223),(160,146,314),(0,26,676),(-160,146,314)],(0,191,459),
          paper,mountain,mountain,2.36,(0,-61,0))
    fold([(0,312,302),(154,168,334),(0,127,568),(-154,168,334)],(0,243,419),
          stock,parchment,mountain,3.11,(0,-51,3))
    fold([(0,31,128),(213,-171,265),(0,-260,676),(-213,-171,265)],(0,-255,338),
          paper,parchment,mountain,2.81,(0,32,-5))
    fold([(0,26,79),(167,-144,242),(0,-311,371),(-167,-144,242)],(0,-178,172),
          stock,mountain,sun,3.66,(0,18,27))
    frog_head()
    for s,tag in [(1,'.R'),(-1,'.L')]:
        flex('Hind'+tag,'Body',(s*104,-125,494),[(f,(x,y*s,0)) for f,x,y in [
             (1,0,0),(22,1,2),(49,0,0),(51,7,4),(55,-22,8),(59,-8,5),(61,0,0),
             (63,7,4),(67,-22,8),(71,-8,5),(73,0,0),(78,-33,12),(84,0,0),(89,0,0),
             (98,17,6),(103,-47,12),(110,0,0),(113,0,0),(149,32,3),(157,0,0),
             (201,0,0),(211,-24,-13),(223,-16,-26),(231,-13,-24),(233,0,0),(265,0,0)]])
        h=(s*146,-139,557);k=(s*313,-79,514);ankle=(s*197,-294,789)
        palm((s*64,-121,538),(s*229,-98,611),137,79,paper,accent=parchment)
        palm(h,k,116,83,stock,accent=mountain)
        a=(s*165,82,619);b=(s*442,61,501);c=(s*368,-199,348);d=(s*154,-364,652)
        fold([a,b,c,d],(s*264,-84,665),stock,parchment,mountain,3,(-21*s,6,-29))
        sheet(a,b,c,stock,4,.97,edge=sun,width=4)
        sheet(d,b,c,stock,5,.92,edge=sun,width=4)
        sheet(a,d,c,stock,3,.91,edge=parchment,width=3)
        flex('Heel'+tag,'Hind'+tag,k,[(1,0),(49,0),(55,12),(61,0),(67,12),
            (73,0),(79,17),(89,0),(98,-3),(103,19),(113,0),(201,0),(223,-43),(231,-37),(265,0)])
        palm(k,ankle,77,43,stock,accent=parchment)
        fold([a,b,ankle],(s*287,-19,648),stock,parchment,mountain,2.57,(-5*s,-33,-21))
        palm(ankle,(s*295,-102,795),45,34,stock)
        fold([d,b,ankle],(s*322,-113,642),stock,parchment,mountain,3.27,(-13*s,11,-14))
        frog_toe(s*295,-107,802,s)
        x=(s*118,134,288);e=(s*192,86,509);hand=(s*169,248,796)
        flex('Arm'+tag,'Body',x,[(f,(x,0,s*z)) for f,x,z in [
              (1,0,0),(23,2,1),(49,0,0),(55,17,2),(61,0,0),(67,17,2),(73,0,0),
              (76,-4,-5),(79,41,-9),(84,19,9),(89,0,0),(94,-17,-4),(98,-13,-6),
              (103,45,3),(108,14,1),(113,0,0),(149,33,5),(157,0,0),(201,0,0),
              (211,29,-7),(221,15,-9),(231,13,-8),(233,0,0),(265,0,0)]])
        palm(x,e,86,78,stock)
        fold(reflect(s,[(101,212,263),(170,178,222),(285,37,456),(238,156,514),(128,211,394)]),
             (s*181,208,399),stock,parchment,gilt,3.1,(0,-29,0))
        flex('Hand'+tag,'Arm'+tag,e,[(1,0),(49,0),(55,8),(61,0),(67,8),(73,0),
              (79,13),(89,0),(98,-36),(103,9),(107,7),(113,0),(149,-27),(157,0),
              (201,0),(213,-43),(231,-26),(233,0),(265,0)])
        palm(e,hand,73,45,stock,accent=parchment)
        fold(reflect(s,[(176,112,424),(238,77,450),(274,139,559),(198,243,663),(158,153,563)]),
             (s*174,213,541),stock,parchment,mountain,2.77,(s*14,-19,0))
        frog_toe(*hand,s)
    present('Origami Toad',span=1285,root='Body',feet=('Heel.R','Heel.L','Hand.R','Hand.L'),adjust=jump)

if name=='origamiToad':frog()
