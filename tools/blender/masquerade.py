"""The Thread Conductor, Pulse Loom. Units from the turn sheet in docs/art.
    blender -b -t 8 --python-exit-code 5 -P tools/blender/masquerade.py -- maestro --proof
The three projections use front (327,512), profile (767,512) and back (1256,512).
One 8-beat phrase. The hands, hat, plume, pendants and long train have separate
bones. An active thread runs from fingertip to fingertip in the web renderer.
"""
from pathlib import Path
from math import sin,cos,pi,acos,atan2,sqrt,radians,exp,floor
import sys,random,json
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import Model,BUILD,ROOT,RESCUE_LIGHTS,Vector,bpy,color
import heist as tools
import tidelight as instruments
from heist import pt,mirror,ball,pin,coil,plate,body,knob,roundel,keys
from tidelight import surface,smooth,sweep,weight,transform,jewel,part
from mathutils import Matrix,Euler
args=sys.argv[sys.argv.index('--')+1:]
tau=2*pi
folder='pulse-loom/assets/models'
m=tools.m=instruments.m=Model('maestro')
centre=tools.centre=instruments.centre=512
rng=random.Random(81)
finishes={}
def satin(label,tint,metal=.04,rough=.46,sheen=.18):
    a=m.material(label,tint,metal,rough)
    bs=a.node_tree.nodes['Principled BSDF']
    bs.inputs['Sheen Weight'].default_value=sheen
    bs.inputs['Sheen Roughness'].default_value=.32
    return a
gold=m.material('Or moulu','edaa42',.74,.28)
gilt=m.material('Gilded selvedge','ffda81',.67,.22)
brass=m.material('Old brass','b26922',.79,.33)
rose=m.material('Ruby','bc0a4d',.48,.19)
blush=m.material('Ruby fire','ff4c8f',.32,.18,.13)
topaz=m.material('Aqua marine','14adc8',.29,.22)
moon=m.material('Porcelain','fff2de',.03,.27)
rubicund=m.material('Biscuit','dbc0a0',.02,.37)
ebony=m.material('Shadow','090617',.005,.88)
mouth=m.material('Rouge','723438',.26,.44)
glove=satin('Glove','191225',.06,.46,.04)
shoe=satin('Shoe','171226',.18,.32,.04)
legging=satin('Breeches','21192f',.02,.58,.06)
stocking=satin('Stocking','312441',.02,.47,.04)
ink=satin('Midnight velvet','19152e',.02,.55,.063)
blue=satin('Brocade','282043',.04,.41,.073)
lapis=satin('Turned lapel','3b3467',.06,.44,.09)
silk=satin('Cravat','ffe5c6',.02,.39)
cream=satin('Taffeta','deb788',.03,.41)
fuchsia=satin('Rose madder','be1669',.04,.39,.14)
wine=satin('Wine','720e40',.06,.53)
petrol=satin('Kingfisher','0f6683',.06,.44)
wave=satin('Brume','75cfe2',.12,.35)
violet=satin('Iridescent plume','582070',.07,.42)
pearl=satin('Moonstone','d3b0ab',.02,.41)
umber=satin('Undercurl','714c51',.04,.53)
ash=satin('Silver','efd9ca',.02,.39)
colors={'metal':('Gilt',.64,.27),'silk':('Silk',.045,.5),
        'mask':('Porcelain',.03,.32),'boots':('Patent',.15,.33)}
finish={}
for k,(n,met,rgh) in colors.items():finish[k]=m.material(n,'ffffff',met,rgh)
for a in [gold,gilt,brass,rose,blush,topaz]:finishes[a.name]=finish['metal']
for a in [ebony,moon,rubicund,mouth]:finishes[a.name]=finish['mask']
for a in [shoe,glove]:finishes[a.name]=finish['boots']
for a in [legging,stocking,ink,blue,lapis,silk,cream,fuchsia,wine,petrol,wave,violet,pearl,umber,ash]:
    finishes[a.name]=finish['silk']

def dyed(obj,base,fn):
    # Evaluate the same color wash in Cycles and in the GLB's vertex data.
    att=obj.data.color_attributes.new(name='Dye',type='BYTE_COLOR',domain='POINT')
    att.data.foreach_set('color',[v for i,vert in enumerate(obj.data.vertices) for v in (*fn(i,vert.co),1.)])
    name=base.name+' • moiré'
    if name not in bpy.data.materials:
        material=base.copy()
        material.name=name
        finishes[name]=finishes[base.name]
        nt=material.node_tree
        channel=nt.nodes.new('ShaderNodeVertexColor')
        channel.layer_name='Dye'
        nt.links.new(channel.outputs['Color'],nt.nodes['Principled BSDF'].inputs['Base Color'])
    obj.data.materials[0]=bpy.data.materials[name]
    return obj

def blend(a,b,t):
    t=max(0,min(1,t))
    return tuple(a[i]+t*(b[i]-a[i]) for i in range(3))
def gradient(stops,t):
    for k,(p,a) in enumerate(stops[1:]):
        if t<=p:
            u,b=stops[k]
            return blend(b,a,(t-u)/(p-u))
    return stops[-1][1][:3]
def contour(n,mat,path,r=1,close=False,s=1,k=6,steps=4):
    return coil(n,mat,[mirror(q,s) for q in smooth(path,steps,close)],r,k,close)
def cut(n,mat,profile,w=1,d=1,k=32):
    return body(n,mat,[(x,z,v,r*w,f*d) for x,z,v,r,f in smooth(profile,3)],k)
def star(x,d,v,r,mat=gold,slim=.46,k=4,face=1):
    pts=[pt(x+slim*r*(1 if j%2==0 else .28)*sin(j*pi/k),d,v+r*(1 if j%2==0 else .28)*cos(j*pi/k)) for j in range(k*2)]
    pts+=[pt(x,d+face*r*.28,v),pt(x,d-face*r*.24,v)]
    return m.mesh('Gilt star',mat,pts,[(i,(i+1)%(2*k),2*k+j) for i in range(2*k) for j in (0,1)])
def jewel_mount(x,d,v,w,h,mat=rose):
    jewel('Gilt bezel',gold,x,d,v,w+3,h+3)
    jewel('Ray cut corundum',mat,x,d+3,v,w,h)
    jewel('Glint',blush if mat==rose else wave,x-1,d+4+w*.36,v-h*.27,w*.29,h*.3)
    coil('Girdle',gilt,[(x,d+3,v-h),(x+w,d+3,v),(x,d+3,v+h),(x-w,d+3,v)],.96)
def links(path,count=12,r=1.8):
    # Pair successive figure-eight links in a single mesh.
    points=[Vector(p) for p in smooth(path,8)]
    length=[0.]
    for a,b in zip(points,points[1:]):length.append(length[-1]+(a-b).length)
    def at(t):
        a=length[-1]*max(0,min(1,t))
        for i,x in enumerate(length[1:]):
            if x>=a:return points[i].lerp(points[i+1],(a-length[i])/(x-length[i]))
        return points[-1]
    verts,faces=[],[]
    for j in range(count):
        mid=at((j+.5)/count)
        axis=(at((j+1)/count)-at(j/count)).normalized()
        across=axis.cross(Vector((0,1,.05))).normalized()
        normal=axis.cross(across)
        angle=radians(12 if j%2==0 else 71)
        span=across*cos(angle)+normal*sin(angle)
        ring=span.cross(axis)
        u=length[-1]/count*.61
        offset=len(verts)
        for k in range(10):
            a=tau*k/10
            center=mid+axis*u*cos(a)+span*r*sin(a)
            radial=(axis*r*cos(a)+span*u*sin(a)).normalized()
            for l in range(5):
                q=tau*l/5
                verts.append(pt(*(center+(radial*cos(q)+ring*sin(q))*.62)))
                faces.append(tuple(offset+(s%10)*5+(t%5) for s,t in [(k,l),(k,l+1),(k+1,l+1),(k+1,l)]))
    return m.mesh('Trace chain',gold,verts,faces,smooth=True)
def astrolabe(x,d,v,r,hub=topaz):
    roundel('Armillary rim',gold,(x,d,v),r,1.78,40)
    roundel('Armillary inner rim',gilt,(x,d+1,v),r*.76,.69,34)
    for j in range(4):
        a=j*pi/4
        if j<2:
            pin('Cardinals',brass,(x-r*1.21*sin(a*2),d,v-r*1.21*cos(a*2)),
                (x+r*1.21*sin(a*2),d,v+r*1.21*cos(a*2)),1.3)
        for s in (-1,1):
            ball('Longitude',gilt,(x+s*r*sin(a),d,v+s*r*cos(a)),(1.85,1.85,1.85),8)
    for s in (-1,1):
        coil('Meridian',gold,[(x+r*.87*sin(a)*.82+s*r*.27*cos(a),d+s*r*.52*cos(a),v+r*.87*sin(a)*.57-s*r*.36*cos(a)) for a in [i*tau/28 for i in range(28)]],.96)
    star(x,d+3,v,r*.83,gilt,.89,8)
    ball('Cabochon',hub,(x,d+5,v),(r*.24,r*.22,r*.29),14)

# Blocking the performance. The first frame is the reference pose. Positive
# pitch lifts a forward point. Positive roll lifts the right side in elevation.
def phrase(n,origin,pose,parent='Root',lag=0):
    frames=[]
    for i in range(33):
        t=(i/32-lag)*tau
        bias=-lag*tau
        a,b=pose(t),pose(bias)
        val=tuple(x-y for x,y in zip(a,b))
        frames.append((1+i*3,val[:3],val[3:] or (0,0,0)))
    keys(n,origin,frames,parent)
arms={-1:((-65,-6,237),(-157,10,260),(-246,65,206)),
      1:((49,-10,256),(92,8,345),(184,86,328))}
