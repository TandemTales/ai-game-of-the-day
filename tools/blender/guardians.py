"""Emberfall Gauntlet • the five guardians and two phases of the fairy queen.
Blender 5.1. Usage: -- bog, oak, queen, kraken, maw or sun. See docs/art.
"""
from pathlib import Path
import sys, bmesh
sys.path.insert(0,str(Path(__file__).parent))
from ember import *

bog=name=='bog'
giant=name=='oak'
queen=name=='queen'
octopus=name=='kraken'
hunger=name=='maw'
eclipse=name=='sun'
assert any([bog,giant,queen,octopus,hunger,eclipse])
sides=[(-1,'.L'),(1,'.R')]
air=not (bog or giant)
fire=m.material('Lava','ff5b1e',.03,.18,1.8)
lime=m.material('Witchlight','bde91d',.03,.21,.98)
jade=m.material('Verdigris','13c878',.23,.21,.51)
forest=skin('Emerald','1e7850',.13,.36,'58eb79')
moss=skin('Moss','74a314',.05,.62,'b3e62b',35,.87)
buds=skin('Tips','abc327',.04,.61,'ccdd39',48,.77)
slime=skin('Slime','176563',.17,.29,'3aefc5',18,.49)
slick=skin('Glaze','22a89e',.31,.17,'65ffe8',18,.21)
stone=skin('Stone','66564b',.13,.63,'dfb982',18,.95)
basalt=skin('Basalt','383239',.23,.61,'b45442',41,.72)
orange=skin('Orange','e99723',.08,.43,'ffe7a1',18,.63)
red=skin('Ochre','d2421d',.09,.43,'ff914d',28,.61)
pepper=skin('Pepper','7e2422',.08,.39,'ea6936')
bark=skin('Timber','743421',.09,.62,'e79748',16,.92)
hair=skin('Flame','b7451f',.047,.57,'ff9747',44,.69)
locks=skin('Amber','dd5b18',.09,.58,'ffa846',26,.56)
fur=skin('Fur','e0b78a',.06,.65,'ffd88d',41,.92)
wheat=skin('Fleece','d09b64',.07,.67,'ffe7af',49,.83)
copper=skin('Skin','da7748',.02,.52,'f99b6e',42,.36)
coral=skin('Flushing','d9664b',.04,.53,'ee8d73')
lip=m.material('Lips','581d47',.12,.4)
mouth=m.material('Mouth','2a1023',.02,.69)
opalescent=skin('Pearl','efd5e6',.19,.37,'fff2ef',31,.31)
amethyst=skin('Amethyst','75318f',.15,.38,'d46adf')
berry=skin('Berry','b94e80',.083,.47,'ff8fab',27,.44)
dusk=skin('Twilight','4b235c',.07,.51,'9657a5',37,.29)
iron=skin('Iron','31283b',.38,.42,'eaa86d')
sunset=skin('Ancient bronze','c9701b',.68,.31,'ffb82e',27,.68)
nightglass=skin('Blue steel','14304a',.52,.27,'708699')
aperture=m.material('Aperture','0f1e2b',.43,.12)
def lobe(x,y,v,w,d,h,mat,quads=2,title='Rock',noise=.15):
    bm=bmesh.new()
    bmesh.ops.create_icosphere(bm,subdivisions=quads,radius=1)
    bm.verts.index_update()
    verts=[]
    for pt in bm.verts:
        a,b,c=pt.co
        k=1+rng.uniform(-noise,noise)
        verts.append(pos(x+w*a*k,y+d*b*k,v+h*c*k))
    faces=[tuple(v.index for v in poly.verts) for poly in bm.faces]
    bm.free()
    m.mesh(title,mat,verts,faces,smooth=False)
def clump(x,y,v,w,n=12):
    bead('Moss',moss,x,y,v,w,w*.91,w*.49)
    for j in range(n):
        t=j*2.39996
        a=(j/n)**.42
        k=w*(.29-a*.13)
        dx=w*a*sin(t);dy=w*a*cos(t)
        rope('Moss',buds if j%3==1 else moss,[
         (x+dx*.47,y+dy*.51,v-k,k*.63),(x+dx*.83,y+dy*.83,v-.9*k,k*.94),
         (x+dx*1.23,y+dy*1.23,v+k*.68,k*.75),(x+dx*1.41,y+dy*1.41,v+k*1.76,1.6)],n=8,steps=2)
def lock(path,mat,sign=1,n=2):
    p=reflect(sign,path)
    rope('Lock',mat,p,n=14,depth=.78)
    for j in range(n):
        rope('Strand',mat,[(x+sign*(j-(n-1)*.5)*r*.558,y+r*.61,v+r*.059,r*.32)
                           for x,y,v,r in p],n=9,steps=3)
def band(x,y,v,w,r,mat=gold):
    turn('Band',mat,[(v+h,w+d,w+d) for d,h in [(-5,-r),(0,-r+4),(0,r-4),(-5,r)]],x,y,26)
def pulse(tag,parent,pivot,x,y,z,period=24,phase=0):
    flex(tag,parent,pivot,[(i,(a*x,a*y,a*z)) for i in range(1,170,3)
           for a in [sin((i-1)*tau/period+phase)]])
def feet(s,tag,x,root,knee):
    flex('Leg'+tag,'Heart',(s*x*.78,0,root),[
        (1,0),(49,0),(52,23*s),(55,33*s),(58,24*s),(61,0),(64,-23*s),(67,-33*s),
        (70,-24*s),(73,0),(79,18),(85,18+9*s),(91,27+s*6),(97,0),(105,13),(113,24),
        (121,0),(127,19),(137,0),(148,9),(160,11),(169,0)])
    pill('Thigh',slime if bog else copper,(s*x*.8,0,root),(s*x,0,knee),65 if bog else 76,18)
    bead('Knee',slime if bog else copper,s*x,3,knee,60 if bog else 75,74,57,22)
    flex('Foot'+tag,'Leg'+tag,(s*x,0,knee),[
        (1,0),(49,0),(52,-28 if s>0 else -3),(55,-9),(58,-17 if s>0 else -51),(61,-5 if s>0 else -61),
        (64,-3 if s>0 else -28),(67,-9),(70,-51 if s>0 else -17),(73,0),(79,-37),(85,-34),(91,-45),
        (97,0),(105,-22),(113,-48),(121,0),(127,-36),(137,0),(148,-19),(160,-25),(169,0)])
    x*=s
    j=len(m.parts)
    if bog:
        turn('Sole',slime,[(645,52,62),(681,68,78),(707,77,87),(729,78,101),(739,71,97)],x,14)
        for i in [-1,0,1]:
            lobe(x+i*43,99-abs(i)*11,711,32,36,25,stone,2)
        clump(x,61,673,46,10)
        for i in range(2):lobe(x+s*53,14+25*i,665+i*24,21,19,24,stone)
    else:
        turn('Sole',copper,[(688,49,55),(734,67,79),(768,72,94),(793,79,105),
               (821,78,113),(838,65,103)],x,22)
        for i in range(5):
            dx=(i-2)*30*s
            z=813+i*2
            w=28-i*2.47
            bead('Toe',copper,x+dx,114-i*6,z,w,43,28-1.45*i)
            bead('Nail',skin_tone,x+dx,144-i*7,z-13,w*.71,15,6)
    rotate(j,(x,0,knee),'Z',-s*14)

