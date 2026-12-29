"""Crimson Descent • survey saucer and its pilot, in turnaround coordinates."""
import sys
from pathlib import Path
from math import sin,cos,pi
sys.path.insert(0, str(Path(__file__).parent))
from atelier import Model, RESCUE_LIGHTS

m = Model('saucer')
jade=m.material('Atlantic enamel','256875',.5,.24)
rim=m.material('Dark teal','254043',.4,.3)
liner=m.material('Graphite','29212a',.3)
gold=m.material('Polished brass','f4c575',.63,.23)
titanium=m.material('Titanium','a49686',.7,.28)
hot=m.material('Neon core','ff3f18',.08,.23,1.9)
red=m.material('Indicator','dd2717',.15,.24,.46)
skin=m.material('Pistachio','8ac348',.09,.26)
dark=m.material('Moss','4a721b',.17)
eye=m.material('Inky','101726',.36,.155)
gleam=m.material('Lens flare','faffee',0,.29,1)
shell=m.material('Clear canopy','9feaf5',.13,.14)
shell['transparent']=True
pane=shell.node_tree
bsdf=pane.nodes['Principled BSDF']
surface=pane.nodes['Material Output'].inputs['Surface']
transmit=pane.nodes.new('ShaderNodeBsdfTransparent')
transmit.inputs[0].default_value=(.935,.99,1,1)
falloff=pane.nodes.new('ShaderNodeLayerWeight')
falloff.inputs['Blend'].default_value=.3
gain=pane.nodes.new('ShaderNodeMath')
gain.operation='MULTIPLY'
gain.inputs[1].default_value=.42
pane.links.new(falloff.outputs['Facing'],gain.inputs[0])
mix=pane.nodes.new('ShaderNodeMixShader')
pane.links.new(gain.outputs[0],mix.inputs[0])
pane.links.new(transmit.outputs[0],mix.inputs[1])
pane.links.new(bsdf.outputs[0],mix.inputs[2])
pane.links.new(mix.outputs[0],surface)
shell.surface_render_method='BLENDED'
shell.use_backface_culling=True
glint=m.material('Aqua highlights','b2ffff',.5,.18,.18)

def z(y):
    return 492-y


def turn(name,mat,rings,sides=48):
    return m.lathe(name,mat,[(z(y),r) for y,r in rings],sides=sides)


def pin(a,r,d,y,rad,mat,name='Bolt'):
    return m.spindle(name,mat,(r*cos(a),r*sin(a),z(y)),(d*cos(a),d*sin(a),z(y)),rad)


turn('Cabin',shell,[(302,1),(302.5,13),(305,30),(312,51),(325,75),(340,93),
                   (361,110),(389,122),(419,130),(451,134),(487,136),(505,136)])
# Thin optical highlights at the rim stay readable at the smallest zoom.
for side in (-1,1):
    for sign in (-1,1):
        m.loft('Dome reflection',glint,[
            [(side*(x+width*cos(j*pi/4)),sign*(y+1.3*sin(j*pi/4)),z(h)) for j in range(8)]
            for x,y,h,width in [(52,56,326,.4),(62,58,331,4),(72,59,338,6),
                               (81,59,346,6),(91,59,357,6),(97,59,366,3),(99,59,369,.2)]],smooth=True)
turn('Cabin floor',rim,[(491,100),(492,118),(500,141),(511,135)])
turn('Canopy seal',gold,[(497,139),(497,148),(498,154),(503,156),(508,155),(511,146)])
turn('Upper deck',jade,[(506,141),(509,158),(517,177),(526,196),(538,214),
                       (551,229),(562,235),(564,228)])
m.loft('Cockpit seat',rim,[[(r*cos(j*pi/18),r*.72*sin(j*pi/18)-47,z(h)) for j in range(36)]
                            for h,r in [(461,45),(464,85),(471,112),(480,119),(504,122)]],smooth=True)
turn('Underside',rim,[(598,216),(618,205),(637,171),(648,131),(658,101),(660,72)])
turn('Lower lip',gold,[(604,197),(605,211),(609,218),(615,217),(619,208),(619,188)])
for j in range(8):
    a=pi*j/4
    for d in (-.045,.045):
        for r,h in [(173,516),(215,539)]:
            m.gem('Panel rivet',titanium,(r*cos(a+d),r*sin(a+d),z(h)),(5,5,4),8)
    for r,u,h,k in [(156,198,510,527),(198,230,527,552)]:
        m.spindle('Hull seam',liner,(r*cos(a),r*sin(a),z(h)),(u*cos(a),u*sin(a),z(k)),1.4,6)
m.bone('Rotor',(0,0,z(580)),[(1,(0,0,0),(0,0,0)),(25,(0,0,90),(0,0,0)),(49,(0,0,180),(0,0,0))])
turn('Equator',rim,[(556,230),(561,237),(575,236),(591,231),(606,219),(608,189)])
turn('Upper lip',titanium,[(555,231),(556,236),(560,238),(565,236),(566,232)])
for j in range(8):
    a=pi*j/4
    pin(a,216,238,584,22,liner)
    pin(a,231,242,584,19,gold)
    m.gem('Warning light',red,(240*cos(a),240*sin(a),z(584)),(14,14,15),12)
    m.gem('Lamp',hot,(248*cos(a),248*sin(a),z(584)),(8,8,8),10)
turn('Heat shield',liner,[(639,112),(642,125),(648,132),(655,129),(659,106)])
turn('Thrust',hot,[(650,103),(658,103),(673,84),(673,28)])
turn('Turbine underside',liner,[(662,68),(669,80),(675,78),(680,40),(680,32)])
for j in range(28):
    a=pi*j/14
    m.spindle('Turbine grille',liner,(106*cos(a),106*sin(a),z(655)),
              (81*cos(a+.04),81*sin(a+.04),z(673)),3.5,6)

# A separate joint allows the pilot to glance toward a passing rocket.
m.bone('Lookout',(0,0,z(500)),[(1,(0,0,0),(0,0,0)),(13,(0,2,18),(0,0,5)),
                               (25,(0,0,0),(0,0,0)),(37,(0,-2,-18),(0,0,2)),(49,(0,0,0),(0,0,0))])
m.loft('Pilot',skin,[[(w*cos(j*pi/16),cy+d*sin(j*pi/16),z(h))for j in range(32)]
                     for h,w,cy,d in [(337,1,0,2),(340,22,0,24),(350,40,0,44),
                         (368,57,0,64),(388,65,2,71),(409,66,4,72),(430,59,9,67),
                         (449,50,17,57),(470,39,28,44),(492,25,34,34),(503,19,32,25),
                         (519,19,27,22)]],smooth=True)
for side in (-1,1):
    # Eyes taper toward the bridge of the nose.
    m.loft('Eye',eye,[[(side*(x+w*cos(j*pi/8)),cy+9*sin(j*pi/8)*min(1,w/12),z(h)) for j in range(16)]
                         for x,h,w,cy in [(44,410,2,56),(40,413,10,59),(36,419,16,62),
                                         (32,431,19,64),(29,442,16,64),(29,447,10,65),(25,448,1,66)]],smooth=True)
    m.gem('Eye glint',gleam,(side*37,71,z(420)),(3.5,2,3),8)
    m.gem('Nostril',dark,(side*4,74,z(460)),(2.8,2,2),8)
    m.spindle('Frown',liner,(0,72,z(475)),(side*13,69,z(479)),2.1,8)
m.rig()
m.studio(585,'--render' in sys.argv,beauty=(-.49,1,.13),lights=RESCUE_LIGHTS)
m.export('crimson-descent/assets',bake_ao=26)