def skeleton():
    m.scene.frame_end=97
    for i in range(8):m.scene.timeline_markers.new('Beat '+str(i+1),frame=i*12+1)
    phrase('Step',(3,0,367),lambda t:(.89*sin(t*2),1.36*sin(t),-6*sin(t),6*sin(t),5*sin(t),7*sin(t*2)+2*sin(t*8)))
    phrase('Sway',(6,0,342),lambda t:(3*sin(2*t),-3*sin(t),12*sin(t),0,0,-2*sin(t*4)),'Step')
    phrase('Nod',(-6,0,217),lambda t:(5*sin(t*4)-4*sin(t*2),-5*sin(t),14*sin(2*t)),'Sway',.017)
    phrase('Hat',(-24,-8,132),lambda t:(1.1*sin(t*4),1.5*sin(t*2),-.7*sin(t*2)),'Nod',.038)
    phrase('Plume',(19,26,109),lambda t:(8*sin(4*t),5*sin(2*t)-2*sin(4*t),7*sin(t*2)),'Hat',.057)
    phrase('Hat orrery',(68,2,111),lambda t:(-5*sin(4*t),8*sin(2*t),17*sin(3*t)),'Hat',.072)
    phrase('Stocks',(0,36,243),lambda t:(5*sin(4*t),7*sin(3*t),.9*sin(2*t)),'Sway',.031)
    phrase('Fob',(-50,59,375),lambda t:(-5*sin(4*t),6*sin(2*t),16*sin(t)),'Step',.038)
    for j,s in enumerate((-1,1)):
        k=str(s)
        a,b,c=arms[s]
        phrase('Curl'+k,(-12+s*31,-9,162),lambda t:(6*sin(4*t),6*sin(t*2),s*7*sin(t*2)),'Nod',.057)
        phrase('Shoulder'+k,a,lambda t:(6*sin(t*2),s*(6.3*sin(t*2)+4*sin(t*4))+6*sin(t)+9.1*(1-cos(t)),8*sin(t)*s+3*sin(4*t)),'Sway',.02*j)
        phrase('Elbow'+k,b,lambda t:(6*sin(t*4),s*(7*sin(t*2)+6*sin(4*t)-4*sin(8*t))+3*(1-cos(t)),s*10*sin(t*2)),'Shoulder'+k,.011+.033*j)
        phrase('Wrist'+k,c,lambda t:(9*sin(t*4),s*(11*sin(4*t)+5*sin(t*8)),8*sin(t*2)),'Elbow'+k,.023+.029*j)
        for finger in range(5):
            phrase('Finger'+k+'.'+str(finger),digits[s][finger][0],lambda t:(
                (9+finger)*sin(t*8)+6*sin(t*4),s*(5*sin(t*4)-3*sin(t*8)),s*8*sin(t*4)),'Wrist'+k,.003*finger+.015*j)
        # A counter-rotation helps the suspended silk and pendants stay vertical.
        phrase('Cuff'+k,(-209,54,224) if s<0 else (158,67,339),lambda t:(-4*sin(t*2),
               -s*(12*sin(t*2)+9*sin(4*t)-3*sin(8*t))-3*sin(t)-11.7*(1-cos(t)),-4*sin(t)),'Elbow'+k,.012+.022*j)
        phrase('Ribbon'+k,(-182,52,324) if s<0 else (140,36,450),lambda t:(8*sin(2*t),8*sin(2*t)+s*5*sin(t*4),s*13*sin(2*t)),'Cuff'+k,.067)
        phrase('Handweight'+k,(-229,58,265) if s<0 else (183,54,390),lambda t:(4*sin(4*t),6*sin(2*t),s*9*sin(2*t)),'Cuff'+k,.031)
        phrase('Sash'+k,(-84,-23,233) if s<0 else (62,-18,258),lambda t:(-1.72*sin(t*2)+s*4.2*sin(t),2.7*sin(t*2)+s*1.6*sin(t),-8*sin(t)),'Sway',j*.064+.063)
        phrase('Hip'+k,(-19,0,403) if s<0 else (19,-9,398),lambda t:(s*4.5*sin(t)+2*sin(t*2),s*(1.83*sin(t)**2+.21*sin(t)),-s*2*sin(t*2)),'Step',j*.03)
        phrase('Knee'+k,(-34,79,600) if s<0 else (15,18,633),lambda t:(s*5*sin(t)+2.2*sin(2*t),s*.8*sin(t),2*sin(t)),'Hip'+k,.016)
        phrase('Ankle'+k,(-32,-41,758) if s<0 else (12,28,837),lambda t:(-s*5*sin(t*2),-s*2*sin(t),5*sin(t*2)),'Knee'+k,.023)
    for i in range(12):
        s=1 if i%2==1 else -1
        phrase('Train'+str(i),(33*s,-11,381),lambda t:(
            3*sin(t*2+i*.06)+2.5*sin(t),1.5*sin(t*3)+s*2*sin(2*t),4*sin(t*2)),'Step',.03+i*.007)
        phrase('Hem'+str(i),(128*s,-53,619),lambda t:(
            4*sin(t*2+i*.12),2.3*sin(t*3)+s*3.5*sin(t*2),s*4*sin(t*2)),'Train'+str(i),.09+i*.006)
    part('Root')

def mask():
    part('Nod')
    body('Nape',glove,[(-5,0,159,16,17),(-7,-2,179,17,16),(-5,0,208,17,15),(0,3,232,23,18)])
    begin=len(m.parts)
    ball('Cap',umber,(-18,-19,146),(31,30,35),36)
    profile=[(123,9,1),(129,21,15),(141,27,23),(154,27.8,25),(164,26,25),
             (171,24,24),(179,20,22.5),(189,13.6,22),(197,7,19.7),(200,2,18)]
    deck=smooth(profile,4)
    def fit(v):
        for (i,a,b),(j,c,d) in zip(deck,deck[1:]):
            if v<=j:
                u=max(0,(v-i)/(j-i))
                return a+(c-a)*u,b+(d-b)*u
        return deck[-1][1:]
    def skin(x,v):
        w,d=fit(v)
        nose=(6.36*exp(-((v-174)/5.68)**2)+3.17*exp(-((v-167)/12)**2))*exp(-(abs(x)/3.5)**2)
        temples=-3*exp(-((v-162)/4.7)**2-((abs(x)-14)/6.5)**2)
        lips=(1.5*exp(-((v-184)/2)**2)+1.6*exp(-((v-187.4)/1.5)**2))*exp(-(x/6.5)**2)
        return -4+(d+4)*max(0,1-(x/w)**2)**.43+nose+temples+lips
    def P(x,v,t=0):return (-18+x,skin(x,v)+t,v)
    rows=[]
    for v,w,d in deck:
        row=[]
        for i in range(72):
            a=tau*i/72
            x=w*sin(a)
            y=skin(x,v) if cos(a)>0 else -4+23*cos(a)
            row.append(pt(-18+x,y,v))
        rows.append(row)
    head=m.loft('Carnival porcelain',moon,rows,smooth=True)
    def shadow(i,p):
        x,v=-p.x+18,centre-p.z
        light=exp(-((abs(x)-13)/7.5)**2-((v-162)/6)**2)
        return blend(moon.diffuse_color,umber.diffuse_color,.78*light)
    dyed(head,moon,shadow)
    for s in (-1,1):
        def eye(u,edge,scale=1,rise=1):
            x=s*(13.7+8.4*scale*u)
            v=162.6-u*3.7+edge*3.76*scale*(max(0,1-u*u)**.86)
            return P(x,v,rise)
        arc=[-1+2*i/26 for i in range(27)]
        for mat,scale,rise in [(gold,1.16,.68),(ebony,1.005,1.1)]:
            surface('Eye aperture',mat,[[pt(*eye(u,j*.25,scale,rise)) for j in range(-4,5)] for u in arc])
        coil('Glacé rim',gilt,[eye(u,-1,1.075,1.24) for u in arc],.49,6,False)
    for s in (-1,1):
        tip=P(1.8*s,177.2,.35)
        ball('Nostril',rubicund,tip,(.72,.26,.38),10)
    sweep('Rouge',mouth,[(*P(x,v,.39),r) for x,v,r in [(-5.3,185,.08),(-2,185.4,.54),(0,185.68,.49),(2,185.4,.54),(5.3,185,.08)]],k=8)
    def arabesque(points,r=.83,material=gold):
        coil('Burnished scroll',material,[P(x,v,1.31) for x,v in smooth(points,4)],r,7,False)
    arabesque([(4,131),(7,140),(17,146),(19,151),(16,154),(11,153),(12,150),(14,150)])
    arabesque([(21,157),(22,149),(18,144),(12,145),(9,149),(5,147),(6,143),(9,144)],.77,gilt)
    arabesque([(13,141),(10,139),(11,136),(15,136),(17,139),(15,141)],.53)
    arabesque([(21.2,163),(18,171),(13,174),(11,170),(14,168),(15,170)],.88)
    arabesque([(21,165),(21,172),(16,179),(10.5,182),(8.4,180),(9.7,178),(11,179)],.56,gilt)
    for x,v,r in [(18,152,1.45),(12,141,1.7),(19,167,1.33),(14,176,1.12),(12,182,.78)]:
        star(*P(x,v,1.68),r*2.3,gold,.6)
    for i in range(7):
        x=3+i*.66
        ball('Ciselure',gilt,P(x,138+2*i,1.4),(.51,.42,.51),8)
    transform(begin,(-18,-5,162),9,'Y')
    transform(begin,(-18,-5,162),-6,'Z')
    transform(begin,(-18,-5,162),-5,'X')