# The attack and secondary cycles include anticipation and recoil.
flex('Heart','Root',(0,0,465),[
    (1,0),(14,-1,(0,1,24 if air else 2)),(25,1),(36,-1,(0,0,22 if air else 1)),(49,0),
    (55,(-6,3,5),(0,2,19 if air else 1)),(61,-2),(67,(-6,-3,-5),(0,2,19 if air else 1)),(73,0),
    (79,(4,0,-6),(0,-11,28 if air else 0)),(84,(-7,1,7),(0,9,-7 if air else 1)),
    (90,(-11,0,8)),(97,0),(104,(9,0,-7),(0,-17,25 if air else 0)),(112,(-9,0,7)),
    (121,0),(126,(9,-7,-5),(0,-11,9 if air else 0)),(132,(-7,3,2)),(137,0),
    (149,(9,-4,8)),(160,(3,3,-8)),(169,0)])
if bog or giant:
    for s,tag in sides:feet(s,tag,97 if bog else 133,595,655 if bog else 709)
flex('Body','Heart',(0,0,505),[
    (1,0),(16,(1,1,-3),(0,0,6)),(34,(0,-1,4),(0,1,7)),(49,0),
    (55,(-2,0,-14)),(61,0),(67,(-2,0,14)),(73,0),(79,(7,0,-20)),
    (86,(-6,0,14)),(92,(-4,0,11)),(97,0),(103,(2,0,10)),(111,(-6,0,-16)),
    (121,0),(127,(7,5,-11)),(133,(-4,-2,6)),(137,0),(149,(0,3,5)),(160,(4,6,-6)),(169,0)])

def raised_arm(s,tag,a,z):
    flex('Arm'+tag,'Body',(a*s,0,z),[
       (1,0),(25,(2,-4*s,0)),(49,0),(55,(-28*s if bog or s<0 else -8,-s*6,0)),(61,0),
       (67,(26*s if bog or s<0 else 12,-s*11,0)),(73,0),
       (78,(45 if s>0 else -15,-36*s,2*s)),(82,(68 if s>0 else 0,-19*s,13*s)),
       (86,(16,-22*s,15*s)),(92,(-14,-9*s,12*s)),(97,0),(102,(21,-18*s,0)),
       (108,(27,-37*s,8*s)),(113,(-13,-17*s,8*s)),(121,0),(127,(-24,-16*s,0)),(137,0),
       (148,(43,-63*s,0)),(156,(37,-41*s,0)),(169,0)])
def socket(label,mat,rings):
    # Close only the rear of the shell. Capping the front obscures the core.
    n=len(rings[0])
    faces=[]
    for j in range(len(rings)-1):
        for i in range(n):
            a=j*n+i
            b=j*n+(i+1)%n
            faces.append((a,b,b+n,a+n))
    faces.append(tuple(range((len(rings)-1)*n,len(rings)*n)))
    m.mesh(label,mat,[p for ring in rings for p in ring],faces,smooth=True)
if bog:
    # Elliptical contour rings create a deep concave, downturned mouth.
    def lip_ring(a,w,h,d,dist):
        x=w*sin(a)
        z=458-h*cos(a)+d*sin(a)**2+max(0,d)*.56*sin(a)**4
        return (x,dist-35*(x/137)**2,z)
    rings=[]
    for r in [(118,29,36,191),(127,36,36,217),(135,41,36,224),(145,48,36,209),
              (169,92,31,195),(186,142,12,150),(208,179,0,72),(212,198,0,2),
              (202,191,0,-96),(151,143,0,-154),(85,87,0,-180),(11,10,0,-195)]:
        rings.append([pos(*lip_ring(j*tau/72,*r)) for j in range(72)])
    socket('Bog slime',slime,rings)
    # Dark inset with a raised glistening edge.
    m.loft('Gullet',coal,[[pos(*lip_ring(t*tau/72,*r)) for t in range(72)]
           for r in [(129,38,36,211),(116,31,35,215),(66,17,6,209),(9,7,0,206)]],smooth=True)
    rope('Glaze',slick,[lip_ring(t*tau/72,134,41,36,224) for t in range(73)],6.4,8,2)
    for s,tag in sides:
        j=len(m.parts)
        bead('Socket',coal,70*s,172,377,49,28,49,22)
        bead('Orb',lime,70*s,185,377,43,27,36,24)
        bead('Light',pale,69*s,212,384,3.3,1,3.3)
        block('Brow',stone,73*s,194,349,139,59,38,12)
        for i in range(2):
            rope('Crack',basalt,[(s*(72+22*i),223,332,1.4),(s*(75+22*i),223,343,2),
                 (s*(72+22*i),223,351,.31)],n=6,steps=2)
        rotate(j,(s*70,173,376),'Y',-s*26)
        rotate(j,(s*70,173,376),'Z',-19*s)
        lobe(s*154,112,434,26,47,45,stone)
        lobe(s*187,51,394,18,23,39,stone)
        lobe(s*101,-141,417,58,23,49,stone)
        lobe(s*107,-143,464,39,27,27,stone)
        for x,y,v,h,w in [(109,198,519,77,13),(57,214,425,25,11),(174,-92,328,93,11),
                   (145,-143,371,45,8),(107,-146,514,61,9),(27,-187,321,110,9)]:
            rope('Drips',slick,[(x*s,y-9,v-10,w*1.32),((x+6)*s,y+4,v+h*.44,w*.54),
                    ((x+7)*s,y+5,v+h,w),((x+7)*s,y+5,v+h+9,.51)],n=10)
    for i in range(60):
        t=rng.uniform(.56,tau-.56)
        dy=rng.randrange(-143,124)
        w=rng.uniform(4,15)
        k=sqrt(1-dy**2/188**2)
        stud('Bubble',slick,213*k*sin(t),202*k*cos(t),458+dy,w)
    lobe(-5,175,561,52,37,41,stone)
    for i in range(6):stud('Bubble',slick,-80+i*32,153-abs(i-3)*4,581+14*sin(i),5+(i%3)*3)
    lobe(1,-169,524,76,39,62,stone)
    pulse('Canopy','Body',(0,4,274),5,4,0)
    clump(0,0,281,154,81)
    for i in range(12):
        t=tau*i/12
        clump(129*sin(t),122*cos(t),278+sin(t*4)*12,49,19)
    for s in [-1,0,1]:
        x=s*91
        y=10-26*abs(s)
        k=len(m.parts)
        z=168+42*abs(s)
        w=1-abs(s)*.39
        turn('Stalk',fur,[(z,21*w,21*w),(z+19*w,18*w,18*w),(z+70*w,34*w,34*w),
                  (z+107*w,41*w,41*w)],x,y,18)
        turn('Mushroom',orange,[(z+dv*w,r*w,r*w) for dv,r in [
               (-43,5),(-37,22),(-20,51),(-8,62),(3,64),(9,55),(5,23)]],x,y,24)
        for i in range(17):
            a=i*tau/17
            pill('Gill',wheat,(x+18*w*sin(a),y+18*w*cos(a),z+6*w),
                  (x+54*w*sin(a),y+54*w*cos(a),z+11*w),3*w,6)
        rotate(k,(x,y,252),'Y',s*21)
    for s,tag in sides:
        raised_arm(s,tag,189,439)
        pill('Arm',slime,(s*179,0,450),(s*238,14,554),67,17)
        bead('Shoulder',slime,s*200,8,460,72,79,69,18)
        lobe(s*225,54,457,52,45,47,stone)
        flex('Hand'+tag,'Arm'+tag,(225*s,9,539),[
             (1,0),(22,4),(49,0),(55,11),(64,8),(73,0),(78,32),(85,7),(92,26),(97,0),
             (104,32),(112,-13),(121,0),(127,21),(137,0),(151,19),(169,0)])
        bead('Fist',slime,238*s,34,569,79,82,107,19)
        lobe(s*242,13,577,91,99,95,stone,2)
        for j in range(3):lobe(s*(194+j*43),95,581+14*(j%2),36,46,52,stone,2)
        lobe(s*193,130,575,43,34,35,stone)
        lobe(s*223,125,630,43,39,32,stone)
        clump(244*s,83,514,56,17)
    finish(1024,(['Heart','Foot.L','Foot.R'],'Sole',739))

