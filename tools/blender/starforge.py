"""The Siege of Cygni. Model sheets in docs/art/nova-striker.

Blender 5.1
blender -b -t 8 --python-exit-code 5 -P tools/blender/starforge.py -- bomber --proof
Then run the same command with --web --export to bake the skin and GLB.

The designs use top-view coordinates. X goes right, d goes to the nose,
h is height. The crown, cheek joints and belly are separate overlapping
surfaces so the wings and cannons can move without stretching the enamel.
"""
from pathlib import Path
from math import pi,tau,cos,sin,atan2,radians,degrees,sqrt,acos,asin,exp
import sys
from mathutils import Matrix,Vector,Quaternion
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import Model,bpy,BUILD,color
from turning import X,D,V,workshop

args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []

low='--web' in args
def P(x,d,h):return Vector((x,-d,h))
def xyz(p):return p.x,-p.y,p.z
def part(bone):m.active=bone
def clamp(t,a=0,b=1):return max(a,min(b,t))
def ease(a,b,t):
    u=clamp((t-a)/(b-a))
    return u*u*(3-2*u)
def signed(x,q):return (-1 if x<0 else 1)*abs(x)**q

def curve(keys):
    slopes=[(v-y)/(u-x) for (x,y),(u,v) in zip(keys,keys[1:])]
    tangents=[slopes[0]]+[2*a*b/(a+b) if a*b>0 else 0 for a,b in zip(slopes,slopes[1:])]+[slopes[-1]]
    def sample(t):
        for i,((a,b),(c,d)) in enumerate(zip(keys,keys[1:])):
            if t>c:continue
            u=clamp((t-a)/(c-a))
            return b+(d-b)*u*u*(3-2*u)+(c-a)*u*(u-1)*((u-1)*tangents[i]+u*tangents[i+1])
        return keys[-1][1]
    return sample

def series(stations):
    return [curve([(s[0],s[j]) for s in stations]) for j in range(1,len(stations[0]))]

def rotation(axis,deg):
    return Matrix.Rotation(radians(deg),3,axis)
def about(p,a):
    return Matrix.Translation(p) @ a.to_4x4() @ Matrix.Translation(-Vector(p))


def spindle(label,mat,a,b,stations,n=32):
    # Rolled shoulders, seams and ferrules in a local lathe frame.
    p=P(*a)
    v=P(*b)-p
    o=v.orthogonal().normalized()
    q=v.normalized().cross(o)
    rings=[]
    for k,r in stations:
        rings.append([p+v*k+r*(o*cos(i*tau/n)+q*sin(i*tau/n)) for i in range(n)])
    return m.loft(label,mat,rings,smooth=True)
def cap(label,mat,a,b,lo,hi,r,r2=None,n=32):
    h=r if r2 is None else r2
    f=min(.066,(hi-lo)*.34)
    return spindle(label,mat,a,b,[(lo,r*.925),(lo+.31*f,r*.978),(lo+f,r),
        (hi-f,h),(hi-.31*f,h*.978),(hi,h*.925)],n)
def rounded(label,mat,c,rx,rd,rv,n=32,k=18):
    return m.loft(label,mat,[[P(c[0]+rx*cos(t)*cos(i*tau/n),c[1]+rd*cos(t)*sin(i*tau/n),c[2]+rv*sin(t))
        for i in range(n)] for t in [-1.569+3.138*j/k for j in range(k+1)]],smooth=True)