def hair():
    def curl(path,shade=pearl,speed=1.4):
        sides=15
        lock=sweep('Palladium curl',shade,path,k=sides,steps=5,spiral=.072)
        step=5*(len(path)-1)
        def dye(i,p):
            j,k=divmod(i,sides)
            t=j/step
            phase=t*speed+k*tau/sides
            shine=(.65+.33*cos(phase*5)+.19*sin(phase*10))*(1-.6*(1-t)**5)
            return blend(umber.diffuse_color,shade.diffuse_color,shine)
        dyed(lock,shade,dye)
    part('Nod')
    for i in range(9):
        a=(i-4)/4
        x=-18+31*a
        d=-22-22*cos(a*1.36)
        off=4.8*sin(2.3*i)
        side=1 if a>0 else -1
        curl([(x,-15,121,8),(x+2,d,144,10),(x+off*2,d-3,163,9),
              (x-8+off,d-11,177+off,10),(x+1,d-15,195+off,11),
              (x-4,d-12,215+off,9),(x-13*side+off,d-17,220+2*off,6),
              (x-16*side+off,d-23,229+off,2),(x-12*side+off,d-27,232+off,.21)])
    for i in range(3):
        curl([(-35+10*i,-34,140+3*i,6),(-43+10*i,-45,163+2*i,9),
              (-37+13*i,-56,187+i*4,10),(-46+13*i,-79,193+4*i,11),
              (-49+9*i,-89,207+8*i,7),(-34+9*i,-81,216+8*i,4),
              (-15+8*i,-72,210+9*i,.41)],ash)
    for i in range(4):
        off=3*i
        curl([(-7,-19,120,15),(4+off,-18,141,10),(13+off,-23,166,10),
              (8+off,-20,190,6),(29+off,-29,184+off,4),(21+off,-34,172,.4)])
    part('Curl-1')
    curl([(-46,-10,137,6),(-44,0,161,7),(-45,0,178,8),(-63,-1,193,7),
          (-62,4,210,6),(-50,6,209,2),(-51,9,201,.22)])
    curl([(-41,-1,147,3),(-46,3,175,6),(-40,-5,184,7),(-54,2,201,9),
          (-45,19,212,9),(-34,32,220,6),(-40,34,229,3),(-49,31,226,.4)],ash)
    curl([(-46,4,158,5),(-54,1,178,3.5),(-69,0,189,3.2),(-66,6,199,1.8),(-59,6,199,.2)])
    curl([(-47,2,164,2),(-50,4,183,4),(-43,2,193,3),(-54,6,204,4),(-49,21,214,1.8),(-35,36,216,.28)])
    curl([(-37,-20,133,10),(-44,-12,153,11),(-42,-19,178,13),
          (-53,-13,191,11),(-48,-9,206,7),(-36,-17,202,3),(-40,-23,192,.2)],ash)
    curl([(-27,-21,136,9),(-38,-30,157,12),(-37,-36,184,12),
          (-52,-22,197,12),(-46,-9,212,7),(-37,-13,208,4),(-33,-15,199,.31)])
    part('Curl1')
    curl([(7,-7,129,7),(16,-6,141,8),(16,0,166,9),(28,7,189,10),
          (20,19,212,10),(47,30,225,9),(75,26,216,7),(85,20,227,6),
          (75,18,245,3),(61,22,241,.18)])
    curl([(6,-1,133,6),(15,6,151,6),(12,11,174,6),(21,7,187,8),(17,11,204,8),
          (44,25,217,7),(66,33,204,4),(84,37,213,5),(83,33,237,4),(70,30,250,1.8),(60,27,251,.13)],ash)
    curl([(1,12,135,3),(9,16,142,5),(21,20,166,6),(32,18,173,5),
          (41,14,169,2),(36,12,163,.19)],ash)
    curl([(21,-10,153,6),(31,-8,171,4),(41,-8,181,2),(45,-6,174,.13)])
    curl([(6,11,137,2),(14,23,154,3),(7,19,177,4),(11,12,193,5),
          (28,18,199,4),(33,16,187,2),(23,14,184,.15)],ash)
    curl([(13,4,166,3),(35,6,197,4),(25,13,212,4),(48,32,229,6),(79,39,220,4),(74,37,236,1),(66,38,241,.13)])

def tricorn():
    part('Hat')
    cut('Velvet crown',ink,[(-27,-7,73,13,15),(-25,-11,82,35,36),(-19,-10,111,43,44),(-18,-7,125,40,39),(-13,-8,132,34,31)])
    # A single raised brim. The inner ellipse and outer edge interpolate
    # independently so the underside reads correctly from either profile.
    rail=smooth([(-117,-98,171),(-98,-21,150),(-72,26,124),(-45,37,96),
                 (-39,30,55),(-10,27,66),(21,25,91),(54,9,95),
                 (75,-11,114),(46,-40,100),(9,-51,94),(-31,-62,52),
                 (-56,-62,99),(-75,-62,108),(-86,-68,144),(-102,-84,161)],7,True)
    def edge(t,u):
        x,d,v=rail[t%len(rail)]
        dx=x+19
        dy=d+8
        length=max(1,sqrt(dx*dx+dy*dy))
        angle=-pi/2+(t/len(rail))*tau
        a=sin(angle); b=cos(angle)
        root=Vector((-18+30*a,-9+26*b,130-13*a-4*b))
        curled=Vector((dx/length*18,dy/length*22,10))*sin(u*pi)
        return root.lerp(Vector((x,d,v)),u)+curled
    rows=[[pt(*edge(t,i/12)) for i in range(13)] for t in range(len(rail)+1)]
    surface('Cocked hat',blue,rows)
    coil('Velvet cord',ink,rail,1.45,10)
    coil('Leaf gold rim',gold,rail,2,9)
    for u,w in [(.93,.82),(.68,.52)]:
        coil('Plissé',gilt,[edge(t,u) for t in range(len(rail))],w,6)
    for i in range(0,len(rail),2):
        ball('Sewn bead',gilt,edge(i,.97),(.83,.83,.83),7)
    for start,end in [(0,27),(32,50),(58,77),(84,110)]:
        for j in range(start,end-5,7):
            coil('Scrollwork',gold,[edge(j+i,.82+.09*cos(i*tau/8)) for i in range(9)],.64,6,False)
            star(*edge(j+4,.79),3.3,gilt,.65)
    part('Hat orrery')
    links([(68,1,112),(69,2,145),(69,4,164)],8,1.9)
    astrolabe(69,5,183,16)
    star(69,6,201,4)
    part('Hat')
    links([(-116,-97,171),(-115,-97,189)],3,1.76)
    star(-115,-97,198,13)
    # A folded wing of brocade on each side carries the fluting from
    # the crown out into the points. Sew along the crease, away from the face.
    for side in [-1,1]:
        if side<0:
            top=[(-117,-98,171),(-89,-72,133),(-67,-51,99),(-43,-28,84),(-31,-13,77),(-30,16,70),(-39,30,55)]
            bottom=[(-117,-98,171),(-101,-74,165),(-88,-53,160),(-84,-32,151),(-76,-6,139),(-68,18,121),(-39,30,55)]
        else:
            top=[(38,-43,99),(15,-45,87),(2,-20,74),(5,1,76),(15,39,93),(60,14,96)]
            bottom=[(38,-43,99),(40,-53,112),(48,-32,121),(55,-12,126),(46,33,121),(60,14,96)]
        edgeA=smooth(top,5)
        edgeB=smooth(bottom,5)
        def shape(i,f,shift=0):
            x,d,v=Vector(edgeA[i]).lerp(Vector(edgeB[i]),f)
            return x+side*(shift+sin(pi*f)*10*sin(pi*i/(len(edgeA)-1))),d,v
        surface('Turned wing',blue,[[pt(*shape(i,u/8)) for u in range(9)] for i in range(len(edgeA))])
        for u,w in [(0,.89),(.69,.56),(.89,.9),(1,1.79)]:
            coil('Gilt turn',gilt,[shape(i,u,.61) for i in range(len(edgeA))],w,7,False)
        coil('Gilt turn',gold,[shape(i,.43+.16*cos(tau*i/6),1.06) for i in range(1,len(edgeA)-1)],.61,7,False)
        for i in range(3,len(edgeA)-3,6):
            ball('Knot',gilt,shape(i,.55,1.21),(1.64,1.52,1.52),7)
    # Keeper's wheel on the rear fold and center pearl.
    j=len(m.parts)
    x,d,v=-2,-74,113
    roundel('Wheel',gold,(x,d,v),18,1.34)
    roundel('Wheel fillet',gilt,(x,d,v),15,.56)
    for i in range(8):
        a=i*pi/4
        pin('Spoke',gold,(x,d,v),(x+23*sin(a),d,v+23*cos(a)),.82,6)
    star(x,d-1,v,5,gilt,.93)
    transform(j,(x,d,v),-2,'X')
    # Rosette gathers the three ostrich plumes.
    for a in [0,1,2,3,4,5]:
        q=tau*a/6
        loop=[]
        for i in range(16):
            t=i*pi/8
            h=12*(1+cos(t)); w=6*sin(t)
            loop.append((17+h*cos(q)-w*sin(q),41+cos(t)*2,105+h*sin(q)+w*cos(q)))
        coil('Rosette',gold,loop,1.19,8)
    jewel_mount(17,43,105,6,9)