if giant:
    turn('Hide',hide,[(267,108,81),(319,191,116),(411,181,142),(468,187,162),
          (505,190,146),(541,163,131),(608,188,144),(637,195,145)],n=39)
    for j in range(16):
        a=tau*j/16
        k=len(m.parts)
        z=651+17*cos(3*a)+35*abs(cos(a))**4
        loops=[]
        for y,v,w in [(134,546,34),(151,599,42),(161,z-42,43),(167,z-14,19),(171,z,3)]:
            loops.append([pos(x*w,y+dy,v+sin(x*pi)*9) for x,dy in [
               (-1,-24),(-1,-2),(-.82,2),(-.45,3),(0,4),(.63,6),(1,-2),(1,-21)]])
        m.loft('Tatter',hide if j%2 else leather,loops,smooth=True)
        rotate(k,(0,0,536),'Z',j*22.5)
    for i in range(4):
        for s in (-1,1):rope('Lace',leather,[(27*s,153,411+i*22),(-25*s,166,421+i*22)],4.6)
    turn('Belt',hide,[(509,169,146),(514,189,161),(555,181,158),(562,161,152)])
    for z in (514,555):rim('Belt stitch',leather,0,0,z,183,160,3)
    for j in range(15):
        t=j*tau/15
        stud('Stud',bronze,184*sin(t),161*cos(t),535,9)
    for mat,r,y in [(gold,54,176),(bronze,45,188),(hide,41,191)]:
        pill('Buckler',mat,(0,y-28,547),(0,y,547),r,30)
    for s in [-1,1]:
        shaped_face('Peak',gold,reflect(s,[(0,202,513),(33,202,565),(15,202,565),
               (0,202,539),(-4,202,531)]),1,13)
    # Three courses of curled fur, following the outer shoulders.
    for i in range(3):
        n=24-i*4
        for j in range(n):
            a=(j+.37*i)*tau/n
            if cos(a)>.79:continue
            k=len(m.parts)
            r=22-i*28
            x=14*sin(3*a)
            mat=fur if i%2==0 else wheat
            z=355-39*i-18*sin(4*a)+39*max(0,-cos(a))**3
            rope('Fleece',mat,[(0,82,z-87,19),(x,117+r,z-57,43),
                 (8,148+r,z-12,36),(-13,153+r,z+14,24),
                 (-11,161+r,z+41,9),(2,167+r,z+54,1)],n=12)
            rot=Matrix.Rotation(a,3,'Z')
            for ob in m.parts[k:]:
                for pt in ob.data.vertices:
                    pt.co=rot@pt.co
                    pt.co.x*=1.42
    for s,tag in sides:
        for mat,r,y in [(gold,32,172),(bronze,26,179),(gold,21,183)]:
            pill('Brooch',mat,(s*137,y-94,339),(s*137,y,339),r,24)
        star(s*137,184,339,19,.45,hide)
        raised_arm(s,tag,173,349)
        pill('Bicep',copper,(s*167,-12,346),(s*228,6,467),79)
        bead('Muscle',copper,s*211,3,404,83,81,77,21)
        bead('Shoulder',copper,s*188,-17,340,79,81,85,19)
        for i in (0,1):
            rope('Scar',coral,reflect(s,[(221,76,432-i*42,1),(214,86,406-i*24,4),(189,74,373,1)]))
        x=248*s
        v=402 if s>0 else 616
        y=181 if s>0 else 84
        flex('Hand'+tag,'Arm'+tag,(224*s,19,456),[
            (1,0),(25,(2,-3*s,3)),(49,0),(55,4),(67,11),(73,0),
            (79,(-16,-11*s,6)),(83,(-35,1,8*s)),(86,(-91 if s>0 else 24,7,11)),
            (90,(-62 if s>0 else 23,3,-6)),(97,0),(105,21),(111,(-42,0,13)),
            (121,0),(126,-18),(137,0),(151,(-25,32,7)),(169,0)])
        pill('Arm',copper,(s*227,9,454),(x,y,v),69,19)
        bead('Elbow',copper,s*229,10,463,76,76,76)
        start=len(m.parts)
        dz=530
        band(x,40,dz,82,53,bronze)
        for off in (-40,40):rim('Bangle',gold,x,40,dz+off,85,85,8)
        for i in range(8):
            a=i*pi/4
            stud('Rivet',gold,x+83*sin(a),40+83*cos(a),dz,13)
        rotate(start,(s*227,9,454),'X',91 if s>0 else 4)
        rotate(start,(s*227,9,454),'Y',-s*3)
        bead('Fist',copper,x,y,v,64,68,71,24)
        if s>0:
            start=len(m.parts)
            x+=6
            y+=12
            turn('Club',bark,[(55,59,68),(78,64,65),(128,64,64),(217,41,43),(248,35,34),
                 (413,24,26),(531,25,25),(544,17,17)],x,y,17)
            for i in range(9):
                a=tau*i/9
                z=17+rng.randrange(31)
                rope('Grain',leather if i%3 else bark,
                     [(x+(r*.77)*sin(a),y+(r*.77)*cos(a),v,r*.35) for r,v in
                      [(45,z),(62,z+28),(67,88),(63,142),(44,217),(35,282),(24,402)]],n=7,steps=2)
            for z,r in [(131,72),(230,52)]:
                band(x,y,z,r,21,shade)
                for a in [i*pi/4 for i in range(8)]:stud('Stud',steel,x+r*sin(a),y+r*cos(a),z,10)
                for off in (-20,20):rim('Edge',steel,x,y,z+off,r,r,3)
            rotate(start,(x,y,v),'Y',4)
            for i in range(4):
                bead('Finger',copper,x+4,y+25,v-53+i*33,51,32,22,16)
            bead('Thumb',copper,x-47,y+16,v-47,21,29,29)
        else:
            for i in range(4):
                dx=i*31-45
                rope('Finger',copper,[(x+dx,y+36,v-21,18),(x+dx,y+42,v+23,21),
                      (x+dx,y+22,v+56,18),(x+dx,y,v+55,16)],n=11)
            rope('Thumb',copper,[(x+40,y,v-19,31),(x+63,y+23,v,26),(x+63,y+32,v+36,19)],n=11)
    flex('Head','Body',(0,0,307),[
        (1,0),(27,(0,-4,-8)),(49,0),(55,(8,0,12)),(61,0),(67,(8,0,-12)),(73,0),
        (79,(-9,-2,14)),(86,(-4,0,-16)),(91,4),(97,0),(107,(8,3,16)),(116,-6),
        (121,0),(127,12),(132,-11),(137,0),(151,(8,-3,12)),(169,0)])
    bead('Mane',hair,0,-16,188,151,143,116,31)
    bead('Head',copper,0,53,215,111,111,114,33)
    bead('Jaw',copper,0,115,261,77,67,42,24)
    for s in [-1,1]:
        bead('Ear',copper,106*s,35,206,22,28,39)
        bead('Ear',coral,s*111,56,204,16,13,24)
        bead('Cheek',copper,s*64,109,208,36,28,28)
        bead('Socket',hide,s*43,149,181,25,19,21)
        bead('Eye',ivory,s*43,154,181,19,17,15)
        bead('Iris',dark,s*39,167,182,9,6,10)
        stud('Glint',pale,s*39+3,173,180,2)
        lock([(9,179,176,7),(25,182,169,16),(51,166,153,17),(72,131,144,9),(86,92,137,.4)],locks,s)
        lock([(3,163,138,9),(34,126,103,27),(71,84,106,28),(115,44,125,16),(134,23,108,.4)],hair,s)
        lock([(83,79,155,17),(115,35,151,23),(153,3,185,13),(172,-24,170,.5)],locks,s)
        lock([(104,24,186,15),(106,-19,216,34),(154,-61,222,27),(183,-89,207,.5)],hair,s)
        for i in range(4):
            start=len(m.parts)
            lock([(0,37,92,23),(7,78,131,43),(41,128,163,37),
                  (39,136,205,29),(15,157,235,.6)],locks if i%2 else hair,s)
            rotate(start,(0,-4,180),'Z',s*(109+i*24))
        for i in range(3):
            z=i*29
            lock([(42,63,105+z,12),(87,57,118+z,26),(125,42,134+z,19),
               (141,17,132+z,11),(155,2,118+z,1)],locks if i%2 else hair,s)
        lock([(12,168,216,9),(45,163,226,19),(92,152,261,26),
                (114,104,304,14),(126,91,339,1)],locks,s)
    lock([(0,126,130,8),(0,97,92,32),(0,51,74,33),(-26,15,55,21),(-48,8,59,1)],locks)
    bead('Bridge',copper,0,151,187,23,28,36)
    bead('Nose',coral,0,180,210,39,39,27,24)
    for s in [-1,1]:bead('Nostril',pepper,24*s,205,218,7,3,5)
    bead('Mouth',mouth,0,182,265,62,11,16)
    for j in range(7):block('Tooth',ivory,(j-3)*12,193,255+abs(j-3),11,6,11,3)
    block('Tooth',ivory,-26,195,249,15,15,25,6)
    bead('Lip',coral,0,193,274,56,14,12,21)
    pulse('Beard','Head',(0,117,270),4.1,3.5,2.2)
    bead('Beard',hair,0,133,313,107,51,55,25)
    for i in range(5):
        x=(i-2)*37
        k=abs(i-2)
        lock([(x*.6,155,274,11),(x,176,313,41-k*6),(x,168,358-k*14,32-k*4),
              (x+11,168,397-k*20,15),(x-1,185,416-k*26,1)],locks if i%2 else hair)
    for s in [-1,1]:
        x=s*79
        for i in range(6):
            a=1 if i%2 else -1
            z=337+i*17
            lock([(x+a*12,146,z,15),(x+a*14,159,z+14,17),(x-a*14,155,z+31,9)],
                 locks if i%2 else hair,1,1)
        band(x,153,447,28,23,bronze)
        for z in [430,462]:rim('Gold',gold,x,153,z,28,29,5)
        stud('Pin',gold,x,185,446,8)
        lock([(x,152,449,11),(x,160,488,31),(x+8*s,164,521,14),(x,169,539,1)],locks)
    finish(1056,(['Heart','Foot.L','Foot.R'],'Sole',838))

