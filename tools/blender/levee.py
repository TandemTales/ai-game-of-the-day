"""Boss models for Swamp, Mirewatch and the docks."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
from bayou_wild import *
from bayou_veil import *

def melt(parts,mat,depth=5,steps=7):
    # Fuse the blocking forms into a continuous clay volume before rigging.
    bpy.ops.object.select_all(action='DESELECT')
    for part in parts:part.select_set(True)
    body=parts[0]
    bpy.context.view_layer.objects.active=body
    bpy.ops.object.join()
    body.data.remesh_voxel_size=depth
    body.data.remesh_voxel_adaptivity=0
    bpy.ops.object.voxel_remesh()
    mesh=bmesh.new()
    mesh.from_mesh(body.data)
    for j in range(steps):
        bmesh.ops.smooth_vert(mesh,verts=list(mesh.verts),factor=.9,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    mesh.to_mesh(body.data)
    mesh.free()
    body.data.update()
    for polygon in body.data.polygons:polygon.use_smooth=True
    body.data.materials.clear()
    body.data.materials.append(mat)
    body.vertex_groups.clear()
    body.vertex_groups.new(name=m.active).add(list(range(len(body.data.vertices))),1,'REPLACE')
    m.parts[-len(parts):]=[body]

def mudface(mud,clay,dark):
    m.active='Head'
    x=-8
    start=len(m.parts)
    bead('Skull',mud,x,66,195,105,112,124,30)
    bead('Cheeks',mud,x,111,201,96,103,105,30)
    bead('Chin',clay,x,133,260,86,92,55,28)
    bead('Forehead',clay,x,130,136,84,85,59,30)
    melt(m.parts[start:],clay,4,7)
    bead('Maw',coffee,x,192,216,79,44,48,34)
    # Upturned upper lip, lower jaw and interleaved tooth rows.
    for s in (-1,1):
        def at(a,b,v):return (x+s*a,b,v)
        tuft('Muzzle',clay,[(*at(0,225,177),20),(*at(30,223,176),19),
             (*at(56,212,170),15),(*at(67,199,160),8),(*at(80,170,157),3)])
        tuft('Jaw',mud,[(*at(0,214,273),22),(*at(35,209,263),22),
              (*at(64,196,234),16),(*at(74,184,188),8),(*at(70,180,163),2)])
        for j in range(4):
            a=10+j*17;b=231-j*j*2.18;v=192-j*j*1.45
            spike('Stone fang',dark,at(a,b-3,v-6),at(a-1,b-3,v+18-rng.random()*4),
                  10-j*.5,(s,3,0))
            a=9+j*16;b=228-j*j*1.64;v=254-j*j*3.4
            spike('Stone fang',dark,at(a,b,v+3),at(a+3,b+1,v-17+rng.random()*5),9,(0,2,1))
        start=len(m.parts)
        bead('Socket',coffee,*at(38,193,145),33,15,13)
        bead('Fire',garnet,*at(36,206,147),15,5,7)
        bead('Pupil',sunlight,*at(36,211,147),8,2,5)
        tuft('Heavy brow',clay,[(*at(3,211,135),9),(*at(18,207,133),14),
             (*at(48,195,128),16),(*at(70,173,140),15),(*at(80,150,159),4)])
        rotate(start,at(35,193,140),'Y',-s*14)
        rotate(start,at(35,193,140),'Z',-s*25)
    bead('Nose',clay,x,213,161,18,19,21)

def bulrush(s,x,y,v,k,stem,cap):
    start=len(m.parts)
    row_ring('Stem',stem,[(x,y,v-42,7,7),(x-2*s,y,v-27,8,7),(x,y,v-13,8,7),
               (x+6*s,y,v,9,9)],13)
    turn('Cap',cap,[(v-55,2,2),(v-53,9,9),(v-49,15,15),
          (v-42,23,22),(v-37,26,25),(v-34,23,24),(v-34,9,9)],x,y,19)
    rim('Gill',stem,x,y,v-34,22,22,1.47)
    for j in (-1,1):stud('Spot',stem,x+11*j,y+11,v-49+j*2,2.36)
    rescale(start,(x,y,v),k)

def silt(mud,clay,base):
    flex('Eddy','Root',(0,0,736),[(1,0),(26,(0,0,12)),(49,0),(61,(0,0,38)),(73,0),
        (79,(0,0,31)),(89,0),(98,(0,0,-23)),(103,(0,0,43)),(113,0),(125,(0,0,-44)),
        (133,(0,0,50)),(145,0),(149,(0,0,-22)),(157,0),(201,0),
        (221,(0,0,29)),(231,(0,0,38)),(233,0),(265,(0,0,22))])
    rows=[(0,0,v,w,d) for v,w,d in [(392,116,121),(461,125,125),(515,126,126),
        (559,121,125),(600,136,132),(647,149,138),(679,156,147),(709,166,152),
        (742,175,162),(764,205,185),(781,230,209),(800,232,212),
        (813,235,214),(824,234,219),(836,208,209)]]
    def ripple(x,y,v,t):
        q=-t+v*.017+sin(v*.035+t*2)*.21
        r=1+(.061*sin(6*q)+.028*cos(11*q)+.021*sin(q*3+1))*min(1,(836-v)/25)
        return x*r,y*r,v
    body=row_ring('Whirlpool',base,[tuple(p) for p in smooth(rows,5)],73,ripple)
    weights(body,'Pelvis',lambda vt:(vt.co.z+238)/196)
    for j in range(6):
        t=tau*j/6
        row=[]
        for i,(x,y,v,w,d) in enumerate(smooth(rows[:12],3)):
            a=t+(v-413)*.011+sin(v*.037)*.24
            row.append(((w-8)*sin(a),(d-8)*cos(a),v,18+8*cos(a*4)))
        strand=rope('River',clay if j%2==0 else mud,row,n=16,steps=2)
        weights(strand,'Pelvis',lambda vt:(vt.co.z+212)/176)
    for k in range(2):
        rim('Pool',mud if k else base,0,0,814-k*23,220,199,15,
              lambda x,y,v,t:(x*(1+.047*sin(t*7)),y*(1+.066*cos(t*6)),v+6*sin(6*t+4*k)))

def mud_monster():
    mud=skin('Wet mud','905a40',.06,.46,'d78251',23,.53)
    clay=skin('Fresh clay','af744d',.035,.48,'ffb876',19,.39)
    deep=skin('Silt','74402e',.07,.43,'ee9141',19,.52)
    rock=skin('Ochre','dca05f',.04,.52,'fff2a5',33,.53)
    moss=skin('Moss','5a5a1d',.04,.61,'d2be51',36,.91)
    peat=skin('Peat','41421a',.04,.59,'ad9c3a',32,.79)
    cap=skin('Chanterelle','ee8333',.08,.38,'ffce75',24,.61)
    shoulder=(144,0,301);elbow=(202,6,421);wrist=(232,137,502)
    skeleton(hips=479,chest=401,neck=236,shoulder=shoulder,elbow=elbow,wrist=wrist,style='claws')
    # Keep the base planted while the torso recoils.
    m.keys['Pelvis']=[(f,(x*.19,y,z),loc) for f,(x,y,z),loc in m.keys['Pelvis']]
    m.active='Pelvis'
    turn('Belly',mud,[(347,110,105),(388,126,131),(443,129,149),
        (475,128,143),(507,117,126),(556,111,111),(626,67,69)],0,0,42)
    bead('Roll',clay,0,94,456,117,55,74,26)
    # The key poses twist slightly, with the lower half skinned into the pool.
    m.keys['Pelvis']=[(f,(x,y*.36,z*.64),loc) for f,(x,y,z),loc in m.keys['Pelvis']]
    m.keys['Ribcage']=[(f,(x*.69,y*.74,z*.84),loc) for f,(x,y,z),loc in m.keys['Ribcage']]
    m.active='Ribcage'
    body=len(m.parts)
    turn('Body',clay,[(146,43,52),(181,88,92),(224,127,126),(265,154,148),
        (308,167,168),(338,157,176),(381,145,154),(426,126,138),(465,103,112)],0,-20,43)
    for s in [-1,1]:
        bead('Chest',clay,59*s,101,342,78,76,61,26)
        bead('Scapula',mud,70*s,-85,291,117,98,111,23)
    melt(m.parts[body:],clay,5.5,14)
    for j,(x,y,v,l,w) in enumerate([(-11,-116,237,227,28),(-74,-132,256,198,26),(-120,-103,257,131,24)]):
        rope('Cypress root',boots,[(x,y,v,w*1.69),(x-13,y-56,v-79,w),
              (x-33,y-93,v-l+33,w*.63),(x-46,y-122,v-l,.69)],n=19)
        for i in range(4):
            a=3*i+1
            spike('Splinter',wood,(x-16+19*sin(a),y-42+17*cos(a),v-64),
                 (x-37+17*sin(a),y-113+17*cos(a),v-l+rng.uniform(-7,24)),14,(-5,-6,-3))
        bead('Moss',peat,x,-135,226,56,46,68)
        for i in range(-4,5):
            tuft('Root',peat,[(x,-175,177+i*4,9),(x+i*11,-192,228,18),
                (x+i*12,-189,257+rng.uniform(-14,21),13),(x+i*14,-182,315+rng.uniform(-8,38),1)],moss,(0,-1,0))
    mudface(mud,clay,rock)
    silt(mud,clay,deep)
    for s,tag in ((1,'.R'),(-1,'.L')):
        bicep(s,tag,mud,shoulder,elbow,1.91)
        m.active='Shoulder'+tag
        bead('Moss',peat,s*150,-9,236,82,95,54,22)
        for i in range(31):
            t=tau*(i/31)
            x=s*145+87*sin(t);y=93*cos(t)
            end=rng.uniform(279,364)
            tuft('Draped moss',moss if i%2 else peat,[(s*119,6,203,17),
                 ((x+s*133)*.5,y*.66,211+rng.uniform(-11,11),18),(x-6*sin(t),y*(.86+.21*rng.random()),230+rng.uniform(-12,19),14),
                 (x+2*sin(t),y*1.11,266,10),(x+10*sin(t),y*1.2,end,.7)],moss,(sin(t),cos(t),0))
        for i,(x,y,v,k) in enumerate([(143,38,196,1.21),(190,56,206,.91),(151,86,213,.7),(166,-39,193,.89)]):
            bulrush(s,s*x,y,v,k,rock,cap)
        forearm(s,tag,mud,elbow,wrist,1.97)
        start=len(m.parts)
        for j in range(3):rim('Eddy',clay,202*s,6,441+j*29,62,64,9.5)
        rotate(start,(202*s,6,421),'X',55)
        rotate(start,(202*s,6,421),'Z',-s*12)
        m.active='Wrist'+tag
        start=len(m.parts)
        x=s*232
        bead('Palm',clay,x,149,515,62,46,78,21)
        for j in range(-1,2):
            a=x+36*j
            path=[(a,148,541,22),(a+j*9,160,582-j*6,21),(a+j*16,177,607-j*7,18),
               (a+j*12,195,621-abs(j)*11,9),(a+j*11,198,625-abs(j)*11,1)]
            rope('Finger',clay,path,n=15)
        rope('Thumb',clay,[(x+28*s,172,499,28),(x+59*s,193,488,23),
             (x+79*s,212,498,18),(x+90*s,219,513,6)],n=15)
        rotate(start,(x,137,502),'X',19)
    present('Mud Monster',feet=('Eddy',),root=None)

if name=='mudMonster':mud_monster()

def warning_band(x,y,v,w,h,tint,signal):
    cylinder('Band',tint,x,y,v,v+h,w)
    for j in range(7):
        rows=[]
        for i in range(5):
            t=tau*j/7+.38*i/4
            rows.append([pos(x+(w+1)*sin(t+u),y+(w+1)*cos(t+u),v+h*i/4)
                       for u in [-.22,0,.22]])
        verts=sum(rows,[])
        m.mesh('Warning stripe',signal,verts,[(k,k+1,k+4,k+3) for k in range(12) if k%3!=2],smooth=True)

def rat_goggles(mat,plating,hot):
    m.active='Head'
    bead('Head',mat,0,98,274,91,92,101,27)
    for s in (-1,1):
        for j in range(10):
            a=(.22+j*.22)
            x=s*63*sin(a);v=267-73*cos(a)
            tuft('Fin',plating if j%2 else mat,[(x*.75,149,v,12),
              (x,118,v-15,17),(x*1.34,77,v-17,13),(x*1.62,51,v-27,1)],tin,axis=(s,.36,0))
        start=len(m.parts)
        x=s*94
        disk('Radar dish',mat,x,89,219,55,39)
        disk('Receiver',bronze,x,106,219,43,9)
        ring('Bezel',plating,x,109,219,49,8.2)
        for j in range(6):
            a=j*tau/6
            pill('Antenna',iron,(x,112,219),(x+53*sin(a),112,219+53*cos(a)),2.35,7)
        screws(x,114,219,39,6,2.9,brass)
        stud('Pivot',brass,x,115,219,15)
        disk('Rear plate',plating,x,69,219,45,9)
        stud('Cap',brass,x,59,219,10)
        rotate(start,(x,89,219),'Z',-s*27)
        rotate(start,(x,89,219),'X',-12)
        start=len(m.parts)
        lens(s*41,172,270,37,hot)
        rotate(start,(s*41,166,270),'Z',-s*18)
        for j in range(3):
            rope('Whisker',brass,reflect(s,[(23,227,313+j*9,3),
               (55,205,304+16*j,2.5),(94,203,303+j*21,1.7),(119-j*8,174,317+j*22,.58)]),
               n=7)
        spike('Incisor',bone,(s*8,232,347),(s*7,237,371),9)
        spike('Fang',bone,(s*21,214,337),(s*22,225,366),7.72)
    for j in range(-3,4):
        tuft('Brow',plating,[(16*j,162,234,15),(18*j,141,213,14),
          (17*j,93,175+9*abs(j),16),(16*j,76,143+16*abs(j),.6)],tin)
    m.oval('Snout',plating,[(0,y,420-v,w,h) for y,v,w,h in [
        (124,305,54,58),(164,302,47,46),(218,316,37,29),(245,331,23,18),(268,333,13,11)]],26)
    bead('Nose',iron,0,262,330,17,17,16)
    bead('Jaw',iron,0,169,342,37,58,27)
    for s in (-1,1):
        rope('Binding',tin,reflect(s,[(10,174,285),(19,202,304),(14,251,325)]),1.9)
        stud('Screw',honey,s*18,238,317,3.14)
    block('Bridge',brass,0,180,267,31,16,12,3)

def rat_engine(mat,hot):
    m.active='Ribcage'
    turn('Boiler',mat,[(181,28,29),(193,71,72),(225,94,91),(337,96,96),
        (384,86,91),(407,73,69)],0,-92,33)
    for v in (212,399):riveted(0,-92,v,v+14,96,96,brass,14)
    for s in (-1,1):
        x=s*56
        start=len(m.parts)
        cylinder('Smoke stack',bronze,x,-116,113,219,23,22)
        for v in [122,184,200]:rim('Rim',brass,x,-116,v,22,22,3.56)
        cylinder('Flue',coffee,x,-116,112,116,19,18)
        for j in range(8):
            t=j*tau/8
            for i in [0,1]:
                stud('Exhaust',coffee,x+22*sin(t+i*.36),-116+22*cos(t+i*.36),141+21*i,6.88)
        rotate(start,(x,-116,193),'Y',11*s)
        rope('Line',bronze,[(x,-137,221),(x,-192,247),(x,-188,317),
                 (x,-185,363),(x,-136,384)],13,n=12)
    cylinder('Haint cell',hot,0,-193,227,311,29)
    for v in (217,299):riveted(0,-193,v,v+14,33,33,brass,5)
    flex('Spine','Ribcage',(0,-163,372),[(1,0),(22,(4,3,12)),(38,(-1,5,-8)),(49,0),
           (55,(7,-12,13)),(67,(-7,13,-17)),(73,0),(79,(-8,21,29)),(89,0),
           (98,(7,-11,21)),(103,(-13,22,31)),(113,0),(125,(-15,27,34)),(145,0),(149,(7,12,31)),
           (157,0),(177,0),(189,(2,23,44)),(201,0),(217,(-62,22,-36)),(231,(-59,24,-58)),
           (233,0),(248,(-7,-32,9)),(265,0)])
    path=smooth([(0,-139,371),(0,-199,350),(0,-246,223),(13,-240,89),
            (48,-160,48),(83,-61,51)],4)
    for j in range(len(path)-1):
        a,b=path[j:j+2];r=24-j*.67
        pill('Tail vertebra',mat,a,b,r)
        bead('Joint',brass,*a,r*1.09,r*1.09,r*1.09,10)
    spike('Harpoon',brass,(83,-75,51),(110,29,64),19,(0,0,-5))
    for s in (-1,1):spike('Barb',brass,(87,-31,55),(84,-66,54+s*25),9,(0,5,s*2))

def pincer(x,y,v,s,mat):
    start=len(m.parts)
    cylinder('Gripper',mat,x,y,v-26,v+30,43,17)
    pump_joint(x,y,v+16,22,iron)
    for a in (-1,1):
        rope('Talon',tin,[(x+a*25,y,v+21,16),(x+a*39,y+5,v+44,16),
          (x+a*40,y+8,v+73,14),(x+a*30,y+15,v+93,12),(x+a*13,y+21,v+106,5)],n=8)
        stud('Pin',brass,x+a*26,y+14,v+25,6)
    rotate(start,(x,y,v),'X',15)
    rotate(start,(x,y,v),'Z',s*-26)

def sweetykins():
    mat=skin('Boiler plate','616977',.52,.43,'ffa95d',26,.54)
    plating=skin('Face plate','8393ac',.65,.36,'f2bc65',23,.35)
    lime=skin('Safety stripe','d9d423',.25,.5,'fffb74',26,.49)
    hot=m.material('Acid','beed09',.25,.21,.7)
    skeleton(hips=497,chest=453,neck=282,shoulder=(121,15,333),elbow=(168,9,448),
       wrist=(204,41,528),hip=65,knee=(86,41,626),ankle=(103,-35,733),style='claws')
    head=len(m.parts)
    rat_goggles(mat,plating,hot)
    rescale(head,(0,37,287),1.095)
    rotate(head,(0,37,287),'X',-6)
    rat_engine(mat,hot)
    m.active='Ribcage'
    turn('Chest',mat,[(209,65,65),(238,102,104),(262,130,123),(356,125,140),
          (405,107,113),(450,78,89),(481,69,64)],0,-1,42)
    for i in range(4):
        w=130-i*17;d=141-i*14
        v=346+i*35
        def scallop(x,y,z,t):return x,y,z+21*max(0,1-abs(sin(t))*1.94)
        turn('Plastron',plating if i else mat,[(v-69,w*.74,d*.71),(v-37,w*.95,d*.95),
             (v+16,w,d),(v+22,w-3,d-3)],0,6,26,scallop)
        rim('Binding',iron,0,6,v+19,w,d,2.84,scallop)
        for a in (.11,.74,-.74):stud('Pin',brass,*scallop(w*sin(a),d*cos(a)+6,v+8,a),4.5)
    m.active='Pelvis'
    turn('Belt',mat,[(427,67,73),(468,74,76),(509,73,72),(544,48,58),(565,17,37)],0,0,25,scallop)
    riveted(0,0,471,492,81,80,iron,11,8)
    medallion(0,79,499,24,brass)
    for s,tag in [(1,'.R'),(-1,'.L')]:
        m.active='Thigh'+tag
        x=69*s
        start=len(m.parts)
        turn('Upper leg',mat,[(481,27,36),(499,42,49),(530,53,62),
            (544,53,62),(578,54,61),(595,52,55),(617,34,32)],x,0,28)
        warning_band(x,0,538,62,32,mat,lime)
        for v in (537,571):rim('Seam',iron,x,0,v,54,63,2.64)
        cylinder('Linkage',iron,x,0,594,635,29)
        rotate(start,(x,0,494),'Y',s*-8)
        rotate(start,(x,0,494),'X',17)
        rescale(start,(x,20,527),(1.088,1.061,1))
        m.active='Shin'+tag
        x=s*86
        pump_joint(x,41,626,39,bronze)
        disk('Pad',mat,x,85,626,36,35)
        stud('Cap',brass,x,104,621,7)
        ring('Bearing',iron,x,98,626,29,3)
        screws(x,104,626,29,7,3.4,bronze)
        start=len(m.parts)
        turn('Shin',mat,[(630,35,36),(647,51,55),(671,44,52),(690,36,49),
           (732,33,34),(754,35,33)],x,39,24)
        for z in (651,673):rim('Band',iron,x,39,z,49-(z-651)*.25,55,3.2)
        rotate(start,(x,39,626),'X',-32)
        rotate(start,(x,39,626),'Y',s*-9)
        rescale(start,(x,14,690),(1.136,1.096,1))
        m.active='Foot'+tag
        x=103*s
        pump_joint(x,-35,733,31,mat)
        start=len(m.parts)
        row_ring('Instep',mat,[(x,-41,711,31,28),(x,-32,738,35,37),
             (x,-18,768,39,43),(x,3,800,54,63),(x,4,833,58,66)],28)
        for j in range(-1,2):
            a=x+j*41;b=74-abs(j)*12
            bead('Toe',iron,a,b,813,24,41,24)
            row_ring('Claw',tin,[(a,b+17,789,5,6),(a,b+21,796,13,14),
               (a+2*j,b+26,815,17,25),(a+4*j,b+36,835,17,32)],16)
        loop_belt('Ankle guard',mat,x,-7,754,784,46,58)
        rim('Guard',iron,x,-7,781,47,59,3)
        rotate(start,(x,0,820),'Z',-s*17)
        rescale(start,(x,0,820),(1.133,1.131,1))
        m.active='Shoulder'+tag
        x=s*120
        start=len(m.parts)
        cylinder('Bicep',mat,x,15,326,450,41)
        for v in (389,428):rim('Band',iron,x,15,v,42,42,4)
        turn('Pauldron',mat,[(264,29,31),(274,50,57),(310,63,69),
             (345,69,72),(376,73,78),(380,69,73)],x,15,33)
        warning_band(x,15,335,76,36,mat,lime)
        rim('Band',iron,x,15,377,73,76,4)
        for j in range(7):
            a=j*tau/7
            spike('Spike',tin,(x+50*sin(a),15+53*cos(a),319),
                (x+92*sin(a),15+89*cos(a),271),14)
        rotate(start,(x,15,333),'Y',s*-23)
        m.active='Elbow'+tag
        x=168*s
        pump_joint(x,9,448,26,iron)
        start=len(m.parts)
        cylinder('Arm',bronze,x,9,433,485,24)
        turn('Gauntlet',mat,[(459,46,45),(469,53,58),(491,56,57),
             (523,50,54),(543,46,48)],x,9,23)
        warning_band(x,9,493,56,22,mat,lime)
        rim('Seam',iron,x,9,539,48,51,2.67)
        rotate(start,(x,9,448),'Y',-s*24)
        rotate(start,(x,9,448),'X',19)
        m.active='Wrist'+tag
        pincer(204*s,41,538,s,mat)
    present('Sweetykins')

if name=='sweetykins':sweetykins()

def skirt_rig(waist=391,tag='Skirt'):
    flex(tag,'Pelvis',(0,0,waist),[(1,0),(14,(-1,-1,2)),(30,(1,2,-2)),(49,0),
       (52,(-2,-3,-2)),(55,(-4,-1,-4)),(61,(-2,3,9)),(67,(-4,1,4)),(70,(-3,-2,1)),
       (73,0),(75,(-1,-2,3)),(79,(1,3,-9)),(84,(2,2,-7)),(89,0),
       (94,(-2,-4,7)),(98,(-2,-5,11)),(103,(2,4,-15)),(107,(1,1,-12)),
       (113,0),(119,(1,-2,7)),(125,(-2,2,6)),(132,(1,-1,-8)),(145,0),
       (149,(-5,5,11)),(153,(-2,-1,3)),(157,0),(162,(3,0,-9)),(173,(3,-2,-7)),
       (177,0),(189,(-12,6,4)),(201,0),(206,(-9,4,-3)),(213,(-11,0,-4)),
       (221,(-21,0,4)),(231,(-20,0,4)),(233,0),(246,(-4,1,13)),(258,(-3,2,8)),(265,0)])

def tier(mat,trim,a,b,w0,w,d,pleats=10,flare=.081,height=9,dy=0):
    def drape(x,y,v,t):
        u=(v-a)/(b-a)
        r=1+u*(flare*cos(pleats*t+.3*sin(t*3))+.033*sin(4*t))
        return x*r,y*r+dy*u,v+height*(.55*sin(pleats*t)+.55*cos(6*t))*u
    turn('Tiers',mat,[(a,w0,w0*.92),(a+(b-a)*.35,w0+.22*(w-w0),w0*.69+d*.24),
       (a+(b-a)*.69,w0+.57*(w-w0),w0*.36+d*.58),(b-18,w-9,d-10),
       (b,w,d),(b+4,w-4,d-5),(b-11,w*.84,d*.86)],0,0,pleats*9,drape)
    rope('Piping',trim,[drape(w*sin(t),d*cos(t),b,t) for t in [k*tau/(pleats*8) for k in range(pleats*8+1)]],3,7,1)
    # Keep overlapping ruffles from displaying a hole at the waist.
    weights(m.parts[-2],'Pelvis',lambda vt:.74*max(0,1-(420-vt.co.z-a)/74))

def opera_mask(mat,hair,highlight,plumage):
    m.active='Head'
    bead('Cheeks',mat,0,3,145,43,56,64,24)
    bead('Hair',hair,0,-18,118,63,59,62,22)
    for s in [-1,1]:
        bead('Ear',mat,s*44,0,152,11,11,18)
        stud('Pearl',cream,s*51,6,165,4.3)
    def curl(x,y,v,w,t=0):
        bead('Chignon',hair,x,y,v,w,w,w,16)
        start=len(m.parts)
        for i in range(4):
            path=[]
            for j in range(16):
                a=j*.44
                r=w*(1.14-j/21)
                path.append((x+r*.87*sin(a),y+(w*.47+j*.9)*(1 if y>0 else -1),
                       v+r*.87*cos(a)+i*3,4.5))
            rope('Ringlet',hair if i%2 else highlight,path,n=7,steps=2)
        rotate(start,(x,y,v),'Z',t)
    curl(0,-81,74,41,0)
    for j in range(9):
        t=tau*j/9
        curl(44*sin(t),-38+60*cos(t),74+20*(1+.5*cos(2*t)),29+rng.uniform(-6,7),-j*25)
    for s in [-1,1]:
        tuft('Curl',hair,reflect(s,[(39,26,73,14),(56,36,99,12),(50,39,139,8),
             (46,42,159,5),(54,47,174,3),(46,50,187,2),(51,48,199,.42)]),highlight)
    pill('Pin',brass,(9,-56,114),(-90,-70,50),4.4)
    stud('Bead',gold,-91,-70,49,5.2)
    tuft('Peacock',plumage,[(-27,-48,79,2),(-39,-50,51,9),
          (-53,-57,34,17),(-61,-59,17,2)],brass)
    bead('Eye',blue,-54,-50,36,7,6,9)
    row_ring('Mask',gold,[(0,45,92,33,21),(0,44,122,46,28),(0,42,147,43,41),
        (0,42,168,36,36),(0,51,189,26,26),(0,54,199,9,13)],30)
    for j in range(-3,4):
        x=j*12;y=78-j*j*1.55;v=83+abs(j)*7
        path=[(x*.71,y,143,4),(x,y,118,8),(x*1.1,y,v+6,9.2),(x*.98,y,v,.6)]
        tuft('Gold fan',gold,path)
        tuft('Flute',ivory,[(a,b+3,z,r*.735) for a,b,z,r in path],canvas)
    row_ring('Grille',coalblack,[(0,70,141,42,17),(0,67,158,36,19),
          (0,63,175,28,21),(0,61,192,19,17),(0,64,201,4,13)],29)
    for j in range(-3,4):
        rope('Bar',brass,[(j*8,87-j*j*.53,157),(j*7,84-j*j*.58,181),
              (j*4,77-j*j*.68,201-abs(j)*2.21)],1.97)
    for s in [-1,1]:
        pts=reflect(s,[(0,87,141),(20,85,133),(42,73,129),
             (38,78,150),(30,81,158),(14,88,158),(0,89,155)])
        shaped_face('Domino',coal,pts,1,18)
        rope('Edge',gold,pts,2.3)
        bead('Glow',sunlight,17*s,90,146,8,4,4.65)
        stud('Spark',pale,16*s,93,145,2.32)
        pill('Guard',brass,(35*s,43,128),(47*s,43,128),13)

def the_slais():
    skin_color=skin('Umber','ad6342',.033,.63,'ffd8a8',18,.19)
    indigo=skin('Indigo','251b55',.045,.54,'855cba',52,.58)
    cobalt=skin('Cobalt','2d3790',.066,.51,'6667ce',31,.44)
    satin=skin('Satin','171331',.07,.47,'483d81')
    hair=skin('Burnt umber','48241a',.04,.54,'bd9a60')
    feather=skin('Peacock','18594d',.04,.55,'859468')
    shoulder=(66,0,265);elbow=(109,0,345);wrist=(160,32,417)
    skeleton(hips=437,chest=347,neck=191,shoulder=shoulder,elbow=elbow,wrist=wrist,
        style='claws')
    opera_mask(skin_color,hair,boots,feather)
    m.active='Ribcage'
    cylinder('Neck',skin_color,0,0,171,252,28)
    for j in range(11):
        t=(j-5)*.238
        stud('Pearl',ivory,36*sin(t),52*cos(t),222+16*cos(t),6.33)
    turn('Suit',indigo,[(223,39,36),(230,56,39),(242,63,47),(266,67,57),
        (299,63,57),(320,55,48),(352,46,42),(370,45,41),(393,58,51),
        (413,69,60)],0,0,34)
    # High standing collar and pearl clasp.
    def lapel(x,y,v,t):return x,y,v+66*max(cos(t),0)**6
    turn('Gorget',satin,[(190,51,42),(194,46,39),(221,35,34),(240,32,32)],0,0,38,lapel)
    rim('Braid',brass,0,0,190,51,42,2,lapel)
    for s in (-1,1):
        bead('Bodice',indigo,s*26,31,289,36,37,36,22)
        rope('Guard',gold,reflect(s,[(50,21,232),(49,40,248),(46,53,279),
            (43,55,301),(32,47,316),(26,37,361),(31,41,381),(0,66,416)]),2)
        seam('Back',brass,reflect(s,[(59,-19,231),(55,-31,282),
             (33,-44,308),(19,-45,323),(22,-43,376),(38,-40,392)]),1.81)
        for j in range(5):
            v=307+j*13;y=-59+2*j
            stud('Eyelet',brass,s*20,y,v,2.8)
            pill('Lacing',brass,(s*20,y,v),(-s*19,y+2,v+13),1.68,6)
    shaped_face('Collarbone',skin_color,[(0,62,309),(39,60,254),(27,35,222),
        (0,28,202),(-27,35,222),(-39,60,254)],2,49)
    gem(0,55,250,9,13,ivory)
    for s,tag in ((1,'.R'),(-1,'.L')):
        bicep(s,tag,skin_color,shoulder,elbow,.721)
        forearm(s,tag,coalblack,elbow,wrist,.834)
        x=s*109
        start=len(m.parts)
        loop_belt('Cuff',dark,x,0,330,360,25,29)
        for v in (333,351,361):rim('Fold',charcoal,x,0,v,25,28,3.61)
        rotate(start,(x,0,345),'Y',-s*25)
        rotate(start,(x,0,345),'X',18)
        m.active='Wrist'+tag
        x=s*160
        start=len(m.parts)
        bead('Palm',coalblack,x,31,442,23,25,38,19)
        for j in range(4):
            a=x+(j-1.5)*12
            rope('Glove',coalblack,[(a,31,450,8),(a+j*s,44,473,7),
               (a+j*s,49,488,6)],n=10)
            rim('Band',bronze,a+j*s,49,482,6,6,1.72)
            if j:
                rope('Blade',brass,[(a+j*s,49,482,6),(a+j*s,59,511,6.6),
                 (a+j*s,63,538,5),(a+j*s,54,563+4*j,2.4),(a+j*s,45,575,.48)],n=10)
        rope('Thumb',coalblack,[(x-12*s,34,439,11),(x-33*s,51,456,8),(x-31*s,55,477,5)],n=10)
        rotate(start,(x,32,417),'Y',-s*17)
    skirt_rig(390)
    tier(satin,satin,699,829,125,178,163,14,.067,6)
    tier(indigo,brass,584,802,108,188,182,12,.067,14)
    tier(cobalt,brass,459,685,77,164,154,10,.073,15)
    tier(indigo,brass,368,554,63,136,125,9,.079,14)
    for s in (-1,1):
        for j in range(3):
            pts=reflect(s,[(55,52,372+j*8,9),(91,22,391+j*22,19),(97,-44,426+j*24,23),
                (73,-97,437+j*29,27),(33,-107,415+j*29,24),(0,-77,392+j*21,14)])
            rope('Bustle',cobalt,pts,n=14,steps=5)
        tuft('Bow',cobalt,[(0,-73,393,17),(s*62,-115,453,57),
            (s*76,-143,470,46),(s*60,-123,401,30),(s*13,-79,388,17)],blue,(0,-1,0))
        tuft('Ribbon',cobalt,[(0,-94,395,13),(s*29,-129,482,42),
             (s*50,-131,561,51),(s*43,-149,648,50)],blue,(0,-1,0),.26)
    bead('Bustle',blue,0,-107,392,24,24,17)
    present('The Slais',feet=('Skirt',))

if name=='theSlais':the_slais()