def feathers():
    part('Plume')
    def plume(path,mat,tint):
        rows=smooth(path,6)
        k=15
        obj=sweep('Ostrich plume',mat,path,6,k,spiral=.08)
        def shade(i,p):
            u,v=divmod(i,k)
            t=u/(len(rows)-1)
            f=.3+.39*sin(pi*t)+.21*cos(v*tau*6/k+t*3)
            return blend(mat.diffuse_color,tint.diffuse_color,f)
        dyed(obj,mat,shade)
        spine=[(x,d+h*.85,v) for x,d,v,w,h in rows]
        coil('Plume spine',tint,spine,.74,5,False)
        for s in [-1,1]:
            for fix in range(1,5):
                # Hairline barbs pick up the warm light on the forward face.
                points=[]
                for i,(x,d,v,w,h) in enumerate(rows[1:-1]):
                    u=(i+1)/(len(rows)-1)
                    normal=Vector((rows[i+2][2]-rows[i][2],0,rows[i][0]-rows[i+2][0])).normalized()
                    f=s*(.16*fix+.13*sin(pi*u))
                    p=Vector((x,d+h*sqrt(1-f*f)*1.022,v))+normal*w*f
                    points.append((*p,.09+.42*sin(pi*u)))
                sweep('Iridescent ridge',mat if fix%2 else tint,points,1,5)
            for j in range(2,len(rows)-11,3):
                p=[]
                for i in range(11):
                    a=j+i
                    x,d,v,w,h=rows[a]
                    b=Vector(rows[a+1][:3])-Vector(rows[a-1][:3])
                    away=Vector((b.z,0,-b.x)).normalized()
                    f=i/10
                    position=Vector((x,d,v))+away*s*w*(.06+1.072*sin(f*1.98)) + Vector((0,h*(.7-.72*f),0))
                    p.append((*position,.14+1.57*sin(pi*f)))
                sweep('Frond',tint if (j+s)%4 else mat,p,1,6)
        # Smaller barbs on the underside curl away from the quill, visible
        # beneath the plumage when turning to take a bow.
        for s in [-1,1]:
            for j in range(3,len(rows)-8,2):
                p=[]
                for i in range(8):
                    a=i+j
                    x,d,v,w,h=rows[a]
                    b=Vector(rows[a+1][:3])-Vector(rows[a-1][:3])
                    away=Vector((b.z,0,-b.x)).normalized()
                    t=i/7
                    f=.095+.93*sin(t*1.22)
                    r=.97*sqrt(1-min(.99,f*f))+.16
                    position=Vector((x,d,v))+away*s*w*f + Vector((0,-h*r,0))
                    p.append((*position,.18+.91*sin(pi*t)))
                sweep('Barb',mat if (j+s)%6==0 else tint,p,1,5)
    plume([(14,-3,100,3,3),(9,-5,60,10,7),(18,-10,40,9,6),(39,-18,28,.3,.3)],brass,gilt)
    plume([(21,8,103,5,3),(37,3,67,14,8),(68,-14,58,17,12),(108,-48,65,14,9),
           (127,-69,99,12,8),(120,-66,158,9,6),(94,-79,192,.16,.14)],ink,violet)
    plume([(18,16,104,4,4),(27,17,62,12,11),(52,-8,32,15,11),(72,-35,26,10,8),(98,-63,43,.28,.22)],wine,fuchsia)
    plume([(21,26,101,4,3),(45,24,58,15,10),(73,13,49,16,12),(99,-7,60,9,7),(105,-12,85,.16,.16)],wine,fuchsia)
    plume([(19,4,97,3,2),(41,-19,49,10,7),(71,-41,38,11,9),(95,-59,43,10,7),
           (108,-76,69,.21,.17)],wine,fuchsia)
    plume([(47,-17,83,3,1),(84,-54,71,8,6),(115,-67,92,10,7),
           (130,-66,123,6,5),(115,-69,162,.18,.2)],ink,violet)
    plume([(24,29,106,4,3),(55,29,93,16,9),(86,18,107,18,11),(91,-4,136,12,7),(77,-23,156,.1,.1)],petrol,wave)
    plume([(26,22,103,2,2),(53,19,73,11,6),(92,1,72,14,8),(122,-14,98,14,9),(119,-27,139,10,7),(91,-28,173,.1,.1)],blue,violet)

chest=[(-6,1,202,19,18),(-7,1,215,24,22),(-9,0,225,57,31),(-10,0,237,68,35),
       (-6,0,258,62,39),(-2,0,272,57,40),(1,-1,300,47,33),(4,-2,321,38,28),
       (6,-3,337,37,25),(7,-3,355,45,31),(6,-2,379,60,39),(4,-5,407,65,45),
       (3,-7,434,67,46),(2,-8,449,53,32)]
def torso(x,v,s=1):
    deck=smooth(chest,3)
    for i,(c,d,y,w,h) in enumerate(deck):
        if y>=v:
            if i>0:
                a=deck[i-1]
                f=(v-a[2])/(y-a[2])
                c,d,_,w,h=[a[j]+f*(b-a[j]) for j,b in enumerate((c,d,y,w,h))]
            return (x,d+s*h*sqrt(max(.04,1-((x-c)/w)**2)),v)
    return (x,0,v)
def sewn(n,a,start,end,depth=4,thick=1.5,trims=(0,1),trim=gold):
    edgeA=[Vector(p) for p in smooth(start,4)]
    edgeB=[Vector(p) for p in smooth(end,4)]
    def P(i,u):
        return edgeA[i].lerp(edgeB[i],u)+Vector((0,sin(pi*u)*depth,0))
    obj=surface(n,a,[[pt(*P(i,j/8)) for j in range(9)] for i in range(len(edgeA))])
    for u in trims:coil(n+' • piping',trim,[P(i,u) for i in range(len(edgeA))],thick,7,False)
    return obj
def waist():
    part('Sway')
    def twist(x,d,v,t):
        fold=(.99*sin(14*t+v*.023)+.55*sin(21*t+v*.07))*(max(0,1-abs(v-340)/100)+.5)
        return x+fold*sin(t),d+fold*cos(t),v
    frac=lambda x,d,v:(v-311)/52
    fabric=body('Evening coat',blue,smooth(chest,3),50,warp=twist)
    weight(fabric,'Step',frac)
    dyed(fabric,blue,lambda i,p: blend(ink.diffuse_color,lapis.diffuse_color,
        .21+.18*cos((-p.x)*.32-p.z*.12)+.08*sin(p.z*.17+p.y*.15)))
    part('Step')
    body('Belt',glove,[(5,-3,331,38,27),(6,-3,335,39,27),(6,-3,342,42,28),(6,-3,347,44,31)],40)
    for v,w,h in [(331,38,26),(347,44,31)]:
        coil('Belt welt',gold,[(6+w*sin(a),-3+h*cos(a),v+9*cos(a+.28)) for a in [i*tau/46 for i in range(46)]],1.18)
    for s in (-1,1):
        x=9
        contour('Bowtie clasp',gold,[(x,35*s,332),(x+8,35*s,336),(x+17,33*s,332),
            (x+10,35*s,346),(x,35*s,356),(x-10,34*s,346),(x-14,34*s,333),(x-6,35*s,337)],1.6,True)
        jewel('Clasp',brass,x,36*s,346,8,15)
        jewel('Clasp • cabochon',rose if s>0 else topaz,x,39*s,346,6,11)
    links([(3,33,338),(-11,53,354),(-37,72,362),(-63,74,375)],14)
    links([(-55,65,371),(-73,91,405),(-118,86,454),(-112,67,444)],19)
    links([(-26,59,364),(-40,91,403),(-31,112,431),(-23,81,420)],15)
    links([(29,27,345),(40,75,398),(65,74,437),(81,21,461)],22)
    links([(22,27,346),(76,84,453),(63,107,489),(29,109,465),(12,67,428)],35)
    for s in (-1,1):
        links([(5,-36,337),(6+32*s,-84,383),(6+65*s,-95,404),(6+74*s,-63,412)],21)
    part('Fob')
    links([(-51,65,375),(-62,79,390)],4)
    astrolabe(-64,92,402,21)
    links([(-66,92,423),(-73,103,440)],4)
    jewel('Pendulum',gilt,-73,103,449,6,16)
    jewel('Kingfisher drop',topaz,-73,105,449,4,13)

def tailoring():
    part('Sway')
    # High collar, hand-folded lapels, and inset piped princess seams.
    body('Standing collar',ink,[(-6,-1,184,22,22),(-6,-1,209,22,24),(-6,-1,224,35,32)],40,
         warp=lambda x,d,v,a:(x,d,v+(12*cos(a)-5*sin(a))*(224-v)/40))
    coil('Collar',gilt,[(-6+22*sin(a),-1+22*cos(a),184+12*cos(a)-5*sin(a)) for a in [j*tau/48 for j in range(48)]],1.14)
    for s in (-1,1):
        x=7 if s>0 else -7
        def T(dx,v,off=3,side=1):
            x,d,v=torso(xval+dx*s,v,side)
            return x,d+side*off,v
        xval=0
        dl=6 if s>0 else -2
        sewn('Dress lapel',lapis,[T(15,207+dl),T(18,218+dl),T(38,234+dl),
             T(33,243+dl),T(51,246+dl),T(35,283),T(14,325)],
             [T(1,219+dl),T(13,229+dl),T(15,237+dl),T(15,242+dl),
              T(17,255+dl),T(11,292),T(14,325)],
             depth=3,thick=1.19,trims=(0,1))
        contour('Lapel braid',gilt,[T(41,252+dl,6),T(34,270,6),T(24,289,6),T(12,319,5)],.52)
        contour('Inset gold piping',gold,[T(58,249),T(46,273),T(35,291),
            T(18,318),T(7,337)],.81)
        for i in range(6):
            v=314-8*i
            ball('Flight stud',gilt,T(13+i*2.6,v,5),(1.37,1.37,1.4),9)
        sewn('Vent',ink,[T(23,222,1,-1),T(43,253,1,-1),T(33,289,1,-1),T(13,333,1,-1)],
                [T(48,232,1,-1),T(52,260,1,-1),T(44,292,1,-1),T(13,333,1,-1)],
                depth=-2,thick=.82,trims=(0,))
        contour('Back dart',gilt,[T(55,240,3,-1),T(34,255,3,-1),T(23,271,3,-1),T(5,279,3,-1)],.88)
        links([T(58,242,3,-1),T(34,273,7,-1),T(15,287,7,-1),T(2,295,4,-1)],15)
    for i in range(5):
        x,d,v=torso(0,257+12*i,-1)
        ball('Button',gold,(x,d-2,v),(1.86,1.64,2.02),9)
    star(0,-45,266,17,gilt,.87,8,-1)
    star(4,-43,296,6,gold,.87,4,-1)
    contour('Spine',gold,[(0,-43,266),(1,-44,286),(4,-37,308),(6,-30,337)],.75)
    # Rigid shoulder brooch and articulated folded epaulette on each side.
    for s in (-1,1):
        x,d,v=arms[s][0]
        begin=len(m.parts)
        k=str(s)
        part('Shoulder'+k)
        ball('Pad • shadow',ink,(x,d+2,v),(39,33,26))
        cut('Epaulette',blue,[(x,d,v-30,7,8),(x,d,v-28,13,11),(x,d,v-23,20,18),
            (x,d,v-7,37,31),(x,d,v-3,41,35),(x,d,v+3,42,35)])
        for y,w,r in [(v-6,39,1.95),(v-10,35,.75),(v+3,42,1.22)]:
            coil('Gilt band',gold,[(x+w*sin(q),d+w*.84*cos(q),y+3*sin(q*4)) for q in [i*tau/48 for i in range(48)]],r)
        for i in range(-9,10):
            a=s*pi/2+i*.115
            u=x+40*sin(a);w=d+34*cos(a);t=v+2+3*sin(a*4)
            sweep('Fringe',gilt if i%2 else brass,[(u,w,t,1.5),(u+3*s,w+cos(a),t+7,1.2),
                  (u+6*s,w+cos(a)*4,t+14,1.84)],k=6,steps=2)
        for a in range(7):
            q=tau*a/7
            contour('Petal',gold,[(x+12*sin(q),d+12*cos(q),v-29),
                (x+21*sin(q+.16),d+20*cos(q+.16),v-22),
                (x+33*sin(q+.08),d+28*cos(q+.08),v-12)],.89)
        jewel_mount(x,d+34,v-1,9,13)
        for j in (-1,1):
            contour('Mount',gold,[(x+12*j,d+33,v-16),(x+5*j,d+35,v-11),(x+11*j,d+37,v-3),(x+22*j,d+27,v-2),(x+21*j,d+27,v-6),(x+16*j,d+33,v-5)],1.35)
        jewel('Epaulette pendant',gold,x,d+34,v+22,6,14)
        jewel('Drop',rose,x,d+37,v+21,4,12)
        jewel('Garnet mount',gold,x,d-33,v+1,11,17)
        jewel('Garnet',rose,x,d-36,v+1,8,14)
        transform(begin,(x,d,v),-s*(12 if s<0 else 22),'Y')
    part('Sway')
    links([(-70,31,238),(-45,45,278),(-18,45,295),(6,45,311)],18,1.48)
    links([(-70,30,240),(-93,41,290),(-108,39,313),(-127,25,293),(-108,16,252)],26)
    links([(46,31,260),(53,27,309),(65,35,326),(80,37,310)],14)