def tiara(big):
    # Each thorn has a spun core and a raised gilded edge.
    x0,y0,z0=(0,0,312) if big else (0,0,156)
    w,d=(169,155) if big else (117,125)
    def contour(t,up=0,side=0):
        h=z0+up+43*abs(cos(t))**27-24*sin(t*3)**2
        return ((w+side)*sin(t),(d+side)*cos(t),h)
    rings=[]
    for e in [(-24,2),(-18,12),(0,16),(9,9),(11,-14),(-29,-8)]:
        rings.append([pos(*contour(i*tau/96,*e)) for i in range(96)])
    m.loft('Crown',iron,rings,smooth=True)
    for h,k in [(-21,10),(5,14)]:
        rope('Filigree',gold,[contour(i*tau/90,h,k) for i in range(91)],4 if big else 2,8,2)
    for s in [-1,1]:
        path=[(0,d+13,z0+28,17),(27,d+11,z0-39,32),(5,d,z0-93,18),
             (0,d-11,z0-121,13),(0,d-25,z0-(271 if big else 141),.6)] if big else [
             (0,d+11,171,3),(14,d+9,119,8),(9,d+6,67,10),(0,d-6,43,5),(0,d-18,16,.51)]
        rope('Royal thorn',iron,reflect(s,path),n=9)
        rope('Golden seam',gold,reflect(s,[(a,y+r*.9,v,r*.16) for a,y,v,r in path]),n=7)
        for j in range(3):
            start=len(m.parts)
            crown=172 if big and j==0 else (129 if big else 104 if j==0 else 83)
            r=28 if big else 11
            q=contour(0)
            path=[(a*s,d+dv,z0-z*crown,r*k) for a,dv,z,k in [
              (17,4,-.11,.74),(49,3,.24,1),(94,-7,.25,.68),(113,-14,.37,1),
              (132,-23,.62,.74),(122,-26,.86,.42),(99,-20,1,.04)]]
            if big:path=[(a*1.37,y,v,r) for a,y,v,r in path]
            rope('Thorn',iron,path,n=10)
            rope('Gold line',bronze,[(x,y+r*.86,z,r*.14) for x,y,z,r in path],n=6)
            rope('Spur',iron,[path[1],(s*70,d+9,z0-.39*crown,r*.49),
                     (s*60,d+11,z0-.62*crown,.5)],n=9)
            rotate(start,(0,0,z0),'Z',-s*(j*53+8))
    v=264 if big else 117
    w,h=(54,83) if big else (33,47)
    shaped_face('Setting',iron,[(0,d+32,v-h*1.11),(w,d+40,v),(0,d+40,v+1.11*h),(-w,d+40,v)],2,57)
    gem(0,d+42,v,w,h,jade)
    if big:
        shaped_face('Setting',iron,[(0,d+30,48),(43,d+30,145),(0,d+30,187),(-43,d+30,145)],1.5,34)
        rope('Spire',gold,[(0,d+31,51,2),(0,d+32,141,9),(0,d+32,185,1)],n=6)
    if big:star(0,d+36,143,41,.26,gold)