def sphere(label,mat,c,r,n=28):
    return rounded(label,mat,c,r,r,r,n,n//2)
def wire(label,mat,pts,g=2,n=10):
    return pipe(label,mat,[xyz(p) for p in pts],g,n)
def smoothpath(pts,k=20):
    axes=series([(i,*p) for i,p in enumerate(pts)])
    return [[fn(j*(len(pts)-1)/k) for fn in axes] for j in range(k+1)]

def rms(a,b):return sqrt(a*a+b*b)
def mix(a,b,t):return a+(b-a)*t
def blend(a,b,t):return [mix(x,y,t) for x,y in zip(a,b)]


# A mineral base, a lighter ribbon, an interference color, and a heart.
shells={
    'bomber':('711f23','c45835','7a628b','sun'),
    'lance':('172d59','275e98','4ac8aa','ruby'),
    'weaver':('321260','7d38a9','2d83da','berry'),
    'crown':('162d29','426356','bd9254','ruby'),
    'lancer':('832020','e33e20','d48631','ruby'),
    'oracle':('0c354a','166061','4185cb','ice'),
    'empress':('190e32','522265','63489a','ice'),
    'brood':('1c2e25','4d7258','967b47','ruby'),
    'striker':('083581','1559bf','61bbef','ice')
}
cores={
    'sun':('210504','8c2603','ff7202','ffcb12','ffff9d'),
    'ruby':('190210','6f001b','de0011','ff2734','ffb47a'),
    'berry':('1b0113','820026','d4024c','ff2157','ffdd93'),
    'ice':('011229','003269','009287','12f2de','c1ffff')
}
def pigment(name,metal,rough,glow=0):
    mat=m.material(name,'ffffff',metal,rough)
    nt=mat.node_tree
    bsdf=nt.nodes['Principled BSDF']
    dye=nt.nodes.new('ShaderNodeVertexColor')
    dye.layer_name='Dye'
    dye.location=(-400,200)
    nt.links.new(dye.outputs['Color'],bsdf.inputs['Base Color'])
    if glow:
        nt.links.new(dye.outputs['Color'],bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value=glow
    return mat
def palette():
    global finishes,ink,ebony,iron,tin,gold,copper,ivory,brass,mahogany,jade,silver,red,white,jet
    global shell,plasma,hot,pink,orange,flame,ruby,ice,violet,burn,sun,shades,core,fire
    global spin,cyl,tube,bead,box,dot,bolt,pipe
    finishes={}
    def finish(name,met,rough):return m.material(name,'ffffff',met,rough)
    alloy=finish('Electrum',.644,.302)
    dark=finish('Ceramics',.382,.381)
    enamel=finish('Shell',.462,.336)
    lens=finish('Corona',.292,.226)
    def swatch(label,tint,material):
        mat=m.material(label,tint,*[material.node_tree.nodes['Principled BSDF'].inputs[k].default_value
                                     for k in ('Metallic','Roughness')])
        finishes[mat.name]=material
        return mat
    ink=swatch('Joint shadow','120e1c',dark)
    ebony=swatch('Carbon','231e2b',dark)
    iron=swatch('Burnished iron','473036',dark)
    tin=swatch('Platinum','877f82',alloy)
    silver=swatch('Frost','ccdded',alloy)
    brass=swatch('Old gold','aa6333',alloy)
    copper=swatch('Tarnish','66301e',alloy)
    ivory=swatch('Ivory','ffe9bc',alloy)
    gold=swatch('Gilt','f4b056',alloy)
    mahogany=swatch('Grenadine','6b0e13',enamel)
    red=swatch('Scarlet','c21e23',enamel)
    white=swatch('Arctic','deeaff',enamel)
    jet=swatch('Blue steel','29283e',dark)
    jade=swatch('Turquoise','328795',enamel)
    def glow(label,tint,e=2.18):return m.material(label,tint,.15,.243,e)
    flame=glow('Furnace','ff730a')
    sun=glow('Spark','ffb313',3.6)
    hot=glow('Ignition','fffad2',4)
    burn=glow('Magnesium','ff5211')
    pink=glow('Laser','ff087b',4)
    ruby=glow('Ruby','ff1031',2.8)
    orange=glow('Sulphur','ff330a',1.26)
    ice=glow('Aurora','1bfbff',2.8)
    violet=glow('Neutron','9659ff',3.6)
    shell=pigment('Iridescence',.462,.336)
    plasma=pigment('Solar wind',.292,.226,1.72)
    finishes[shell.name]=enamel
    finishes[plasma.name]=lens
    *tones,core=shells[name]
    shades=[color(c) for c in tones]
    fire=[color(c) for c in cores[core]]
    spin,cyl,tube,bead,box,dot,bolt,pipe=workshop(m,P,gold)

def dye(obj,sample):
    data=obj.data
    colors=data.color_attributes.new(name='Dye',type='BYTE_COLOR',domain='POINT')
    values=[]
    for v in data.vertices:
        rgb=sample(v)
        values.extend((rgb[0],rgb[1],rgb[2],1))
    colors.data.foreach_set('color',values)
    data.color_attributes.active_color=colors

def enamel():
    # Soft streaks of structural color follow each plate's curvature. The
    # highlight stays free to move, both in Cycles and on the rotating model.
    base,mid,opal=shades
    def streak(v):
        x,d,h=xyz(v.co)
        x=abs(x)
        n=v.normal
        q=abs(n.x)*2.11+n.y*1.16+n.z*.75
        fine=.38*sin(.76*x+.46*d+.13*h)*sin(.057*x-.78*h)+.53*sin(.9*d-.48*x)+.18*sin(2.3*d+2.7*x)
        wave=sin(.042*x+.052*d-.046*h+q*3.0+sin(.15*x-.054*d))
        side=sin(.18*h+.21*x-.053*d+q*7+fine)
        t=clamp(.165+.17*wave+.14*side+.047*fine+max(0,n.z)*.21)
        r=max(0,.51*wave+.26*side+.21*sin(.35*h+.121*x)+.16*fine)
        k=.7+.32*abs(n.z)+.124*fine
        return [k*c for c in blend(blend(base,mid,t),opal,r*r*.91)]
    for o in m.parts:
        if o.data.materials[0]==shell:dye(o,streak)


def count(k,lo=5):
    return max(lo,round(k*(.68 if low else 1)))


def rail(label,mat,pts,width,rad=None):
    path=[Vector(p) for p in pts]
    rings=[]
    jmax=len(path)-1
    u=(path[1]-path[0]).orthogonal().normalized()
    n=rad or (6 if low else 9)
    for j,p in enumerate(path):
        v=(path[min(jmax,j+1)]-path[max(0,j-1)]).normalized()
        w=v.cross(u).normalized()
        u=w.cross(v).normalized()
        r=width(j/jmax) if callable(width) else width
        rings.append([p+r*(u*cos(tau*i/n)+w*sin(tau*i/n)) for i in range(n)])
    return m.loft(label,mat,rings,smooth=True)


def plate(label,mat,fn,n=28,k=20,thick=3,edge=.016):
    # A doubly curved patch with a rounded return all the way around.
    # fn(u,v,offset) maps a rectangular domain to the base shell.
    n=count(n)
    k=count(k)
    verts=[fn(i/n,j/k,thick) for j in range(k+1) for i in range(n+1)]
    faces=[(a,a+1,a+n+2,a+n+1) for j in range(k) for a in range(j*(n+1),j*(n+1)+n)]
    ring=list(range(n))+[n+j*(n+1) for j in range(k)]+[k*(n+1)+i for i in range(n,0,-1)]+[j*(n+1) for j in range(k,0,-1)]
    last=ring
    for e,t in ((.76,.874),(1,.56),(.9,-.1)):
        curr=[]
        for index in ring:
            u,v=index%(n+1)/n,index//(n+1)/k
            curr.append(len(verts))
            verts.append(fn(u+(2*u-1)*edge*e,v+(2*v-1)*edge*e,t*thick))
        for i in range(len(ring)):
            faces.append((last[i-1],last[i],curr[i],curr[i-1]))
        last=curr
    # Reversing open surfaces at grazing angles can flip a whole plate.
    # Close against the inner shell to keep the winding unambiguous.
    a=len(verts)
    verts.append(fn(.5,.5,-thick))
    faces.extend((last[i-1],last[i],a) for i in range(len(last)))
    return m.mesh(label,mat,verts,faces,smooth=True)


def val(t,v):return t(v) if callable(t) else t


class Carapace:
    """Stations in d, x, height, half width and half thickness.
    A sweep may also flare fore or aft and lean out as it reaches the edge.
    """
    def __init__(self,label,st,side=1,mat=None,q=.99,k=30,n=36,sweep=0,lean=0,crest=0):
        self.x,self.h,self.w,self.z=series(st)
        self.a=st[0][0]
        self.b=st[-1][0]
        self.side=side
        self.sweep=sweep
        self.lean=lean
        self.crest=crest
        self.q=q
        self.n=count(k)
        self.label=label
        n=count(n,12)
        rings=[[self.p(self.d(j/self.n),tau*i/n) for i in range(n)] for j in range(self.n+1)]
        m.loft(label,mat or ink,rings,smooth=True)
    def d(self,v):return mix(self.a,self.b,v)
    def p(self,d,t,r=0):
        u=signed(sin(t),self.q)
        v=signed(cos(t),self.q)
        crest=val(self.crest,d)*max(0,1-abs(u)*1.85)**1.7 if v>=0 else 0
        return P(self.side*(self.x(d)+u*(self.w(d)+r)),d+u*val(self.sweep,d),
                 self.h(d)+v*(self.z(d)+r)+val(self.lean,d)*u+crest)
    def line(self,t,a=None,b=None,r=3,g=1.1,mat=None,k=32):
        k=count(k)
        a=self.a if a is None else a
        b=self.b if b is None else b
        rail('Longitudinal piping',mat or gold,[self.p(mix(a,b,i/k),val(t,i/k),val(r,i/k)) for i in range(k+1)],g)
    def arc(self,d,l=-1.6,u=1.6,r=3,g=1.3,mat=None,k=32):
        k=count(k)
        rail('Transverse piping',mat or gold,[self.p(val(d,i/k),mix(l,u,i/k),val(r,i/k)) for i in range(k+1)],g)
    def pane(self,a=None,b=None,l=-1.51,u=1.51,mat=None,t=3,n=24,k=24,edge=.009,trim=0,gilt=None,base=0):
        a=self.a if a is None else a
        b=self.b if b is None else b
        def fn(i,j,r):
            d=mix(val(a,i),val(b,i),j)
            angle=mix(val(l,j),val(u,j),i)
            return self.p(d,angle,r+val(base,j))
        plate(self.label+' • enamel',mat or shell,fn,n,k,t,edge)
        if trim:
            g=trim if type(trim) is not tuple else trim[0]
            if g:
                for i in (0,1):
                    rail('Lateral gilt',gilt or gold,[fn(i,j/count(k),t-.37) for j in range(count(k)+1)],g)
            g=trim if type(trim) is not tuple else trim[1]
            if g:
                for j in (0,1):
                    rail('Bevel',gilt or gold,[fn(i/count(n),j,t-.4) for i in range(count(n)+1)],g)
        return fn

def leg(label,st,s,split=None,width=1.5,gilt=None,mat=None,q=.94,ridge=2.8,sweep=0,lean=0,lines=True):
    # Arched chitin with a projecting middle keel and a rolled metallic edge.
    a,b=st[0][0],st[-1][0]
    R=lambda d:clamp((b-d)/(b-a)*2.5)
    f=Carapace(label,st,s,mat or shell,q,38,30,sweep,lean,lambda d:ridge*min(R(d),clamp((d-a)/(b-a)*5.5)))
    metal=gilt or gold
    if split:
        for d in split:
            seam=lambda u:d-(1-abs(u*2-1))**1.75*min(7,(b-a)*.045)
            f.arc(seam,-1.7,1.7,.31,width*1.65,ink)
            f.arc(lambda u:seam(u)+.52,-1.7,1.7,1.65,width*1.06,metal)
    for i in (-1,1):
        f.line(1.477*i,a,b,r=.05,g=lambda u:width*(.25+.99*min(R(mix(a,b,u)),u*6)),mat=metal)
    if lines:f.line(0,a,b,r=.3,g=lambda u:width*(.22+.41*sin(u*pi)),mat=metal)
    return f


def talon(st,s,mat=None):
    return Carapace('Fang',st,s,mat or gold,k=18,n=18,q=.93)


def lens(label,d,h,w,length,z,slope=-.44,q=1.45,sag=7,x=0,K=1,gilt=None,point=0,facets=False):
    # The collar follows the shoulders. Only the lens rises above it.
    # A Lamé curve interpolates between egg, lozenge and true diamond.
    S=clamp(w/35,.39,1.4)
    def p(u,v,b):
        return P(x+w*u,d+length*v,h+slope*length*v+b-sag*(v*v+.53*u*u))
    def sample(a,r=1):
        return signed(cos(a),q)*r*(1-point*signed(sin(a),q)*r),signed(sin(a),q)*r
    n=(8 if facets else count(76,32))
    def bezel(mat,st):
        rings=[[p(*sample(tau*i/n,r),j*S) for i in range(n)] for j,r in st]
        m.loft(label+' • bezel',mat,rings,smooth=True)
    bezel(ink,[(-36,1.28),(-14,1.29),(-4,1.26),(0,1.15),(1,1.08),(1.5,.86)])
    bezel(gilt or gold,[(-12,1.246),(-7,1.26),(-1,1.223),(3,1.176),(5.8,1.132),(6,1.11),(4,1.074),(1,1.068)])
    bezel(copper,[(-1,1.077),(1,1.073),(3,1.05),(3.1,1.022),(1,1)])
    bezel(ink,[(.2,1.024),(1.9,1.008),(2,.87)])
    # Nested shells of color, with a brighter Y-shaped discharge at the
    # heart and a network of dendrites running out toward the frame.
    k=6 if facets else count(29,14)
    levels=[(.9999999-((1-cos(j*pi/(k*2))) if not facets else j/k*.999)) for j in range(k+1)]
    coords=[sample(tau*i/n,r) for r in levels for i in range(n)]
    def rise(r):
        if facets:return max(0,1-r)**.741*z+1.7
        return sqrt(max(0,1-r*r))*.93*z+(1-r)*.07*z+1.7
    rings=[[p(*sample(tau*i/n,r),rise(r)) for i in range(n)] for r in levels]
    if facets:
        # Three non-coplanar rings. The first acts as a girdle and the
        # little lozenge in the middle catches the key light.
        levels=[1,.71,.395,.001]
        coords=[]
        rings=[]
        for j,r in enumerate(levels):
            ring=[]
            for i in range(8):
                odd=i%2
                u,v=sample(i*pi/4,r*(1-.292*odd if j==1 else 1))
                v+=(-.03,-.04,-.156,-.233)[j]
                coords.append((u,v))
                b=(.02,.38+.12*odd,.72,.99)[j]*z
                ring.append(p(u,v,b+1.8))
            rings.append(ring)
    obj=m.loft(label+' • heart',plasma,rings,smooth=not facets)
    def ramp(t):
        f=clamp(t,0,3.999)
        i=int(f)
        return blend(fire[i],fire[i+1],f-i)
    def energy(v):
        u,t=coords[v.index]
        r=levels[v.index//n]
        flicker=sin(u*17+2*cos(t*19))*cos(t*28+sin(u*20))
        eye=exp(-4.3*u*u-3.4*(t-.13)**2)
        flare=exp(-116*u*u-5.25*(t-.28)**2)
        glint=exp(-37*(u-.08)**2-43*(t+.34)**2)
        if label=='Lagoon':
            t0=atan2(t,u)+5*r
            sky=.5+.5*sin(t0*2+.5*sin(t0*4))
            whirl=exp(-21*(r-.62)**2)*sky
            return ramp(.38+1.31*(1-r)+.98*whirl+.27*flicker+.86*eye+2.13*glint)
        if facets:
            i=v.index%8
            j=v.index//8
            return ramp((.52,1 if i%2==0 else 1.78,2.76,3.45)[j]+.13*sin(3*i))
        return ramp(.21+.9*(1-r)+eye*1.15+.66*flare+.15*flicker+1.86*glint)
    dye(obj,energy)
    def arc(nodes,g,light=1):
        pts=[]
        for i,((u0,v0),(u1,v1)) in enumerate(zip(nodes,nodes[1:])):
            for j in range(4):
                if low and j%2:continue
                u=mix(u0,u1,j/4)
                v=mix(v0,v1,j/4)
                r=(abs(u/(1-v*point))**(2/q)+abs(v)**(2/q))**(q*.5)
                pts.append(p(u,v,rise(r)+.32*K))
        obj=rail(label+' • filament',plasma,pts,lambda a:g*(1-a*.89)*S,5)
        dye(obj,lambda v:ramp(1.64+light*(1.39-.94*v.index/(len(pts)*5))))
    if label=='Lagoon':
        for i in range(28):
            a=i*5.62
            r=.71*sqrt((i+.5)/28)
            u,v=sample(a,r)
            sphere('Starlight',ice,xyz(p(u,v,rise(r)+.27)),.33+(i%5)*.114,6)
    elif not facets:
        if not low:
            for i in (-1,1):
                for j in range(3):
                    u,v=.029,.65-.22*j
                    arc([(i*(u+o),v+b) for o,b in [(0,0),(.17,-.12),(.17,-.18),(.32,-.26),(.31,-.37),
                          (.44,-.53),(.51,-.55),(.62,-.67)]],.62)
                    arc([(i*(u+.18),v-.18),(i*.17,v-.35),(i*.07,v-.59)],.45,.86)
                    arc([(i*.32,v-.34),(i*.51,v-.38),(i*.61,v-.5),(i*.72,v-.61)],.48,.7)
        arc([(0,.83),(.025,.66),(0,.45),(-.025,.38),(0,.21),(-.02,.14),(.013,.03),(-.02,-.24),(0,-.61)],1.18)
    elif min(w,length)>24:
        for j in (0,1,2):
            band=rings[j]
            wire(label+' • fire line',burn if j==2 else ruby,band+band[:1],.49 if j==2 else .259,4)
            if j<2:
                for i in range(1,8,2):
                    for k in ([i] if j==0 else [i-1,(i+1)%8]):
                        m.spindle('Facet line',ruby,rings[j][i],rings[j+1][k],.224,4)
        for j in (1,3,5,7):
            m.spindle('Fire',flame,rings[2][j],rings[3][j],.267,4)
    return p


def lamp(c,r,light=None,facing=0,s=1,hotspot=False):
    # Axially symmetric lamps are aimed along +d. Tilt the whole fitting
    # upwards about the stalk when the port must be visible from above.
    mark=len(m.parts)
    a,d,h=c
    light=light or flame
    def rings(mat,st):
        spin('Lantern',mat,D,a,h,[(d+r*u,r*v) for u,v in st],count(26,14))
    rings(iron,[(-1,.77),(-.8,1.03),(0,1.12),(.18,.91)])
    rings(ink,[(0,1),(.16,.94),(.22,.78),(.24,.69)])
    bead('Bezel',gold,D,a,h,d+.133*r,r*.939,.108*r,count(28),6)
    rings(light,[(.177,.68),(.24,.74),(.41,.65),(.57,.41),(.61,.03)])
    if hotspot:rings(hot,[(.56,.28),(.618,.26),(.636,.02)])
    if facing:
        T=about(P(*c),rotation('X',-facing))
        for obj in m.parts[mark:]:obj.data.transform(T)

def exhaust(x,d,h,r,light=None,project=0):
    n=count(40,14)
    light=light or flame
    def ring(mat,st):
        spin('Afterburner',mat,D,x,h,[(d+j*r,k*r) for j,k in st],n)
    ring(ink,[(2.1,.72),(1.3,1.14),(.23,1.02),(.1,.9)])
    ring(brass,[(1.26,.98),(.44,1.046),(.07,1),(-.05,.95),(-.05,.9),(.07,.82)])
    ring(iron,[(.77,.98),(.41,1.07),(.11,.99),(-.02,.9),(-.05,.78),(-.02,.75)])
    bead('Exhaust rim',gold,D,x,h,d,.946*r,.047*r,n,6)
    ring(ink,[(.06,.878),(-.025,.74),(-.05,.69)])
    for i in range(12):
        ang=tau*i/12
        m.spindle('Vane',brass,P(x+r*.57*cos(ang),d,h+r*.57*sin(ang)),P(x+r*.86*cos(ang),d-.03*r,h+r*.86*sin(ang)),.033*r,6)
    ring(copper,[(.18,.74),(-.06,.655),(-.08,.64),(-.1,.52)])
    ring(ink,[(-.096,.57),(-.143,.54)])
    ring(light,[(-.133,.44),(-.147,.49),(-.207,.53),(-.38,.397),(-.44,.112)])
    if project:
        ring(light,[(-.26,.43),(-.38,.46),(-project,.203),(-project-.024,.16)])
        for j in range(1,6):
            t=j/6
            bead('Pulse',hot,D,x,h,d-r*mix(.38,project,t),r*mix(.46,.204,t),r*.015,n,5)


def bomber():
    # Bombard. Two independent shoulder-mounted four-cell batteries,
    # ventral hinged bomb covers, and a matched pair of forearm plates.
    hull=Carapace('Abdomen',[(-222,0,20,13,3),(-193,0,10,60,35),(-157,0,4,83,48),
        (-105,0,0,87,56),(-59,0,-6,78,54),(-15,0,-9,65,48),(48,0,-12,45,31),
        (85,0,-16,23,21),(89,0,-18,3,2)],mat=iron,k=52,n=48)
    exhaust(0,-209,-24,22)
    captop=Carapace('Mantle',[(-228,0,17,1,1),(-221,0,28,26,15),(-197,0,42,59,26),
        (-160,0,48,82,36),(-119,0,47,87,30),(-84,0,34,75,19),(-63,0,19,64,13),(-51,0,15,7,3)],
        mat=copper,k=44,n=40,crest=4)
    def wave(i):return -190+(1-cos((i*2-1)*pi*.51))*103
    captop.pane(-225,wave,t=5,trim=(1.3,2.44),k=32,n=50)
    for s in (-1,1):
        exhaust(s*42,-197,-22,16)
        fin=Carapace('Elytron',[(-208,20,15,6,4),(-186,39,16,28,14),(-153,54,14,41,32),
            (-104,58,13,39,32),(-42,52,6,30,29),(-10,37,4,5,4)],s,shell,q=.84)
        fin.line(1.5,-207,-41,.58,2.25)
        fin.line(-1.55,-203,-109,.28,1.92)
        fin.arc(lambda t:-198+8*sin(t*pi),-.93,1.63,1,1.45)
        if s==1:
            leg('Nape',[(-220,0,4,.3,.2),(-213,0,15,17,10),(-196,0,27,30,23),
             (-158,0,32,41,35),(-121,0,30,39,34),(-89,0,24,3,5)],s,width=1.52,lines=True)
        seam=lambda t:.59+.33*t
        captop.line(lambda t:s*seam(t),-225,-152,5.3,2.56,ink)
        captop.line(lambda t:s*(seam(t)+.042),-225,-153,5.48,1.1)
        captop.line(lambda t:s*(seam(t)-.056),-225,-153,5.46,1.12)
        for d in (-188,-159):
            captop.arc(lambda t:d+15*t,s*(.72 if d==-188 else 1.06),1.54*s,5,.88,brass,12)
    skull=Carapace('Dorsal shield',[(-187,0,61,3,3),(-164,0,53,35,32),(-125,0,45,69,57),
        (-74,0,33,77,53),(-33,0,24,72,42),(24,0,6,54,36),(73,0,-2,33,22),
        (88,0,-7,19,13),(96,0,-13,1,1)],mat=iron,k=54,n=48,crest=2)
    for a,b,off in [(-183,-152,22),(-146,-122,22),(-116,-54,17),(-49,7,-2),(12,42,-14),(47,72,-11),(76,92,-5)]:
        aa=lambda i:a+(off if a!=-183 else 25)*abs(i*2-1)**1.83
        bb=lambda i:b+(off if a!=-183 else 24)*abs(i*2-1)**1.94
        skull.pane(aa,bb,-1.46,1.46,t=4,k=13,n=36,trim=(1.35,.92))
    skull.line(0,-173,-125,4.86,.95,gold)
    for s in (-1,1):
        skull.line(lambda t:s*(.486+.58*(1-t)**1.26),-134,86,4.1,2.17,copper,54)
        skull.line(lambda t:s*(.437+.58*(1-t)**1.25),-134,86,4.46,.86,gold,54)
    lens('Helios',-47,85,40,66,25,-.397,1.21,7)
    m.bone('Mortar',P(0,30,-17),[])
    cyl('Cannon',iron,D,0,-17,37,95,21)
    lamp((0,93,-17),15,sun,10,hotspot=True)
    for s in (-1,1):
        part('Root')
        talon([(54,20,-21,7,7),(76,23,-27,10,11),(100,22,-35,7,8),(126,15,-40,.3,.4)],s)
        # Keep the cheek pivots above the plane of the scythes.
        m.bone('Battery'+str(s),P(87*s,-94,28),[])
        rounded('Ball joint',ink,(99*s,-88,17),42,45,43)
        shoulder=Carapace('Battery',[(-138,101,32,3,4),(-125,110,27,25,26),(-92,113,20,38,38),
            (-58,109,16,33,32),(-36,98,10,12,13),(-35,98,10,1,1)],s,shell,q=.85,k=24,n=38)
        for d in (-116,-89,-62):shoulder.arc(lambda t:d+6*cos(t*tau*1.25),-1.74,1.72,0,1.05,brass)
        for i in (-1,1):
            shoulder.line(lambda t:i*(.31+.63*t),-134,-46,0,1,brass)
        center=P(107*s,-71,56)
        mark=len(m.parts)
        cx,h=s*107,56
        cyl('Socket',iron,D,cx,h,-99,-71,25.2)
        cyl('Breech',ink,D,cx,h,-75,-70,22.7)
        bead('Sighting ring',brass,D,cx,h,-71,24.3,2,30)
        bead('Lip',gold,D,cx,h,-69,22.6,.92,30,6)
        for i in range(4):
            lamp((cx+10.64*cos(i*pi/2),-69.4,h+10.64*sin(i*pi/2)),7.65,sun,hotspot=True)
        for obj in m.parts[mark:]:obj.data.transform(about(center,rotation('X',-48)))
        m.bone('Hook'+str(s),P(62*s,28,-26),[])
        leg('Hunter',[(28,57,-25,9,10),(47,62,-36,15,18),(75,76,-43,16,16),(106,79,-49,13,13),
                     (145,70,-54,10,8),(180,51,-56,.4,.2)],s,[66],1.33)
        m.bone('Scythe'+str(s),P(98*s,-34,-2),[])
        rounded('Hip',iron,(101*s,-34,-9),32,31,30)
        root=leg('Humerus',[(-54,109,5,3,2),(-39,116,1,28,28),(-11,122,-1,42,39),
                 (14,137,-12,35,29),(42,151,-29,30,26),(67,157,-40,12,14)],s,[-21],1.93,
                 ridge=4.5,sweep=lambda d:18*ease(-57,-18,d)*ease(61,-20,d))
        root.line(lambda t:.2+.15*t,-36,37,0,1,brass)
        m.bone('Tarsus'+str(s),P(153*s,45,-32),[],'Scythe'+str(s))
        f=leg('Scythe',[(29,151,-24,16,18),(43,157,-30,30,28),(81,163,-45,29,24),
            (127,167,-61,21,17),(180,163,-77,11,9),(227,149,-87,.27,.36)],s,width=2.06,ridge=4)
        seam=lambda t:42+4*cos(t*tau*2)
        f.arc(seam,-1.45,1.61,0,3.5,copper)
        f.arc(seam,-1.45,1.61,1.3,1.75,gold)
        f.line(lambda u:-.42+.31*u,45,222,.46,lambda u:1.47-.94*u,brass)
        part('Root')
        # The retainer is fixed. The two pistoned clamshells fold outwards.
        if s==1:m.box('Rack',iron,P(0,-65,-67),(94,112,43),7)
        m.box('Stiffener',copper,P(48*s,-65,-71),(10,96,22),4.4)
        for d in range(-95,-29,13):m.box('Flute',brass,P(54*s,d,-71),(4,8,16),1.7)
        for d in (-111,-32):
            cyl('Pin',brass,D,48*s,-74,d-8,d+8,10)
        m.bone('Door'+str(s),P(49*s,-68,-77),[])
        for i in (-1,1):
            m.bone('Hatch'+str(s)+'.'+str(i),P(49*s,-68+43*i,-77),[],'Door'+str(s))
            for d in [-68+i*43]:
                m.spindle('Door link',brass,P(47*s,d,-73),P(42*s,d,-101),6)
            seg=[(4,27,-108,25,13),(23,27,-107,25,13),(44,27,-105,25,14),(59,34,-94,20,16),(74,42,-82,4,4)]
            door=Carapace('Bomb bay',sorted([(-68+i*d,x,h,w,z) for d,x,h,w,z in seg]),
                s,shell,lean=lambda d:21*ease(74,32,abs(d+68)),k=18,n=22)
            door.line(-1.55,r=.18,g=2.1)
            door.line(1.47,r=.18,g=1.3)
            door.arc(-68+i*5,1.55,4.7,.5,1.63,gold,18)
    part('Root')
    for s in (-1,1):
        leg('Abdominal fin',[(-177,18,-31,1,1),(-154,23,-39,17,9),(-135,27,-40,26,19),
                (-101,33,-41,31,24),(-43,41,-36,22,25),(2,31,-29,.35,.27)],s,
            width=1.52,ridge=1.4)
    fair=Carapace('Ventral shield',[(-182,0,-40,2,1),(-156,0,-49,18,12),(-135,0,-55,33,22),
                 (-119,0,-60,44,25),(-103,0,-63,8,4)],1,shell,k=20,n=28)
    fair.line(pi,-179,-116,.4,1.6)
    for s in (-1,1):
        fair.line(s*2.2,-180,-116,.3,1.63)
    fair.arc(-126,1.6,4.7,.45,1.54)
    m.bone('Racks',P(0,-61,-66),[])
    for x in (-24,0,24):
        cyl('Piston',iron,V,x,-61,-33,-89,6,1.2,16)
        cyl('Collar',gold,V,x,-61,-76,-67,9,.8,16)
        cyl('Bomb',brass,D,x,-89,-101,-38,11,1.5,20)
        cyl('Band',red,D,x,-89,-57,-45,11.27,.8,20)
        spin('Nose',gold,D,x,-89,[(-43,11),(-36,10),(-27,6),(-23,.4)],20)
        for d in (-101,-83):
            bead('Hoop',tin,D,x,-89,d,11,.92,16,6)



def lance():
    # Lance. Narrow spear ending in a single luminous emitter.
    body=Carapace('Reactor housing',[(-136,0,9,5,.5),(-119,0,3,34,16),(-86,0,1,59,35),
        (-35,0,-5,71,43),(0,0,-9,72,41),(45,0,-15,48,31),(109,0,-19,14,12),(127,0,-20,1,1)],mat=jet,k=44)
    for j in range(4):
        a=-109+j*33
        body.pane(lambda u:a+19*abs(2*u-1),lambda u:a+32+19*abs(2*u-1),1.35,tau-1.35,
                  mat=shell,n=22,k=10,t=2.2,trim=(1.4,1))
    hood=Carapace('Shoulder',[(-177,0,27,.7,.6),(-132,0,29,25,14),(-69,0,25,50,26),
        (-13,0,10,62,24),(16,0,7,54,19),(67,0,-4,27,16),(129,0,-20,7,7),(147,0,-20,.2,.2)],
        mat=shell,k=46,n=38,crest=4)
    for s in (-1,1):
        exhaust(32*s,-129,-12,17,flame)
        cheek=leg('Cheek',[(-133,25,7,2,2),(-106,30,13,19,20),(-64,34,13,28,24),
            (-32,38,11,23,21),(8,40,5,21,17),(39,35,-2,13,11),(90,25,-12,.36,.7)],s,
            width=1.14,gilt=silver,lines=False,ridge=4.3)
        cheek.line(lambda t:.34*t-.18,-111,89,0,.78,brass)
        cheek.line(lambda t:.72*t-.18,-111,89,0,.64,gold)
        strut=leg('Wing root',[(-70,44,-8,2,2),(-44,47,-8,20,25),(-4,51,-8,23,24),(28,50,-9,22,23),
            (52,40,-13,13,17),(78,31,-16,.28,.29)],s,width=1.16,ridge=1)
        hood.line(lambda u:s*(.33+1.25*sin(pi*u)**2),-120,99,.3,.82,silver)
        hood.line(lambda u:s*(.22+.38*ease(.26,.86,u)),3,110,.42,1,gold)
        hood.line(lambda u:s*(.24+.19*cos(2*pi*u)),36,108,.42,.8,silver)
        fair=leg('Pauldron',[(-82,31,6,4,6),(-58,41,13,16,15),(-37,50,8,15,18),
                  (0,55,3,16,19),(26,56,0,15,17),(47,51,-2,9,10),(67,39,-8,.7,.4)],s,width=1.17,ridge=2.4)
        fair.line(lambda u:.74+.6*u,-38,60,.5,.92,gold)
        leg('Fairing',[(-122,31,14,.7,.3),(-104,33,8,17,15),(-72,37,7,23,23),(-21,35,-10,14,18),
            (-8,32,-17,.41,.38)],s,width=1.26,ridge=1.45)
        if s==1:
            leg('Buckle',[(-151,0,15,.43,.41),(-136,0,27,25,13),(-98,0,30,43,22),(-70,0,31,37,16),
            (-46,0,22,.28,.26)],1,width=1.27,ridge=1.5)
        m.bone('Sickle'+str(s),P(58*s,31,-11),[])
        rounded('Hinge',ink,(63*s,29,-14),22,27,19)
        wing=leg('Moonstone', [(-23,80,-8,1,1),(-5,89,-7,9,7),(21,87,-11,26,13),
                  (51,85,-20,34,19),(75,102,-29,27,16),(105,119,-42,17,13),(136,122,-51,13,10),
                  (176,119,-55,8,6),(210,106,-56,.28,.34)],s,width=1.41,ridge=4)
        wing.arc(lambda u:53-12*sin(pi*u)-9*u+5*cos(tau*u),-1.65,1.57,.53,1,silver)
        wing.line(lambda u:-1.41+.76*ease(0,.72,u),20,193,.27,1.19,ivory)
        wing.line(lambda u:.27+.88*sin(pi*u),-15,108,.24,.94,silver)
        wing.line(lambda u:-.18-1.37*ease(0,1,u),-18,53,.53,1.12,silver)
        part('Root')
    fin=leg('Needle fin',[(-234,0,65,.23,.25),(-181,0,57,13,5),(-129,0,51,29,19),
             (-91,0,44,43,21),(-44,0,31,55,20),(-15,0,21,49,16),(27,0,9,24,13),(65,0,4,2,1)],1,
             width=1.86,ridge=6)
    for s in (-1,1):
        fin.line(lambda t:s*(.42+.69*t),-207,49,.56,1.12,silver)
        fin.line(lambda t:s*(.68+.51*t),-163,34,.42,.87,brass)
    fin.arc(lambda u:-136+28*abs(2*u-1),-1.63,1.63,.94,.95,brass)
    lens('Sirius',-46,56,30,86,18,-.233,1.93,6)
    leg('Gorget',[(33,0,8,11,6),(46,0,8,16,7),(71,0,5,17,12),(106,0,-4,10,7),
        (155,0,-18,.46,.34)],1,[79,111],1.26,ridge=3.7)
    for s in (-1,1):
        leg('Gorget guard',[(0,20,15,3,4),(34,24,10,10,10),(69,22,5,7,7),(126,15,-13,.3,.38)],
           s,width=.9,ridge=1.34,lines=False)
    m.bone('Snout',P(0,87,-17),[])
    spin('Rifle',jet,D,0,-17,[(72,13),(92,17),(106,16),(127,10),(155,7),(173,6),(237,2.6)],20)
    for i in range(2):
        a=73+i*29
        f=leg('Fleur',[(a,0,-15,7,4),(a+14,0,-14,16-i*3,13-i*2),
            (a+31,0,-14,9-i*2,10-i*2),(a+54,0,-14,.25,.4)],1,width=1.46,ridge=2.6)
        f.arc(lambda u:a+13+20*(1-abs(2*u-1)),-1.61,1.61,.15,1.23,silver)
    for s in (-1,1):
        m.spindle('Rail',gold,P(5.3*s,152,-14),P(2.2*s,234,-16),1.5)
    cyl('Ferrule',gold,D,0,-17,225,236,4.8,.5,18)
    sphere('Guide',pink,(0,236,-17),4.9,16)
    sphere('Spark',hot,(0,239,-15),2.34,12)



def weaver():
    # Silkwing. A double delta with a hinged inner pair of trimming vanes.
    f=Carapace('Keel',[(-231,0,25,4,3),(-178,0,16,20,15),(-122,0,5,35,26),(-58,0,0,64,42),
           (-12,0,-2,83,56),(42,0,-12,59,49),(107,0,-19,38,33),(153,0,-19,27,19),
           (183,0,-19,3,3)],mat=ink,n=36,k=50)
    for j in range(4):
        a=-149+j*66
        f.pane(lambda u:a+27*abs(2*u-1),lambda u:a+59+25*abs(2*u-1),1.26,tau-1.26,
               mat=shell,n=26,k=14,t=3.06,trim=(1.4,1.22))
    for s in (-1,1):
        cheek=leg('Rib',[(-94,44,5,.3,.3),(-69,46,10,16,12),(-22,51,11,27,21),
                   (29,48,6,27,26),(77,27,-3,18,14),(127,19,-15,.29,.28)],
                   s,width=1.3,ridge=2.34,lines=False)
        sleeve=leg('Cowl',[(-99,44,18,.4,.32),(-66,53,20,14,11),(-23,66,18,23,14),
                   (6,72,17,29,15),(26,75,13,19,12),(49,79,7,.34,.28)],s,width=1.44,ridge=3.2)
        sleeve.arc(lambda u:19-12*u,-1.63,1.54,.64,1.45)
        exhaust(32*s,-114,-24,15,ruby)
        m.bone('Delta'+str(s),P(76*s,16,1),[])
        fore=leg('Crescent',[(-45,83,10,.41,.36),(-17,98,5,14,9),(21,113,0,33,17),
            (45,119,-3,48,20),(72,134,-9,44,17),(109,161,-18,28,13),(135,177,-23,16,8),
            (171,186,-31,7,4),(204,188,-39,.36,.22)],s,width=1.77,
            sweep=lambda d:18*ease(-45,0,d)*ease(99,25,d),ridge=4.7)
        fore.line(lambda u:1.26-.78*sin(pi*u),-35,201,.54,.87,ivory)
        fore.arc(lambda u:64-28*u-6*sin(u*pi),-1.51,1.56,.36,1.31,gold)
        fore.line(lambda u:-1.41+.64*sin(pi*u),-9,101,.39,1.22)
        leg('Underwing',[(-18,78,-4,4,8),(14,92,-15,23,14),(51,112,-23,35,16),
            (86,131,-32,37,17),(112,155,-38,24,11),(152,176,-41,9,7),(191,186,-40,.34,.21)],s,
            width=1.24,lines=False,ridge=2)
        leg('Scapula',[(-75,37,-8,1,2),(-41,56,-9,28,14),(11,67,-7,39,21),(72,80,-23,24,28),
             (103,98,-28,.4,.3)],s,width=1.17,lines=False,ridge=3)
        m.bone('Rudder'+str(s),P(40*s,39,-16),[])
        bar=leg('Rudder',[(17,41,-12,11,8),(49,47,-11,16,16),(89,53,-14,23,15),(136,66,-25,21,11),
            (167,75,-34,13,8),(211,71,-43,6,5),(237,63,-47,.28,.31)],s,width=1.57,ridge=3.5,
            sweep=lambda d:-8*ease(34,105,d)*ease(184,136,d))
        bar.line(lambda u:-.12+.2*sin(u*pi),38,232,0,1.16,ivory)
        bar.arc(lambda u:141-10*u,-1.52,1.5,.32,.97,brass)
        leg('Rudder shadow',[(28,38,-26,12,7),(63,49,-29,19,15),(117,58,-38,19,17),
            (162,64,-41,16,13),(195,69,-42,8,7),(227,65,-46,.44,.21)],s,width=1.08,lines=False)
        part('Root')
    exhaust(0,-155,-20,18,ruby)
    nape=leg('Mantle',[(-175,0,7,1,1),(-151,0,12,24,11),(-119,0,14,46,20),(-67,0,8,61,23),
                 (9,0,12,38,16),(31,0,13,3,3)],1,width=1.35)
    nape.arc(lambda u:-148+31*abs(u*2-1),-1.42,1.42,.45,1.46)
    guard=Carapace('Mask',[(-232,0,29,7,4),(-175,0,30,22,19),(-104,0,36,44,24),
        (-25,0,24,64,24),(4,0,19,71,26),(49,0,13,36,20),(84,0,8,18,18),
        (127,0,-1,13,12),(163,0,-6,11,8),(176,0,-8,9,4)],mat=iron,q=.895,n=46,k=54,crest=4)
    guard.pane(-231,lambda u:-149+34*abs(2*u-1),t=3.5,trim=(2,1.6))
    guard.pane(lambda u:-145+34*abs(2*u-1),lambda u:87-47*abs(2*u-1),t=3.85,trim=(1.85,1.75),n=44,k=42)
    for s in (-1,1):
        guard.line(lambda u:s*(.28+.77*sin(pi*u)), -219,33,3.88,1.2)
        guard.line(lambda u:s*(.7+.27*u),-93,63,3.64,1.22,brass)
    for a,b,off in [(91,108,-38),(112,135,-21),(139,163,-12),(166,174,0)]:
        guard.pane(lambda u:a+off*abs(2*u-1),lambda u:b+off*.6*abs(2*u-1),
                   t=3.45,n=18,k=12,trim=(1.6,1.47),gilt=gold if a in (91,166) else brass)
    guard.arc(lambda u:-183+13*abs(2*u-1),-1.38,1.38,3.7,1.99,ink)
    guard.arc(lambda u:-182+13*abs(2*u-1),-1.38,1.38,4.61,.84,brass)
    guard.arc(-231,-1.53,1.53,3.43,2.2)
    lens('Blood rose',-33,67,29,70,24,-.13,1.254,5)
    for s in (-1,0,1):
        x=24*s
        m.bone('Cannon'+str(s),P(x,117,-25),[])
        r=7.3 if s else 10.77
        d=185 if s else 194
        cyl('Muzzle',ink,D,x,-25,103,d,r*1.35,n=24)
        cyl('Collar',brass,D,x,-25,d-21,d-14,r*1.4,n=24)
        lamp((x,d,-25),r,ruby,43,hotspot=True)



def brood():
    # Small emerald scout, with a single throat lamp and a second pair of
    # opposing mandibles. No exposed engine on this smooth-bodied creature.
    hull=Carapace('Thorax',[(-231,0,0,2,3),(-215,0,-4,38,23),(-179,0,-9,83,50),
        (-119,0,-20,108,75),(-54,0,-31,101,73),(12,0,-37,86,67),(72,0,-51,67,48),
        (116,0,-49,55,40),(151,0,-45,31,27),(169,0,-37,2,2)],mat=ink,k=52,n=48)
    # Interleaved ventral plates for the back and underside.
    for j,(a,b) in enumerate([(-224,-170),(-171,-98),(-97,-17),(-19,61),(64,129)]):
        hull.pane(lambda u:a+23*abs(2*u-1),lambda u:b+18*abs(2*u-1),1.27,tau-1.27,
                  t=5+1*j,n=34,k=21,trim=(2.04,1.22),gilt=brass)
    mantel=Carapace('Mantle',[(-234,0,1,2,1),(-221,0,14,49,22),(-187,0,34,87,44),
         (-125,0,43,127,64),(-83,0,28,133,38),(-66,0,22,125,30),(-32,0,8,66,18),(-14,0,-7,12,4)],
         mat=shell,n=52,k=52,crest=4)
    mantel.pane(-232,lambda u:-206+14*abs(2*u-1),t=4.68,n=48,k=12,trim=(2.3,1.8))
    mantel.pane(lambda u:-200+14*abs(2*u-1),lambda u:-116+45*abs(2*u-1),
                t=4.8,n=44,k=33,trim=(2.2,2.03))
    mantel.line(0,-231,-117,4.87,1.34,brass)
    # Two keeled shields meet at the tail. The upper shield overlaps
    # the lower one and both taper into golden points at the stern.
    tail=leg('Occipital shield',[(-234,0,3,.36,.41),(-210,0,19,39,19),
            (-181,0,26,65,25),(-132,0,35,82,28),(-98,0,38,48,21),(-84,0,33,8,9)],
            1,width=2.23,ridge=4.24)
    tail.arc(lambda u:-205+19*abs(2*u-1),-1.54,1.54,.4,1.6)
    tail.line(0,-233,-175,.5,1.53)
    leg('Caudal shield',[(-229,0,-31,.6,.4),(-206,0,-14,37,20),(-181,0,-7,69,27),(-128,0,-6,78,31),
              (-97,0,-10,63,25),(-74,0,-21,8,2)],1,width=1.6,ridge=4.8)
    shield=Carapace('Scutum',[(-167,0,50,5,3),(-134,0,54,73,50),(-84,0,47,111,54),
        (-34,0,33,101,44),(3,0,18,86,35),(40,0,9,74,34),(75,0,-9,76,42),
        (117,0,-23,62,39),(154,0,-40,32,31),(170,0,-38,3,4)],mat=shell,k=58,n=42,crest=1.65)
    shield.arc(lambda u:40-83*abs(u*2-1)**1.17,-1.55,1.55,.75,2.1,brass)
    shield.line(0,13,161,0,1.7,brass)
    for s in (-1,1):
        back=leg('Epaulette',[(-209,57,42,.42,.5),(-193,62,45,14,15),(-151,90,65,20,30),
            (-105,107,57,24,37),(-82,115,42,24,34),(-70,130,29,16,26),(-67,132,11,3,2)],
            s,width=2.18,ridge=.55,lines=False)
        back.line(-.6,-207,-69,.67,1.5,brass)
        back.arc(lambda u:-74+3*cos(tau*u),-1.63,1.61,1,1.89,gold)
        shield.line(lambda t:s*(.62+.46*sin(t*pi)),-149,17,.43,1.66,brass)
        shield.line(lambda t:s*(1.17+.33*sin(t*pi)),22,162,.33,1.21,brass)
        # Dark guard beneath the scythe.
        rounded('Trochanter',shell,(107*s,-26,-23),45,53,52)
        f=leg('Gorget',[(1,61,11,1,2),(34,59,-6,14,29),(74,58,-20,15,34),(116,48,-29,16,30),
                 (160,24,-41,.28,.27)],s,width=1.51,ridge=1.62)
        f.line(lambda t:-.35-.62*t,46,151,.62,1.42,brass)
        rounded('Cheek',shell,(59*s,80,-41),24,54,39,24,14)
        m.bone('Scythe'+str(s),P(107*s,-26,-15),[])
        leg('Grip',[(-64,126,-8,9,17),(-37,147,-14,39,52),(14,160,-26,56,59),
            (48,179,-35,46,52),(88,184,-51,34,36),(120,181,-60,27,28),
            (159,162,-84,11,19),(196,146,-112,.36,.26)],s,width=1.95,ridge=2,mat=shell,lines=False)
        arm=leg('Blade',[(-65,135,5,2,3),(-49,145,4,28,23),(-8,164,3,47,41),
             (42,183,-4,44,46),(75,191,-22,32,44),(123,185,-59,29,37),(171,173,-91,21,21),
             (210,149,-118,11,9),(231,131,-126,.34,.22)],s,width=2.12,
             ridge=5.6,sweep=lambda d:14*ease(-67,-21,d)*ease(84,0,d))
        arm.line(lambda u:-.73+.59*u,-56,228,.43,1.43,brass)
        arm.arc(lambda u:-25-4*u+6*sin(u*tau),-1.73,1.72,.54,1.26,brass,26)
        arm.line(lambda u:-1.37+.47*sin(pi*u),-6,138,.5,1.31,brass)
        m.bone('Fang'+str(s),P(s*63,89,-48),[])
        leg('Mandible',[(68,52,-47,6,14),(95,65,-52,17,22),(141,83,-62,17,23),
           (173,83,-70,13,15),(209,67,-82,8,9),(234,52,-84,.3,.28)],s,width=2.14,ridge=3.8)
        part('Root')
    lens('Queen stone',-66,105,51,74,22,-.399,1.17,15,point=.09)
    m.bone('Emitter',P(0,108,0),[])
    rounded('Emitter surround',ink,(0,105,19),38,30,22)
    lamp((0,107,26),36,mahogany,61)
    sphere('Pilot light',burn,(0,117,45),14.42)
    sphere('Iris',flame,(0,121,52),8.73)
    sphere('Heart',hot,(0,124,56),5.63)



def makeover(mark,p,theta,tilt=0):
    T=about(p,rotation('Z',theta)@rotation('X',tilt))
    for o in m.parts[mark:]:o.data.transform(T)


def magazine(tag,s,x,d,h,theta,length,size=30,kind='twin',tilt=0):
    # Start on the hinge. Work along +d in the gun's own coordinates,
    # turn about the ball joint, then rig carrier and tubes separately.
    # The visible bores are also used by the muzzle-flash map.
    mark=len(m.parts)
    x*=s
    theta*=s
    p=P(x,d,h)
    m.bone(tag+str(s),p,[])
    r=size
    sc=length/193
    def disc(mat,u,v,w,label='Collar'):
        cyl(label,mat,D,x,h,d+u*sc,d+v*sc,w*r,min(2.1,.124*r),count(34))
    def band(mat,v,w,t=1.17):
        bead('Rim',mat,D,x,h,d+v*sc,r*w,t,count(28),6)
    sphere('Ball joint',ink,(x,d,h),r*1.16,count(32))
    disc(iron,-8,28,.899)
    band(brass,4,1.047)
    band(gold,17,.892)
    for i in range(8):
        a=tau*i/8
        u,v=x+r*.885*cos(a),h+r*.885*sin(a)
        cyl('Spline',tin,D,u,v,d+4*sc,d+29*sc,r*.037,.3,8)
    heavy=kind in ('twin','star')
    short=kind in ('cluster','pair')
    bear=18 if heavy else 10
    disc(ink,bear,74,1.064)
    for j in range(8):
        a=(j+.5)*tau/8
        a1=a-.35
        a2=a+.35
        def fn(u,v,g):
            b=mix(a1,a2,u)
            rr=r*(1.038+.105*sin(pi*v))+g
            return P(x+rr*cos(b),d+sc*(bear+(62-bear)*v),h+rr*sin(b))
        plate('Socket',shell,fn,7,9,1.8)
        rail('Divider',brass,[fn(0,i*.1,1.89) for i in range(11)],1.08)
    band(gold,bear,1.084,1.75)
    band(gold,61,1.087,1.8)
    disc(brass,60,67,1.108)
    disc(ink,65,69,1.015)
    if kind=='twin':
        shroud=Carapace('Barrel jacket',[(d+a*sc,x,h,r*b,r*b) for a,b in
                     [(62,.88),(72,.88),(98,.74),(111,.686),(117,.63)]],mat=shell,k=19,n=25,q=.826)
        for z0 in (-1.35,1.35,2.46,-2.46):shroud.line(z0,r=.7,g=1.45,k=16)
        disc(ink,110,121,.699)
        band(gold,111,.717,1.6)
        for j in range(3):
            t=2*pi*j/3
            def ridge(u,v,g):
                b=t+(u-.5)*.641
                rr=r*(.859-.136*v)+g
                return P(x+rr*sin(b),d+sc*(68+30*v),h+rr*cos(b))
            plate('Vent',ink,ridge,6,6,1.96)
            for angle in (-.069,.069):
                m.spindle('Tracer',orange,P(x+r*.965*sin(t+angle),d+sc*72,h+r*.965*cos(t+angle)),
                          P(x+r*.847*sin(t+angle),d+sc*92,h+r*.847*cos(t+angle)),1.26,7)
    elif kind=='dart':
        disc(iron,65,131,.737)
        disc(shell,76,113,.87)
        band(gold,77,.87,1.94)
        band(gold,112,.87,1.71)
    else:
        disc(iron,65,82,.905)
        for sign in (-1,1):
            u=x+sign*.66*r
            cyl('Connector',iron,D,u,h,d+sc*44,d+sc*96,.53*r,n=16)
            bead('Retainer',brass,D,u,h,d+sc*71,.528*r,1.35,16,6)
        m.box('Slot',ink,P(x,d+sc*47,h+1.157*r),(.72*r,23*sc,5),2)
        for i in (-1,0,1):
            m.box('Slot light',flame,P(x+r*.166*i,d+46*sc,h+1.247*r),(.108*r,12*sc,2.4),.7)
    m.bone(tag+'Recoil'+str(s),p,[],tag+str(s))
    num={'twin':2,'star':2,'cluster':3,'pair':2,'dart':1}[kind]
    for j in range(num):
        pos=j-(num-1)*.5
        a=x+r*(1.068 if not heavy else .667 if kind=='twin' else 1.157)*pos
        z=h+(r*.5 if (num==3 and j==1) else 0)
        b=d+sc*(193-abs(pos)*5)
        radius=r*({'twin':.221,'star':.371,'dart':.473,'pair':.305,'cluster':.224}[kind])
        start=d+(111 if kind in ('twin','dart') else 55)*sc
        cyl('Railgun',tin if short else ebony,D,a,z,start,b-5*sc,radius,1.17,16)
        cyl('Tip',gold,D,a,z,b-15*sc,b-1*sc,radius*1.07,1.15,16)
        cyl('Sleeve',brass,D,a,z,start-3,start+12*sc,radius*1.29,1.35,18)
        if kind!='twin':
            cyl('Windings',iron,D,a,z,start+11*sc,start+33*sc,radius*1.23,1.18,18)
            for u in [11,32]:
                bead('Ring',gold,D,a,z,start+u*sc,radius*1.24,1.03,17,5)
            m.box('Strip',flame,P(a,start+22*sc,z+radius*1.2),(2.7,12*sc,2.5),.79)
            if kind in ('star','pair','cluster'):
                u=d+113*sc
                cyl('Dielectric',iron,D,a,z,u-17*sc,u+13*sc,radius*1.22,1.32,16)
                for t in (-16,12):bead('Cuff',brass,D,a,z,u+t*sc,radius*1.18,1.2,16,6)
                m.box('Insulator',ink,P(a,u,z+radius*1.16),(6,20*sc,3.66),1)
                m.box('Pilot',flame,P(a,u,z+radius*1.34),(3.11,14*sc,2.5),.89)
        if kind=='dart':
            spin('Ceramic point',ivory,D,a,z,[(b-12*sc,radius),(b,radius*1.037),(b+8*sc,radius*.84),
                (b+21*sc,radius*.49),(b+29*sc,.3)],20)
        else:
            tube('Choke',gold,D,a,z,b-6*sc,b+5*sc,.481*radius,.775*radius,.52,18)
            cyl('Bore',ink,D,a,z,b,b+2.6*sc,.58*radius,n=14)
            cyl('Fire',flame,D,a,z,b+1.9*sc,b+3.3*sc,.319*radius,n=14)
    makeover(mark,p,theta,tilt)
    part('Root')


def gun_pose(tag,s,theta,aim,tilt,recoil):
    rotate(tag+str(s),x=tilt,z=s*aim)
    rotate(tag+'Recoil'+str(s),delta=P(-s*sin(radians(theta))*recoil,-cos(radians(theta))*recoil,0))


def crown():
    # Thornback. The staggered gun decks leave each other a clear arc
    # of fire. Six hollow-rooted golden thorns rise behind the crown.
    base=Carapace('Breastplate',[(-176,0,6,4,6),(-150,0,4,53,39),(-116,0,-5,96,72),
        (-64,0,-21,110,65),(-23,0,-27,102,57),(27,0,-34,77,35),(61,0,-35,39,20),
        (93,0,-32,14,11),(97,0,-23,3,2)],mat=shell,k=47,n=44)
    for j in range(4):
        a=-159+j*47
        base.pane(lambda u:a+9*sin(u*pi),lambda u:a+43+12*sin(pi*u),1.14,tau-1.14,
                  t=5,n=34,k=14,trim=(1.3,1.19),gilt=brass)
    for s in (-1,1):
        exhaust(s*48,-139,-6,27,violet,1.07)
        exhaust(s*44,-126,-53,15,violet,1.38)
        leg('Feather',[(-172,43,25,2,2),(-158,48,27,25,16),(-133,54,26,43,32),(-91,68,20,40,43),
            (-34,71,8,17,21),(-14,68,8,.5,.5)],s,width=1.84,ridge=3)
    exhaust(0,-134,-51,25,violet,1.16)
    neck=leg('Vertebra',[(-177,0,7,1,1),(-152,0,10,39,24),(-113,0,1,43,42),(-74,0,3,37,25),
          (-44,0,12,4,4)],1,width=1.75)
    car=Carapace('Great coat',[(-183,0,39,6,2),(-173,0,42,35,17),(-144,0,48,81,30),
        (-111,0,39,103,36),(-70,0,27,116,35),(-40,0,14,116,37),(-10,0,3,92,34),
        (12,0,4,65,24),(42,0,-7,26,12)],mat=shell,n=50,k=44,crest=2)
    car.pane(-181,lambda u:-132+49*abs(2*u-1),t=4.3,n=40,k=23,trim=1.98)
    car.pane(lambda u:-127+49*abs(2*u-1),lambda u:-56+21*abs(2*u-1),t=3.92,
             n=42,k=24,trim=(2.22,1.43))
    fin=leg('Cravat',[(-193,0,48,2,1),(-184,0,56,16,11),(-158,0,66,24,16),
         (-142,0,67,23,15),(-134,0,65,16,12),(-127,0,57,.5,.5)],1,width=1.95,ridge=1.65,lines=False)
    for s in (-1,1):fin.line(.57*s,-191,-132,.36,1.34)
    mask=Carapace('Visor',[(-152,0,45,2,3),(-121,0,41,47,32),(-71,0,34,66,36),
                 (-31,0,20,58,32),(21,0,9,42,27),(61,0,-1,22,14),(75,0,-12,5,6)],
                 mat=shell,k=42,n=36,q=.89)
    mask.arc(lambda u:40-42*abs(2*u-1),-1.57,1.57,.5,1.45)
    mask.arc(lambda u:56-21*abs(2*u-1),-1.57,1.57,.5,1.34)
    for s in (-1,1):
        visor=leg('Brow',[(-125,49,46,2,4),(-104,64,42,19,24),(-67,71,34,27,29),(-34,66,28,25,27),
            (-4,54,20,19,21),(33,30,8,12,19),(75,19,-8,1,1)],s,[-39],width=1.84,ridge=2.4,lines=False)
        visor.line(lambda t:-1.01+.74*t,-99,49,.33,1.22)
        cheek=leg('Gills',[(-149,62,46,1,2),(-116,82,37,13,16),(-89,96,28,16,24),
            (-75,104,29,15,20),(-64,104,20,9,13),(-58,112,19,.43,.31)],s,width=1.74)
        cheek.arc(-77,-1.72,1.72,.45,1.42)
        talon([(20,24,-9,7,9),(47,23,-15,12,19),(81,21,-21,7,11),(129,15,-33,.32,.23)],s)
        for x,d,h in [(103,-54,49),(63,8,28)]:
            c=P(x*s,d,h)
            mark=len(m.parts)
            m.box('Inset',brass,P(x*s,d,h-3),(19,35,20),5)
            m.box('Cooling slot',ink,c,(15,31,18),4.4)
            for j in range(3):
                m.box('Louvre',orange,P(x*s,d+8*(j-1),h+8.5),(7.8,3.8,3.5),1.53)
            for obj in m.parts[mark:]:obj.data.transform(about(c,rotation('Z',-18*s)@rotation('Y',39*s)@rotation('X',18)))
        leg('Jaw guard',[(-19,63,12,9,18),(16,57,-1,19,18),(38,39,-7,17,18),
               (67,28,-16,8,24),(113,17,-26,.38,.32)],s,width=1.23,ridge=1.74)
        m.bone('Quill'+str(s),P(54*s,-114,63),[])
        for j,st in enumerate([
            [(-226,68,149,.34,.32),(-202,71,136,2.6,3.2),(-156,68,104,5,8),
                (-119,55,76,8.4,12),(-98,44,56,10,13)],
            [(-222,187,113,.38,.32),(-202,174,101,3,3),(-166,148,77,6,7),
                (-126,113,54,10,11),(-102,88,36,13,18)],
            [(-100,209,51,.7,.66),(-83,189,48,3.8,5.7),(-68,165,42,6.8,8),
                (-53,134,24,11,14),(-39,101,11,11,17)]]):
            leg('Thorn',st,s,mat=gold,width=.78,gilt=ivory,ridge=1,lines=False)
            last=st[-1]
            prev=st[-2]
            a=(s*last[1],last[0],last[2])
            b=(s*prev[1],prev[0],prev[2])
            cap('Cup',ink,a,b,-.27,.47,16,14,n=20)
            cap('Cup',shell,a,b,.08,1.13,16,10.7,n=22)
            cap('Rim',gold,a,b,.84,1.11,12,11.46,n=20)
        part('Root')
        for x,d,h,a,r in [(47,37,-52,20,25),(97,-19,0,25,27)]:
            mark=len(m.parts)
            for j in (-8,2,9):
                bead('Ball race',brass if j!=2 else gold,D,s*x,h,d+j,r*1.16,1.5,24,6)
            makeover(mark,P(s*x,d,h),s*a)
        magazine('Lower',s,47,37,-52,20,198,25,'twin')
        magazine('Upper',s,97,-19,0,25,202,27,'twin')
    lens('Prominence',-52,68,36,68,26,-.35,1.29,8,point=.29)
    m.bone('Choke',P(0,54,-17),[])
    cyl('Nose gun',ink,D,0,-17,40,91,18)
    for d in (70,79):bead('Ring',gold,D,0,-17,d,17,1.4,22,6)
    lamp((0,97,-17),13,orange,28,hotspot=True)



def lancer():
    # Starburst. Four decks around a high polished red spire. The eight
    # ball joints and eight recoil mechanisms articulate independently.
    f=Carapace('Iron lung',[(-180,0,17,3,3),(-141,0,11,42,22),(-97,0,-9,62,39),
          (-52,0,-26,81,43),(-9,0,-36,75,44),(40,0,-42,63,39),(83,0,-46,45,27),
          (116,0,-31,24,22),(125,0,-31,5,3)],mat=iron,n=40,k=47)
    for j in range(5):
        a=-140+47*j
        f.pane(lambda u:a+15*sin(u*pi),lambda u:a+43+21*sin(u*pi),1.24,tau-1.24,
                 t=5.16,n=28,k=13,trim=(1.91,1.1),gilt=brass)
    exhaust(0,-149,-18,33,orange)
    for s in (-1,1):
        leg('Rear armour',[(-141,35,-42,1,1),(-119,35,-48,13,9),(-89,42,-51,22,12),
             (-27,41,-62,21,17),(22,41,-57,14,9),(52,31,-51,.3,.3)],s,width=1.16,ridge=1.91)
        exhaust(s*54,-127,-15,21,orange)
        leg('Plume',[(-151,42,13,2,2),(-132,45,14,17,11),(-101,48,16,28,20),
            (-62,56,16,26,24),(-31,63,13,15,21),(-7,61,3,.33,.43)],s,width=1.34,lines=False)
        leg('Plume',[(-137,30,-28,1,1),(-110,32,-37,12,12),(-79,48,-46,16,14),
              (-23,48,-48,21,16),(18,29,-51,3,4)],s,width=1.18)
        magazine('Cluster',s,52,-85,24,138,144,21,'cluster',-10)
        magazine('Beam',s,66,-42,1,90,172,26,'star')
        magazine('Flare',s,76,7,-19,54,164,23,'pair',8)
        magazine('Dart',s,49,47,-42,24,174,17,'dart',3)
    cowling=Carapace('Citadel',[(-183,0,26,1,1),(-149,0,41,32,29),
        (-87,0,37,59,33),(-49,0,24,72,33),(-14,0,16,67,26),(29,0,4,43,23),
        (65,0,-8,17,11),(91,0,-20,10,6),(125,0,-24,3,4)],mat=shell,k=52,n=48,crest=1.7)
    cowling.pane(lambda u:-179+64*abs(2*u-1),lambda u:-111+75*abs(2*u-1),
                   t=3.15,n=32,k=22,trim=1.56)
    for s in (-1,1):
        leg('Gorget',[(-139,40,48,4,5),(-103,47,43,15,23),(-61,56,31,19,27),
            (-24,56,21,18,25),(24,44,8,13,21),(77,25,-5,10,11),(101,19,-8,.4,.4)],
            s,[-57],width=1.78,ridge=3.9)
        leg('Sabre',[(-23,54,7,6,6),(7,56,6,19,16),(41,48,-1,21,14),
            (72,35,-8,14,12),(118,27,-19,9,8),(165,19,-27,.33,.35)],s,width=1.55,ridge=2.91)
        leg('Fang guard',[(17,19,7,7,7),(53,23,3,9,14),(75,21,-2,9,11),
                  (103,17,-7,3,8),(117,17,-13,.3,.32)],s,width=1.17,ridge=2.14)
        cowling.line(lambda t:s*(.41+.4*sin(t*pi)),-114,66,.31,1.12,brass)
    cowling.arc(lambda u:42-41*abs(2*u-1),-1.52,1.52,.57,1.87)
    cowling.arc(lambda u:57-26*abs(2*u-1),-1.52,1.52,.57,1.66)
    # Folded, angular aerofoil behind the main jewel.
    peak=Carapace('Spire',[(-227,0,124,1,1),(-217,0,111,15,20),(-184,0,84,26,35),
        (-153,0,65,39,32),(-101,0,52,39,19),(-78,0,48,25,14),(-62,0,41,8,4)],
        mat=shell,k=32,n=12,q=1.61,crest=7)
    peak.line(0,-225,-76,r=.27,g=1.5)
    for s in (-1,1):
        for a in (.63,1.54,2.5):
            peak.line(a*s,-224,-98,.73,2.21 if a==1.54 else 1.16)
    for d in (-214,-149):peak.arc(lambda u:d+17*abs(2*u-1),-1.9,1.9,.65,1.7)
    lens('Flare',-59,68,41,79,34,-.419,2,4,facets=True)
    m.bone('Choke',P(0,61,-23),[])
    for h,end,radius in [(-22,133,14),(-42,159,9)]:
        cyl('Nose',ebony,D,0,h,53,end,radius)
        for t in (.18,.41,.92):
            d=mix(53,end,t)
            bead('Collar',brass,D,0,h,d,radius,2,24,6)
            bead('Piping',gold,D,0,h,d+3,radius,1.26,24,6)
        lamp((0,end,h),radius*.88,orange,24,hotspot=True)



def oracle():
    # Three scythes on either side, bright azure seams under the joints.
    body=Carapace('Pearl',[(-202,0,44,2,5),(-169,0,27,44,34),(-130,0,17,78,45),
        (-73,0,-4,92,48),(-38,0,-14,79,44),(-2,0,-20,54,33),(42,0,-34,21,12),
        (58,0,-41,1,2)],mat=shell,n=44,k=46)
    for j in range(4):
        a=-161+j*49
        body.pane(lambda u:a+21*sin(u*pi),lambda u:a+43+21*sin(pi*u),.99,tau-.99,
                  t=3.47,n=24,k=13,trim=(1.42,1.21),gilt=brass)
        body.arc(lambda u:a+47+21*sin(pi*u),1.77,4.51,1.64,1.21,ice)
    rear=leg('Keel',[(-198,0,0,.5,.4),(-158,0,1,34,21),(-106,0,-8,57,43),
         (-62,0,-12,43,29),(3,0,-19,14,21),(24,0,-21,.5,.73)],1,width=1.83)
    rear.arc(lambda u:-162+39*abs(2*u-1),1.52,4.68,.34,1.64)
    for s in (-1,1):
        leaf=leg('Flank',[(-179,41,3,1,1),(-155,43,16,16,19),(-121,50,19,29,36),
             (-77,60,16,23,34),(-39,62,8,.3,.3)],s,width=1.5,ridge=2.1)
        leaf.arc(lambda u:-159+29*abs(u*2-1),-1.52,1.52,.38,1.34)
        housing=leg('Mantle',[(-175,46,47,.43,.64),(-150,55,43,13,16),(-111,62,35,25,28),
            (-71,70,22,23,31),(-42,65,13,22,18),(-4,44,5,12,13),(3,40,0,.3,.4)],
            s,[-44],width=1.88,ridge=3.4,lines=False)
        housing.line(lambda u:.53+.42*sin(u*pi),-144,-61,.56,1.63,ice)
        leg('Rear crescent',[(-231,45,91,.4,.3),(-208,68,77,7,7),(-180,80,63,16,12),
             (-167,80,55,17,14),(-140,73,46,9,9),(-116,62,39,3,3)],s,width=1.43,ridge=1.72)
        brow=leg('Crest',[(-144,119,70,.3,.34),(-131,98,63,13,6),(-117,82,55,19,10),
            (-105,64,50,16,11),(-96,55,44,8,7),(-92,54,41,.36,.34)],s,width=1.58,ridge=1.87)
        talon([(-10,27,-9,9,13),(25,21,-17,10,15),(58,19,-26,5,9),(81,11,-33,.3,.44)],s)
        for j,(x,d,h,upper,lower) in enumerate([
            (108,-76,-6,
             [(-84,102,0,7,12),(-60,123,-9,19,16),(-29,145,-26,15,15),(3,155,-40,15,15),(23,162,-51,7,8)],
             [(-30,165,-28,.46,.4),(-8,167,-33,12,12),(16,177,-42,19,19),(37,190,-55,18,17),
               (81,201,-76,15,12),(126,207,-89,9,7),(164,205,-94,.35,.38)]),
            (66,-18,1,
             [(-32,62,1,11,15),(-13,76,0,18,17),(2,90,-6,17,17),(24,103,-16,16,12),(54,114,-29,8,10)],
             [(-5,110,-4,.37,.23),(19,114,-9,12,13),(45,123,-17,18,19),(79,140,-32,19,17),
              (129,151,-53,15,13),(183,148,-72,10,9),(236,131,-75,.35,.24)]),
            (40,20,-16,
             [(6,36,-13,6,5),(24,46,-17,13,12),(44,57,-22,11,12),(72,66,-26,6,7)],
             [(33,66,-13,.32,.3),(56,66,-17,12,10),(87,73,-22,13,11),(124,72,-27,10,9),
              (165,60,-31,6,7),(191,44,-29,.24,.32)])]):
            tag=str(j)+'.'+str(s)
            mark=len(m.parts)
            for mat,r in [(ink,23-j*3),(ice,20-j*3),(iron,18-j*3)]:
                cyl('Hinge',mat,D,x*s,h,d-6,d+(3 if mat==ink else 7 if mat==ice else 12),r,n=22)
            makeover(mark,P(x*s,d,h),s*(53-11*j))
            m.bone('Reach'+tag,P(x*s,d,h),[])
            bicep=leg('Shoulder',upper,s,width=1.46,ridge=1.3)
            bicep.line(-1.67,upper[0][0]+9,upper[-1][0]-7,.69,1.55,ice)
            jnt=upper[-2]
            m.bone('Blade'+tag,P(jnt[1]*s,jnt[0],jnt[2]),[],'Reach'+tag)
            sword=leg('Razor',lower,s,width=2.11,ridge=3.49,lines=False)
            sword.line(.07,lower[0][0]+3,lower[-1][0]-2,.62,lambda u:.45+1.09*u,gold)
            sword.line(-1.23,lower[2][0]+5,lower[-1][0]-7,.05,lambda u:1.8-1.26*u,gold)
            sword.line(-1.54,lower[2][0]+3,lower[4][0]+13,.44,1.3,ice)
            sword.arc(lambda u:lower[2][0]+9-33*u,-1.65,1.55,.7,1.82)
            part('Root')
        # A wrist above the leg carries a folding crescent.
        m.bone('Axle'+str(s),P(84*s,-79,4),[])
        m.spindle('Stem',iron,P(81*s,-80,7),P(124*s,-77,5),13)
        m.spindle('Handle',shell,P(124*s,-77,5),P(164*s,-104,11),10)
        m.spindle('Inlay',gold,P(124*s,-77,15),P(164*s,-104,21),2)
        for x,d,h,r in [(124,-77,6,15),(163,-105,13,10)]:
            cyl('Pin',ink,V,x*s,d,h-r,h+r,r,n=24)
            bead('Ring',gold,V,x*s,d,h+r,r-1,1.28,22,6)
            sphere('Cap',brass,(x*s,d,h+r),r*.69,16)
            sphere('Bolt',ice,(x*s,d,h+1.68*r),r*.305,12)
        m.bone('Axe'+str(s),P(163*s,-105,11),[],'Axle'+str(s))
        axe=leg('Luna',[(-202,120,37,.44,.32),(-180,142,29,6,6),(-147,157,19,16,11),
                (-126,164,15,17,14),(-98,179,11,10,9),(-74,188,6,5,4),(-53,188,3,.23,.36)],
                s,width=1.47,ridge=2.9)
        axe.arc(lambda u:-117-10*cos(u*pi),-1.54,1.54,.34,1.24,brass)
        part('Root')
    face=Carapace('Shield',[(-209,0,53,1,1),(-178,0,59,29,15),(-150,0,56,47,21),
         (-111,0,47,54,25),(-76,0,32,52,27),(-32,0,17,47,21),(0,0,10,36,18),
         (34,0,-7,18,12),(55,0,-21,.36,.44)],mat=shell,n=43,k=50,crest=3.29)
    for s in (-1,1):face.line(lambda u:s*(.92+.53*sin(pi*u)),-208,54,.62,1.65)
    for d,v in [(-179,29),(-154,41),(-1,-55),(22,-50),(49,-32)]:
        face.arc(lambda u:d+v*abs(2*u-1)**1.28,-1.4,1.4,.84,1.47)
    face.line(0,-207,51,.5,1.02,brass)
    for s in (-1,1):
        face.line(lambda t:s*(.62+.22*sin(pi*t)),-138,-14,.73,1.06,brass)
    lens('Lagoon',-88,74,29,49,21,-.414,1.21,6)



def scroll(f,d,t,du,dt,g=.86):
    path=[]
    for j in range(count(49)):
        u=j/(count(49)-1)
        a=u*tau*1.21
        path.append(f.p(d+du*cos(a)*(1-u*.75),t+dt*sin(a)*(1-u*.75),.58))
    rail('Volute',gold,path,lambda u:g*(1.09-u*.8))

def sabre(label,s,st,steps):
    # A scallop with a swept-back tip sprouts from each side of the
    # cutting edge. The spine carries a second, finer gilded ridge.
    f=leg(label,st,s,width=1.31,ridge=4)
    f.line(lambda u:.45+.31*sin(pi*u),f.a+4,f.b-4,.42,.68,brass)
    f.line(lambda u:-.57-.38*ease(0,.88,u),f.a+12,f.b-3,.43,1.07,gold)
    for side in (-1,1):
        for j in range(steps):
            u=(j+(.17 if side<0 else .37))/steps
            d=mix(f.a+38,f.b-32,u)
            q=f.w(d)
            l=14*(1-u)+2
            # Extend from within the blade. Turn the barb back into the
            # stalk a little earlier on the shorter teeth near the tip.
            a=d-l*.61
            b=d+l*1.38
            tip=f.p(a-1,side*1.47,clamp(q*.59,3,12))
            foot=f.p(a-4,side*.73)
            def section(v):
                h=mix(a,b,v)
                start=f.p(h,side*.78)
                end=f.p(h,side*1.72)
                t=tip.lerp(end,1-(1-v)**3.8)
                mid=start.lerp(t,.59)
                high=Vector((0,0,min(8,.55*f.z(h))*(1-v)))
                return (t,mid+high,start,mid-high)
            k=count(14)
            rows=[section(i/k) for i in range(k+1)]
            m.loft('Scallop',shell,rows,smooth=False)
            rail('Spur',gold,[p[0] for p in rows],lambda u:.46+.61*u,7)
            rail('Knife edge',brass,[foot.lerp(tip,(i/6)**.91) for i in range(7)],.82,6)
    return f

def empress():
    coreplate=Carapace('Belly',[(-198,0,2,1,1),(-174,0,5,42,22),(-130,0,-5,72,42),
        (-91,0,-15,82,43),(-42,0,-18,68,40),(11,0,-23,46,26),(55,0,-26,37,24),
        (101,0,-28,19,14),(126,0,-28,2,2)],mat=jet,k=54,n=40)
    for j in range(5):
        a=-164+j*48
        coreplate.pane(lambda u:a+12*sin(u*pi),lambda u:a+46+11*sin(pi*u),1.36,tau-1.36,
                      t=4.24,n=30,k=14,trim=(1.21,.93),gilt=brass)
        if j in (1,2):coreplate.arc(lambda u:a+47+12*sin(pi*u),1.55,4.73,1.52,1,ice)
    exhaust(0,-185,-5,18,ice,1.71)
    for s in (-1,1):
        exhaust(s*38,-157,-12,15,ice,1.26)
        leg('Heel',[(-194,38,-36,.4,.4),(-159,46,-32,13,9),(-128,59,-20,17,11),
             (-88,57,-17,11,9),(-54,49,-22,.36,.31)],s,width=1.32)
        leg('Wing spur',[(-229,32,68,.42,.39),(-202,43,57,5,7),(-173,51,45,13,12),
            (-151,52,31,15,13),(-131,46,22,14,19),(-102,36,14,2,2)],s,width=1.4,ridge=3)
        leg('Thistle',[(-195,91,49,.38,.34),(-178,99,41,5,5),(-156,102,35,11,10),
            (-140,95,32,15,12),(-126,78,27,17,9),(-113,65,26,3,3)],s,width=1.32,ridge=2.26)
        leg('Ear',[(-146,87,34,.32,.3),(-134,69,37,8,13),(-125,62,29,14,13),(-103,62,22,2,3)],
            s,width=1.11,lines=False)
        # Cyan gills under the wing and behind the leg joints.
        socket=Carapace('Gill',[(-124,81,7,1,1),(-101,75,8,21,24),(-73,66,4,23,26),
              (-46,54,-2,19,21),(-16,46,-9,5,4)],s,ebony,k=22,n=22)
        for j in range(7):
            d=-106+8*j
            socket.arc(lambda t:d+8*t,.71,1.88,.58,1.91,ice,12)
        hood=leg('Opera wing',[(-130,135,62,.37,.32),(-117,106,55,16,10),(-100,83,48,33,15),
             (-77,66,42,26,14),(-51,53,35,18,13),(-26,44,23,.46,.27)],s,width=1.74,ridge=4.22,
             sweep=lambda d:-17*ease(-128,-93,d)*ease(-37,-79,d))
        scroll(hood,-104,.36,13,.75)
        scroll(hood,-82,-.32,15,-.69)
        hood.line(lambda u:-.44+.56*sin(u*pi*2),-119,-62,.37,.63)
        # Outer pair of forelimbs. Wrist tips curl away from the saw.
        for j,(x,d,h,st,blade,n) in enumerate([
            (74,-65,-2,
            [(-84,72,4,4,5),(-66,91,-6,13,16),(-47,108,-14,16,14),(-25,129,-21,15,14),
              (-2,148,-33,13,12),(22,158,-41,6,5)],
            [(-33,159,-14,.28,.32),(-6,178,-25,12,16),(18,191,-39,19,15),(61,205,-58,14,15),
             (107,215,-75,9,11),(153,219,-89,5,5),(191,217,-89,.28,.31)],6),
            (39,1,-17,
            [(-14,35,-12,4,6),(3,50,-17,14,14),(18,62,-21,15,12),(39,75,-29,13,11),(62,81,-35,4,4)],
            [(-8,80,-14,.37,.32),(12,84,-16,9,8),(42,90,-24,19,14),(75,104,-35,17,13),
             (123,112,-53,13,12),(171,112,-71,9,7),(209,108,-78,5,5),(238,99,-81,.28,.29)],7)]):
            tag=str(j)+'.'+str(s)
            m.bone('Arm'+tag,P(x*s,d,h),[])
            elbow=leg('Femur',st,s,[d+27],1.42,ridge=3)
            elbow.line(-1.62,st[1][0],st[-2][0],.7,1.11,ice)
            ax,bx,cx=st[2][:3]
            leg('Hook',[(ax-28,bx+12,cx+26,.31,.23),(ax-11,bx+15,cx+12,10,7),
                (ax,bx+9,cx+6,10,9),(ax+11,bx+4,cx,2,2)],s,width=1.34)
            joint=st[-2]
            m.bone('Saw'+tag,P(joint[1]*s,joint[0],joint[2]),[],'Arm'+tag)
            rounded('Wrist',shell,(joint[1]*s,joint[0],joint[2]),17,21,15,n=20,k=13)
            bead('Collar',brass,D,joint[1]*s,joint[2],joint[0],15.6,1.52,24,5)
            sphere('Hand',brass,(joint[1]*s,joint[0],joint[2]+14),7,16)
            sphere('Contact',ice,(joint[1]*s,joint[0],joint[2]+19),3,12)
            saw=sabre('Imperial blade',s,blade,n)
            saw.arc(lambda u:blade[2][0]+13-26*u,-1.41,1.56,.38,1.75)
            part('Root')
        m.bone('Fang'+str(s),P(19*s,43,-20),[])
        jaw=leg('Pincer',[(28,20,-9,3,3),(53,26,-10,9,11),(86,31,-14,8,13),
           (122,25,-18,7,7),(156,10,-20,.23,.33)],s,width=1.43,ridge=1.35)
        jaw.line(-1.48,74,146,.4,1.34,ivory)
        part('Root')

    leg('Vent hood',[(-211,0,12,.4,.3),(-183,0,23,17,11),(-144,0,30,46,23),
        (-82,0,12,33,23),(-48,0,8,5,4)],1,width=1.42)
    leg('Keel',[(-193,0,-41,.4,.43),(-146,0,-51,19,14),
        (-110,0,-54,24,17),(-79,0,-53,17,14),(-8,0,-42,.4,.4)],1,width=1.41)
    # Nested shields under the three teardrop windows.
    hood=leg('Crown',[(-233,0,84,.3,.38),(-205,0,70,10,12),(-170,0,54,27,13),
        (-143,0,43,39,16),(-103,0,38,47,21),(-79,0,35,46,18),
        (-39,0,27,33,17),(11,0,14,27,14),(49,0,2,19,14),(78,0,-5,13,6),
        (113,0,-17,.35,.3)],1,width=1.66,ridge=3)
    for j,(d,b) in enumerate([(-204,36),(-177,36),(-145,45),(32,-56),(55,-26),(76,-29)]):
        hood.arc(lambda u:d+b*abs(2*u-1)**1.24,-1.63,1.63,.41,1.23)
    for s in (-1,1):
        hood.line(lambda u:s*(.59+.22*sin(pi*u)), -162,64,.42,.97,brass)
        hood.line(lambda u:s*(.94+.37*sin(pi*u)), -213,83,.38,.79,brass)
        scroll(hood,-156,s*.57,12,s*.44,.91)
        fin=leg('Flare',[(-34,41,21,4,3),(-18,39,17,7,6),(9,32,7,13,9),
             (29,27,7,6,5),(59,20,5,.23,.31)],s,width=1.18)
    for j,(d,w,b,h) in enumerate([(-102,14,21,62),(-54,12,19,53),(-10,11,18,42)]):
        lens('Vault '+str(j+1),d,h,w,b,11,-.207,1.67,2.2,point=.085,facets=True)
    m.bone('Lance',P(0,59,-25),[])
    cyl('Beam',jet,D,0,-25,41,103,13)
    for d in range(59,102,13):
        bead('Electrode',gold,D,0,-25,d,13,1.52,22,6)
    lamp((0,101,-25),12,ice,20,hotspot=True)
    spin('Flare',ice,D,0,-25,[(107,4),(115,5),(125,3),(133,.4)],12)


def striker():
    # Y here is the measured ordinate in the top drawing. As the fighter
    # faces the aliens, positive Y runs down the body toward the tail.
    def coat(label,tint,metal,rough,finish):
        mat=m.material(label,tint,metal,rough)
        finishes[mat.name]=next(a for a in finishes.values() if a.name==finish)
        return mat
    pearl=coat('Pearl','e6dfd3',.462,.336,'Shell')
    rim=coat('Bright alloy','c9d2db',.644,.302,'Electrum')
    carbon=coat('Graphite','40434b',.382,.381,'Ceramics')
    seam=coat('Recess','0c1221',.382,.381,'Ceramics')
    steel=coat('Titanium','646874',.644,.302,'Electrum')
    blue=coat('Regatta','1c6db6',.462,.336,'Shell')
    stripe=coat('Safety orange','ff8a1d',.462,.336,'Shell')
    blueglass=coat('Intake glass','038ec4',.644,.302,'Electrum')
    ion=m.material('Flame','64eefd',.08,.2,2.47)
    def body(name,mat,stations,bevel=1.4,center=0):
        rings=[]
        for y,w,lo,hi in stations:
            h=hi-lo
            rings.append([P(center+x*w,y-246,lo+z*h) for x,z in [
                (-.66,0),(-1,.2),(-1,.62),(-.65,1),(.65,1),(1,.62),(1,.2),(.66,0)]])
        return m.loft(name,mat,rings,bevel)

    def plate(name,mat,side,shape,depth=7,bevel=1):
        return m.loft(name,mat,[[P(side*x,y-246,z+d) for x,y,z in shape] for d in [-depth,0]],bevel)

    def pipe(name,mat,x,z,stations):
        return spin(name,mat,D,x,z,[(y-246,r) for y,r in stations],count(30))

    body('Keel',carbon,[(23,11,-7,7),(65,26,-15,17),(114,42,-22,31),(151,45,-31,29),
                        (227,51,-43,32),(312,49,-41,28),(433,27,-39,19),(470,13,-29,13)])
    body('Belting',seam,[(35,11,-8,8),(118,39,-23,16),(220,53,-43,29),(322,44,-47,15),
                        (440,22,-39,10),(471,9,-21,5)])
    body('Ventral plate',steel,[(86,16,-18,-14),(147,31,-32,-15),(260,39,-50,-26),
                         (379,30,-53,-29),(445,14,-43,-24)])
    for i in range(8):
        body('Grille',carbon,[(247+i*13,29,-52,-34),(256+i*13,28,-52,-33)])
    body('Spine',steel,[(223,30,12,38),(353,19,-16,30),(470,10,-18,14)])
    body('Nose cap',pearl,[(21,12,-7,9),(39,19,-11,16)])
    body('Bow',pearl,[(40,19,-12,17),(64,27,-17,23)])
    body('Canopy gasket',seam,[(60,11,13,22),(104,29,18,43),(156,32,20,48),(202,20,23,46),(228,16,14,45)])
    # Cockpit blue deepens at the seal. The central crown is a second
    # polished facet cut into the same canopy, so no highlights z-fight.
    canopy=pigment('Canopy',.08,.326,1.09)
    canopy.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.184
    finishes[canopy.name]=m.material('Crystal','ffffff',.08,.326)
    profile=[(70,7.8,18,27,30),(115,24.5,31,44,61),(127,24.9,32,46,63),
             (149,24.3,33,49,65),(194,14.5,36,52,68)]
    rings=[]
    colors=[]
    for j,(y,w,base,edge,top) in enumerate(profile):
        ring=[]
        for f,z,c in [(-1,base,'021726'),(-1,edge,'003851'),(-.36,top-3,'027191'),
                  (-.19,top-.62,'01739a'),(0,top+.28,'0cc5ed'),(.19,top-.62,'01a5d1'),
                  (.36,top-3,'017eb5'),(1,edge,'003458'),(1,base,'010b26')]:
            ring.append(P(f*w,y-246,z))
            rgb=color(c)
            if abs(f)<.36:
                rgb=blend(rgb,color('06defc'),.616 if j==2 else .22 if j==1 else 0)
            colors.append([a*.59 for a in rgb])
        rings.append(ring)
    lens=m.loft('Sapphire',canopy,rings,smooth=False)
    dye(lens,lambda v:colors[v.index])
    body('Hatch',steel,[(194,14,26,66),(202,12,25,51),(221,11,26,48)])
    body('Latch',carbon,[(202,7,41,51),(217,8,43,50)])
    body('Hump',carbon,[(201,32,8,40),(225,29,2,39),(270,23,1,37),(311,14,6,33)])
    body('Aft shield',pearl,[(222,19,26,50),(245,26,26,49)])
    body('Middle shield',pearl,[(246,25,23,49),(281,21,19,47)])
    body('Rear shield',pearl,[(282,21,18,46),(313,14,23,41)])
    body('Cover plate',rim,[(245,10,44,48.6),(256,14,43,47.77),(279,10,40,46.3)])
    body('Jet divider',carbon,[(313,19,-10,36),(362,15,-10,34),(472,10,-23,19)])
    body('Upper spine',steel,[(314,18,27,37),(360,16,23,34)])
    body('Trailing spine',steel,[(362,15,19,34),(462,10,-11,20)])
    m.box('Nozzle divider',carbon,P(0,219,-2),(24,17,44),2.7)
    m.box('Rear grille',seam,P(0,228,0),(15,3,34),1.19)
    for i in range(7):
        m.box('Louvre',steel,P(0,229.4,-13.7+i*4.6),(12,1.8,1.7),.47)
    for s in [-1,1]:
        label = '.L' if s<0 else '.R'
        m.active = 'Root'
        # Each cockpit rail is a loft in the transverse plane with
        # reversed inner chamfers. End faces show true panel seams.
        def fairing(st):
            rings=[]
            for y,w,g,z,t,b in st:
                rings.append([P(s*u,y-246,h) for u,h in [
                    (g,b+1),(w-3,b),(w,b+4),(w,z),(w-4,z+2),(g+3,t),
                    (g,t-.66),(g,t-4.88)]])
            m.loft('Cabin rail',pearl,rings,1.04)
        fairing([(40,18,11,15,17,-9),(63,26,10,22,25,-14),(114,43,30,33,46,-19)])
        fairing([(115,43,30,33,46,-19),(149,49,31,36,49,-18)])
        fairing([(150,49,31,36,49,-18),(192,43,20,38,49,4),(222,32,14,33,49,7)])
        fairing([(222.8,31,14,30,47,7),(247,25,13,28,46,14),(271,19,12,26,40,19)])
        plate('Rail base',seam,s,[(12,41,14),(40,115,30),(44,150,32),(38,198,32),
                    (26,235,28),(18,227,36),(21,198,41),(32,144,43),(28,111,41)],18,1)
        plate('Intake',carbon,s,[(43,152,22),(86,210,10),(86,256,5),(57,241,20),(46,268,23),(33,289,24)],32,2)
        plate('Intake lip',rim,s,[(46,152,23),(87,210,12),(87,253,9),(81,246,9),(80,211,12)],6)
        plate('Chine',steel,s,[(50,162,24),(78,208,14),(78,235,14),(49,207,24)],25)
        m.box('Flank inlet',seam,P(s*86,-18,-7),(4,37,24),1.8)
        for j in range(5):
            y=214+j*6
            m.box('Inlet baffle',steel,P(s*88,y-246,-7),(3,2,19),.6)
        plate('Lateral fairing',steel,s,[(46,189,30),(54,214,27),(50,291,28),
              (27,311,26),(23,283,29)],23)
        m.box('Vent gasket',seam,P(s*38,19,29),(10,33,6),2.66)
        m.box('Inlet',carbon,P(s*38,19,30),(6,30,6),2.1)
        x = s*43
        pipe('Intake spike',steel,x,0,[(286,3),(320,19),(357,22)])
        pipe('Turbine',carbon,x,0,[(319,17),(330,21),(353,22),(405,24),(422,23),(454,22),(464,18)])
        for y,r in [(323,19),(336,21),(352,23),(395,24),(416,25),(450,23)]:
            pipe('Turbine collar',steel,x,0,[(y-3,r-1),(y-1,r+1),(y+3,r+1),(y+5,r-1)])
        pipe('Exhaust bell',steel,x,0,[(453,17),(456,21),(465,21),(468,19.5),(469,17)])
        cyl('Throat',carbon,D,x,0,221,225,16.5,1,28)
        tube('Lip',rim,D,x,0,221,224,15.7,18.5,1,26)
        bead('Flame ring',blueglass,D,x,0,225,13.2,2.33,26,6)
        cyl('Afterburner',ion,D,x,0,224,226,10.53,1.3,26)
        sphere('Heat',hot,(x,222,0),6.04,16)
        for i in range(8):
            a=tau*i/8
            m.box('Turbine tile',steel,P(x+21*cos(a),190,21*sin(a)),(2.18,23,2.3),.69)
        # Fin hinge and the wing actuators have independent keyframes.
        m.bone('Fin'+label,Vector((x,246-397,20)),[])
        m.box('Fin root',steel,P(x,151,21),(8,57,9),2.1)
        m.loft('Stabilizer',blue,[[(s*(u+d),246-y,z) for u,y,z in
            [(42,363,20),(63,409,78),(65,436,78),(45,425,15)]] for d in [-3,3]],1.21)
        m.spindle('Edge',rim,P(s*42,118,22),P(s*63,163,78),1.24,9)
        m.bone('Aileron'+label,Vector((s*65,246-340,-9)),[])
        plate('Wing root shield',steel,s,[(76,388,10),(153,392,-3),(147,418,-5),(69,408,8)],15)
        plate('Wing core',carbon,s,[(45,226,5),(95,276,1),(241,379,-19),(241,426,-23),(173,402,-17),(62,415,-6)],15,1.6)
        plate('Root fairing',pearl,s,[(50,226,26),(87,272,17),(87,296,17),(68,286,18),(50,269,24)],26)
        plate('Root panel',pearl,s,[(68,287,18),(87,298,17),(87,342,15),(68,348,16)],23)
        plate('Stripe',blue,s,[(87,276,16),(154,328,-1),(154,349,-1),(87,299,16)],16)
        plate('Wing panel A',pearl,s,[(88,300,16),(154,350,-1),(154,385,-2),(88,342,15)],18)
        plate('Wing panel B',pearl,s,[(88,344,15),(154,387,-2),(154,410,-3),(88,390,14)],18)
        plate('Flap',carbon,s,[(68,349,16),(87,344,15),(87,391,14),(71,406,13)],22)
        plate('Wing tip',blue,s,[(193,346,-6),(237,378,-16),(237,426,-19),(193,407,-8)],16)
        plate('Aileron',blue,s,[(193,386,-4),(236,411,-14),(236,426,-16),(193,405,-6)],6)
        for j in range(2):
            m.spindle('Seal',carbon,P(194*s,118+22*j,-5),P(236*s,148+17*j,-16),.76,6)
        plate('Rescue stripe',stripe,s,[(236,376,-14),(245,383,-16),(245,431,-19),(236,428,-17)],21)
        x = s*168
        m.bone('Pylon'+label,P(x,98,-11),[],'Aileron'+label)
        body('Gun pod',carbon,[(316,28,-33,15),(340,35,-36,21),(410,35,-36,22),(443,24,-28,13)],2,x)
        body('Aft cassette',steel,[(408,21,-26,13),(435,23,-22,17),(449,19,-25,12)],1.4,x)
        m.box('Access recess',seam,P(x,201,-5),(27,9,28),2.16)
        m.box('Lid',carbon,P(x,202,-5),(24,8,25),1.12)
        for u in (-17,17):m.box('Heel',steel,P(x+u,196,-5),(12,21,38),3.9)
        body('Access hatch',steel,[(336,12,9,25),(353,17,10,29),(397,17,10,29),(418,12,7,23)],1.4,x)
        body('Latch',carbon,[(352,12,24,30),(396,12,24,30)],.6,x)
        for u in [-17,17]:
            body('Rail',steel,[(315,7,-18,22),(341,11,-20,26),(408,11,-20,24),(444,6,-19,16)],1.1,x+u)
            body('Runner',rim,[(319,1.04,18,23),(343,1.41,21,27),(407,1.42,21,25),
                                (439,1.06,12,18)],.4,x+u)
        m.box('Carrier',seam,P(x,81,13),(28,16,12),2.6)
        for j in range(2):m.box('Terminal',steel,P(x,78+6*j,19),(23,4,2),.75)
        m.box('Catch',steel,P(x,127,30),(22,34,3),1.34)
        m.box('Index',rim,P(x,150,30),(22,3,2),.53)
        m.box('Rear bumper',rim,P(x,165,23),(31,5,6),1.6)
        m.bone('Barrels'+label,Vector((x,-77,0)),[],'Pylon'+label)
        for u in [-17,17]:
            pipe('Barrel',steel,x+u,0,[(234,7),(237,9),(263,9),(269,6.6),(302,6.6),(308,9),(326,9)])
            tube('Muzzle ring',rim,D,x+u,0,-9,-13,5.94,8.15,.6,20)
            tube('Facing',carbon,D,x+u,0,-11,-13.3,5,6.22,.44,20)
            pipe('Muzzle',seam,x+u,0,[(234,5.5),(235,5.5)])
            for y in (240,264,303):
                pipe('Barrel band',carbon,x+u,0,[(y,9),(y+4,9)])


def key(name,matrix):
    bone=bones[name]
    rest=bone.bone.matrix_local
    basis=rest.inverted() @ matrix @ rest
    shift,q,scale=basis.decompose()
    if name in previous and previous[name].dot(q)<0:q.negate()
    previous[name]=q
    bone.location=shift
    bone.rotation_quaternion=q
    bone.scale=scale
    for prop in ['location','rotation_quaternion','scale']:
        bone.keyframe_insert(prop,frame=f,group=name)
def rotate(name,x=0,y=0,z=0,delta=(0,0,0)):
    R=rotation('Z',z) @ rotation('Y',y) @ rotation('X',x)
    mat=Matrix.Translation(Vector(delta)) @ about(m.bones[name],R)
    key(name,mat)
    return mat



def animate():
    # Idle 1..49 and attack 49..73, with the same bind pose on the seam.
    t=min(1,(f-1)/48)
    a=max(0,(f-49)/24)
    idle=sin(t*tau)
    flex=.5-.5*cos(t*tau)
    fire=ease(0,.46,a)*(1-ease(.61,1,a))
    kick=ease(.47,.56,a)*ease(.93,.66,a)
    rotate('Root',x=idle*1.7+kick*2,y=sin(t*2*tau)*2.3,delta=P(0,0,flex*3+fire*2))
    if name=='bomber':
        rotate('Racks',delta=P(0,7*kick,-29*ease(.24,.55,a)*ease(.94,.75,a)))
        rotate('Mortar',delta=P(0,7*fire-13*kick,0))
        for s in (-1,1):
            i=str(s)
            rotate('Scythe'+i,x=-5*flex+fire*6,y=-5*s*idle,z=s*(4*idle+9*fire-1.7*kick))
            rotate('Tarsus'+i,x=flex*10+3*kick,z=s*(-3*idle-6*fire))
            rotate('Hook'+i,x=idle*10,z=s*(5*flex+7*fire))
            rotate('Battery'+i,x=idle*7+fire*25,delta=P(0,-10*kick,0))
            spread=flex*.13+ease(0,.39,a)*ease(1,.75,a)
            rotate('Door'+i,y=-s*spread*62)
            for j in (-1,1):
                rotate('Hatch'+i+'.'+str(j),x=-j*spread*58,z=j*s*spread*18)
    elif name=='lance':
        rotate('Snout',delta=P(0,7*fire-19*kick,0))
        for s in (-1,1):
            rotate('Sickle'+str(s),x=7*idle+7*fire,y=s*8*idle,z=s*(4*flex-9*fire+8*kick))
    elif name=='weaver':
        for s in (-1,1):
            rotate('Delta'+str(s),x=idle*4,y=s*(-17*idle-8*fire),z=s*(4*flex-4*fire))
            rotate('Rudder'+str(s),x=flex*6,y=s*(12*idle+9*fire),z=s*(4*idle+11*fire))
        for s in (-1,0,1):
            rotate('Cannon'+str(s),delta=P(s*1.8*fire,6*fire-16*kick,0))
    elif name=='brood':
        for s in (-1,1):
            rotate('Scythe'+str(s),x=6*idle-3*fire,y=s*4*idle,z=s*(4*idle+11*fire-7*kick))
            rotate('Fang'+str(s),x=-5*idle,z=s*(6*flex-9*fire+8*kick))
        rotate('Emitter',x=fire*23,delta=P(0,9*fire-8*kick,0))
    elif name=='crown':
        for s in (-1,1):
            gun_pose('Lower',s,20,5*idle-14*fire,5*flex,21*kick)
            gun_pose('Upper',s,25,-6*idle-16*fire,-5*flex+9*fire,18*kick)
            rotate('Quill'+str(s),x=idle*4,y=s*(6*fire-3*idle))
        rotate('Choke',delta=P(0,9*fire-17*kick,0))
    elif name=='lancer':
        for s in (-1,1):
            gun_pose('Cluster',s,138,6*idle-16*fire,7*flex,17*kick)
            gun_pose('Beam',s,90,-5*idle+6*fire,4*idle,19*kick)
            gun_pose('Flare',s,54,4*idle-6*fire,8*flex,14*kick)
            gun_pose('Dart',s,24,-4*idle-13*fire,-7*fire,18*kick)
        rotate('Choke',delta=P(0,11*fire-18*kick,0))
    elif name=='oracle':
        for s in (-1,1):
            for j in range(3):
                tag=str(j)+'.'+str(s)
                pulse=sin(t*tau-.91*j)*sin(t*pi)
                rotate('Reach'+tag,x=5*pulse-3*fire,y=5*pulse*s,z=s*(2.75*pulse+fire*(6-j)))
                rotate('Blade'+tag,x=5*pulse+14*fire-8*kick,z=s*(3*idle-6*fire+5*kick))
            rotate('Axle'+str(s),x=4*idle-7*fire,z=s*(4*idle+9*fire))
            rotate('Axe'+str(s),x=10*flex,z=s*(9*idle+26*fire-16*kick))
    elif name=='empress':
        rotate('Lance',x=-5*fire,delta=P(0,8*fire-9*kick,0))
        for s in (-1,1):
            for j in range(2):
                tag=str(j)+'.'+str(s)
                wave=sin(t*tau-.83*j)*sin(pi*t)
                rotate('Arm'+tag,x=wave*8-4*fire,z=s*(5*wave+8*fire))
                rotate('Saw'+tag,x=-9*wave+6*fire,z=s*(4*idle+4*fire-13*kick))
            rotate('Fang'+str(s),x=7*flex,z=s*(3*idle+18*fire))
    elif name=='striker':
        # The four guns fire in alternating pairs. The yaw trims follow
        # their parent ailerons, keeping barrels and pod rigidly attached.
        for s in (-1,1):
            label='.L' if s<0 else '.R'
            rotate('Fin'+label,y=s*(8*flex+16*fire))
            rotate('Aileron'+label,y=s*(4*idle-5*fire),x=flex*2-3*fire)
            rotate('Pylon'+label,x=-flex*2)
            charge=sin(pi*a*2)**2
            recoil=kick if s<0 else ease(.56,.66,a)*ease(.91,.73,a)
            rotate('Barrels'+label,delta=P(0,-6*fire+12*recoil-3.5*charge,0))


def proof():
    span,z=604 if name in ('brood','oracle','lancer','striker','crown','empress') else 520,0
    m.studio(span,beauty=(.52,1 if name=='striker' else -1,.79),lights=[
        ('Key',(-.63,-.62,1.476),68,'ffeacc'),('Softbox',(.93,-.61,.89),33,'ffe1c2'),
        ('Face',(.07,-1.36,.18),13,'ffebdb'),('Rim',(.48,1.11,1.45),118,'fff4db'),
        ('Glacier',(-1,.6,.71),38,'b6caff'),('Sky',(.08,.38,1.47),27,'fff8e4'),
        ('Silver',(-.91,.49,.234),32,'ffd5ac'),('Lilac',(1.12,.4,.29),40,'ebdeff'),
        ('Soft',(-.16,-.6,-.84),9.4,'ffcda8'),('Tail',(.25,.97,-.48),16.7,'ffd99b')])
    scene.world.color=(.095,.101,.134)
    scene.view_settings.view_transform='Standard'
    scene.view_settings.look='None'
    scene.view_settings.exposure=-.82
    camera=scene.camera
    center=Vector((0,0,z))
    camera.location+=center
    scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(BUILD/(m.name+'.blend')),compress=True)
    if '--proof' not in args:return
    scene.world.use_nodes=True
    nt=scene.world.node_tree
    bg=nt.nodes['Background']
    mix=nt.nodes.new('ShaderNodeMixRGB')
    mix.inputs[1].default_value=(*scene.world.color,1)
    mix.inputs[2].default_value=(.028,.031,.038,1)
    nt.links.new(nt.nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray'],mix.inputs[0])
    nt.links.new(mix.outputs[0],bg.inputs[0])
    scene.cycles.samples=16 if '--fine' in args else 6
    scene.render.use_persistent_data=True
    scene.render.film_transparent=False
    views=[('top',0,pi*.5),('side',-pi*.5,0),('front',0,.249 if name=='bomber' else .69),('back',pi,-.285 if name=='bomber' else -.065),('action',.7,.72)]
    for label,a,e in views:
        if name=='striker':
            if label=='front':a,e=pi,.269
            if label=='back':a,e=0,.148
            if label=='action':a=pi-.566
        scene.frame_set(62 if label=='action' or (label in ('side','front') and name=='bomber') else 1)
        eye=Vector((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))
        camera.location=center+eye*1480
        camera.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler() if label!='top' else (0,0,0)
        camera.data.ortho_scale=674 if name=='striker' and label=='action' else span
        scene.render.resolution_x=512
        scene.render.resolution_y=512
        scene.render.filepath=str(BUILD/(m.name+'-'+label+'.png'))
        bpy.ops.render.render(write_still=True)
    scene.frame_set(1)


for name in shells:
    if name not in args:continue
    m=Model('nova-'+name)
    scene=m.scene
    palette()
    globals()[name]()
    enamel()
    print(name,len(m.parts),'pieces',sum(len(o.data.vertices) for o in m.parts),'vertices')
    m.rig()
    bones=m.armature.pose.bones
    previous={}
    for bone in bones:bone.rotation_mode='QUATERNION'
    scene.frame_end=73
    for f in range(1,74):animate()
    scene.frame_set(1)
    if not low:proof()
    if '--export' in args:
        m.name=name
        m.export('nova-striker/assets',17,frame_step=1,finishes=finishes)
