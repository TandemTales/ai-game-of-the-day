"""Bayou wildlife and the champions who fight on the levee."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
from brawlers import *

def scutes(title,tint,wear,size=17):
    mat=skin(title,tint,.06,.56,wear,15,.21)
    tree=mat.node_tree
    link=tree.links.new
    src=tree.nodes.new('ShaderNodeTexCoord')
    noise=tree.nodes.new('ShaderNodeTexVoronoi')
    noise.feature='DISTANCE_TO_EDGE'
    noise.inputs['Scale'].default_value=1/size
    noise.inputs['Randomness'].default_value=.82
    link(src.outputs['Object'],noise.inputs['Vector'])
    ramp=tree.nodes.new('ShaderNodeValToRGB')
    for stop,t,shade in zip(ramp.color_ramp.elements,[.01,.13],['323435','ffffff']):
        stop.position=t
        stop.color=color(shade)
    link(noise.outputs[0],ramp.inputs[0])
    relief=tree.nodes.new('ShaderNodeBump')
    relief.inputs['Strength'].default_value=.54
    relief.inputs['Distance'].default_value=2.2
    link(ramp.outputs[0],relief.inputs['Height'])
    base=tree.nodes['Principled BSDF']
    link(base.inputs['Normal'].links[0].from_socket,relief.inputs['Normal'])
    link(relief.outputs[0],base.inputs['Normal'])
    tint=tree.nodes.new('ShaderNodeMixRGB')
    tint.blend_type='MULTIPLY'
    tint.inputs[0].default_value=.48
    link(base.inputs['Base Color'].links[0].from_socket,tint.inputs[1])
    link(ramp.outputs[0],tint.inputs[2])
    link(tint.outputs[0],base.inputs['Base Color'])
    return mat

def snout(mat,cheeks,ochre,ivory):
    # Shape the long muzzle by cross-sections so the two tooth rows nest.
    m.active='Head'
    snout_start=len(m.parts)
    bead('Skull',mat,0,-16,174,96,106,101,32)
    turn('Mane',mat,[(123,71,81),(132,88,96),(164,98,100),(199,104,104),
        (226,102,98),(261,82,73)],0,-22,34)
    bead('Chin',cheeks,0,1,205,88,103,65,28)
    for s in [-1,1]:
        bead('Cheek',mat,s*56,51,191,40,64,48,24)
        bead('Socket',mat,46*s,66,163,31,36,30,24)
        start=len(m.parts)
        bead('Eye rim',coffee,43*s,94,162,18,11,12,20)
        bead('Eye',gold,43*s,99,162,13,11,9.5,20)
        bead('Iris',sunlight,43*s,108,162,9,4,7.1)
        bead('Slit pupil',coal,42*s,111,162,3.8,2.1,7,12)
        stud('Spark',pale,44*s,113,159,2.17)
        tuft('Brow',mat,[(13*s,92,154,9),(28*s,107,156,10),(54*s,107,145,13),
            (68*s,91,141,9),(74*s,79,152,3)])
        rotate(start,(43*s,93,162),'Z',-s*24)
        rescale(start,(43*s,93,162),1.2)
    m.oval('Muzzle',mat,[(0,y,420-v,w,h) for y,v,w,h in [
        (54,182,73,40),(83,185,78,36),(108,190,73,29),(133,195,57,22),
        (158,197,48,19),(182,197,45,18),(197,195,43,24),(212,192,37,21),
        (223,193,27,16),(226,193,17,12)]],35)
    for s in (-1,1):
        bead('Nostril',mat,20*s,208,182,18,18,18)
        bead('Naris',coffee,20*s,223,181,6.8,5,6.2)
        for j in range(5):
            stud('Scute',mat,s*(51-j*5),127+j*13,185+j,5.4)
        for j,(x,y,v,h) in enumerate([(71,117,196,13),(64,133,202,10),(54,149,204,16),
             (44,170,208,11),(39,193,207,18),(27,213,204,9),(14,218,207,13)]):
            spike('Tooth',ivory,(x*s,y,v-3),(s*(x-1),y-2,v+h),5.65,(s,1,2))
    flex('Jaw','Head',(0,47,209),[(1,0),(25,-4),(49,0),(55,-6),(67,0),(73,0),
        (76,-25),(79,2),(86,0),(89,0),(94,-19),(98,-32),(103,3),(111,0),
        (113,0),(119,-4),(124,-31),(137,-21),(145,0),(149,-21),(157,0),
        (177,0),(189,-13),(201,0),(206,-16),(220,-9),(231,-11),(233,0),(245,-24),(257,-12),(265,0)])
    m.oval('Mouth',coffee,[(0,y,420-v,w,h) for y,v,w,h in [(46,184,63,8),(86,185,80,10),
        (115,198,72,12),(151,208,52,10),(193,211,43,8),(218,213,29,6)]],30)
    m.oval('Jaw',cheeks,[(0,y,420-v,w,h) for y,v,w,h in [
        (25,206,76,33),(73,203,81,41),(99,206,80,37),(122,220,69,26),(153,225,53,21),
        (178,225,47,18),(202,224,41,17),(214,224,33,15),(217,224,22,11)]],30)
    for s in (-1,1):
        rope('Lip',ochre,reflect(s,[(75,66,175,10),(79,93,193,14),(69,117,212,13),
             (52,146,220,11),(41,177,222,9),(35,206,222,9),(0,216,223,8)]),n=12)
        for x,y,v in [(65,124,210),(48,160,218),(41,185,221),(35,203,217)]:
            spike('Tooth',ivory,(x*s,y,v+5),(s*(x-2),y-1,v-12),4.91,(s,1,-2))
    m.active='Head'
    for obj in m.parts[snout_start:]:
        for v in obj.data.vertices:
            if v.co.y>112:
                v.co.y=112+(v.co.y-112)*.87
                v.co.z+=8*max(0,(v.co.y-110)/112)

def gator_tail(mat,crest):
    flex('Tail','Pelvis',(0,-77,548),[(1,0),(13,(1,0,9)),(34,(-3,0,-10)),(49,0),
        (55,(-7,0,-14)),(61,(-12,0,0)),(67,(-7,0,14)),(73,0),(75,(2,-4,26)),
        (79,(-5,1,-35)),(85,(0,0,9)),(89,0),(96,(0,5,41)),(103,(-14,0,-53)),(113,0),
        (119,(3,0,14)),(125,(-13,0,-21)),(138,(1,0,23)),(145,0),(149,(-25,0,8)),
        (157,0),(162,9),(173,12),(177,0),(189,-27),(201,0),(206,(4,0,34)),
        (213,(15,8,71)),(220,(28,0,80)),(231,(28,0,79)),(233,0),(246,-18),(257,-8),(265,0)])
    rope('Tail',mat,[(0,-64,555,31),(0,-100,576,41),(0,-140,605,38),
          (0,-184,622,29),(0,-211,619,19),(0,-233,595,5)],n=21,steps=5)
    for i,(y,v,r) in enumerate([(-94,542,14),(-120,552,16),(-148,569,14),
                       (-176,585,12),(-199,591,9),(-217,593,6)]):
        spike('Scute',crest,(0,y,v+9),(0,y-13,v-18+i),r,(0,2,-1))
    m.active='Pelvis'

def coveralls(mat,edge,thread,belt,neck_y=127):
    a,b=neck_y,-135
    m.active='Ribcage'
    turn('Bib',mat,[(379,97,113),(411,115,126),(449,122,127),
         (474,116,124),(492,103,108)],0,0,37)
    for y in (a,b):
        s=1 if y>0 else -1
        block('Bib',mat,0,y-s*28,398,148,58,101,13)
        block('Binding',edge,0,y,359,148,9,15,5)
        for v in [354,365]:
            for i in range(-6,7):pill('Stitch',thread,(i*10-3,y+s*5,v),(i*10+2,y+s*5,v),1.08,6)
        for h in [-1,1]:
            rope('Apron',mat,[(h*61,y-s*14,368,14),(h*69,y-s*15,396,15),(h*73,y-s*23,419,18),
                   (h*97,y-s*53,441,25),(h*101,y-s*61,451,19)],n=14)
            bead('Fastener',brass,h*63,y+s*8,368,11,6,11)
            tuft('Tab',belt,[(h*58,y,315,16),(h*58,y,348,16),
                (h*61,y+s*1,367,15),(h*61,y,377,4)])
    def taper(x,y,v,t):return (x,y,v+21*cos(t)**4)
    rim('Binding',edge,0,1,439,124,128,4,taper)
    block('Pocket',mat,0,110,433,118,52,78,11)
    block('Pocket lip',edge,0,139,405,116,9,15,4)
    for s in [-1,1]:
        seam('Pocket edge',edge,[(s*55,141,399),(s*55,140,442),(s*50,140,461),
            (s*28,140,469),(0,140,469)],2)
        path=reflect(s,[(63,a,354),(76,116,303),(94,82,263),(101,20,235),
                (102,-31,231),(94,-77,254),(76,-108,315),(62,b,355)])
        rope('Braces',coffee,path,19,n=12,steps=5,depth=.39)
        rope('Leather',belt,[(x,y+4 if y>0 else y-4,v-4) for x,y,v in path],
             14,n=12,steps=5,depth=.4)
        buckle(s*77,134,311,16,18,brass)
    m.active='Pelvis'
    loop_belt('Denim',mat,0,0,431,486,118,115,39)
    turn('Overalls',mat,[(451,118,117),(482,127,117),(513,127,105),
        (546,112,91),(578,84,74),(599,43,55)],0,0,40)
    seam('Fly',edge,[(0,113,473),(1,112,499),(0,104,529),(0,88,557),(0,74,579)],3.1)
    for s in [-1,1]:
        block('Patch pocket',mat,s*70,-92,510,73,19,83,7)
        block('Flap',edge,s*70,-101,479,69,10,13,4)
        seam('Pocket edge',edge,reflect(s,[(47,-102,480),(45,-102,533),(72,-102,558),
                (100,-102,539),(103,-102,477)]),2)
        seam('Pocket edge',edge,reflect(s,[(87,92,472),(94,89,495),(112,72,514),(122,34,523)]),3.2)
        stud('Fastener',brass,s*86,101,475,7)
        m.active='Pelvis'

def croc():
    scales=scutes('Scales','62632b','b49e54',18)
    scute=scutes('Mottling','555529','bfaa6b',15)
    throat=scutes('Throat','c69349','ffeca3',24)
    edge=skin('Jeans binding','494443',.02,.69,'cb9369')
    jeans=skin('Old denim','353240',.03,.71,'b48a6a',59,.96)
    canvas_cuff=skin('Rough cotton','9d7c53',.08,.61,'eee4b5',44,.86)
    bone=skin('Tooth','f2d6a0',.13,.57,'fffde5',22,.35)
    shoulder=(125,0,314);elbow=(168,0,394);wrist=(187,22,499)
    skeleton(hips=532,chest=457,neck=229,shoulder=shoulder,elbow=elbow,
             wrist=wrist,hip=68,knee=(88,9,660),ankle=(98,0,763),style='claws')
    snout(scales,throat,throat,bone)
    start=len(m.parts)
    western(0,-9,136,151,155,85,boots,'fang')
    rotate(start,(0,0,139),'X',9)
    m.active='Ribcage'
    turn('Back',scales,[(173,86,100),(208,103,108),(230,123,114),(259,140,117),
        (290,141,125),(333,128,122),(369,124,114),(403,122,109),(449,110,91)],0,-8,42)
    bead('Bib',throat,0,75,307,82,47,82,30)
    for j in range(4):
        for s in [-1,1]:
            bead('Breast',throat,32*s,94-j*2,269+26*j,42-j*3,33,18,22)
    for j in range(5):
        for k in range(-3,4):
            x=k*25
            y=-110-18*sin(j*.85)+.003*x*x
            v=207+j*30-abs(k)*5
            bead('Scute',scute,x,y,v,16,9,19,11)
    coveralls(jeans,edge,stitched,boots)
    gator_tail(scales,boots)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        m.active='Thigh'+tag
        pants=len(m.parts)
        row_ring('Trousers',jeans,reflect(s,[(65,0,489,62,78),(72,0,536,68,93),
          (71,0,588,72,88),(79,-1,625,67,83),(88,0,649,62,74),(89,0,684,58,69)]),32)
        m.active='Shin'+tag
        def folds(x,y,v,t):return (x,y,v+sin((v-629)*.03)*(21*sin(t)+11*cos(3*t)))
        row_ring('Crumpled jeans',jeans,reflect(s,[(88,0,626,56,74),(88,0,645,61,76),(88,0,657,56,72),
            (90,0,676,65,77),(92,-5,694,75,84),(95,-7,706,67,79),
            (96,-3,718,62,76),(97,-3,729,64,77),(97,0,742,58,69),(98,0,759,53,62)]),32,folds)
        seam('Seam',edge,[folds(x,0,v,s*pi*.5) for x,_,v in reflect(s,[
             (144,0,626),(149,0,645),(144,0,657),(153,0,676),(167,0,694),
             (162,0,706),(158,0,718),(161,0,729),(155,0,742)])],2.4,True)
        start=len(m.parts)
        turn('Turn up',canvas_cuff,[(725,52,64),(729,61,73),(734,64,74),
           (762,63,74),(768,59,69),(771,53,60)],98*s,0,32)
        rim('Edge',russet,98*s,0,766,59,69,2.7)
        rotate(start,(s*98,0,745),'Y',-s*7)
        rescale(pants,(88*s,0,640),(1.109,1.095,1))
        m.active='Foot'+tag
        x=s*99
        start=len(m.parts)
        bead('Ankle',scute,x,-4,775,45,55,48,21)
        bead('Foot',scales,x,25,798,55,86,40,27)
        for i in range(-1,2):
            y=100-16*abs(i)
            bead('Toe',scales,x+34*i,y-25,805,23.5,47,30,22)
            spike('Talon',bone,(x+34*i,y+9,803),(x+43*i,y+41,833),15,(0,6,-8),15)
        for obj in m.parts[start:]:
            for v in obj.data.vertices:v.co.z=max(420-floor,v.co.z)
        rotate(start,(x,0,800),'Z',s*-16)
        rescale(start,(x,0,floor),1.134)
        arm=len(m.parts)
        bicep(s,tag,scales,shoulder,elbow,1.53)
        bead('Triceps',scute,159*s,-17,366,45,45,53,24)
        forearm(s,tag,scales,elbow,wrist,1.46)
        start=len(m.parts)
        x=187*s
        loop_belt('Cuff',coffee,x,22,462,516,42,47)
        for i in range(3):
            rim('Strap',boots,x,22,473+i*17,42,46,6.5,
                lambda a,b,z,t:(a,b,z+5*cos(t+i*.77)))
        hand(s,x,22,507,1.36,scales,closed=True)
        bead('Fist',scales,x-s*6,21,567,41,53,46)
        rotate(start,(x,22,504),'Z',s*13)
        rotate(start,(x,22,504),'X',21)
        rescale(arm,(125*s,0,314),(1.175,1.12,1))
    present('Old Man Croc')

if name=='croc':croc()

def fur_clump(title,mat,light,p,q,r,normal=(0,1,0)):
    a,b=Vector(p),Vector(q)
    arch=Vector(normal)*(.49*r)
    points=[(*a,r*.48),(*(a.lerp(b,.39)+arch),r),
            (*(a.lerp(b,.69)+arch),r*.65),(*b,.6)]
    rope(title,mat,points,n=8,steps=2,depth=.53,axis=normal)
    if light:
        rope('Glint',light,[(*(Vector(row[:3])+Vector(normal)*row[3]*.45),
             max(.23,row[3]*.14)) for row in points],n=5,steps=2,axis=normal)

def possum_head(fur,shadow,cream,skin,pink):
    m.active='Head'
    bead('Cravat',fur,0,-9,296,64,67,85,23)
    bead('Head',fur,0,-6,203,95,92,99,31)
    for s in (-1,1):
        start=len(m.parts)
        bead('Ear',skin,s*79,-15,142,39,19,50,23)
        bead('Concha',pink,s*81,-4,140,32,14,41,21)
        bead('Inner ear',blush,s*76,1,146,24,11,29,19)
        rope('Pinna',skin,reflect(s,[(62,9,160,10),(52,1,121,8),(71,-2,98,7),
              (96,-4,98,6),(108,-6,111,7),(105,-4,144,6),(96,-1,162,3)]))
        rescale(start,(s*79,0,142),1.15)
        rotate(start,(s*79,0,142),'Y',s*46)
        rotate(start,(s*79,0,142),'Z',-s*11)
        bead('Cheek',cream,s*38,48,216,46,53,50,24)
        for j in range(5):
            y=47-23*j
            for i in range(6):
                v=151+i*22+j*3
                a=69+13*sin((i+1)*pi/6)-abs(j-2)*8
                fur_clump('Ruff',shadow if j>1 and (i+j)%2 else fur,
                   fur if j>1 else cream,(s*(a-34),y,v-21),(s*(a+24+6*rng.random()),y-17,v+24+rng.uniform(-10,7)),17,(s,.41,0))
        for j in range(3):
            for i in range(3):
                x0=11+10*i+8*j
                fur_clump('Mask',cream,cream,(s*x0,79-j*6,213+j*8),
                       (s*(74+i*11),69-i*9,186+j*26+i*4),14+j)
        for j in range(4):
            fur_clump('Forehead',cream,cream,(s*(7+j*8),84,198),
                (s*(19+j*17),69-j*3,123+3*j),14)
        start=len(m.parts)
        bead('Shadow',shadow,35*s,90,201,23,12,16,18)
        bead('Eye',coffee,s*35,98,202,17,11,12,21)
        bead('Sclera',gold,s*35,103,202,12,9,10,21)
        bead('Iris',coal,s*33,111,202,7,4,8,18)
        stud('Spark',pale,36*s,115,198,2.5)
        tuft('Brow',shadow,[(s*13,105,210,2),(s*27,107,195,6),
          (s*51,101,184,5),(s*57,98,184,.3)],fur)
        tuft('Brow',cream,[(s*8,92,210,3),(s*18,110,191,10),
          (s*37,107,182,12),(s*58,95,168,3)])
        rotate(start,(35*s,88,201),'Z',-s*20)
        rotate(start,(35*s,88,201),'Y',-s*6)
        rescale(start,(35*s,94,201),1.18)
    for j in range(5):
        for i in range(-4,5):
            v=146+29*j+7*sin(i*3+j)
            x=(i+.42*(j%2))*(15 if j==0 or j==4 else 18)
            a=x*.015
            y=-88+abs(j-2)**2*10+i*i*2
            fur_clump('Pelt',fur if (j+i)%3 else shadow,fur,
               (x*.8,y+12,v-31),(x*1.27+7,y-26,v+37+rng.uniform(-5,6)),18,(sin(a),-cos(a),0))
    for j in range(-3,4):
        fur_clump('Crest',fur,shadow,(j*10,87-abs(j)*4,186-8*abs(j)),
              (j*25,21,83+10*abs(j)+rng.uniform(-7,6)),16)
        fur_clump('Crest',shadow,fur,(j*9,-33,136),
              (j*18-2,-32,80+13*abs(j)+rng.uniform(-8,6)),13,normal=(0,-1,0))
    m.oval('Muzzle',cream,[(0,y,420-v,w,h) for y,v,w,h in [(59,219,60,39),
        (85,222,57,29),(112,229,41,28),(137,236,29,25),(153,247,22,17),(170,250,15,13)]],27)
    bead('Nose',pink,0,166,250,20,16,14,21)
    for s in [-1,1]:
        bead('Nostril',coffee,10*s,178,252,4.1,4.4,3.4)
        for j in range(4):
            stud('Follicle',shade,s*(21+j*4),151-j*8,249-4*(j%2),1.51)
        for i in range(5):
            x=(14+i*8)*s
            y=150-i*13
            spike('Incisor',bone,(x,y,254-i*2.9),(x,y-1,262-i*3),2.7+i%2)
    flex('Jaw','Head',(0,57,258),[(1,0),(15,-5),(32,2),(49,0),(55,-7),(67,-2),
         (73,0),(75,-12),(79,2),(89,0),(94,7),(98,-5),(103,-14),(109,1),(113,0),
         (125,-16),(145,0),(149,-15),(157,0),(201,0),(212,-14),(222,-6),(231,-4),(233,0),
         (244,-14),(256,-8),(265,0)])
    m.oval('Mouth',coffee,[(0,y,420-v,w,h) for y,v,w,h in [(45,237,55,11),
        (83,250,58,18),(111,261,36,19),(129,269,25,17),(149,272,13,11)]],25)
    m.oval('Lower jaw',cream,[(0,y,420-v,w,h) for y,v,w,h in [(39,255,54,13),
        (81,259,49,12),(109,274,31,10),(141,285,21,10),(146,286,12,6)]],23)
    for s in [-1,1]:
        for i in range(4):
            x=(17+i*6)*s;y=138-i*9
            spike('Tooth',bone,(x,y,282-i*4.3),(x,y,272-i*4),3.11)

def twine(x,y,v,w,d,mat,shine,n=3,r=5,dy=0):
    for k in range(n):
        def weave(a,b,z,t):return (a,b,z+dy*cos(t)+2.31*sin(t*4+k))
        rim('Cord',mat,x,y,v+2*k*r,w,d,r*1.13,weave)
        path=[]
        for i in range(73):
            t=i*tau/72
            path.append(weave(x+(w+r*cos(19*t))*sin(t),y+(d+r*cos(19*t))*cos(t),
                       v+k*2*r+r*sin(19*t),t))
        rope('Thread',shine,path,r*.242,n=5,steps=1)

def monk_coat(cloth,edge,lining,cord):
    m.active='Ribcage'
    turn('Jacket',cloth,[(278,70,71),(287,99,86),(304,120,87),(329,125,85),
       (367,111,89),(391,105,93),(415,100,89),(436,94,86),(451,85,76)],0,0,38,
       lambda x,y,v,t:(x,y+3*sin(9*t+v*.023),v+7*sin(t*3+v*.039)))
    for s in (-1,1):
        x=s*103
        start=len(m.parts)
        turn('Sleeve',cloth,[(277,19,27),(284,39,46),(304,54,67),(321,54,71),(345,52,73)],x,0,34)
        for v in (296,307,340):
            rim('Piping',lining,x,0,v,52,69,6)
        rotate(start,(x,0,321),'Y',-s*33)
        pts=[(-65,81,449),(-16,96,397),(33,96,347),(62,62,300),(68,31,278),
              (63,-17,269),(56,-71,286),(15,-91,343),(-37,-89,406),(-71,-66,439)]
        lapel=[(x,y+(s*7 if i<4 else 0),v) for i,(x,y,v) in enumerate(pts)]
        if s<0:lapel=lapel[1:8]
        rope('Lapel',edge if s==1 else lining,reflect(s,lapel),18,12,4,.46)
    medallion(80,78,292,22,brass)
    m.active='Pelvis'
    turn('Skirt',cloth,[(441,80,72),(457,91,82),(479,103,87),
         (501,109,89),(551,121,100),(584,128,105),(594,122,99)],0,0,56,
         lambda x,y,v,t:(x,y+2*sin(t*8)+(max(0,v-480)/124)*sin(t*9)*5,
           v-max(0,v-474)*abs(cos(t))**9*.77+max(0,v-489)*.065*cos(t*4)))
    rim('Binding',edge,0,0,582,129,107,10,lambda x,y,v,t:(x,y, v-80*abs(cos(t))**9+6*cos(t*4)))
    for s in (-1,1):
        seam('Edging',edge,reflect(s,[(7,91,454),(20,100,495),(39,108,548),(65,93,580)]),11)
    twine(0,0,444,89,88,cord,carmine,2,7)
    bead('Knot',cord,0,94,452,21,16,24)
    for s in [-1,1]:
        rope('Tie',cord,reflect(s,[(0,102,447),(18,112,479),(22,112,526),(25,113,575)]),8)
        turn('Tassel',cord,[(564,8,8),(575,13,13),(593,16,16),(613,17,17),
             (618,13,13)],s*26,113,17)
        rim('Tie',carmine,s*26,113,574,12,12,3)

def possum_tail(skin,fur,highlight):
    base=(0,-78,587)
    flex('Whisk','Pelvis',base,[(1,0),(14,(-5,0,11)),(34,(4,0,-14)),(49,0),
            (55,(-11,0,32)),(61,-8),(67,(-9,0,-23)),(73,0),(75,(4,0,31)),
            (79,(-12,3,-45)),(84,(-19,0,-20)),(89,0),(98,(12,4,40)),(103,(-7,1,-46)),
            (113,0),(120,(5,9,24)),(125,(-32,0,0)),(135,(-11,3,-23)),(145,0),
            (149,-13),(157,0),(162,18),(173,17),(177,0),(189,-21),(201,0),
            (213,(11,0,-44)),(221,(24,0,-91)),(231,(21,0,-95)),(233,0),(247,-18),(265,0)])
    rope('Brush',fur,[(0,-67,564,31),(0,-95,607,29),(-5,-114,631,18)],n=19)
    for j in range(9):
        a=j*tau/9
        fur_clump('Fur',fur,highlight,(21*sin(a),-91+22*cos(a),581),
             (31*sin(a),-119+28*cos(a),644+5*cos(a)),11,(sin(a),cos(a),0))
    guide=smooth([(-4,-113,623,19),(-26,-151,678,17),(-32,-199,715,14),
            (-24,-226,751,12),(7,-224,781,10),(33,-197,788,8),(54,-175,774,5),
            (59,-169,758,3)],6)
    path=[]
    for i,(x,y,v,r) in enumerate(guide):
        path.append((x,y,v,r*(.93 if i%2 else 1)))
    rope('Tail',skin,path,n=14,steps=3)

def staff_grip(fur,paw,cord,wood):
    # Staff sweeps on its long axis in the left hand.
    pivot=(-157,168,361)
    x,y,v=pivot
    m.active='Wrist.L'
    bead('Palm',fur,x-14,y-6,v,30,38,47)
    pill('Wrist',fur,(-161,113,380),(-162,165,366),27)
    for i in range(4):
        h=v-23+i*17
        rope('Finger',paw,[(x-21,y-4,h,12),(x-22,y+13,h,13),
              (x-7,y+23,h-2,11),(x+14,y+21,h-3,10),(x+22,y+9,h-1,8)],n=12)
        bead('Fingertip',paw,x+22,y+9,h-1,8,8,8,12)
    rope('Thumb',paw,[(x-20,y-18,v-22,15),(x+14,y-21,v-29,13),
          (x+24,y+4,v-35,11),(x+19,y+15,v-41,8)],n=12)
    flex('Staff','Wrist.L',pivot,[(1,0),(18,-1),(32,1),(49,0),
        (55,(-40,0,1)),(61,-11),(67,13),(73,0),
        (75,(-17,-16,2)),(79,(-83,4,11)),(83,(-125,14,13)),(89,0),
        (94,(66,32,10)),(98,(110,16,13)),(103,(268,-12,21)),
        (108,(316,-8,4)),(113,360),(119,(427,29,5)),(125,(524,-19,27)),
        (132,(690,13,28)),(139,(854,-5,9)),(145,900),(149,(925,21,4)),
        (157,900),(162,(915,-34,0)),(173,(916,-31,4)),(177,900),
        (182,(870,4,15)),(189,(804,-32,9)),(195,(755,-16,4)),(201,720),
        (206,(685,-16,4)),(213,(676,-41,4)),(220,(686,-31,0)),(231,(671,-33,4)),
        (233,0),(239,(75,12,18)),(246,(126,6,3)),(256,(173,-11,7)),(265,0)])
    cylinder('Staff',wood,x,y,72,813,16,25)
    for i in range(4):
        a=i*tau/4
        pill('Grain',boots,(x+15*sin(a),y+15*cos(a),74),(x+15*sin(a),y+15*cos(a),810),1.2,6)
    for a in (57,791):
        cylinder('Ferrule',brass,x,y,a,a+44,21)
        for d in (5,12,36,41):rim('Fluting',bronze,x,y,a+d,21,21,2.1)
    for v in [106,267,512,769]:twine(x,y,v,16,16,cord,carmine,3,4)

def possumatli():
    fur=skin('Silver','948880',.04,.64,'eddecc',49,.82)
    shadow=skin('Undercoat','534d4a',.08,.67,'cdc3c1',37,.71)
    pearl=skin('Pearl','f0dfcc',.02,.63,'ffffee',41,.53)
    paw=skin('Pale hands','ddbbad',.02,.56,'ffebd4',51,.19)
    tail=skin('Tail','da9889',.02,.57,'edc2b0',37,.27)
    pink=skin('Rose','f48780',.02,.45,'ffb4bb')
    herb=skin('Herbs','343e23',.05,.63,'7c855b',62,.81)
    hem=skin('Brocade','958749',.12,.61,'ffe9a8',46,.6)
    edge=skin('Lining','545934',.09,.56,'cdc280',54,.46)
    cord=skin('Braided red silk','ad3423',.06,.56,'ff8650',29,.61)
    wrapped=skin('Hemp','8b5a36',.04,.81,'e2b86f',37,.67)
    shoulder=(107,0,338);elbow=(168,0,421);wrist=(181,13,491)
    skeleton(hips=512,chest=447,neck=276,shoulder=shoulder,elbow=elbow,wrist=wrist,
          hip=56,knee=(72,9,637),ankle=(88,0,765),style='staff')
    # The raised arm uses a bent elbow at rest, with the hand around the staff.
    m.bones['Elbow.L']=pos(-154,24,421)
    m.bones['Wrist.L']=pos(-161,139,376)
    for tag,changes in {
        'Shoulder.L':{75:(-18,7,12),79:(24,2,-24),82:(19,9,-19),85:(15,9,-12),
                    94:(-27,23,31),98:(-19,24,42),103:(43,1,-27),107:(31,16,-23),
                    119:(13,13,4),124:(35,27,9),130:(28,32,4),138:(18,33,8),
                    162:(18,16,6),173:(16,15,4),246:(24,7,13),257:(22,8,11)},
        'Elbow.L':{55:-7,67:-11,75:3,79:-39,82:-38,85:-18,94:13,98:21,103:-51,107:-46,
                    119:-21,125:-42,132:-33,138:-24,162:-18,173:-17,246:-32,257:-35},
        'Wrist.L':{75:4,79:12,94:15,98:9,103:12,108:4},
    }.items():
        m.keys[tag]=[(f,(value if isinstance(value,tuple) else (value,0,0)),loc)
          for f,rot,loc in m.keys[tag] for value in [changes.get(f,rot)]]
    possum_head(fur,shadow,pearl,tail,pink)
    monk_coat(herb,hem,edge,cord)
    possum_tail(tail,pearl,fur)
    m.active='Pelvis'
    bead('Pelvis',herb,0,0,532,101,84,65,29)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        m.active='Thigh'+tag
        row_ring('Trousers',herb,reflect(s,[(52,0,498,53,66),(53,0,544,63,74),
             (58,1,587,67,82),(68,2,625,73,86),(70,0,652,73,82),(69,1,684,58,66)]),
             36,lambda x,y,v,t:(x+3*sin(4*t),y+4*cos(8*t+v*.012),v))
        m.active='Shin'+tag
        row_ring('Knee',herb,reflect(s,[(72,4,598,57,75),(73,5,624,67,78),
             (76,7,661,73,87),(76,5,676,75,86),(78,2,693,69,82),(79,0,711,55,67),
             (81,0,720,43,55),(82,0,731,32,39)]),37,
             lambda x,y,v,t:(x+5*sin(t*5+v*.01),y+5*cos(t*7+v*.046),v+6*sin(3*t)))
        x=s*85
        cylinder('Wrap',boots,x,0,708,784,31)
        twine(x,0,720,33,36,wrapped,boots,4,8,2)
        m.active='Foot'+tag
        start=len(m.parts)
        bead('Foot',paw,x,22,810,44,77,25,24)
        bead('Ankle',fur,x,0,783,34,36,36)
        for j in range(4):
            a=x+(j-1.5)*21
            y=109-abs(j-1.5)*13
            rope('Toe',paw,[(a,32,803,15),(a,63,805,15),(a,y-5,815,13),(a,y+4,822,9)],n=13)
            bead('Nail',tail,a,y+8,821,8,8,8)
        rotate(start,(x,0,813),'Z',-s*19)
        m.active='Shoulder'+tag
        e=Vector((168,0,421) if s>0 else (-154,24,421))
        a=Vector((107*s,0,322))
        rope('Arm',fur,[(*a,39),(*a.lerp(e,.57),42),(*e,33)],n=24)
        for j in range(10):
            t=j*tau/10
            for k in range(2):
                pt=a.lerp(e,.29+.25*k)+Vector((33*sin(t),31*cos(t),0))
                fur_clump('Tuft',fur,shadow if j%2 else pearl,pt,
                    pt+Vector((24*s+8*sin(t),11*cos(t)-4,47)),12,(sin(t),cos(t),0))
        m.active='Elbow'+tag
        w=Vector((181,13,491) if s>0 else (-161,139,376))
        rope('Forearm',fur,[(*e,36),(*e.lerp(w,.44),42),(*w,28)],n=19)
        bead('Elbow',shadow,*e,35,39,39)
        for j in range(10):
            q=tau*j/10
            fur_clump('Fur',fur,shadow,e.lerp(w,.12)+Vector((25*sin(q),24*cos(q),3)),
                   e.lerp(w,.72)+Vector((43*sin(q),34*cos(q),2)),14,(sin(q),cos(q),0))
        start=len(m.parts)
        twine(w.x,w.y,w.z-33 if s>0 else w.z+4,34,35,wrapped,boots,4,7,1)
        if s<0:
            rotate(start,w,'X',-67)
            staff_grip(fur,paw,cord,wood)
        else:
            m.active='Wrist.R'
            hand(s,*w,1.23,paw)
            bead('Wrist',fur,*w,33,31,32)
    present('Possumatli',1090,adjust=staff_path)

def staff_path(arm):
    # The grip follows the bent arm. Counter-rotate the shaft against the
    # chest twist, preserving the hand-drawn swing and the tip's arcs.
    # Use continuous Euler keys for the multiple complete special spins.
    pole=arm.pose.bones['Staff']
    parent=arm.pose.bones['Wrist.L']
    rest=arm.data.bones['Wrist.L'].matrix_local.inverted()@arm.data.bones['Staff'].matrix_local
    samples=[]
    for f in range(1,scene.frame_end+1):
        scene.frame_set(f)
        basis=parent.matrix@rest
        swing=pole.rotation_euler.x
        height=basis.translation.z+416
        # Use the shorter end when inverted. During a stride the low end
        # sweeps diagonally behind the runner, clearing the ground.
        if 49<=f<=73:
            swing=-radians(51)*sin(pi*(f-49)/24)**.48
        if cos(swing)>0 and height<474:
            from math import acos
            angle=acos(max(0,height/474))
            zero=round(swing/tau)*tau
            if abs(swing-zero)<angle:
                sign=-1 if 49<=f<=73 or swing<zero else 1
                swing=zero+sign*angle
        world=Matrix.Rotation(swing,3,'X')
        relative=basis.to_3x3().inverted()@world
        angles=relative.to_euler('XYZ',samples[-1][1]) if samples else relative.to_euler('XYZ')
        samples.append((f,angles))
    for f,angle in samples:
        pole.rotation_euler=angle
        pole.keyframe_insert('rotation_euler',frame=f)

if name=='possum':possumatli()