if queen:
    lavender=m.material('Pallor','e6bed7',.028,.49)
    snow=skin('Moon silver','f3e2d9',.051,.41,'fff8e6',33,.26)
    hem=skin('Edge','b371a6',.13,.47,'efa68e')
    flex('Gown','Body',(0,0,459),[
         (1,0),(21,(3,4,3)),(37,(-3,0,-4)),(49,0),(55,-11),(61,-2),(67,-9),(73,0),
         (79,(-3,0,13)),(88,(-9,0,-23)),(97,0),(106,(9,3,-23)),(114,(-8,3,21)),
         (121,0),(126,14),(131,-11),(137,0),(151,(2,-6,14)),(169,0)])
    # Three layers of scalloped silk, each with its own pleat cadence.
    def dress(t,k,e,l):
        a=sin(14*t+k*.8)
        depth=[1, .68, .37][l]
        u=k*depth
        r=53+193*(u**.94)-41*u*u+12*a*u+17*l*k+e
        z=459+319*u+23*abs(cos(t*5.5))**4*k+8*a*u+10*sin(5*t+k*2)*u
        if l>0:z-=29*k*max(0,cos(t))**6
        return (r*sin(t),.87*r*cos(t),z)
    turn('Petticoat',dusk,[(460,54,58),(592,112,101),(742,187,164),
        (801,194,168),(823,162,159),(839,74,81),(842,14,18)],n=73,
        warp=lambda x,y,v,t:(x+8*sin(t*11),y+8*cos(t*11),v+11*cos(t*10)))
    for l in range(3):
        rows=[]
        for j in range(15):
            k=j/14
            gap=([0,.42,.25][l])*k
            ts=[gap+(tau-2*gap)*i/121 for i in range(122)]
            rows.append([pos(*dress(t,k,0,l)) for t in ts]+[pos(*dress(t,k,-6,l)) for t in reversed(ts)])
        m.loft('Peplum',dusk if l%2==0 else velvet,rows,smooth=True)
        rope('Orphrey',gold,[dress(t,1,2,l) for t in ts],5.5,8,2)
        if l:
            for s in [-1,1]:
                rope('Orphrey',gold,[dress(s*gap*k/25,k/25,2,l) for k in range(26)],4.5,8,2)
        for i in range(22):
            t=(i+.54)*tau/22
            if gap<t<tau-gap:
                j=len(m.parts)
                x,y,v=dress(t,.96,3,l)
                star(x,y,v,15,.23,honey)
                rotate(j,(x,y,v),'Z',-t*180/pi)
    for s in [-1,1]:
        for i in range(3):
            v=597+i*72
            y=113+i*25
            rope('Stem',gold,reflect(s,[(0,y,v+39),(9,y,v+9),(28,y-9,v+1),(29,y-12,v+11)]),3)
            star(0,y,v-11,22,.21,honey)
    m.active='Body'
    for z,e in [(610,.01),(691,.02),(777,.03)]:
        for s in (-1,1):
            x=12+(z-600)*.28
            d=136+(z-610)*.27
            rope('Ornament',gold,reflect(s,[(1,d,z+21,3),(5,d+2,z+3,3),(17,d,z-7,3),
                  (23,d-1,z-4,2),(24,d-1,z+1,.5)]),n=7)
    for s in (-1,1):
        rope('Fold',gold,reflect(s,[(0,57,474),(26,87,534),(46,124,608),
              (57,144,690),(69,159,778)]),4.3)
    turn('Bodice',dusk,[(321,54,36),(348,78,45),(386,65,57),(405,54,49),
              (439,42,43),(461,54,49),(480,68,60)],n=28)
    for v,r in [(457,52),(465,58)]:
        rim('Waist',gold,0,0,v,r,r,4,lambda x,y,v,t:(x,y,v+28*max(0,cos(t))**9))
    turn('Standing collar',velvet,[(316,95,63),(324,79,61),(346,67,52),(387,59,51)],n=36,
         warp=lambda x,y,v,t:(x,y,v+44*max(0,cos(t))**8))
    rim('Braid',gold,0,0,318,91,66,3,lambda x,y,v,t:(x,y,v+44*max(0,cos(t))**8))
    for s in [-1,1]:
        for i in range(2):
            rope('Braid',gold,reflect(s,[(0,65,416+i*79),(19,61,389+i*72),
                     (40,58,386+i*58),(73 if not i else 44,33,375+i*40)]),3)
    gem(0,67,399,19,26,jade)
    turn('Neck',lavender,[(276,38,39),(312,24,24),(343,23,20),(362,31,31)])
    for s,tag in sides:
        for layer in [0,1]:
            flex('Wing'+str(layer)+tag,'Body',(s*64,-15,381),[(i,(0,0,s*(27 if layer else 32)*sin((i-1)*pi/12)))
                          for i in range(1,170,3)])
            outline=([(55,393),(101,297),(157,219),(213,178),(245,165),(293,174),
                 (264,188),(249,222),(260,234),(245,243),(231,272),(235,303),
                 (223,300),(205,337),(182,357),(130,369)] if layer==0 else [
                 (51,395),(136,398),(186,417),(226,440),(260,455),(275,489),
                 (249,465),(229,477),(226,495),(213,502),(201,518),(225,578),
                 (181,525),(132,493),(67,417)])
            def butterfly(a,z):return (a*s,-39-a*.42-14*layer,z)
            edge=[butterfly(a,z) for a,z in outline]
            shaped_face('Fairy wing',dusk,edge,2.4,13)
            rope('Border',iron,edge+[edge[0]],6,9,2)
            rope('Sparkle',gold,[(x,y+4,v) for x,y,v in edge+[edge[0]]],2.1,6,2)
            for i in [0,1]:
                x0,z0=71+14*i,381+26*layer
                x1,z1=(219-i*39,221+i*69) if not layer else (199-i*38,462+i*6)
                a,b,c=butterfly(x0,z0)
                x,y,z=butterfly(x1,z1)
                for side in (-1,1):
                    for k,mat in [(1,forest),(.76,jade)]:
                        rope('Scale',mat,[(a,b+side*16,c,2),
                             (.53*a+.47*x,.53*b+.47*y+side*16,.53*c+.47*z,14*k),
                             (.86*x+.14*a,.86*y+.14*b+side*16,.86*z+.14*c,(22 if not layer else 13)*k),
                             (x,y+side*16,z,1)],n=10,depth=.38)
            for i in range(1,len(edge)-1,2):
                a,b,c=edge[i]
                rope('Spike',gold,[(a,b,c,4),(a+5*s,b-4,c+(-11 if not layer else 11),.51)],n=6,steps=1)
        flex('Arm'+tag,'Body',(76*s,0,375),[
            (1,0),(25,(8,-8*s,0)),(49,0),(55,(-5,-7*s,-4*s)),(67,(9,-9*s,4*s)),(73,0),
            (78,(17,-33*s,-11*s)),(86,(3,-6*s,22*s)),(91,(9,-6*s,7*s)),(97,0),
            (103,(8,-31*s,-9*s)),(111,(24,-16*s,22*s)),(121,0),(126,(-12,-26*s,0)),
            (137,0),(146,(21,-35*s,2*s)),(157,(7,-23*s,0)),(169,0)])
        x=139*s;v=444 if s>0 else 519;d=148 if s>0 else 68
        bead('Sleeve',velvet,s*67,8,386,33,44,41)
        pill('Sleeve',purple,(77*s,3,395),(96*s,17,445),17)
        bead('Silk',velvet,s*104,38,470,38,51,44)
        rim('Frill',gold,s*100,33,492,32,45,3)
        pill('Wrist',lavender,(106*s,49,471),(x,d,v),15)
        bead('Palm',lavender,x,d,v,17,16,22)
        if s>0:
            for i in range(4):bead('Finger',lavender,x+6,d+13,v-12+i*9,15,9,6)
            i=len(m.parts)
            pill('Staff',iron,(x,d+4,334),(x,d+4,742),8.5)
            for phase in (0,pi):
                rope('Ivy',gold,[(x+11*sin(t+phase),d+4+11*cos(t+phase),345+t*13)
                     for t in (i*tau/14 for i in range(68))],3.1,7,1)
            for z in (343,359,665,730):band(x,d+4,z,14,6)
            turn('Beacon',jade,[(249,1,1),(298,32,29),(352,8,8)],x,d+4,7)
            for k in range(4):
                t=k*pi/2
                rope('Claw',gold,[(x+r*sin(t),d+4+r*cos(t),v,w) for r,v,w in
                    [(5,360,5),(26,346,6),(36,320,4),(32,309,.5)]],n=7)
            rotate(i,(x,d,v),'Y',3)
        else:
            for i in range(5):
                rope('Finger',lavender,[(x-6,d+8*i-14,v,6),(x-17-i*2,d+10*i-19,v+19,5),
                      (x-33-i*4,d+10*i-22,v+24-i*5,2)],n=9)

    flex('Head','Body',(0,0,326),[
        (1,0),(14,(2,2,4)),(39,(3,-1,-6)),(49,0),(55,(6,2,5)),(67,(6,-2,-6)),(73,0),
        (79,(5,0,22)),(88,(-6,0,-25)),(97,0),(107,(9,-3,17)),(114,-6),
        (121,0),(127,17),(133,-9),(137,0),(150,(10,1,-9)),(169,0)])
    row_ring('Face',lavender,[(0,0,119,46,41),(0,0,136,88,85),(0,0,189,107,104),
           (0,2,231,101,107),(0,11,257,92,99),(0,28,281,71,79),
           (0,44,303,39,63),(0,60,319,13,34)],n=50)
    bead('Chignon',snow,0,-64,182,121,81,93,30)
    for s,tag in sides:
        j=len(m.parts)
        shaped_face('Ear',lavender,reflect(s,[(78,6,227),(151,-29,212),
              (118,23,260),(84,36,272)]),5,31)
        shaped_face('Ear',berry,reflect(s,[(92,24,231),(138,-7,220),(101,37,253)]),2,12)
        gem(101*s,34,304,11,19,jade)
        pill('Loop',gold,(101*s,34,293),(102*s,34,264),3)
        rotate(j,(85*s,0,241),'Z',-12*s)
        j=len(m.parts)
        bead('Eye',ivory,45*s,109,245,28,13,14,26)
        bead('Iris',forest,42*s,121,245,14,4.7,14,19)
        bead('Iris',jade,42*s,124,246,11,4,11,19)
        bead('Pupil',coal,41*s,128,245,5.5,2,8.1)
        stud('Light',pale,42*s-3,130,243,2.6)
        rope('Eye line',coal,reflect(s,[(17,118,246,1),(35,125,236,4.2),
              (56,122,232,5),(76,113,234,4.5),(88,97,227,.2)]),n=10)
        rope('Brow',iron,reflect(s,[(12,110,232,1),(31,115,226,3.6),(60,110,210,3),(73,97,213,.2)]),n=10)
        for i in range(3):
            rope('Eyelash',coal,reflect(s,[(58+8*i,114-i*5,233,3),(68+8*i,112-i*5,225,1.2),
                (70+8*i,109-i*5,218,.1)]),n=7)
        rotate(j,(s*45,105,241),'Z',-29*s)
        rotate(j,(s*45,105,241),'Y',-14*s)
        lock([(0,98,186,4),(29,91,151,24),(66,78,164,26),
            (93,59,209,27),(119,34,215,22),(128,11,198,.6)],snow,s,3)
        lock([(55,53,161,12),(81,56,212,21),(102,37,245,16),(127,23,242,1)],opalescent,s)
        lock([(91,27,219,8),(87,20,266,17),(75,31,299,16),(104,51,321,12),
              (109,44,342,7),(99,27,353,.6)],snow,s)
    bead('Nose',lavender,0,107,271,9,9,6)
    for s in [-1,1]:
        stud('Nostril',lip,6*s,114,273,1.5)
        rope('Lip',lip,reflect(s,[(0,111,287,3),(6,112,285,4),(14,110,290,3),
                  (19,108,296,.41)]),n=9)
    bead('Lip',berry,0,111,294,11,3,3)
    tiara(False)
    pulse('Ringlets','Head',(0,-76,201),-5,6,1,36)
    for s in [-1,1]:
        j=len(m.parts)
        lock([(s*19,81,125,26),(s*59,116,187,52),(s*47,121,243,47),
           (s*78,133,287,39),(s*33,161,348,25),(s*60,194,390,14),(s*78,203,375,1)],snow,1,4)
        rotate(j,(0,0,152),'Z',180)
    j=len(m.parts)
    lock([(0,92,123,34),(6,117,185,52),(-6,146,246,55),(38,161,318,42),
          (-24,177,393,38),(14,203,444,30),(-8,209,498,17),(0,220,533,.5)],snow,1,4)
    rotate(j,(0,0,148),'Z',180)
    finish(1072)