def cravat():
    part('Stocks')
    for i,(x,y,d,w,h) in enumerate([(5,241,43,19,80),(0,236,50,24,59),(3,238,60,20,38)]):
        # Pressed pleats that open to the edge. Each ruffle has an ivory rolled edge.
        def edge(t,u):
            s=2*u-1
            a=s*2*pi+1.62+i*.7
            wave=sin(a+t*1.2)
            f=.27+.71*t
            return (x+w*f*s+7*sin(t*pi*.88)+t*6,
                    d+t*(6+8*wave-f*6*s*s)+4*sin(t*pi),
                    y+t*h+5*t*cos(a-t*.35)-12*t*s*s)
        rows=[[pt(*edge(r/12,c/32)) for c in range(33)] for r in range(13)]
        panel=surface('Silk jabot',silk,rows)
        dyed(panel,silk,lambda j,p:blend(cream.diffuse_color,silk.diffuse_color,.77+.2*sin(j%33*.52)))
        coil('Pearl hem',silk,[edge(1,c/42) for c in range(43)],.98,6,False)
        for s in (0,1):coil('Gold stitch',gilt,[edge(t/16,s) for t in range(17)],.56,6,False)
    jewel_mount(2,60,236,11,14)
    for s in (-1,1):
        pin('Neck chain',gold,(2,60,236),(s*24,23,212),1.4)
        pin('Neck chain',brass,(2,56,238),(s*26,26,219),.65)
        star(2+s*11,64,236,4,gilt,.87)

def sleeves():
    for s in [-1,1]:
        k=str(s)
        a,b,c=arms[s]
        part('Shoulder'+k)
        if s<0:
            path=[(*a,21,20),(-88,2,248,24,23),(-121,6,258,17,16),
                  (-131,7,259,20,18),(-147,9,257,14,14),(*b,15,16)]
            lower=[(*b,16,16),(-167,13,264,16,18),(-179,20,262,34,30),
                   (-187,28,255,42,36),(-205,45,235,36,28),(-216,55,217,24,23)]
            place=(-211,55,221)
        else:
            path=[(*a,20,17),(59,-2,282,21,19),(62,-3,306,18,16),
                  (78,0,321,13,13),(81,6,334,17,16),(*b,16,15)]
            lower=[(*b,15,16),(94,13,354,19,18),(112,32,362,36,28),
                   (127,45,360,49,38),(144,58,347,33,32),(164,67,328,20,19)]
            place=(158,69,332)
        def joint(x,d,v):
            return (x-b[0])*s/24+.25 if s<0 else (v-b[2])/29+.35
        jacket=sweep('Fitted sleeve',ink,path,4,22,spiral=.043)
        weight(jacket,'Elbow'+k,joint)
        ball('Sleeve joint',ink,b,(16,16,17))
        seams=[(x,d+r*.78,v+h*.4) for x,d,v,r,h in path]
        l=contour('Viennese braid',gold,seams,.83)
        weight(l,'Elbow'+k,joint)
        part('Elbow'+k)
        pin('Sleeve lining',glove,b,c,11)
        ball('Wrist',glove,c,(12,11,12))
        sleeve=sweep('Balloon sleeve',blue,lower,4,30,spiral=.078)
        def shadow(i,p):
            j,u=divmod(i,30)
            return blend(ink.diffuse_color,lapis.diffuse_color,.34+.3*sin(u*.419+1.4+j*.29)+.19*cos(u*1.24))
        dyed(sleeve,blue,shadow)
        def row(i,j,actor=sleeve):
            x,d,h=actor.data.vertices[i*30+j%30].co
            return (-x,d,centre-h)
        for i,r,a in [(10,1.26,gold),(11,.71,gilt),(13,.63,brass)]:
            coil('Braid',a,[row(i,j) for j in range(30)],r)
        for j in range(30):
            if j%5==0:
                coil('Slashed panel',brass,[row(i,j) for i in range(3,18)],.67,6,False)
                x,d,v=row(8,j)
                star(x,d,v,4,gold,.86)
        for j in range(0,30,3):
            ornament=[row(12,j),row(16,j+2),row(12,j+3)]
            contour('Cloth of gold',gold,ornament,.91)
        x,d,v=place
        # Gathered lace flouncing from the glove to the hanging sash.
        axis=Vector(c)-Vector(b)
        axis.normalize()
        axisD=Vector((0,1,0)).cross(axis).normalized()
        axisN=axis.cross(axisD).normalized()
        def ruffle(t,q):
            flower=1+.22*t*sin(q*9)
            p=Vector(place)+(cos(q)*axisD+sin(q)*axisN)*(17+t*11)*flower
            p+=axis*(26*t-11+6*cos(q*9)*t*t)
            return tuple(p)
        surface('Cuff',silk,[[pt(*ruffle(i/6,tau*j/72)) for j in range(73)] for i in range(7)])
        coil('Lace edge',cream,[ruffle(1,tau*i/90) for i in range(90)],.92,6)
        for u,h in [(.08,1.08),(.17,1.03)]:
            coil('Wrist braid',gold,[ruffle(u,tau*i/60) for i in range(60)],h,6)
        pin('Glove throat',glove,c,(x+6*s,d+5,v-3),10.9)
        for j in [0,5]:
            ring=Vector(c)-axis*j
            coil('Bangle',gold,[tuple(ring+(cos(t)*axisD+sin(t)*axisN)*12.3) for t in [i*tau/30 for i in range(30)]],1.13,7)
    # The cape chains on the right need to follow the forearm when it rises.
    part('Sway')
    for obj in m.parts:
        if not obj.name.startswith('Trace chain') or obj.vertex_groups[0].name!='Sway':continue
        vx=[-v.co.x for v in obj.data.vertices]
        if max(vx)>75:weight(obj,'Shoulder1',lambda x,d,v:(x-42)/28)
        elif min(vx)<-95:weight(obj,'Shoulder-1',lambda x,d,v:(-x-70)/36)

digits={
-1:[
    [(-241,82,187),(-237,95,178),(-221,109,168),(-210,111,168)],
    [(-255,89,159),(-260,92,139),(-257,95,125),(-248,97,110)],
    [(-254,98,159),(-239,108,143),(-232,122,132),(-221,131,122)],
    [(-251,101,167),(-234,118,156),(-223,132,152),(-210,146,150)],
    [(-249,100,174),(-242,115,169),(-235,133,166),(-228,137,161)]],
1:[
    [(194,70,314),(189,76,302),(184,88,299),(174,94,298)],
    [(217,76,302),(226,83,288),(226,91,277),(231,99,262)],
    [(215,82,298),(206,96,277),(198,104,271),(187,111,264)],
    [(211,86,303),(197,105,293),(187,119,288),(176,126,288)],
    [(205,87,311),(195,105,305),(185,119,305),(176,123,307)]]}
# The lower hand comes out towards the balcony so its fingertips clear
# the streamers of the nearer arm in profile.
def reach(x,d,v):return x,d+36,v
digits[1]=[[reach(*p) for p in row] for row in digits[1]]

