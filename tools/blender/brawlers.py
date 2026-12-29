"""Hero library for Bayou Brawlers. Run in Blender with -- rust --render.
See docs/art/README.md for the other source sheets and the export pass.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
from bayou import *

def wallet(s,x,y,v,w=49,d=27,h=66,angle=0):
    start=len(m.parts)
    block('Satchel',boots,x,y,v,w,d,h,7)
    block('Leather trim',coffee,x,y+d*.45,v,w-6,7,h-5,4)
    block('Panel',boots,x,y+d*.57,v,w-12,6,h-12,3)
    block('Flap',russet,x,y+d*.72,v-h*.25,w-3,11,h*.41,6)
    block('Tab',boots,x,y+d*.87,v,16,11,27,4)
    disk('Brass snap',brass,x,y+d*1.13,v+3,7,4,16)
    rotate(start,(x,y,v),'Y',angle)
    rotate(start,(x,y,v),'Z',s*-32)

def pump_joint(x,y,v,r,coat=tin):
    s=1 if x>0 else -1
    pill('Hinge',iron,(x-r,y,v),(x+r,y,v),r)
    for a in (-1,1):
        pill('Outer joint',coat,(x+a*r*.69,y,v),(x+a*r*1.12,y,v),r*1.08,20)
        pill('Fastener',bronze,(x+a*r*1.09,y,v),(x+a*r*1.25,y,v),r*.72,16)
        pill('Slot',coffee,(x+a*r*1.25,y-r*.4,v-r*.23),(x+a*r*1.25,y+r*.4,v+r*.23),2.35,7)

def lugs(x,y,v,r,n,mat=iron):
    for j in range(n):
        a=(j+.5)*tau/n
        stud('Bolt',mat,x+r*sin(a),y+r*cos(a),v,5.3)

def rustbucket():
    skeleton(hips=458,chest=413,neck=217,shoulder=(104,0,259),
             elbow=(149,0,373),wrist=(183,22,478),hip=51,knee=(69,9,600),ankle=(91,0,758))
    enamel=skin('Weathered enamel','d2bf9f',.47,.45,'f1deba',22,.32)
    # Two colors of oxidation around panels, bolts and exhausts.
    ramp=next(n for n in enamel.node_tree.nodes if n.type=='VALTORGB').color_ramp
    for f,t in [(.31,'5e311b'),(.381,'a95824'),(.392,'c78c4a'),(.426,'c7b098'),(.551,'dcc7ac')]:
        ramp.elements.new(f).color=color(t)
    m.active='Head'
    block('Cranium',enamel,0,-4,136,100,109,92,14)
    block('Backing',iron,0,-4,163,91,93,80,12)
    shaped_face('Face',enamel,[(-47,50,94),(-52,55,128),(-47,57,169),(-39,58,196),
                (39,58,196),(47,57,169),(52,55,128),(47,50,94)],4.8,55)
    block('Jaw',enamel,0,40,211,79,45,24,5)
    block('Back',enamel,0,-57,143,59,11,83,5)
    for s in [-1,1]:
        x=22*s
        disk('Socket',bronze,x,58,142,17.5,8)
        disk('Electric iris',sunlight,x,63,142,14,5)
        ring('Lens rim',brass,x,65,142,14.5,2.33)
        for j in range(3):
            a=j*pi/3
            pill('Shutter',brass,(x-13*cos(a),66,142-13*sin(a)),(x+13*cos(a),66,142+13*sin(a)),1.26,6)
        stud('Glint',pale,x,66,142,4.4)
        pill('Temple',iron,(49*s,4,146),(57*s,4,146),24,28)
        pill('Receiver',enamel,(55*s,4,146),(64*s,4,146),20,28)
        pill('Screw slot',coffee,(64*s,-7,138),(64*s,15,154),2.77,8)
        stud('Screw',bronze,43*s,56,181,3.37)
    western(0,-1,108,125,124,85,boots,'law')
    m.active='Ribcage'
    cylinder('Neck',iron,0,0,171,257,38)
    for v in (212,229):cylinder('Collar',tin,0,0,v,v+9,45)
    turn('Carapace',enamel,[(198,58,56),(206,62,65),(231,65,67),(246,80,78),(258,93,84),
        (286,99,90),(317,92,81),(342,83,73),(351,79,69)],0,0,44)
    rim('Neck opening',tin,0,0,206,57,60,5)
    def vent(x,y,v,t):
        return (x,y,v+32*max(0,cos(t))**8)
    rim('Collar lip',tin,0,0,207,65,78,5,vent)
    loop_belt('Seam',iron,0,0,338,350,81,72,42)
    loop_belt('Waist',enamel,0,0,345,360,60,62)
    for s in [-1,1]:
        for x,y,v in [(74,61,293),(69,46,333),(23,73,335),(34,-57,224),(68,-52,333), (70,-60,293)]:
            stud('Stud',iron,s*x,y,v,7)
            stud('Scuff',bronze,s*x,y+(5 if y>0 else -5),v-1,3.5)
        rope('Seam',bronze,[(s*8,73,350),(s*5,81,329),(0,81,326)],2.2)
    flex('Wind-up','Ribcage',(0,-86,295),[(1,0),(49,0),(55,(0,45,0)),(67,(0,-45,0)),
         (73,0),(89,(0,-120,0)),(101,(0,-180,0)),(113,(0,-360,0)),(125,(0,-540,0)),
         (145,(0,-720,0)),(177,(0,-720,0)),(201,(0,-720,0)),(210,(0,-720,0)),(217,(-76,-720,0)),(231,(-76,-720,0)),(233,0),(265,(0,360,0))])
    disk('Winder mount',iron,0,-86,295,19,20)
    pill('Axle',brass,(0,-84,295),(0,-127,295),11)
    for s in [-1,1]:ring('Wind-up',brass,24*s,-126,295,17,6.6,24)
    block('Key',brass,0,-126,296,27,15,23,5)
    pill('Stem',brass,(0,-126,298),(0,-126,335),8)
    cylinder('Cap',brass,0,-126,328,340,11)
    m.active='Pelvis'
    turn('Abdomen',enamel,[(330,49,46),(350,58,56),(389,50,47),(414,47,43),
        (443,56,52),(476,76,61)],0,0)
    rope('Recess',iron,[(0,56,354),(0,49,390),(0,46,412),(0,53,439)],5)
    loop_belt('Belt',boots,0,0,406,451,81,64)
    for v in (409,448):rim('Binding',russet,0,0,v,81,64,2)
    medallion(0,65,437,33,glass)
    for q in [-1,1]:
        pill('Crossbar',chrome,(-11,82,437+11*q),(11,82,437-11*q),1.4,7)
    block('Tail guard',enamel,0,1,469,125,87,42,11)
    for s in [-1,1]:
        shaped_face('Hip shield',enamel,[(s*x,y,v) for x,y,v in [(0,55,442),(51,46,442),(35,56,478),(22,44,513),(0,44,513)]],3,64)
    wallet(1,90,3,480,42,47,98,-10)
    for s in [-1,1]:
        block("Keeper",russet,s*41,-56,428,13,14,47,3)
        stud("Rivet",brass,s*32,-62,426,5)
        pill("Stay",iron,(s*55,17,351),(s*47,15,418),8)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        m.active='Thigh'+tag
        rows=[(445,25,27),(453,36,40),(473,42,44),(490,44,44)]
        start=len(m.parts)
        turn('Skirt',enamel,rows,57*s,0)
        cylinder('Ankle',iron,57*s,0,480,495,39)
        rotate(start,(57*s,0,469),'Y',-15*s)
        for b in [-1,1]:
            pill('Piston',iron,(s*53,b*18,484),(s*68,b*16+9,590),14)
            pill('Chromium',tin,(s*54,b*20,488),(s*67,b*19+8,570),11)
        pill('Actuator',enamel,(63*s,38,487),(78*s,33,589),7)
        m.active='Shin'+tag
        x=70*s
        pump_joint(x,9,600,25,tin)
        for b in [-1,1]:
            pill('Piston',iron,(x,10+b*17,609),(s*88,b*19,699),14)
            pill('Chromium',tin,(x+7*s,10+b*18,618),(s*93,b*20,689),12)
        pill('Greave',enamel,(x,33,613),(s*93,27,697),8)
        m.active='Foot'+tag
        workboot(s,91*s,0,(1.165,.974,1.04),boots,'cavalry',tin)
        m.active='Shoulder'+tag
        start=len(m.parts)
        bead('Shoulder ball',iron,106*s,0,269,41,47,46)
        turn('Shoulder bell',enamel,[(210,10,11),(215,25,26),(227,38,40),(244,45,46),
           (265,47,47),(275,47,47),(279,44,44)],110*s,0,28)
        cylinder('Dark gap',coffee,110*s,0,273,291,44)
        cylinder('Binding',enamel,110*s,0,279,291,47)
        stud('Stud',bronze,137*s,38,267,4)
        rotate(start,(104*s,0,259),'Y',-21*s)
        pill('Arm strut',iron,(116*s,0,280),(150*s,0,373),16)
        pill('Actuator',tin,(122*s,9,286),(150*s,11,368),9)
        m.active='Elbow'+tag
        pump_joint(s*149,0,373,20,tin)
        start=len(m.parts)
        x=151*s
        turn('Forearm',enamel,[(378,36,36),(387,44,44),(410,45,45),(455,39,39),
             (464,38,38)],x,0)
        cylinder('Gap',iron,x,0,379,408,47)
        cylinder('Riveted cuff',enamel,x,0,382,405,51)
        lugs(x,0,393,50,13)
        cylinder('Wrist',bronze,x,0,451,482,41)
        rim('Bracelet',brass,x,0,456,41,41,2.35)
        rotate(start,(149*s,0,373),'Y',-19*s)
        rotate(start,(149*s,0,373),'X',12)
        m.active='Wrist'+tag
        x=183*s
        start=len(m.parts)
        if s==1:
            cylinder('Barrel',iron,x,22,459,535,29)
            for j in range(6):
                t=j*tau/6
                a=x+22*cos(t);b=22+22*sin(t)
                cylinder('Tube',brass,a,b,479,558,10.7,15)
                cylinder('Bore',coal,a,b,555,559,7.2,14)
                rim('Chamfer',honey,a,b,558,9.2,9.2,1.42)
            for v in [504,521]:
                cylinder('Barrel band',brass,x,22,v,v+13,41)
                rim('Leading edge',bronze,x,22,v+12,41,41,2)
        else:
            cylinder('Hand flange',iron,x,22,462,497,23)
            hand(s,x,22,481,1.23,skin('Worn brass','896946',.51,.46,'dbb97e',19,.37),True)
        rotate(start,(x,22,478),'Y',-15*s)
        rotate(start,(x,22,478),'X',29 if s==1 else 15)
    present('Rustbucket')

if name=='rust':rustbucket()

def grip_hose(a,b,path,r=12,n=12):
    # A single skinned ribbed tube keeps the two couplings aligned as the
    # arm recoils. A longitudinal weight ramp leaves slack over the elbow.
    guide=smooth(path,n)
    steps=len(guide)-1
    length=sum((u-v).length for u,v in zip(guide,guide[1:]))
    corrugations=max(4,round(length/(r*.88)))
    m.active=a
    tube=rope('Coolant hose',coalblack,[(*p,r*(1+.118*sin(tau*corrugations*i/steps)))
         for i,p in enumerate(guide)],n=14,steps=2)
    def fade(v):
        f=(v.index//14)/(steps*2)
        t=min(1,max(0,(f-.11)/.77))
        return t*t*(3-2*t)
    return weights(tube,b,fade)

def freeze_gun():
    m.active='Elbow.R'
    start=len(m.parts)
    x=143;v=320
    cylinder('Link',iron,x,0,v-12,373,27)
    cylinder('Shaft',tin,x,0,367,493,33)
    for t,z in [(315,13),(349,16),(419,24),(473,15)]:
        cylinder('Band',brass,x,0,t,t+z,42)
        for k in (t,t+z):rim('Flange',bronze,x,0,k,42,42,2.83)
        lugs(x,0,t+z*.5,42,8,brass if t==419 else honey)
    for j in range(9):
        a=j*tau/9
        y=cos(a);q=sin(a)
        for h,w in [(378,25),(448,17)]:
            pill('Vent',iron,(x+q*31,y*31,h),(x+q*31,y*31,h+w),7,10)
            pill('Cryogen',ice if j%3 else glass,(x+q*35,y*35,h),(x+q*35,y*35,h+w),4,8)
    turn('Horn',steel,[(487,31,31),(494,34,34),(507,39,39),(534,52,52),
        (540,52,52),(540,45,45),(523,35,35),(502,28,28)],x,0,38)
    cylinder('Muzzle',brass,x,0,532,544,52,36)
    cylinder('Emitter',ice,x,0,541,545,43,32)
    rim('Lip',honey,x,0,543,50,50,2.97)
    rim('Coil',mint,x,0,545,34,34,2.3)
    bead('Arc',flare,x,0,546,14,14,3)
    disk('Pressure',bronze,x,41,373,25,17)
    disk('Dial',cream,x,52,373,19,8)
    ring('Bezel',brass,x,55,373,20,3)
    pill('Needle',iron,(x+11,58,363),(x-5,58,377),2.3,7)
    stud('Pin',iron,x,59,373,3.56)
    for j in range(9):
        a=(-.33+j/12)*tau
        pill('Graduations',coffee,(x+16*sin(a),57,373-16*cos(a)),(x+13*sin(a),57,373-13*cos(a)),1,6)
    disk('Connector',brass,x,-39,392,22,28)
    rotate(start,(x,0,v),'Y',-14)
    rotate(start,(x,0,v),'X',23)
    grip_hose('Ribcage','Elbow.R',[(0,-119,347),(0,-122,391),(37,-125,417),
       (107,-111,430),(153,-78,414),(162,-46,388),(158,-6,400)],14,21)

def cryotank():
    m.active='Ribcage'
    block('Carrier',boots,0,-75,277,143,36,177,14)
    block('Frame',brass,0,-93,278,130,24,151,11)
    cylinder('Vial',glass,0,-119,211,327,38,34)
    turn('Boiler',brass,[(161,14,14),(166,19,19),(184,21,21),(191,35,35),
         (202,39,39),(218,38,38)],0,-119,36)
    for v,r in [(160,19),(176,17),(188,24),(327,39),(343,27),(355,20)]:
        cylinder('Gasket',bronze,0,-119,v,v+12,r)
        rim('Edge',brass,0,-119,v,r,r,2)
    for v in (205,301):
        cylinder('Guard',bronze,0,-119,v,v+29,43)
        for i in range(9):
            a=i*tau/9
            rows=[]
            for t in [v+3,v+10,v+17,v+26]:
                q=a+.49*(t-v)/24
                rows.append([pos(44*sin(q+j),-119+44*cos(q+j),t) for j in [-.17,0,.17]])
            verts=sum(rows,[])
            m.mesh('Hazard stripe',iron,verts,[(k,k+1,k+4,k+3) for k in range(9) if k%3!=2],smooth=True)
        for z in (v,v+29):rim('Binding',brass,0,-119,z,43,43,4)
    for s in [-1,1]:
        pill('Steel rod',brass,(s*48,-119,211),(s*48,-119,322),5)
        for v in (219,316):
            block('Clamp',bronze,s*48,-119,v,19,22,39,5)
            stud('Brass fastener',brass,s*48,-132,v,5)
        bead('Gleam',ice,s*21,-150,270,3,2,23)

def billy():
    shoulder=(94,0,241);elbow=(143,0,320);wrist=(174,24,424)
    skeleton(hips=424,chest=347,neck=160,shoulder=shoulder,elbow=elbow,wrist=wrist,
         hip=53,knee=(85,5,559),ankle=(93,0,741))
    plaid=skin('Gabardine','3c5454',.032,.72,'ba9a70',44,.69)
    buff=skin('Canvas binding','bd965d',.09,.61,'efd09d',17,.78)
    blue_eye=skin('Iris','208fae',.09,.22)
    m.active='Head'
    human(clay,auburn,ginger,blue_eye,eye=12.5,male=True,nose=1.09,brow=2,curl=True,mouth='stern',muzzle=True)
    beard(auburn,ginger)
    for j in range(3):
        tuft('Fringe',auburn,[(32-j*6,13,59,16),(31-j*14,39,67+j*6,13),
          (13-j*13,52,71+j*6,9),(-1-j*11,56,72+j*8,.5)],ginger)
    for s in [1,-1]:
        tuft('Temples',auburn,[(29*s,30,60,12),(41*s,31,78,12),
            (44*s,26,88,10),(57*s,16,96,.5)],ginger)
    lens(21,47,106,20,ice)
    pill('Monocle',iron,(33,58,106),(55,18,105),7)
    pill('Spool',tin,(48,17,106),(59,17,106),10)
    start=len(m.parts)
    western(0,0,81,101,112,73,boots,"hunter")
    rotate(start,(0,0,79),'X',14)
    rotate(start,(0,0,79),'Y',-6)
    m.active='Ribcage'
    turn('Traps',clay,[(128,30,35),(166,39,40),(180,56,50),(199,85,55),
        (225,92,66),(256,91,62)],0,-3,32)
    def rib(x,y,v,t):
        k=1+.022*sin(51*t)
        return (x*k,y*k,v+min(42,max(0,229-v))*max(0,cos(t))**6)
    turn('Ribbed jersey',canvas,[(179,57,57),(191,77,63),(211,81,63),(234,90,74),
        (254,93,77),(277,92,76),(303,88,73),(328,81,72),(335,82,70),(339,80,68),
        (346,84,71),(354,82,70),(358,78,68),(365,79,65),(382,78,63)],0,0,124,rib)
    rim('Neckline',buff,0,0,182,62,61,4,rib)
    for s in [-1,1]:
        rope('Armhole',buff,reflect(s,[(82,-35,207),(78,-29,260),(81,1,289),
             (74,33,262),(73,38,218),(70,27,194),(61,-5,189),(82,-35,207)]),5)
        rope('Harness',coffee,reflect(s,[(41,60,365),(49,60,297),(53,60,260),
            (61,46,199),(58,8,183),(56,-32,184),(49,-59,214),(26,-64,276),(63,-51,356)]),17,10,5,.74)
        seam('Leather',boots,reflect(s,[(43,63,355),(53,65,257),(60,54,205),(56,13,179),
                 (53,-38,183),(41,-67,227)]),13)
        buckle(54*s,71,254,14,16,brass)
        for v in [276,301,327]:stud('Hole',coffee,s*(66-v*.06),72,v,3.11)
        stud('Stud',brass,45*s,75,336,4.93)
        block('Belt loop',brass,s*47,66,347,29,12,18,4)
    cryotank()
    m.active='Pelvis'
    turn('Waist',plaid,[(347,68,59),(376,88,61),(402,97,69),(441,100,65),(459,91,57),
          (478,45,42)],0,-6,30)
    loop_belt('Belt',boots,0,0,351,394,97,74,36)
    for v in [354,391]:rim('Piping',coffee,0,0,v,97,74,3.3)
    buckle(-7,75,373,21,19,brass)
    for s in [-1,1]:
        block('Keeper',boots,40*s,69,373,16,15,47,4)
        block('Patch pocket',plaid,55*s,-67,426,59,14,61,5)
        block('Binding',buff,55*s,-77,401,58,5,8,2)
    wallet(-1,-86,42,446,67,40,93,-9)
    wallet(1,72,46,411,53,41,68,14)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        loose_pants(s,tag,plaid,1.105,81,boots)
        workboot(s,92*s,0,(1.07,1.0,.99),boots,'work',russet)
        bicep(s,tag,clay,shoulder,elbow,1.068)
        if s==1:
            freeze_gun()
        else:
            forearm(s,tag,clay,elbow,wrist,1.07)
            start=len(m.parts)
            turn('Cuff',boots,[(392,30,32),(397,37,39),(407,37,39),(433,31,32),(438,27,32)],-174,24)
            rim('Binding',coffee,-174,24,431,34,35,3.4)
            hand(s,-174,24,425,1.18,boots)
            rotate(start,(-174,24,424),'Y',11)
            rotate(start,(-174,24,424),'X',12)
    present('Billy Boxby')

if name=='billy':billy()

def topper(x,y,v,w,d,h,tint=boots,band=coffee,band_h=22):
    def curl(q,u,b,t):return (q,u,b-11*((q-x)/w)**2+4*cos(t))
    brim_w=w*1.58;brim_d=d*1.41
    turn('Hatter brim',tint,[(v+4,brim_w-2,brim_d-2),(v+1,brim_w,brim_d),
        (v-3,brim_w,brim_d),(v-5,brim_w-3,brim_d-4),(v-5,w*.92,d*.97)],x,y,46,curl)
    rim('Rolled edge',russet,x,y,v,brim_w-1,brim_d-1,2.6,curl)
    turn('Top hat',tint,[(v,w,d),(v-h*.32,w*.96,d*.98),(v-h*.57,w,d),
       (v-h*.86,w*1.09,d*1.08),(v-h*.95,w*1.15,d*1.13),(v-h,w*1.08,d*1.08),
       (v-h,w*.946,d*.935)],x,y,40)
    loop_belt('Hatband',band,x,y,v-band_h-7,v-5,w*1.04,d*1.03,40)
    for z in (v-band_h-6,v-5):rim('Edge',tint,x,y,z,w*1.04,d*1.03,2.35)
    seam('Hat seam',coffee,[(x-w*1.05,y,v-h+.1),(x-w,y,v-h*.63),(x-w*.98,y,v-h*.28)],1.2)

def pressure_pack(suit,trim):
    m.active='Ribcage'
    block('Engine block',suit,0,-118,321,189,95,219,11)
    block('Door',iron,0,-168,321,164,15,201,8)
    block('Grate',suit,0,-176,319,155,9,186,5)
    for s in [-1,1]:
        block('Rails',trim,s*82,-176,321,13,13,227,5)
        for v in (223,265,330,414):stud('Rivet',brass,82*s,-186,v,5)
        block('Rib',trim,s*94,-133,321,12,12,207,4)
        for v in (245,293,341,389):stud('Bolt',brass,100*s,-133,v,5)
        for v in [219,425]:
            block('Band',trim,s*49,-126,v,97,103,18,4)
        x=87*s
        cylinder('Pipe foot',brass,x,-128,192,226,21)
        cylinder('Gasket',bronze,x,-128,180,197,17)
        rope('Steam pipe',trim,[(x,-128,192),(x,-128,174),(x,-134,162),(x+2*s,-152,154)],14,n=21)
        pill('Soot',coal,(x+2*s,-152,154),(x+2*s,-154,153),11,18)
    for v in (251,292,333,374):
        block('Louvres',iron,0,-182,v,133,12,12,5)
    pill('Crankshaft',iron,(-82,-190,386),(82,-190,386),23,23)
    for i in range(-2,3):
        pill('Joint',brass,(i*30-5,-190,386),(i*30+5,-190,386),27,20)
    flex('Flywheel','Ribcage',(0,-194,284),[(1,0),(25,(0,165,0)),(49,(0,360,0)),
       (73,(0,720,0)),(89,(0,900,0)),(113,(0,1080,0)),(145,(0,1800,0)),
       (177,(0,1980,0)),(201,(0,2160,0)),(231,(0,2330,0)),(233,0),(265,(0,360,0))])
    ring('Wheel',brass,0,-197,284,61,8.5)
    disk('Hub',trim,0,-197,284,21,31)
    stud('Axis',honey,0,-217,284,11)
    for j in range(6):
        a=j*tau/6
        pill('Spoke',brass,(11*sin(a),-196,284+11*cos(a)),(60*sin(a),-196,284+60*cos(a)),5)
    m.active='Ribcage'
    pill('Arm',brass,(0,-221,284),(-29,-222,386),8)
    pill('Axle',bronze,(-29,-202,386),(-29,-227,386),14)
    stud('Stud',brass,-29,-226,386,8)

def riveted(x,y,a,b,width,depth,mat=brass,count=10,bend=0):
    def wave(q,u,v,t):return (q,u,v-bend*cos(t)**3)
    turn('Rim',mat,[(a,width-4,depth-4),(a+3,width,depth),(b-3,width,depth),
        (b,width-4,depth-4)],x,y,34,wave)
    for v in (a+1,b-2):rim('Edge',bronze,x,y,v,width-2,depth-2,2.2,wave)
    for i in range(count):
        a0=tau*i/count
        q=x+width*sin(a0);u=y+depth*cos(a0)
        stud('Rivet',mat,q,u,(a+b)*.5-bend*cos(a0)**3,4.66)

def shunky():
    skeleton(hips=469,chest=416,neck=218,shoulder=(121,0,292),elbow=(166,0,376),
             wrist=(180,23,486),hip=61,knee=(88,5,615),ankle=(102,0,739),style='beam')
    suit=skin('Army green','514d35',.42,.45,'f7bc69',19,.63)
    trim=skin('Aged brass','9d7145',.58,.45,'fce8a4',27,.43)
    smoke=skin('Smoky blue','9fbad0',.62,.2,'ffffff')
    mahogany=skin('Mahogany','37241b',.04,.65,'db984a',25,.69)
    leather_hat=skin('Cured hide','653b28',.12,.62,'c99f6c',26,.59)
    ruddy=skin('Ruddy','cc8d5d',.02,.59,'ffb680',42,.21)
    m.active='Head'
    start=len(m.parts)
    human(ruddy,mahogany,boots,coffee,eye=11.8,nose=1.14,brow=-1,curl=True,mouth='frown')
    bead('Chin',ruddy,0,48,154,20,15,12)
    rope('Frown',coffee,[(-19,55,146,1),(-13,57,141,2),(0,60,138,2.3),(12,58,141,2),(18,54,145,1)],steps=5)
    for s in (-1,1):
        tuft('Sideburn',mahogany,[(34*s,13,75,13),(46*s,23,98,15),
             (43*s,21,129,11),(47*s,17,148,1)],boots,axis=(s,.17,0))
    bead('Clef',boots,0,62,151,.85,.86,3)
    for s in (-1,1):
        ring('Spectacles',trim,s*19,69,115,11,1.62)
        rope('Ear piece',trim,reflect(s,[(30,69,113),(42,50,112),(49,5,104)]),1.9)
        rope('Nasolabial fold',boots,reflect(s,[(14,59,121),(19,57,129),(23,52,140),(24,48,144)]),.83,6)
        rope('Cheek',ruddy,reflect(s,[(18,57,120),(22,54,127),(25,51,132),(26,46,139)]),2.8)
        for j in range(4):
            tuft('Hair',mahogany,[(s*36,8-15*j,72,11),(s*44,17-15*j,103,14),
                (s*(42-j*3),11-15*j,132,11),(s*50,-15*j,154+j*3,.6)],boots,axis=(s,.23,0))
        for j in range(6):
            x=s*(j+.5)*7;d=-62+j*j*.7
            tuft('Hair',mahogany,[(x,d+3,95,10),(x+s*5,d-1,119,14),
               (x-s*4,d,149,12),(x+s*8,d-5,177+rng.uniform(-8,6),.7)],boots,axis=(0,-1,0))
    rope('Bridge',brass,[(-8,69,113),(0,74,110),(8,69,113)],2.1)
    for obj in m.parts[start:]:
        for v in obj.data.vertices:v.co.z-=43
    start=len(m.parts)
    topper(0,-4,117,47,62,95,leather_hat,coffee)
    for s in [-1,1]:
        a=len(m.parts)
        lens(s*21,51,95,19,smoke)
        rotate(a,(s*22,47,95),'Z',-s*13)
    rotate(start,(0,0,117),'X',6)
    rotate(start,(0,0,117),'Y',-5)
    m.active='Ribcage'
    cylinder('Neck',ruddy,0,-6,167,264,37)
    cylinder('Base',iron,0,-6,217,265,63)
    turn('Chest',suit,[(220,72,64),(233,87,73),(242,115,84),(267,126,95),
        (302,113,108),(331,111,108),(359,110,103),(379,100,92),(409,95,83),
        (426,92,76),(437,81,68)],0,0,40)
    riveted(0,0,217,240,74,74,brass,13,-6)
    loop_belt('Belt',iron,0,0,399,430,100,86,34)
    for v in (399,430):rim('Lip',trim,0,0,v,100,86,3.4)
    block('Catch',brass,0,87,416,63,24,31,4)
    block('Catch inset',trim,0,101,416,44,7,26,3)
    for s in (-1,1):
        stud('Rivet',honey,23*s,100,416,4.3)
        for a,b,v in [(74,72,268),(73,79,386)]:
            stud('Socket',brass,a*s,b,v,11.5)
            stud('Bolt',trim,a*s,b+6,v,9)
        for j in [0,1]:
            length=12*j
            x0=s*(64+length);v0=372-length*1.85
            disk('Connector',trim,x0,94,v0,13,19)
            hose=[(x0,106,v0),(s*(81+length),99,v0+23),
              (s*(102+length),58,v0+28),(s*(102+length),25,v0+18),(s*91,0,v0-9)]
            rope('Hose',iron,[(*p,9.7+sin(j*3.2)) for j,p in enumerate(smooth(hose,9))],n=11,steps=2)
    disk('Mount',iron,0,102,331,67,31)
    disk('Reactor',brass,0,117,331,63,17)
    disk('Chamber',trim,0,128,331,48,9)
    disk('Rubber seal',iron,0,133,331,44,9)
    screws(0,127,331,55,12,5.2,brass)
    ring('Rim',honey,0,137,331,43,2.8)
    for j,mat in enumerate([glass,ice,mint,flare]):
        disk('Fresnel',mat,0,138+j*4,331,38-9*j,6)
        ring('Facet',ice if j%2==0 else mint,0,141+j*4,331,37-9*j,2.22)
    pressure_pack(suit,trim)
    m.active='Pelvis'
    turn('Waist',suit,[(410,78,64),(441,95,80),(456,103,82),(509,95,73),
         (536,51,46),(555,34,35)],0,0)
    loop_belt('Band',iron,0,0,452,478,109,89,34)
    for s in [-1,1]:
        path=[(0,93,524),(s*23,93,523),(s*36,93,473),(s*84,60,455),(s*104,31,455)]
        rope('Pelvic trim',brass,path,10,n=12)
        for p in path[1:]:stud('Bolt',trim,p[0],p[1]+8,p[2],6)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        m.active='Thigh'+tag
        x=64*s
        start=len(m.parts)
        turn('Cuisse',suit,[(456,31,45),(472,49,57),(501,52,65),(528,50,62),
               (554,50,56),(589,46,55)],x,0,32)
        rope('Seam',iron,[(x,65,498),(x,63,527),(x,54,581)],2.14)
        riveted(x,0,572,596,52,60,brass,10,12)
        cylinder('Joint',iron,x,0,593,623,42)
        rotate(start,(x,0,467),'Y',-9*s)
        rescale(start,(x,0,498),(1.065,1.02,1))
        m.active='Shin'+tag
        x=s*88
        cylinder('Knee',iron,x,0,576,664,41)
        for j in range(4):rim('Accordion',shade,x,1,591+j*14,42,45,5.3)
        disk('Knee pad',trim,x,55,616,42,21)
        ring('Trim',bronze,x,65,616,36,4)
        bead('Knee',brass,x,62,616,34,27,34,22)
        screws(x,79,616,29,7,4,trim)
        start=len(m.parts)
        turn('Greave',suit,[(645,48,57),(667,55,68),(694,57,69),(730,51,57),(758,48,54)],x,0,31)
        rope('Seam',iron,[(x,62,652),(x,69,689),(x,55,741)],2)
        riveted(x,0,635,658,54,63,brass,11,-10)
        riveted(x,0,730,762,57,69,brass,10,22)
        rotate(start,(x,0,616),'Y',-7*s)
        rescale(start,(x,0,655),(1.065,1.02,1))
        m.active='Foot'+tag
        x=103*s
        start=len(m.parts)
        cylinder('Ankle',iron,x,0,724,797,44)
        block('Sole',iron,x,26,815,121,201,42,13)
        block('Shoe',suit,x,20,789,109,176,69,26)
        bead('Toe',tin,x,75,800,54,52,53,26)
        block('Bumper',trim,x,118,798,101,16,20,6)
        for q in range(-2,3):stud('Bolt',brass,x+q*21,126,798,5.7)
        block('Heel',iron,x,-48,788,103,54,65,19)
        for part in m.parts[start:]:
            for v in part.data.vertices:v.co.z=max(420-835,v.co.z)
        rotate(start,(x,0,800),'Z',-s*9)
        m.active='Shoulder'+tag
        x=123*s
        start=len(m.parts)
        cylinder('Upper arm',suit,x,0,281,392,39)
        riveted(x,0,345,372,44,46,trim)
        bead('Joint',iron,x,0,389,38,34,37)
        turn('Pauldron',suit,[(227,13,15),(235,35,42),(252,53,60),
            (272,63,68),(291,69,69),(315,67,65)],x,0,34)
        riveted(x,0,305,322,72,72,brass,9,9)
        rope('Border',brass,[(x-20*s,-65,305),(x-16*s,-67,280),(x-15*s,-53,249),
            (x-15*s,0,228),(x-15*s,54,247),(x-20*s,66,281),(x-22*s,61,299)],9)
        stud('Pin',trim,x-22*s,65,299,13)
        rotate(start,(x,0,292),'Y',-22*s)
        rescale(start,(x,0,292),(1.045,1.1,1))
        m.active='Elbow'+tag
        x=166*s
        start=len(m.parts)
        turn('Elbow',suit,[(378,36,39),(389,45,51),(416,54,56),(441,56,59),(480,49,48)],x,0,33)
        for v in (382,462):riveted(x,0,v,v+23,54,58,brass,9)
        pill('Cap',brass,(x+s*30,0,400),(x+s*56,0,400),36,21)
        pill('Disk',trim,(x+s*49,0,400),(x+s*58,0,400),29,22)
        cylinder('Joint',iron,x,0,480,504,38)
        rotate(start,(x,0,376),'Y',s*-7)
        rotate(start,(x,0,376),'X',12)
        m.active='Wrist'+tag
        x=180*s
        start=len(m.parts)
        hand(s,x,23,488,1.27,trim,True,True)
        block('Plated glove',brass,x+s*16,23,510,56,93,44,11)
        for a in (-1,1):stud('Pin',trim,x+s*40,23+a*30,510,5)
        bead('Fist',trim,x-s*6,24,551,37,47,31,18)
        rotate(start,(x,23,482),'X',31)
        rotate(start,(x,23,482),'Z',s*21)
    present('Shunky Rooster')

if name=='shunky':shunky()