if octopus:
    turn('Mantle',amethyst,[(241,81,85),(271,132,134),(319,157,164),(376,169,178),
        (437,174,177),(482,148,149),(529,116,114),(581,128,123),(609,116,121),
        (641,95,95),(702,74,70),(737,62,70),(749,31,30)],n=47)
    tiara(True)
    for s,tag in sides:
        for j in range(9):
            t=(j%3)*.48+.94
            z=(j//3-1)*39
            size=9+rng.randrange(13)
            bead('Spot',dusk,s*(162-abs(z)*.16)*sin(t),169*cos(t),404+z,size*1.1,size,size*.96,12)
        j=len(m.parts)
        bead('Socket',purple,s*69,150,442,57,31,52,22)
        bead('Eye',coal,s*69,162,445,47,30,41,21)
        bead('Eye',lime,s*69,174,446,38,29,34,24)
        stud('Glint',pale,s*56,202,453,4)
        rope('Brow',dusk,reflect(s,[(11,181,449,12),(35,183,444,28),
             (109,163,387,34),(139,136,379,13)]),n=13)
        rope('Brow',amethyst,reflect(s,[(11,189,441,10),(38,194,433,25),
             (108,183,384,34),(134,167,375,17)]),n=14)
        rotate(j,(s*67,152,443),'Z',-s*24)
        rope('Tusk',ivory,reflect(s,[(57,133,552,16),(79,152,549,24),(84,177,524,17),
             (76,191,499,8),(68,191,492,.6)]),n=18)
    row_ring('Bill',fur,[(0,156,469,4,4),(0,172,481,26,26),(0,180,503,31,36),
        (0,202,522,21,29),(0,223,557,1,3)],n=13)
    for s,tag in sides:
        rope('Beak',fur,reflect(s,[(5,188,492,14),(24,189,501,15),(37,181,524,8),
             (36,176,539,1)]),n=13)
    def oct_arm(key,path,angle,xs,phase):
        flex(key,'Body',path[0][:3],[(i,(sin(a)*6.2,cos(a)*3.2,sin(a)*4))
             for i in range(1,170,3) for a in [(i-1)*tau/24+phase]])
        k=len(m.parts)
        rope('Arm',amethyst,path,n=21,steps=6)
        strand=smooth(path,7)
        for j in range(1,9):
            f=round((j+.44)*(len(strand)-2)/10)
            x,y,v,r=strand[f]
            scale=r*.42
            a=xs*(.76-.29*j/9)
            center=(x+r*sin(a),y+r*cos(a),v+scale*.41)
            cx,cy,cz=center
            start=len(m.parts)
            bead('Disk',berry,cx,cy-3,cz,scale,scale*.46,scale,12)
            bead('Cup',lip,cx,cy+3,cz,scale*.68,scale*.33,scale*.68,11)
            rope('Lip',berry,[(cx+scale*.74*cos(t),cy+6,cz+scale*.74*sin(t))
               for t in (i*tau/13 for i in range(14))],scale*.31,6,1)
            rotate(start,center,'Z',-a*180/pi)
        rotate(k,(0,0,540),'Z',angle)
    for s,tag in sides:
        for j in range(4):
            if j==0:
                path=[(89,2,557,46),(136,14,570,48),(197,35,595,39),(253,26,573,34),
                      (268,12,520,32),(239,28,480,22),(205,39,483,16),(201,44,508,6)]
            elif j==1:
                path=[(87,61,547,48),(116,125,612,54),(129,174,688,53),(156,191,734,42),
                      (193,179,754,31),(218,177,766,14)]
            elif j==2:
                path=[(42,7,570,55),(126,56,618,58),(156,91,708,54),(209,77,743,43),
                     (272,85,719,37),(274,82,668,29),(243,87,647,19),(224,95,673,7)]
            else:
                path=[(0,74,561,61),(29,120,611,56),(17,166,680,57),(-11,194,731,46),
                       (-53,225,761,33),(-83,200,766,12)]
            angle=([0,0,-22,0] if s>0 else [0,0,22,180])[j]
            if j==3:path=reflect(1,path)
            else:path=reflect(s,path)
            oct_arm('Tentacle'+str(j)+tag,path,angle,1 if j==3 else s,j*.628+s)
    finish()

if hunger:
    # Two rows of teeth surround a hollow radial throat.
    def opening(a,y,r,h=None):
        return (r*sin(a),y-11*cos(a),451-(h or r)*cos(a))
    sections=[(111,7),(117,56),(124,75),(132,90),(150,115),(187,126),(189,136),
         (158,155),(126,173),(62,183),(0,193),(-88,175),(-133,149),(-177,98),(-199,46),(-201,6)]
    def flesh(label,material,parts):
        rings=[]
        for y,r in parts:
            rings.append([pos(*opening(j*tau/65,y,r)) for j in range(65)])
        socket(label,material,rings)
    flesh('Throat',pepper,list(reversed(sections[:7])))
    flesh('Hide',red,sections[6:])
    for y,r,mass,mat in [(116,62,8,pepper),(124,76,9,pepper),(138,93,11,pepper),(185,133,9,red)]:
        rope('Gullet',mat,[opening(j*tau/51,y,r) for j in range(52)],mass,9,2)
    for i in range(14):
        a=i*tau/14
        x,y,v=opening(a,134,135)
        rope('Throat',pepper,[opening(a,111,41),opening(a+.3,114,71),opening(a+.34,154,115)],
                     8,8,4)
    flex('Core','Body',(0,105,443),[(1,0),(23,0,(0,15,0)),(49,0),(55,0,(0,12,0)),
         (67,0,(0,8,0)),(73,0),(79,0,(0,43,0)),(86,0,(0,91,0)),(93,0,(0,16,0)),(97,0),
         (108,0,(0,47,0)),(121,0),(131,0,(0,-9,0)),(137,0),(156,0,(0,22,0)),(169,0)])
    bead('Fire',fire,0,142,451,43,43,43,24)
    for j in range(4):
        k=len(m.parts)
        for s in [-1,1]:
            rope('Flame',spark if s>0 else fire,reflect(s,[(0,164,442,11),(23,163,428,9),
                   (40,135,417,6),(38,126,387,1)]),n=10)
        rotate(k,(0,145,451),'Y',j*45)
    stud('Heart',spark,0,167,451,24)
    stud('Heart',pale,0,189,451,8)
    for s,tag in sides:
        flex('Jaw'+tag,'Body',(0,-2,451),
            [(i,s*a) for i,a in [(1,0),(23,3),(40,1),(49,0),(54,-5),(61,1),(66,-5),(73,0),
                  (79,8),(84,11),(87,-19),(92,-7),(97,0),(104,8),(113,-9),(121,0),(129,-7),
                  (137,0),(149,8),(160,-6),(169,0)]])
        for i in range(9):
            a=(i-4)*.321
            length=49 if i%2==0 else 38
            z=451-s*128*cos(a)
            x=131*sin(a)
            rope('Fang',ivory,[(x,178,z,16),(x*.98,196,z+4*s,19),(x*.91,217,z+s*23,13),
                  (x*.77,229,z+s*length,.6)],n=16)
        m.active='Body'
        k=len(m.parts)
        bead('Eye',pepper,s*67,103,309,44,44,39,23)
        bead('Eye',spark,s*67,133,302,29,25,19,20)
        bead('Slit',coal,s*62,157,302,4,6,16)
        stud('Light',pale,s*56,160,297,3)
        rope('Brow',red,reflect(s,[(27,165,308,7),(49,154,297,14),(78,139,280,14),
                  (97,124,278,9),(109,107,287,1)]),n=13)
        rotate(k,(s*65,129,305),'Z',-21*s)
        rotate(k,(s*65,129,305),'Y',-13*s)
        path=reflect(s,[(109,64,292,37),(139,73,269,36),(138,59,244,29),
              (111,24,208,21),(101,-11,191,14),(114,-29,185,8),(133,-44,192,1)])
        rope('Horn',iron,path,n=19)
        pts=smooth(path,6)
        for j in range(9):
            a,b=pts[1+j*4:3+j*4]
            pill('Growth ring',basalt,a[:3],b[:3],a.w*1.07,14)
        for j in range(4):
            z=422+j*47
            x=175-abs(j-1.5)*11
            rope('Spine',iron,reflect(s,[(x,39,z,20),(x+34,52,z+11,1)]),n=10,steps=2)
        for j in range(2):
            x=42+61*j
            z=606-j*16
            rope('Spine',iron,reflect(s,[(x,2,z,26),(x+11,21,z+80-j*4,.6)]),n=14,steps=3)
        for j in range(6):
            a=j*.35
            path=[(sin(a+1.09+b)*(173-z*.49)*s,cos(a+1.09+b)*(173-z*.49),531+z,r)
               for z,r,b in [(-53,1,0),(-26,8,-.055),(-3,19,.05),(13,26,0),(30,34,0)]]
            rope('Flame',orange,path,n=11,depth=.74)
        pulse('Wing'+tag,'Body',(s*157,0,357),9,0,s*43,24)
        points=reflect(s,[(149,41,356),(181,31,327),(192,2,289),(246,-11,311),
             (293,-32,345),(313,-46,392),(294,-53,378),(269,-47,382),(258,-28,408),
             (262,-12,461),(239,-12,433),(213,0,424),(197,23,439),(183,46,411)])
        shaped_face('Web',orange,points,2,14)
        for i in [5,9,12]:
            x,y,v=points[i]
            a,b,c=points[2]
            rope('Rib',pepper,[(a,b,c,11),((x+a)*.5+14*s,(y+b)*.5+12,(v+c)*.5-8,7),(x,y,v,2)],n=11)
        rope('Arm',iron,[(*p,r) for p,r in zip(points[:6],[14,12,15,11,8,1])],n=13)
        stud('Knuckle',basalt,*points[2],13)
    m.active='Body'
    turn('Inferno',orange,[(531,178,129),(562,168,137),(588,145,163),
         (611,115,133),(630,78,81),(642,34,41)],n=95,
         warp=lambda x,y,v,t:(x,y+17,v+(21 if v<544 else 8)*sin(t*11)*abs(sin(t*.5))**2))
    # Jagged dorsal sail and checkerboard of inset patches.
    for j in range(7):
        t=j*.37
        y=-161*sin(t)
        v=451-175*cos(t)
        rope('Dorsal',pepper,[(0,y,v,39),(0,y*1.27,v-31*cos(t),28),
                  (0,y*1.41-44,451-276*cos(t),1)],n=9)
    for x,v in [(-49,272),(49,272),(-26,283),(26,283)]:
        rope('Spur',red,[(x,63,v+6,22),(x*1.39,46,v-46,1)],n=10)
    pulse('Tail','Body',(0,-152,483),4,0,24,24)
    rope('Tail',red,[(0,-156,481,43),(0,-221,509,32),(0,-267,505,23),
           (0,-297,498,38),(0,-331,488,1)],n=11)
    for y in [-205,-236,-265]:pill('Ring',iron,(0,y,504),(0,y-13,504),31)
    finish()

if eclipse:
    center=313
    def axial(mat,sections,n=62):
        m.oval('Sphere',mat,[(0,y,420-center,r,r) for y,r in sections],n)
    def halo(mat,y,r,thick):
        rope('Fillet',mat,[(r*sin(t),y,center-r*cos(t)) for t in (k*tau/64 for k in range(65))],
              thick,9,2)
    axial(nightglass,[(-181,45),(-175,89),(-154,132),(-116,162),(-71,185),
             (-19,198),(35,196),(93,174),(142,141),(163,97),(169,34)])
    for s in [-1,1]:
        sign=1 if s>0 else -1
        for y,r,w,mat in [(158,123,12,bronze),(167,119,7,gold),(170,107,4,honey),
               (92,174,4,bronze),(22,198,6,gold)]:
            halo(mat,y*s,r,w)
        for a in (0,90,180,270):
            j=len(m.parts)
            for flip in (-1,1):
                rope('Scroll',gold,reflect(flip,[(0,169*s,center-120,6),(25,160*s,center-134,8),
                      (61,135*s,center-138,5),(83,117*s,center-126,3),(95,114*s,center-106,1)]))
            rope('Point',gold,[(0,162*s,center-117,6),(0,111*s,center-170,8),
                     (0,52*s,center-193,5),(0,6,center-201,7)])
            stud('Bolt',honey,0,s*166,center-121,7)
            rotate(j,(0,0,center),'Y',a)
        rim('Band',gold,0,0,center+8*s,202,186,7)
    for v in (center-137,center+137):gem(0,166,v,27,36,glass)
    # The turbine spins opposite to the corona.
    pulse('Vent','Body',(0,-185,center),0,34,0,48)
    axial(onyx,[(-159,111),(-178,93),(-184,55),(-195,28)])
    for i in range(16):
        j=len(m.parts)
        rope('Vane',steel if i%3==0 else shade,[(43,-182,303,5),(69,-179,316,8),
             (80,-175,346,9),(81,-163,376,2)],n=7,steps=3)
        rotate(j,(0,0,center),'Y',i*22.5)
    halo(gold,-199,51,5)
    axial(nightglass,[(-177,51),(-201,47)])
    j=len(m.parts)
    star(0,204,center,44,.42,honey,8)
    rotate(j,(0,0,center),'Z',180)
    flex('Watch','Body',(0,150,center),[
       (1,0),(12,(2,0,-7)),(21,(0,0,-8)),(26,(7,0,5)),(41,(2,0,8)),(49,0),
       (55,(-9,0,6)),(61,0),(67,(-9,0,-6)),(73,0),(80,(6,0,14)),(84,(0,0,-4)),
       (92,(3,0,1)),(97,0),(103,(0,0,-14)),(111,(0,0,9)),(121,0),(127,11),(131,-6),
       (137,0),(151,(8,0,13)),(160,(1,0,-4)),(169,0)])
    deep=m.material('Lagoon','0093a1',.21,.19,.19)
    blueglass=m.material('Sea glass','0ad4cf',.24,.16,.25)
    axial(deep,[(114,88),(162,106),(181,102),(202,83),(212,69),(223,36),(226,5)])
    for i in range(43):
        j=len(m.parts)
        rope('Iris',blueglass if i%8 else mint,[(0,176,center-103,2.5),(0,199,center-86,2),
             (0,211,center-70,1.6),(3,217,center-rng.uniform(26,49),.4)],n=6,steps=2)
        rotate(j,(0,0,center),'Y',i*tau/43*180/pi)
    shaped_face('Pupil',aperture,[(0,231,center-71),(24,233,center),
                (0,231,center+71),(-24,233,center)],1,12)
    bead('Glint',mint,18,221,center-46,9,5,13)
    stud('Flare',pale,27,217,center-51,6)
    flex('Circlet','Body',(0,0,center),[
         (1,0),(15,(0,7,0)),(37,(0,-7,0)),(49,0),(55,(0,-8,0)),(67,(0,9,0)),(73,0),
         (79,(0,31,0)),(83,(0,59,0)),(86,(0,73,0)),(91,(0,41,0)),(97,0),
         (106,(0,-52,0)),(114,(0,-38,0)),(121,0),(128,(0,-11,0)),(137,0),
         (147,(0,57,0)),(158,(0,39,0)),(169,0)])
    halo(bronze,0,210,22)
    for s in (-1,1):
        rope('Engraving',gold,[((209+7*sin(t*24))*sin(t),s*23,
            center-(209+7*sin(t*24))*cos(t)) for t in (i*tau/216 for i in range(217))],2,6,1)
    for s in (-1,1):
        halo(gold,17*s,224,6)
        halo(honey,19*s,195,4)
    for i in range(12):
        j=len(m.parts)
        dx=34
        m.loft('Ray',gold,[[pos(x*r,y*r,z) for x,y in [(-1,0),(-.36,.74),(.36,.74),
                    (1,0),(.36,-.74),(-.36,-.74)]] for r,z in [(dx,90),(32,81),(1,11)]],1)
        for s in (-1,1):
            shaped_face('Inlay',nightglass,[(-19,24*s,84),(19,24*s,84),
                 (0,9*s,33)],1.5,4)
            rope('Sprig',gold,[(0,24*s,108,4),(29,19*s,113,5),(39,21*s,104,4),
                      (34,23*s,100,1)],n=9)
        if i%3==0:gem(0,34,106,23,26,glass)
        rotate(j,(0,0,center),'Y',30*i)
    for i in range(4):
        s=1 if i<2 else -1
        t=1 if i%2 else -1
        x=(81+22*t)*s
        pulse('Cable.'+str(i),'Body',(x,87*t,455),7,s*7,7*t,24,i*pi/2)
        y=91*t
        length=39 if t<0 else 0
        path=[(x,y,454,17),(x*1.19,y*1.23,543,15),(x*1.33,y*1.29,570,14),
           (x*1.82,y*1.43,601+length,14),(x*1.98,y*1.51,655+length,14)]
        rope('Lead',iron,path,n=16)
        points=smooth(path,7)
        for j in range(2,27,2):pill('Joint',shade,points[j][:3],points[j+1][:3],14.6,13)
        for j,r in [(0,31),(1,27),(2,23)]:band(x,y,468+11*j,r,8)
        flex('Plug.'+str(i),'Cable.'+str(i),path[-1][:3],[
             (f,(10*sin((f-1)*pi/12+i),11*cos((f-1)*pi/12+i),0)) for f in range(1,170,3)])
        x,y,v,r=path[-1]
        for z,r,mat in [(0,25,bronze),(17,28,gold),(33,27,bronze),(51,17,honey),(66,17,gold)]:
            band(x,y,v+z,r,11,mat)
    pulse('Pendant','Body',(0,0,495),6,6,0,48)
    for z,r in [(519,48),(543,31),(561,14),(578,36),(599,43)]:band(0,0,z,r,13)
    turn('Pendant',jade,[(597,41,41),(620,43,43),(692,7,7),(704,1,1)],n=9)
    gem(0,43,592,14,21,mint)
    finish(1056)