def hands():
    for s in [-1,1]:
        k=str(s)
        part('Wrist'+k)
        wrist=arms[s][2]
        if s<0:
            palm=[(*wrist,10,10),(-253,72,194,13,12),(-254,84,178,14,11),
                  (-254,92,164,10,13),(-254,93,157,7,8)]
            details=[(-246,76,204),(-262,80,184),(-258,96,166)]
        else:
            palm=[(*wrist,11,10),(194,97,323,12,11),(204,105,314,13,13),(209,117,304,13,11),(213,120,299,8,7)]
            details=[(181,96,320),(200,114,325),(211,124,309)]
        sweep('Court glove',glove,palm,k=20)
        contour('Frog',gold,details,.91)
        jewel('Sleeve link',gilt,*details[1],4,6)
        for finger,joints in enumerate(digits[s]):
            r=[4.4,4.1,4.15,3.41,2.94][finger]
            part('Wrist'+k)
            pin('Metacarpal',glove,palm[2][:3],joints[0],r*1.07,10)
            part('Finger'+k+'.'+str(finger))
            ball('Knuckle',shoe,joints[0],(r,r,r),11)
            t=Vector(joints[-1])-Vector(joints[-2])
            end=tuple(Vector(joints[-1])-t*.27)
            sweep('Lambskin',glove,[(*joints[0],r),(*joints[1],r*.85),(*joints[2],r*.75),(*end,r*.51)],k=11)
            for i in [1,2]:
                a=Vector(joints[i-1]).lerp(Vector(joints[i]),.94)
                b=Vector(joints[i]).lerp(Vector(joints[i+1]),.1)
                pin('Gold band',gold,a,b,r*(1.02 if i==1 else .89))
            contour('Gold braid',gold,[(x,d+r*(1-i*.135),v) for i,(x,d,v) in enumerate(joints[:3])],.58)
            sweep('Fingertip',gold,[(*joints[-2],r*.8),(*end,r*.51),(*joints[-1],.17)],k=10)

