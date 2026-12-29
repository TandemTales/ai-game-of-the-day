"""Shared Bayou Brawlers workshop. Positive Y is forward, the right hand
of the character is +X, and v measures down from the hat to the floor.
The illustration plane is 840 units high. One design unit is one millimeter
on the scale models used for reviewing poses against the drawings.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
from ember import *
import bmesh

scene.frame_end=265
scene.world.color=(.49,.52,.59)
scene.view_settings.exposure=-.11
rng.seed(80511)
frames=[(1,'Idle'),(49,'Stride'),(73,'Quick'),(89,'Heavy'),(113,'Special'),
        (145,'Hit'),(157,'Block'),(177,'Air'),(201,'Knockout'),(233,'Win'),(265,'Rest')]
floor=836
# Oiled walnut, barrel brass, waxed hide and a cool edge on rubbed iron.
tin=skin('Battered tin','969ca3',.69,.43,'fbda99',21,.52)
chrome=skin('Chrome lip','d9ded8',.64,.26,'fff5be',27,.21)
iron=skin('Gunmetal','3a4047',.71,.39,'d0b99f',22,.54)
brass=skin('Gaslight brass','cd893c',.62,.34,'fff0b3',28,.42)
shell=skin('Verdigris','217774',.54,.35,'ffbd71',24,.59)
wood=skin('Walnut','864722',.19,.48,'e2a74b',16,.67)
copper=skin('Oxidized copper','ad5e31',.63,.42,'ffb16a',20,.42)
milk=skin('Enamel','e2cfa7',.49,.38,'ffffce',22,.62)
cream=skin('Cotton','f3ebd4',.04,.68,'ffedf0',63,.73)
canvas=skin('Canvas','ece0b2',.11,.68,'fffdc2',47,.69)
denim=skin('Indigo','344769',.03,.66,'8b8898',63,.65)
boots=skin('Cured leather','63321e',.06,.5,'c87d45',21,.66)
coffee=skin('Binding','331b16',.07,.51,'bd7c45',23,.49)
russet=skin('Saddle','905125',.09,.53,'e59a4e',33,.53)
clay=skin('Sunburn','dc895c',.025,.62,'ffbf9b',28,.09)
blush=skin('Cheeks','cd6649',.022,.62,'ffcea4',42,.21)
auburn=skin('Auburn','80341b',.05,.57,'ea7e32',16,.52)
ginger=skin('Highlight','ab5124',.09,.51,'ffb447',23,.28)
bone=skin('Old bone','ffebbd',.07,.4,'ffffff')
coalblack=skin('Black leather','201e28',.18,.47,'94704a',29,.68)
charcoal=skin('Grey leather','393641',.21,.51,'95775b')
stitched=m.material('Saddle thread','edbc70',.08,.53)
sunlight=m.material('Sunlight','ffdf37',.08,.25,1.7)
ice=m.material('Ice','4ed8ff',.09,.21,1.13)
flare=m.material('Ice core','eafaff',.04,.18,1.6)
shamrock=m.material('Haint light','abff47',.13,.21,1.07)
garnet=m.material('Coals','ff5124',.14,.23,1.86)
pollen=m.material('Pollen','ffe78f',.21,.36,.53)

def disk(title,mat,x,y,v,r,depth,n=26):
    return m.oval(title,mat,[(x,y+a*depth,420-v,b*r,b*r) for a,b in [
        (-.5,.94),(-.45,.99),(-.34,1),(.33,1),(.46,.99),(.5,.94)]],n)

def ring(title,mat,x,y,v,r,tube=3,n=32):
    return rope(title,mat,[(x+r*sin(a*tau/n),y,v-r*cos(a*tau/n)) for a in range(n+1)],tube,7,1)

def screws(x,y,v,r,n=8,d=3,mat=honey):
    for i in range(n):
        t=tau*(i+.5)/n
        bead('Rivet',mat,x+r*sin(t),y,v+r*cos(t),d,d*.68,d,8)

def medallion(x,y,v,r,mat=glass,hole=False):
    disk('Bezel',bronze,x,y,v,r,9)
    disk('Inlay',iron,x,y+5,v,r*.82,8)
    ring('Flange',honey,x,y+6,v,r*.91,r*.089)
    if not hole:bead('Core',mat,x,y+9,v,r*.54,r*.25,r*.54,18)
    screws(x,y+4,v,r*.74,6,r*.064)

def cylinder(title,mat,x,y,a,b,r,n=24):
    return turn(title,mat,[(a,.91*r,.91*r),(a+1.2,r,r),(b-1.2,r,r),(b,.91*r,.91*r)],x,y,n)

def loop_belt(label,mat,x,y,a,b,w,d,n=24):
    return turn(label,mat,[(a,w*.91,d*.91),(a+1.5,w,d),(b-1.5,w,d),(b,w*.91,d*.91)],x,y,n)

def seam(title,mat,points,r,vertical=False):
    cord=smooth(points,3)
    rope(title,mat,points,r,n=7,depth=.78)
    for i in range(1,len(cord)-1,2):
        a,b=cord[i],cord[i+1]
        offset=Vector((0,r*.9,0)) if not vertical else Vector((r*.92,0,0))
        pill('Waxed stitch',stitched,a+offset,b+offset,min(r*.21,1.6),6)

def spike(title,mat,p,q,r,curve=(0,0,0),n=12):
    a,b=Vector(p),Vector(q)
    return rope(title,mat,[(*a,r),(*((a+b)*.5+Vector(curve)),r*.71),(*b,.39)],n=n,steps=3)

def lens(x,y,v,r,tint=ice):
    disk('Housing',coffee,x,y,v,r*1.09,21)
    disk('Brass back',brass,x,y+10,v,r,10)
    disk('Adjuster',iron,x,y+21,v,r*.95,19)
    ring('Inner lip',brass,x,y+29,v,r*.754,r*.09)
    screws(x,y+30,v,r*.877,10,r*.042,chrome)
    bead('Lens',tint,x,y+28,v,r*.69,r*.33,r*.69,23)
    bead('Reflection',flare,x+r*.28,y+28+r*.27,v-r*.32,r*.19,r*.067,r*.112,14)
    bead('Pinpoint',flare,x+r*.43,y+28+r*.24,v-r*.06,r*.075,r*.053,r*.08,9)
    for i in range(20):
        t=i*tau/20
        pill('Knurl',bronze,x0:=(x+r*.96*sin(t),y+11,v+r*.96*cos(t)),(x0[0],y+24,x0[2]),r*.034,7)

def skeleton(hips=467,chest=400,neck=216,shoulder=(110,0,257),
             elbow=(150,0,370),wrist=(175,26,487),
             hip=57,knee=(72,8,605),ankle=(92,0,755),style='gun'):
    """Pose the body in place. Blend leg compression into each lunge.
    Local X swings forward, Y rolls and Z twists around the spine.
    """
    # Aerial displacement comes from the existing jump physics, not the rig.
    flex('Pelvis','Root',(0,0,hips),[
      (1,0),(13,(0,1,2)),(31,(0,-2,-2)),(49,0),
      (52,(0,3,5)),(55,(0,1,9)),(61,(0,-3,-1)),(67,(0,-1,-9)),(70,(0,2,-5)),
      (73,0),(75,(0,2,-6)),(79,(-4,-3,12)),(84,(-3,-2,7)),(89,0),
      (94,(3,4,-14)),(98,(0,5,-17)),(103,(-6,-4,19)),(107,(-4,-1,15)),
      (113,0),(119,(-3,2,-7)),(125,(3,-2,1)),(132,(0,1,6)),(140,(0,0,3)),
      (145,0),(149,(8,-5,-9)),(153,(4,1,-3)),(157,0),
      (162,(-5,0,11)),(173,(-5,2,12)),(177,0),(182,(-7,-2,-4)),(189,(-3,6,11)),
      (195,(-6,-3,8)),(201,0),(206,(17,-4,8)),(213,(52,0,6)),(221,(91,0,4)),
      (225,(81,2,5)),(231,(89,0,6)),(233,0),
      (238,(-4,3,3)),(245,(5,1,-11)),(256,(6,-2,-8)),(265,0)])
    flex('Ribcage','Pelvis',(0,0,chest),[
      (1,0),(15,(-2,0,1),(0,0,6)),(34,(1,1,-2),(0,0,1)),(49,0),
      (52,(-5,-3,-9)),(55,(-9,1,-14)),(61,(-7,4,1)),(67,(-9,-1,14)),(70,(-5,-3,9)),
      (73,0),(75,(3,2,-16)),(79,(-8,-5,14)),(82,(-6,-4,9)),(85,(1,1,-4)),
      (89,0),(94,(6,5,-22)),(98,(7,6,-19)),(103,(-11,-4,17)),(107,(-6,1,10)),
      (113,0),(119,(-10,-2,6)),(125,(6,0,3)),(132,(0,1,-3)),(141,(0,-2,1)),
      (145,0),(149,(13,-11,-12)),(153,(-4,-4,3)),(157,0),
      (161,(-9,1,8)),(167,(-10,-2,10)),(173,(-9,1,8)),(177,0),
      (183,(-9,3,-11)),(189,(-2,-1,16)),(195,(-6,-1,4)),(201,0),
      (206,(21,3,-8)),(212,(17,3,2)),(221,(-1,0,1)),(231,0),(233,0),
      (239,(-11,2,5)),(245,(9,-5,5)),(253,(7,-3,3)),(265,0)])
    flex('Head','Ribcage',(0,0,neck),[
      (1,0),(15,(1,2,-4)),(26,(-1,1,0)),(38,(1,-1,4)),(49,0),
      (55,(7,-1,6)),(61,(5,-3,1)),(67,(7,0,-6)),(73,0),
      (75,(-7,1,21)),(79,(6,5,-21)),(84,(1,3,-12)),(89,0),
      (95,(-13,-7,31)),(99,(-12,-9,18)),(103,(11,4,-30)),(107,(7,0,-21)),
      (113,0),(119,(-8,0,-4)),(125,(11,0,4)),(131,(1,1,-5)),(145,0),
      (149,(13,-7,-5)),(153,(-4,3,4)),(157,0),(162,(8,-3,-21)),(173,(9,0,-22)),
      (177,0),(183,(8,0,12)),(189,(-4,-4,-16)),(195,(-6,3,-7)),(201,0),
      (206,(15,-7,-15)),(213,(-12,3,4)),(220,(-17,-3,7)),(229,(-6,0,9)),(231,(-8,1,8)),
      (233,0),(241,(-8,-5,-2)),(247,(11,2,-11)),(258,(4,-2,-13)),(265,0)])
    for s,tag in [(1,'.R'),(-1,'.L')]:
        def mirror(point):return (point[0]*s,*point[1:])
        flex('Thigh'+tag,'Pelvis',(hip*s,0,hips+11),[
          (1,0),(49,0),(52,29*s),(55,39*s),(58,26*s),(61,0),
          (64,-29*s),(67,-39*s),(70,-26*s),(73,0),
          (75,11+7*s),(79,13-14*s),(84,10-8*s),(89,0),
          (94,21+12*s),(98,22+12*s),(103,27-18*s),(108,16-13*s),(113,0),
          (119,22-8*s),(125,7+s*6),(133,12+4*s),(145,0),
          (149,16+15*s),(153,9+3*s),(157,0),
          (162,23-15*s),(173,24-15*s),(177,0),(182,56+s*23),
          (189,36-s*42),(195,23-s*14),(201,0),(206,31+10*s),
          (213,17+16*s),(221,0),(231,0),(233,0),(238,25),(244,4),(256,5),(265,0)])
        flex('Shin'+tag,'Thigh'+tag,mirror(knee),[
          (1,0),(49,0),(52,-55 if s>0 else -4),(55,-23 if s>0 else -6),
          (58,-13 if s>0 else -47),(61,-6 if s>0 else -70),
          (64,-4 if s>0 else -55),(67,-6 if s>0 else -23),
          (70,-47 if s>0 else -13),(73,0),(75,-21),(79,-24),(84,-17),(89,0),
          (94,-40),(98,-44),(103,-42),(108,-28),(113,0),(119,-42),(125,-16),
          (133,-24),(145,0),(149,-33),(153,-16),(157,0),(162,-41),(173,-44),
          (177,0),(182,-89+s*16),(189,-75-s*10),(195,-39),(201,0),(206,-53),
          (213,-26),(221,0),(231,0),(233,0),(238,-48),(244,-7),(256,-9),(265,0)])
        flex('Foot'+tag,'Shin'+tag,mirror(ankle),[
          (1,0),(49,0),(52,16),(55,-9*s),(58,5+8*s),(61,0),
          (64,16),(67,9*s),(70,5-8*s),(73,0),
          (75,11-7*s),(79,14+14*s),(84,9+s*8),(89,0),
          (94,18-12*s),(98,23-11*s),(103,22+s*15),(108,12+s*13),(113,0),
          (119,21+s*8),(125,5-6*s),(133,12-4*s),(145,0),
          (149,9-14*s),(153,5-3*s),(157,0),(162,24+11*s),(173,25+11*s),
          (177,0),(182,-8),(189,-7),(195,9),(201,0),(206,3),(213,-17),(221,-21),
          (231,-13),(233,0),(238,29),(244,-2),(256,-2),(265,0)])
        arms(s,tag,mirror(shoulder),mirror(elbow),mirror(wrist),style)
    if style=='beam':
        # Chest cannon points along the lane throughout the sustained attack.
        for tag in ('Pelvis','Ribcage','Head'):
            m.keys[tag]=[(f,(a*.4,b*.3,0) if 73<=f<=113 else (a,b,c),d)
                for f,(a,b,c),d in m.keys[tag]]
    m.active='Pelvis'

def arms(s,tag,shoulder,elbow,wrist,style):
    main=s>0
    shoot=style in ('gun','beam')
    sweep=style in ('axe','staff','claws')
    # The cannon's neutral nozzle angles 23 degrees toward the viewer.
    aimed=(69,10,9) if style=='gun' else (77,2,15)
    if not main:aimed=(22,8,-16)
    if style=='beam':aimed=(-18,-16*s,-4*s)
    if style=='spell':aimed=(68,-10*s,14*s)
    quick=(41,-15,5) if main else (20,11,-17)
    crush=(84,5,18) if main else (21,14,-9)
    prime=(137,-8,-22) if main else (-7,15,-18)
    if shoot:
        if not main and style=='gun':aimed=(-17,2,-14)
        quick=(aimed[0]-9,aimed[1],aimed[2])
        crush=(aimed[0]+6,aimed[1],aimed[2])
        prime=(27,-9*s,-19*s)
    flex('Shoulder'+tag,'Ribcage',shoulder,[
      (1,0),(17,(2,-3*s,-2)),(32,(-3,-1*s,1)),(49,0),
      (55,(-24*s-6,-2*s,0)),(61,(-1,-3*s,0)),(67,(24*s-6,-2*s,0)),(73,0),
      (75,quick),(79,aimed),(82,(aimed[0]+6,aimed[1],aimed[2])),(85,quick),(89,0),
      (94,prime),(98,prime),(103,crush),(107,(crush[0]-12,crush[1],crush[2]+(9 if main else -5))),
      (113,0),(119,(36,-13*s,11*s)),(124,(114,-40*s,-4*s)),
      (130,(85,-26*s,5*s)),(138,(49,-36*s,6*s)),(145,0),
      (149,(-24,-29*s,0)),(153,(8,-12*s,0)),(157,0),
      (162,(47,8*s,23*s)),(173,(49,8*s,24*s)),(177,0),
      (182,(50*s,-33*s,0)),(189,(-48*s,-25*s,0)),(195,(17,-37*s,0)),
      (201,0),(206,(-23,-16*s,7*s)),(213,(34,-12*s,1)),
      (220,(24,-29*s,0)),(231,(9,-21*s,0)),(233,0),
      (238,(14,-15*s,0)),(246,(137,-17,10) if main else (7,12,-7)),
      (257,(134,-21,10) if main else (3,9,-7)),(265,0)])
    shot=11 if style=='gun' else 4
    if not main and style not in ('beam','spell'):shot=38
    if style=='beam':shot=29
    flex('Elbow'+tag,'Shoulder'+tag,elbow,[
      (1,0),(17,3),(32,-1),(49,0),(55,17-10*s),(61,9),(67,17+10*s),(73,0),
      (75,35),(79,shot),(82,shot+8),(85,25),(89,0),
      (94,30 if sweep else 40),(98,30 if sweep else 43),(103,shot),(107,shot+4),
      (113,0),(119,59),(125,3),(132,5),(138,6),(145,0),
      (149,19),(153,28),(157,0),(162,76),(173,73),(177,0),
      (182,29),(189,16),(195,29),(201,0),(206,13),(213,24),(220,14),(231,-5),
      (233,0),(238,42),(246,17 if main else 47),(257,12 if main else 49),(265,0)])
    flex('Wrist'+tag,'Elbow'+tag,wrist,[
      (1,0),(73,0),(75,-8),(79,-19 if sweep else 0),(85,4),(89,0),
      (94,-23 if sweep else -4),(98,-31 if sweep else 0),(103,17 if sweep else 0),
      (108,8),(113,0),(121,-6),(132,11),(145,0),(149,11),(157,0),(177,0),
      (189,5),(201,0),(220,11),(231,8),(233,0),(246,7),(265,0)])

def rescale(start,pivot,scale):
    center=pos(*pivot)
    vector=Vector((scale,scale,scale) if isinstance(scale,(int,float)) else scale)
    for obj in m.parts[start:]:
        for v in obj.data.vertices:
            v.co=center+(v.co-center)*vector
        obj.data.update()

def present(title=None,span=1040,feet=('Foot.R','Foot.L'),root='Pelvis',ao=28,adjust=None):
    m.rig()
    arm=m.armature
    # Plant the soles on each key and settle the whole sculpt after knockouts.
    # Pre-transform samples into the bone's coordinates once.
    if root:
        pelvis=arm.pose.bones[root]
        samples={}
        for obj in m.parts:
            tag=obj.vertex_groups[0].name
            inv=arm.data.bones[tag].matrix_local.inverted()
            if tag not in samples:samples[tag]=[]
            vs=obj.data.vertices
            if tag in feet:
                samples[tag].extend(inv@v.co for v in vs)
            else:
                samples[tag].extend(inv@vs[i].co for i in range(0,len(vs),max(1,len(vs)//22)))
        support={tag:pts for tag,pts in samples.items() if tag in feet}
        offsets=[]
        for f in range(1,scene.frame_end+1,2):
            scene.frame_set(f)
            if not support or 201<=f<=231:points=samples
            else:points=support
            low=1e4
            for tag,verts in points.items():
                matrix=arm.pose.bones[tag].matrix
                row=matrix.row[2]
                normal=row.xyz
                low=min(low,min(normal.dot(p) for p in verts)+row.w)
            offsets.append((f,pelvis.location.z+420-floor-low))
        for f,z in offsets:
            pelvis.location.z=z
            pelvis.keyframe_insert('location',frame=f,index=2)
        scene.frame_set(1)
    if adjust:adjust(arm)
    scene.frame_set(1)
    m.armature.animation_data.action.name=(title or name.title())+' • Gearbound'
    for f,label in frames:scene.timeline_markers.new(label,frame=f)
    m.studio(span,'--render' in sys.argv,beauty=(.679,1,.206),lights=RESCUE_LIGHTS)
    if '--study' not in sys.argv:
        m.export('bayou-brawlers/assets/models',bake_ao=ao,frame_step=2)

def western(x,y,v,w=120,d=118,h=73,mat=boots,kind='plain'):
    # Profile measured from the junction between crown and brim. Curl the
    # outer edges up while the front and back fall in a shallow saddle.
    def curve(q,u,z,t):
        if kind=='hunter':
            return (q,u,z+8*((q-x)/w)**2+(u-y)*.032+2*cos(3*t))
        return (q,u,z-(29 if kind=="law" else 30)*((q-x)/w)**2-(u-y)*(.018 if kind=="law" else .107)+3*cos(3*t))
    turn('Brim',mat,[(v+6,w*.96,d*.96),(v+5,w,d),(v-2,w,d),(v-5,w*.96,d*.96),
        (v-5,w*.73,d*.72),(v-7,w*.43,d*.54)],x,y,64,curve)
    rim('Brim edge',russet,x,y,v+1,w*.992,d*.992,2.62,curve)
    aw=w*.51;ad=d*.616
    def crown(q,u,z,t):
        f=max(0,(v-z)/h)
        if kind=='hunter':return (x+(q-x)*(1.04-.57*f**3),u,z+7*f**2*cos(2*t))
        return (q,u,z+f**2*(7*cos(2*t)+6*cos(t))+6*f**7*(1-abs(q-x)/aw))
    turn('Stetson',mat,[(v+3,aw,ad),(v-9,aw*1.03,ad),(v-.5*h,aw*.95,ad*.94),
       (v-.87*h,aw*.87,ad*.86),(v-.97*h,aw*.8,ad*.8),(v-h,aw*.71,ad*.69),
       (v-h,aw*.54,ad*.52),(v-.87*h,aw*.4,ad*.42),(v-.83*h,aw*.12,ad*.23)],x,y,42,crown)
    loop_belt('Hat band',coffee,x,y,v-27,v-8,aw*1.04,ad*1.03,42)
    for b in (v-26,v-8):rim('Edge',russet,x,y,b,aw*1.017,ad*1.01,1.86)
    n=19 if kind!='fang' else 16
    for j in range(n):
        t=tau*j/n
        a=x+aw*1.035*sin(t);b=y+ad*1.03*cos(t)
        if kind=='fang':
            spike('Tooth',bone,(a,b,v-12),(a+5*sin(t),b+5*cos(t),v-36),6,n=9)
        else:
            stud('Rivet',tin if kind=='law' else brass,a,b,v-17,4.69)
    if kind=='law':
        b=y+ad+7
        pts=[(x+(27 if i%2==0 else 16)*sin(i*pi/6),b,v-39-(27 if i%2==0 else 16)*cos(i*pi/6)) for i in range(12)]
        shaped_face('Deputy',brass,pts,1.8,7,4)
        rope('Badge trim',honey,[(a,b+4,c) for a,b,c in pts+pts[:1]],2.05,6,1)
        for a,b,c in pts[::2]:stud('Point',honey,a,b+3,c,3.3)
        stud('Sheriff',gold,x,b+4,v-39,8)

def workboot(s,x,y,k=1,mat=boots,style='work',toe=None,tip=-13):
    start=len(m.parts)
    h=floor
    def tread(label,tint,sections):
        rows=[]
        for b,v,w,up,lo in sections:
            ring=[]
            for j in range(26):
                t=j*tau/26
                a=cos(t);c=sin(t)
                px=w*abs(a)**.65*(1 if a>0 else -1)
                q=(lo if c>0 else -up)*abs(c)**(.33 if c>0 else .7)
                ring.append(pos(x+px,y+b,h+v+q))
            rows.append(ring)
        m.loft(label,tint,rows,smooth=True)
    tread('Sole',coffee,[(-63,-18,34,5,7),(-58,-17,44,9,12),(-49,-17,46,9,13),
        (0,-16,45,11,6),(27,-17,44,12,4),(58,-14,48,11,8),(93,-14,49,11,8),
        (107,-14,46,11,9),(120,-14,39,10,9),(128,-15,22,8,7),(129,-14,14,7,6)])
    for t,z in [(-48,39),(-26,44),(-7,43),(46,43),(65,45),(84,46),(103,44),(118,34)]:
        block('Tread',coffee,x,y+t,h-7,z*2,15,14,2.5)
    tread('Boot',mat,[(-55,-53,39,22,28),(-48,-56,42,33,35),(-30,-63,42,46,39),
        (0,-65,43,44,42),(27,-62,44,34,42),(53,-50,46,29,28),
        (80,-47,48,29,27),(107,-49,46,26,28),(119,-44,36,22,22),(123,-42,17,15,20)])
    tread('Toe cap',toe or mat,[(59,-45,46,32,20),(67,-44,48,34,24),
        (96,-45,49,33,23),(115,-43,43,30,22),(125,-42,32,24,19),(128,-42,19,15,14)])
    rope('Toe seam',coffee,[(x+48*cos(a),y+61,h-25-51*sin(a)) for a in [j*pi/12 for j in range(13)]],2.7)
    rope('Welt',russet if style!='metal' else brass,[(x+dx,y+b,h-24) for dx,b in [
        (40,-49),(45,19),(48,53),(48,96),(42,115),(29,125),(0,130),
        (-32,125),(-44,113),(-48,91),(-48,45),(-43,1),(-41,-50)]],3,7,3)
    turn('Boot shaft',mat,[(h-155,38,44),(h-135,41,47),(h-92,38,43),(h-70,43,56),
         (h-47,42,51)],x,y-7)
    if style=='work':
        loop_belt('Ankle cuff',mat,x,y-7,h-161,h-139,45,54)
        rope('Tongue',mat,[(x,y+24,h-152,23),(x,y+31,h-124,27),
            (x,y+37,h-102,27),(x,y+47,h-85,24),(x,y+65,h-68,21)],n=18,depth=.54)
        for i in range(4):
            b=y+43+i*i*1.42;v=h-129+i*15
            for a in [-1,1]:
                stud('Eyelet',brass,x+a*21,b,v,6)
                rope('Lace',stitched,[(x+a*22,b,v),(x,b+7+(a+1)*2,v+6),(x-a*21,b+3,v+10)],2.1,7,3)
    elif style=='cavalry':
        turn('Flared collar',mat,[(h-164,34,43),(h-158,48,52),(h-148,49,54),
               (h-127,47,52),(h-97,50,53),(h-89,48,52)],x,y-7)
        rim('Piping',coffee,x,y-7,h-93,50,53,4)
        for j in range(6):
            t=.46+j*tau/6
            stud('Fastener',brass,x+48*sin(t),y-7+53*cos(t),h-108,4.3)
        rim('Cuff fold',russet,x,y-7,h-156,45,51,4)
        rope('Spur strap',coffee,[(x+46*s,y-15,h-94),(x+39*s,y+37,h-76),
            (x,y+51,h-79),(x-43*s,y+29,h-55),(x-44*s,y+11,h-30)],7)
        stud('Strap stud',brass,x-45*s,y+20,h-50,5.5)
        for j in [-1,0,1]:stud('Toe stud',honey,x+j*26,y+127-6*abs(j),h-39,4.5)
    rotate(start,(x,y,h),'Z',s*tip)
    rescale(start,(x,y,h),k)

def hand(s,x,y,v,k=1,mat=boots,mech=False,closed=False):
    """Thumb on the inside of a relaxed, curled grip."""
    start=len(m.parts)
    if mech:block('Gauntlet',mat,x,y,v+21,55,74,63,13)
    else:bead('Palm',mat,x,y,v+22,31,39,45,18)
    for j in range(4):
        dy=(j-1.5)*17.5
        dv=-6*abs(j-1.7)
        knuckle=(x+s*6,y+dy,v+43+dv)
        middle=(x+s*(0 if closed else 4),y+dy,v+71+dv)
        end=(x-s*(25 if closed else 9),y+dy*.95,v+81+dv)
        tip=(x-s*31,y+dy*.89,v+(54 if closed else 78)+dv)
        if mech:
            for a,b in [(knuckle,middle),(middle,end),(end,tip)]:
                pill('Finger link',iron,a,b,8,8)
                center=Vector(a).lerp(Vector(b),.5)
                block('Plated finger',mat,*center,19,16.5,max(19,abs(a[-1]-b[-1])),4)
        else:
            rope('Glove',mat,[(a,b,c,r) for (a,b,c),r in zip([knuckle,middle,end,tip],[11,10.3,9,7.6])],n=11,steps=4)
            bead('Fingertip',mat,*tip,7.8,7.8,8.2,12)
    thumb=[(x-s*14,y+18,v+16,17),(x-s*32,y+26,v+32,15),
           (x-s*43,y+26,v+53,12),(x-s*42,y+26,v+60,9)]
    if closed:thumb=[(x-s*16,y+23,v+21,15),(x-s*41,y+34,v+34,14),
           (x-s*45,y+18,v+47,12),(x-s*41,y+9,v+51,8)]
    rope('Thumb',mat,thumb,n=12,steps=4)
    bead('Thumb tip',mat,*thumb[-1][:3],9,9,9,10)
    if mech:
        for j in range(2):
            bead('Hinge',iron,x-s*36,y+29,v+23+22*j,12,12,12,10)
            block('Thumb plate',mat,x-s*(26+j*12),y+25,v+18+j*20,26,23,24,6)
    rescale(start,(x,y,v),k)

def weights(obj,second,value):
    first=obj.vertex_groups[0]
    group=obj.vertex_groups.new(name=second)
    for v in obj.data.vertices:
        ratio=min(1,max(0,value(v)))
        if ratio>0:
            first.add([v.index],1-ratio,'REPLACE')
            group.add([v.index],ratio,'REPLACE')
    return obj

def tuft(label,mat,rows,tip=None,axis=(0,1,0),depth=.57):
    rope(label,mat,rows,n=11,depth=depth,axis=axis)
    if tip:
        # Catch light on a raised ridge slightly to one side of the lock.
        edge=[]
        normal=Vector(axis)
        for i,(x,y,v,r) in enumerate(rows):
            d=Vector((x,y,v))+normal*r*depth*.89
            edge.append((*d,max(.3,r*.096)))
        rope('Hair light',tip,edge,n=6,steps=3,axis=axis)

def eyeball(s,x,y,v,r,iris,tilt=0,shadow=coffee,offset=0):
    start=len(m.parts)
    bead('Lid',shadow,x,y,v,r*1.08,r*.48,r*.621,16)
    bead('Sclera',ivory,x,y+r*.117,v,r*.91,r*.54,r*.486,18)
    bead('Iris',iris,x+offset,y+r*.51,v,r*.456,r*.229,r*.468,16)
    bead('Pupil',coal,x+offset,y+r*.66,v,r*.262,r*.14,r*.312,16)
    stud('Catchlight',pale,x+offset+r*.152,y+r*.787,v-r*.152,r*.109)
    rotate(start,(x,y,v),'Y',s*tilt)

def human(skin_tone,hair,shine,iris,mask=blush,eye=14,male=True,nose=1,brow=0,
          curl=False,ear=1,mouth='smile',muzzle=False):
    # Neck joint (0,0,184). Features centered at v=106. Keep chin separate
    # from collar and leave the temples open for headgear attachments.
    turn('Face',skin_tone,[(34,9,11),(44,31,42),(64,44,54),(80,47,55),(94,46,55),
        (103,44,51),(109,44,52),(118,44,52),(130,41 if male else 38,50),
        (142,37 if male else 32,48),(153,31 if male else 24,41),(161,21 if male else 16,30),
        (163,11,18)],0,2,42,lambda x,y,v,t:(x,y+max(0,(v-120)*.53),v))
    for s in [-1,1]:
        a=19*s
        bead('Cheek',skin_tone,26*s,38,123,15,12,12,14)
        bead('Ear',mask,45*s,0,116,11*ear,12*ear,16*ear)
        bead('Pinna',skin_tone,49*s,7,116,7*ear,7*ear,13*ear)
        bead('Concha',mask,50*s,12,116,4*ear,3*ear,8*ear)
        if abs(a)<22 and not (muzzle and s>0):
            start=len(m.parts)
            eyeball(s,a,50,105,eye,iris,-9 if male else -6)
            path=[(s*5,55,96+brow,4),(s*13,56,94+brow,5.5),
                  (s*26,53,89,4.9),(s*35,51,93,1)]
            tuft('Brow',hair,path,shine)
            rope('Eyelid',hair if male else coal,[(s*6,54,104,1.1),(s*17,56,99,2),
                 (s*28,55,98.6,1.9),(s*(32 if male else 35),54,97,1)],n=7)
            rotate(start,(a,50,105),'Z',-s*22)
        if curl:
            for j in range(3):
                tuft('Sideburn',hair,[(s*(29+j*4),-17,78+j*14,12),(s*44,-18,88+j*17,15),
                    (s*48,-26,98+j*18,13),(s*55,-33,104+j*21,.5)],shine,(s,0,0))
    start=len(m.parts)
    row_ring('Bridge',skin_tone,[(0,51,95,5,5),(0,53,103,6,6),
        (0,57,114,8,10),(0,62,120,9,11),(0,64,124,8,9),(0,60,128,5,5)],19)
    for s in [-1,1]:
        bead('Nose',skin_tone,7*s,57,124,5,7,4)
        bead('Nostril',coffee,7*s,63,126.8,2.8,1.93,1.46,9)
    rescale(start,(0,50,104),nose)
    if mouth:
        smile=-3 if mouth=='smile' else 4
        rope('Mouth',coffee if male else carmine,[(-16,55,140+smile,1.2),(-7,59,140,2),
            (0,60,140,2.2),(9,59,139,1.81),(18,54,139+smile,1)],steps=4)
        bead('Lower lip',mask,0,57,143,10,4,2.5)
    bead('Hair',hair,0,-21,82,52,48,57,24)
    if curl:
        for i in range(13):
            a=(i-6)*.21
            for j in range(2):
                x=48*sin(a);y=-58*cos(a)-8;v=84+j*29+rng.uniform(-3,6)
                tuft('Locks',hair,[(x*.83,y*.84,v-31,12),(x,y,v-7,14),(x+4*sin(a),y-4,v+11,11),
                  (x+10*sin(a)+6,y-13,v+22,.87)],shine,(sin(a),-cos(a),0))

def beard(hair,shine,k=1):
    start=len(m.parts)
    for s in [-1,1]:
        tuft('Whisker',hair,[(41*s,22,99,5),(39*s,28,122,10),
            (35*s,36,140,14),(22*s,41,159,16),(0,46,164,14)],shine,axis=(s,.33,0))
    bead('Beard',hair,0,46,153,37,23,23,20)
    for j in range(-7,8):
        x=j*5;y=68-abs(j)**1.67;v=143+6*cos(j*1.11)
        tuft('Beard lock',hair,[(x*.86,y-3,v-7,5.2),(x,y,v+6,8.2),(x*.97,y-1,v+15,6.3),
            (x*.77+2,y-3,178-abs(j)*2.7+rng.uniform(-3,4),.6)],shine)
    for s in [-1,1]:
        tuft('Moustache',hair,[(s*2,63,133,6),(s*10,66,134,9),
             (s*21,61,137,8),(s*32,53,147,2)],shine)
        tuft('Whisker',shine,[(s*4,68,132,2),(s*16,68,135,3),(s*24,64,139,.4)])
    rescale(start,(0,41,120),k)

def bicep(s,tag,mat,shoulder,elbow,k=1):
    m.active='Shoulder'+tag
    a=Vector((shoulder[0]*s,*shoulder[1:]));b=Vector((elbow[0]*s,*elbow[1:]))
    x,y,v=a
    bead('Deltoid',mat,x,y,v,42*k,48*k,49*k,24)
    rope('Upper arm',mat,[(*a,35*k),(*a.lerp(b,.36),38*k),
           (*a.lerp(b,.69),34*k),(*b,27*k)],n=23,steps=4)
    rope('Biceps',mat,[(*a,19*k),(*(a.lerp(b,.34)+Vector((1*s,9,0))),29*k),
        (*(a.lerp(b,.57)+Vector((2*s,13,0))),30*k),(*b,23*k)],n=20)
    bead('Elbow',mat,*b,29*k,31*k,30*k)
    m.active='Elbow'+tag

def forearm(s,tag,mat,elbow,wrist,k=1):
    m.active='Elbow'+tag
    a=Vector((elbow[0]*s,*elbow[1:]));b=Vector((wrist[0]*s,*wrist[1:]))
    rope('Forearm',mat,[(*a,26*k),(*a.lerp(b,.22),33*k),
        (*a.lerp(b,.44),34*k),(*a.lerp(b,.77),25*k),(*b,21*k)],n=22)
    bead('Joint',mat,*b,21*k,23*k,20*k)
    m.active='Wrist'+tag

def loose_pants(s,tag,mat,w=1,x=85,stitch=russet,pocket=True):
    m.active='Thigh'+tag
    knee=(x*s,5,559)
    row_ring('Thigh',mat,reflect(s,[(50,-4,385,51*w,67),(48,-2,415,56*w,75),
        (52,-1,463,53*w,72),(59,0,488,52*w,66),(69,2,524,49*w,58),
        (78,2,551,49*w,57),(x,6,562,46*w,57),(x,8,586,38*w,46)]),26)
    if pocket:
        start=len(m.parts)
        block('Cargo pocket',mat,87*s,42,489,58,28,98,8)
        block('Pocket flap',mat,87*s,56,460,62,17,36,7)
        stud('Snap',brass,87*s,65,465,6.6)
        rope('Seam',stitch,[(s*62,56,478),(s*62,56,529),(s*96,56,532),(s*112,56,527),(s*112,56,479)],1.1,6)
        rotate(start,(s*77,43,489),'Z',s*-49)
    m.active='Shin'+tag
    def pleat(a,b,v,t):
        k=sin((v-548)*pi/158)
        return (a+2*sin(t*6)*k,b+4*cos(t*3)*k,v+k*(18*sin(t)+10*cos(t*2)))
    row_ring('Crumpled gaiter',mat,reflect(s,[(x,4,527,39*w,50),(x,6,542,47*w,55),
        (x,6,564,48*w,57),(x+2,5,577,42*w,54),(x+6,2,597,48*w,58),
        (x+6,0,612,56*w,63),(x+4,-3,624,53*w,61),(x+3,-4,636,46*w,56),
        (x+5,-5,654,53*w,59),(x+4,-4,664,52*w,59),(x+4,-1,670,45*w,53),
        (x+5,0,676,49*w,54),(x+4,0,683,41*w,49),(x+4,0,698,35*w,38)]),32,pleat)
    seam('Selvedge',stitch,reflect(s,[(x+42,11,547),(x+43,11,578),(x+43,11,594),
         (x+51,11,611),(x+46,11,640),(x+50,11,652),(x+46,11,667),(x+40,11,683)]),1.55,True)
    m.active='Foot'+tag