def silkwork(n,mat,path,palette,*,hem=None,fall=0,step=5,beads=0,stitch=.8,braid=False,stars=False,pleat=1.):
    """Ribbon drafted along its center seam. Width is measured across the
    tangent, so a tightly curled tip still has two separate rolled edges.
    The turn in the fifth column is the twist of the cloth about that seam."""
    samples=smooth(path,step)
    k=max(12,round(12*pleat))
    length=len(samples)-1
    table=[]
    starts=len(m.parts)
    for i,(x,d,v,w,turn) in enumerate(samples):
        z=i/length
        diff=Vector(samples[min(i+1,length)][:3])-Vector(samples[max(i-1,0)][:3])
        tangent=diff.normalized()
        right=Vector((diff.z,0,-diff.x)).normalized()
        front=tangent.cross(right).normalized()
        pos=Vector((x,d,v))
        w=max(.3,w)
        a=radians(turn)
        across=cos(a)*right+sin(a)*front
        face=-sin(a)*right+cos(a)*front
        table.append((z,pos,w,across,face,tangent))
    def place(i,u,over=0):
        t,p,w,h,b,norm=table[i]
        phi=u*pi*1.61*pleat+t*6
        fold=(.13*sin(phi)+.19*(1-u*u)+.038*cos(phi*2)-.08*cos(u*1.5*pi-t*5))
        offset=norm*(w*.078*abs(u)**2*sin(t*tau*1.47+u))
        return tuple(p+u*h*w+b*(w*fold+over)+offset)
    obj=surface(n,mat,[[pt(*place(i,2*j/k-1)) for j in range(k+1)] for i in range(length+1)])
    stops=[(t,color(c)) for t,c in palette]
    def thread(i,p):
        v,u=divmod(i,k+1)
        t=v/length
        u=2*u/k-1
        gleam=.93+.26*cos(u*pi*1.66*pleat+t*6)+.114*sin(u*8.1-t*14)
        c=gradient(stops,t+.041*u+.033*sin(t*tau*2+u*4))
        return [min(1,x*gleam) for x in c]
    dyed(obj,mat,thread)
    if stitch:
        for s in [-1,1]:
            coil('Gilt piping',gold,[place(i,s) for i in range(length+1)],stitch,6,False)
            if braid:coil('Second line',gilt,[place(i,s*.82,.26) for i in range(length+1)],.59,5,False)
    if stars:
        for i in range(9):
            u=rng.uniform(-.84,.84)
            t=rng.uniform(.24,.88)
            pos=place(int(t*length),u,1.44)
            star(*pos,rng.uniform(1.3,4.21),gilt,.73)
    if braid and not beads:
        # Scattered gold embroidery dotted with little asterisms.
        sign=-1 if n in ('Train 03','Train 10') else 1
        for p in (.28,.61):
            a=round(p*length)
            k0=round(.23*length)
            for edge in [-1,1]:
                scroll=[]
                for j in range(k0):
                    f=j/(k0-1)
                    u=.39*cos(f*pi)+edge*sin(pi*f)*(.18+.12*cos(tau*f))
                    scroll.append(place(a+j,u,sign*.58))
                coil('Vesper',gilt,scroll,.52,5,False)
            for j,r in [(0,4.2),(k0//2,5.2),(k0-1,4)]:
                offset=(.39,0,-.39)[0 if j==0 else 2 if j==k0-1 else 1]
                star(*place(a+j,offset,sign),r,gilt,.67,4,sign)
    if braid:
        for i in range(4,length-3,2):
            u=sin(2.41*i)*.78
            dot=place(i,u,.2)
            r=.89 if i%3 else 1.23
            ball('Stardust',gilt,dot,(r,r,r),6)
    if beads:
        # Filigree follows the selvedge instead of floating above a flat cloth.
        for s in (-1,1):
            axis=[place(i,s*( .62+.19*sin(i*.61)),.91) for i in range(6,length-3)]
            coil('Vine',gold,axis,.63,5,False)
        # Deliberately wrap the emblem around either side of the cloth.
        # Taking an orthogonal tangent plane here leaves the tips floating.
        i=round(length*.765)
        extent=max(7,min(22,table[i][2]*.65))
        pitch=max(.1,(table[i+1][1]-table[i-1][1]).length*.5)
        def sew(x,y,offset=.6):
            z=min(length-.01,max(0,i+y*extent/pitch))
            first=int(z)
            p=[Vector(place(j,max(-.93,min(.93,x*extent/table[j][2])),offset)) for j in [first,first+1]]
            return tuple(p[0].lerp(p[1],z-first))
        for scale,r in [(1.21,.5),(.94,1.16)]:
            ring=[sew(scale*sin(q*.5*tau/16),scale*cos(q*.5*tau/16),.05) for q in range(32)]
            coil('Sidereal',gold,ring,r)
        for j in range(8):
            q=tau*j/8
            w=1.57 if j%2==0 else .7
            # A pinched leaf with a raised midrib catches the footlights.
            centers=[0,.15,.37,.67,1.]
            mesh=[]
            for along,broad in zip(centers,[.116,.104,.065,.04,.002]):
                row=[]
                for dx,h in [(-broad,0),(0,1.25*(1-along)),(broad,0)]:
                    row.append(pt(*sew(dx*cos(q)+along*w*sin(q),-dx*sin(q)+along*w*cos(q),h)))
                mesh.append(row)
            surface('Sunburst',gilt,mesh)
            if j%2==1:ball('Seed pearl',gilt,sew(1.075*sin(q),1.075*cos(q)),(1.,1.,1.),6)
        ball('Star heart',gilt,sew(0,0),(3.1,3.1,3.1),8)
    if hem:
        for obj in m.parts[starts:]:
            weight(obj,hem,lambda x,d,v:max(0,min(1,(v-fall+52)/112)))
    return place,length
def tassel(p,w,h,mat):
    x,d,v=p
    length=h*.18
    body('Tassel',mat,[(x,d,v+length,w*.28,w*.28),(x,d,v+.38*h,w*.57,w*.57),
        (x,d,v+h,w,w),(x,d,v+h+1,w*.76,w*.75)],24,warp=lambda x,d,v,t:(x+.76*sin(t*8),d+.86*cos(t*8),v+.85*sin(t*4)))
    lathe=[(x,d,v+z*length,r*w,r*w) for z,r in [(0,.19),(.23,.43),(.41,.52),(.7,.34),(1,.46),(1.27,.45)]]
    body('Tassel • gilt cap',gold,lathe,16)
    for j in range(9):
        q=tau*j/9
        contour('Silk threads',mat,[(x+w*r*sin(q),d+w*r*cos(q),v+h*a) for a,r in [(.23,.28),(.65,.78),(1+rng.uniform(-.11,.05),1)]],.82)
def drop(p,length):
    x,d,v=p
    links([(x,d,v),(x,d,v+length/3)],3,1.3)
    star(x,d,v+length*.66,length*.41,gold,.44)
    ball('Gleam',gilt,(x,d+1,v+length*.66),(2,1.61,2),9)

sky=[(0,'184061'),(.34,'2583a7'),(.6,'74c2d9'),(.83,'afdce5'),(1,'fee4b0')]
candle=[(0,'dfb882'),(.25,'fff1d9'),(.52,'eed3c4'),(.7,'e0b7bc'),(.87,'fff1d6'),(1,'e28956')]
orchid=[(0,'4a1448'),(.3,'ac1b61'),(.59,'e23777'),(.78,'ff795a'),(.87,'efa343'),(1,'ba2059')]
frost=[(0,'241936'),(.29,'392b61'),(.61,'635793'),(.85,'bea3cb'),(1,'ffe5b9')]
navy=[(0,'151028'),(.5,'25234a'),(.73,'34295a'),(1,'4a3576')]
def rigging():
    for s in (-1,1):
        k=str(s); part('Cuff'+k)
        if s<0:
            band=[(-217,48,217,10,-20),(-221,52,256,20,-25),(-235,52,300,25,-12),
                  (-211,72,329,28,-22),(-181,103,366,18,-49),(-161,128,393,16,-24),
                  (-179,136,422,9,-6),(-183,149,442,.3,23)]
            ribbon=[(-208,53,221,5,10),(-201,76,263,15,-25),(-201,102,306,24,-22),
                    (-173,124,338,19,-9),(-158,146,367,19,9),(-158,158,393,8,-31),
                    (-179,155,417,4,4),(-186,174,434,.3,-53)]
            start=(-229,59,236)
            jewelY=416
        else:
            band=[(162,64,332,14,-13),(183,52,365,18,-46),(189,33,413,26,-15),
                  (181,35,443,25,5),(170,38,482,17,57),(189,50,515,26,24),
                  (202,56,546,12,-47),(191,48,597,.2,-45)]
            ribbon=[(155,70,329,9,-3),(157,80,384,25,24),(143,70,428,31,-14),
                    (121,67,474,31,-53),(159,85,507,23,2),(196,85,529,11,-36),
                    (208,77,552,5,-23),(195,68,583,.2,-50)]
            start=(181,51,348)
            jewelY=461
        hem='Ribbon'+k; division=322 if s<0 else 458
        silkwork('Honiton lace',silk,band,candle,pleat=1.56,hem=hem,fall=division,stitch=.88)
        silkwork('Cascade',wave,ribbon,sky,pleat=1.38,hem=hem,fall=division,stitch=.63,stars=True)
        if s<0:
            cable=contour('Silver cord',wave,[(-204,43,224),(-188,66,288),(-158,59,335),(-128,43,343),(-106,28,296),(-99,17,252)],1.66)
            weight(cable,'Shoulder-1',lambda x,d,v:(x+178)/68)
            cable=contour('Silver cord',petrol,[(-207,48,228),(-190,70,284),(-173,61,333),(-124,45,341),(-105,25,301),(-101,17,254)],.8)
            weight(cable,'Shoulder-1',lambda x,d,v:(x+178)/68)
        part('Handweight'+k)
        x,d,v=start
        y=jewelY
        depth=133 if s<0 else 4
        end=x+(-6 if s<0 else 37)
        links([start,(.5*(x+end),.5*(depth+d),(v+y)*.5),(end,depth,y-(15 if s<0 else 5))],25 if s<0 else 14,1.42)
        if s<0:
            astrolabe(end,depth+1,y,13)
            y+=17
        tassel((end,depth+3,y),10 if s<0 else 8,69 if s<0 else 52,fuchsia)
        part('Sash'+k)
        if s<0:
            path=[(-82,-21,238,17,0),(-82,-47,317,20,28),(-101,-66,356,19,40),
                  (-125,-51,392,33,12),(-168,-29,430,15,-24),(-195,-27,460,12,14),(-199,-29,477,.3,82)]
        else:
            path=[(46,-22,250,15,0),(50,-43,320,14,-13),(66,-34,364,17,-17),
                  (83,-33,413,14,12),(110,-39,465,24,0),(130,-36,486,15,-17),(137,-38,502,.2,-72)]
        first=len(m.parts)
        silkwork('Ribbon of the order',fuchsia,path,[(0,'671142'),(.44,'9c195c'),(.76,'d34294'),(1,'ea9b62')],stitch=.78,stars=True)
        tassel(path[-1][:3],10,54,petrol)
        # Caught between the upper and lower skirts, the tasseled ends
        # travel with the fabric while the shoulder stays free to turn.
        for strip in m.parts[first:]:
            weight(strip,'Train'+str((s+1)//2),lambda x,d,v:min(.93,max(0,(v-355)/153)))

def trousers():
    for s in [-1,1]:
        # The bent leg angles forward then folds back in profile. The
        # shins pass on opposite sides with room for the turned boot cuffs.
        k=str(s)
        part('Hip'+k)
        if s<0:
            thigh=[(-25,1,404,34,37),(-30,15,453,31,34),(-36,47,505,25,29),
                (-30,65,553,23,28),(-35,78,590,19,23),(-34,79,603,20,21),(-33,69,617,18,20)]
            calf=[(-34,77,600,19,20),(-35,59,632,20,24),(-34,42,657,19,24),
                (-35,15,686,16,19),(-34,-24,734,12.8,14),(-32,-41,759,12.7,13)]
        else:
            thigh=[(27,-5,406,34,38),(28,2,440,31,36),(25,10,479,27,33),
                (18,19,534,24,29),(13,20,595,20,21),(15,19,624,19,19),(16,17,639,17,18)]
            calf=[(15,18,628,18,20),(16,16,659,21,23),(14,14,696,20,25),(12,15,737,19,20),
                (9,19,781,13.7,15),(12,27,817,12,13),(12,28,838,13,13)]
        upper=sweep('Satin breeches',legging,thigh,k=26,steps=4,spiral=.016)
        weight(upper,'Step',lambda x,d,v:(457-v)/67)
        def piping(path,mat,r,side):
            seam=[(x+w*sin(side),d+h*cos(side),v) for x,d,v,w,h in path]
            contour('Princess seam',mat,seam,r)
        for b in [s*1.32,-s*1.31,s*.56]:piping(thigh,stocking,1,b)
        part('Knee'+k)
        ball('Knee',legging,calf[0][:3],(18.5,19.5,19.7))
        leg=sweep('Stocking',stocking,calf,k=25,steps=5,spiral=.021)
        dyed(leg,stocking,lambda i,p:blend(legging.diffuse_color,stocking.diffuse_color,.46+.45*cos(i%25*.96+p.z*.013)))
        for b in [s*1.45,-s*1.4,-s*.42]:
            piping(calf,legging,.89,b)
        if s<0:
            contour('Arabesque',gold,[(-53,65,631),(-35,70,656),(-38,48,672),(-47,30,682),(-42,35,672)],.98)
        else:
            contour('Arabesque',gold,[(1,31,640),(-4,27,668),(-1,32,694),(9,36,718),(15,37,697),(7,41,688),(4,38,697)],.87)
            star(9,41,712,7,gilt)
        part('Hip'+k)
        for j in [1,-1]:
            rows=smooth(thigh,4)
            vec=[]
            for index,(x,d,v,w,h) in enumerate(rows):
                u=index/(len(rows)-1)
                a=(u-.57)*2.87+j*.34*sin(u*pi)+s*.38
                vec.append((x+(w+1)*sin(a),d+(h+3)*cos(a),v))
            coil('Gold lace',gold,vec,.94,6,False)
        x,d,v,w,h=thigh[2]
        star(x,d+h+2,v+14,12,gilt,.7,6)
        part('Ankle'+k)
        x,d,v=calf[-1][:3]
        # A scalloped, turned-down boot collar with gilded darts and a
        # sharp toe. The heel and sole have a different profile at the back.
        f=1 if s>0 else .78
        def P(a,b,c):return x+a*.94,d+f*b,v+f*c
        def bootwarp(xx,dd,vv,t):
            return xx,dd,vv+f*(6*cos(t)+9*cos(4*t+.3))
        def rows(data):
            return [(*P(a,b,c),w,f*h) for a,b,c,w,h in data]
        body('Boot crown',shoe,rows([(0,-1,-25,13,17),(0,-1,-14,18,21),(0,0,0,21,24),(0,1,9,19,21),(0,2,14,17,19)]),40,bootwarp)
        for z,w,h,r,mat in [(4,21,24,2.3,gold),(8,20,22,.74,gilt),(-21,14,17,.85,gold)]:
            coil('Cuff braid',mat,[bootwarp(*P(w*sin(t),h*cos(t),z),t) for t in [i*tau/54 for i in range(54)]],r)
        jewel('Inlaid gold',gilt,*P(0,22,2),3,8)
        cut('Dancing shoe',shoe,rows([(0,0,-7,15,15),(1,1,17,13,17),(3,1,37,13,15),
            (1,-2,54,17,19),(2,-2,73,16,19),(2,4,94,14,14),
            (1,10,116,19,13),(-1,14,133,17,10),(-2,17,149,11,7),(-2,19,166,.4,.6)]))
        cut('Heel',glove,rows([(0,-15,37,9,5),(0,-23,50,10,9),(0,-28,56,9,10),(-1,-20,69,10,10),(0,-11,84,8,4)]))
        for j in [-1,1]:
            contour('Heel counter',gold,[P(j*u,b,c) for u,b,c in [(14,1,29),(11,-22,51),(3,-37,54),(10,-19,76),(11,-6,89),(18,9,116),(11,20,146),(-1,20,166)]],.97)
            contour('Pointe',gold,[P(j*15,16,106),P(j*13,22,120),P(0,24,131),P(j*4,25,137),P(j*7,22,128)],1.23)
            contour('Shoe scroll',gold,[P(j*9,16,33),P(j*13,17,53),P(0,20,65),P(j*9,19,78),P(0,19,86)],.98)
            contour('Piping at heel',gold,[P(14*j,-12,14),P(12*j,-17,30),P(7*j,-28,44),P(0,-39,55),
                  P(8*j,-29,67),P(9*j,-20,72),P(0,-11,86)],1.06)
            contour('Gold welt',brass,[P(0,-11,86),P(11*j,-5,108),P(12*j,6,131),P(7*j,12,148),P(-2,19,166)],1.4)
        star(*P(0,-38,55),8,gilt,.76)
        star(*P(0,21,65),16,gilt,.49)
        jewel('Sapphire',topaz,*P(0,23,65),2,4)
        star(*P(-1,25,125),9,gilt,.67,4)

def train():
    # Each strip lives on its own pair of bones. The inspection camera can
    # orbit all the way behind the performer, so the train is fully lined.
    indigo=[(0,'1a142a'),(.34,'24193e'),(.76,'39336a'),(1,'684675')]
    sunset=[(0,'53122b'),(.3,'a91f68'),(.52,'f04791'),(.7,'ffc16d'),(.87,'f69e77'),(1,'911153')]
    train=[
        # tips of the two outer swallowtails
        (blue,navy,[(-10,35,360,9,4),(-52,68,418,26,12),(-100,84,476,27,34),
          (-154,35,535,26,21),(-223,-16,574,30,13),(-272,-54,622,34,1),
          (-289,-85,670,25,-16),(-279,-113,712,17,-36),(-265,-139,763,.26,-51)],'gold'),
        (blue,navy,[(24,29,356,18,-17),(50,50,411,21,-15),(79,25,458,27,-1),
          (108,12,512,23,16),(146,5,566,29,12),(197,-37,603,23,24),
          (222,-93,639,16,-12),(223,-131,704,.28,-34)],'gold'),
        # Piped brocade and the side of the silk visible behind the legs
        (blue,indigo,[(-12,-34,350,18,3),(-55,-83,406,31,-12),(-115,-123,476,35,22),
          (-150,-86,539,39,22),(-166,-82,614,41,3),(-201,-119,689,42,14),
          (-216,-121,738,33,-19),(-206,-118,817,.29,-41)],'gold'),
        (fuchsia,[(0,'611848'),(.3,'b51d5d'),(.57,'ff8868'),(.71,'99567e'),(.84,'37366d'),(1,'485885')],
         [(21,-43,351,18,-6),(39,-117,415,22,-7),(48,-155,483,31,-13),
          (57,-161,542,36,-2),(75,-159,610,33,27),(102,-155,658,34,-8),
          (113,-142,725,30,-17),(81,-110,793,25,28),(81,-91,868,0.33,46)],'star'),
        # Front panels in warm ivory and plum. The lining catches amber footlights.
        (silk,candle,[(0,42,363,6,-12),(-24,76,422,14,-4),(-57,119,474,22,-26),
          (-90,112,544,27,-18),(-82,110,607,24,37),(-129,62,678,29,1),
          (-152,43,746,26,-45),(-136,16,796,25,22),(-109,13,831,19,46),
          (-95,14,889,0.3,19)],'star'),
        (fuchsia,orchid,[(10,44,374,7,7),(27,73,438,13,4),(50,83,494,19,13),
          (57,84,551,24,31),(88,73,607,27,-23),(153,52,657,38,-12),
          (191,31,714,29,22),(189,6,759,30,25),(159,-20,802,19,19),
          (165,-43,854,0.28,-8)],'star'),
        # Long folds below the lining, with knotted pendants
        (wine,orchid,[(-19,-31,376,15,8),(-47,-55,422,32,18),(-81,-57,518,32,18),
          (-87,-63,602,32,-9),(-106,-58,666,21,-12),(-96,-52,734,.42,-20)],'rose'),
        (petrol,sky,[(10,-34,386,14,-3),(19,-56,444,21,3),(19,-73,511,28,-8),
          (42,-74,592,31,-8),(61,-83,643,35,-12),(89,-79,714,0.27,-44)],'blue'),
        # Embroidered underdress on the left, reflected light on the right
        (lapis,frost,[(-55,7,402,9,6),(-100,9,464,28,19),(-119,-16,526,29,11),
          (-134,-20,588,38,-16),(-152,-30,668,39,29),(-162,-28,729,13,-7),
          (-161,-26,765,0.52,-19)],''),
        (silk,sunset,[(62,10,405,7,12),(81,-18,468,12,11),(72,-20,551,20,-17),
          (85,-24,635,32,-8),(105,-43,681,28,-28),(151,-71,702,0.4,-17)],''),
        # Back center skirt and loose side pleat
        (silk,candle,[(1,-43,352,8,-3),(-34,-129,429,23,-14),(-44,-174,519,36,18),
          (-63,-171,610,30,-11),(-102,-164,684,30,14),(-127,-128,753,0.31,-18)],'star'),
        (blue,indigo,[(23,-42,364,6,-5),(73,-82,432,31,-3),(104,-97,504,34,11),
          (123,-97,554,37,7),(144,-119,622,38,-8),(152,-98,687,28,29),
          (143,-74,742,0.37,-24)],'gold')
    ]
    seams=[]
    for i,(a,colors,path,tidy) in enumerate(train):
        tag=str(i)
        part('Train'+tag)
        seams.append(silkwork('Train %02d'%i,a,path,colors,hem='Hem'+tag,fall=619,step=6,pleat=1.19,stars=True,
                 beads=tidy=='gold',stitch=1.63 if tidy=='gold' else 1.07,braid=tidy in ('star','gold')))
        part('Hem'+tag)
        pos=path[-1][:3]
        if tidy in ('gold','star'):drop(pos,48 if i<3 else 38)
        if tidy in ('rose','blue'):tassel(pos,13,74 if i==6 else 62,fuchsia if tidy=='rose' else petrol)
    # Bias-cut gores between the long tails. Follow the opening and
    # closing of both adjacent seams, right down to their swinging hems.
    for left,right,reachA,reachB in [(2,10,.63,.61),(3,11,.53,.74),
                                       (2,8,.63,.65),(9,11,.65,.74)]:
        def fit(strip,t,u):
            f,count=seams[strip]
            s=t*count
            i=int(s)
            return Vector(f(i,u)).lerp(Vector(f(i+1,u)),s-i)
        shapes=[]
        steps=14
        part('Train'+str(left))
        for j in range(27):
            t=j/26
            a=fit(left,t*reachA,1)
            b=fit(right,t*reachB,-1)
            row=[]
            for z in range(steps+1):
                u=z/steps
                shift=sin(u*pi)*sin(t*pi*.77)
                x,d,v=a.lerp(b,u)
                d+=shift*(12+4*cos(u*5*pi+t*3))
                v+=shift*(t**2*34)
                row.append(pt(x,d,v))
            shapes.append(row)
        obj=surface('Lined gore',lapis,shapes)
        dyed(obj,lapis,lambda i,p:blend(ink.diffuse_color,violet.diffuse_color,
             .23+.11*sin(i%(steps+1)*1.47+p.z*.023)+.08*cos(p.z*.01)))
        for strip in [left,right]:
            for end in ['Train','Hem']:
                n=end+str(strip)
                group=obj.vertex_groups.get(n) or obj.vertex_groups.new(name=n)
                for v in obj.data.vertices:
                    u=(v.index%(steps+1))/steps
                    h=max(0,min(1,(512-v.co.z-619+52)/112))
                    w=(1-u if strip==left else u)*(h if end=='Hem' else 1-h)
                    group.add([v.index],w,'REPLACE')
    part('Train10')
    links([(8,-38,352),(6,-70,365),(1,-95,380)],13)
    first=len(m.parts)
    jewel('Rear cascade',gilt,1,-120,411,8,41)
    jewel('Drop',topaz,1,-123,411,5,37)
    star(1,-124,374,11,gilt,.45)
    transform(first,(1,-120,411),-40,'X')

def recital():
    skeleton()
    for name in ('mask','hair','tricorn','feathers','waist','tailoring','cravat','sleeves','hands','trousers','train','rigging'):
        if name in globals():globals()[name]()
    m.rig()
    for s in [-1,1]:
        for i,chain in enumerate(digits[s]):
            m.armature.pose.bones[f'Finger{s}.{i}']['tip']=tuple(pt(*chain[-1]))
    m.armature.pose.bones['Ankle1']['tip']=tuple(pt(10.12,47,1004))
    m.armature.animation_data.action.name='Conduct • eight beats'
    print('Conductor',len(m.parts),'parts',len(m.bones),'bones',sum(len(p.data.vertices) for p in m.parts),'vertices')
    scene=m.scene
    scene.world.color=(.22,.19,.25)
    lights=[(name,xyz,power*gain,tint) for (name,xyz,power,tint),gain in zip(RESCUE_LIGHTS,(1.31,.58,.84,1.05,1.15,1.16))]
    m.studio(1080,beauty=(0,1,0),lights=lights)
    if '--proof' in args:
        camera=scene.camera
        scene.cycles.samples=10
        scene.render.use_persistent_data=True
        scene.render.film_transparent=False
        scene.view_settings.exposure=-.04
        scene.world.use_nodes=True
        nt=scene.world.node_tree
        background=nt.nodes['Background']
        mix=nt.nodes.new('ShaderNodeMixRGB')
        mix.inputs[1].default_value=(.28,.234,.31,1)
        mix.inputs[2].default_value=(2.7,2.23,1.98,1)
        nt.links.new(nt.nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray'],mix.inputs[0])
        nt.links.new(mix.outputs[0],background.inputs[0])
        origin=Vector((0,0,0))
        camera.data.ortho_scale=1024
        scene.render.resolution_x=672
        scene.render.resolution_y=1024
        views=[('front',0,1),('profile',pi*.5,1),('back',pi,1)]
        if '--head' in args:
            camera.data.ortho_scale=318
            origin=pt(-3,0,145)
            scene.render.resolution_x=640
            scene.render.resolution_y=640
            views=[('mask',0,1),('ear',pi*.5,1),('nape',pi,1),('cheek',-.62,1)]
        if '--portrait' in args:
            camera.data.ortho_scale=400
            origin=pt(-8,0,195)
            scene.render.resolution_x=736
            scene.render.resolution_y=736
            views=[('gaze',0,1),('stock',.59,1),('collar',-2.8,1)]
        if '--torso' in args:
            camera.data.ortho_scale=745
            origin=pt(-21,0,303)
            scene.render.resolution_x=1024
            scene.render.resolution_y=839
            views=[('bow',0,1),('tie',.97,1),('tails',pi,1)]
        if '--dance' in args:
            camera.data.ortho_scale=1190
            scene.render.resolution_x=705
            scene.render.resolution_y=822
            views=[('beat'+str(i),q,i) for i,q in [(7,.27),(13,-.4),(20,1.31),(29,.2),(37,-.74),(47,2.6),(60,0),(67,.5),(83,0)]]
        if '--single' in args:views=views[:1]
        for name,theta,frame in views:
            scene.frame_set(frame)
            direction=Vector((sin(theta),cos(theta),0))
            camera.location=origin+direction*2500
            camera.rotation_euler=(-direction).to_track_quat('-Z','Y').to_euler()
            scene.render.filepath=str(BUILD/('maestro-'+name+'.png'))
            bpy.ops.render.render(write_still=True)
    if '--draft' not in args:
        m.scene.frame_set(1)
        m.export(folder,24,frame_step=1,finishes=finishes)

recital()
