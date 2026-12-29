"""Run with blender -b -t 6 -P tools/blender/striker.py -- --render"""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).parent))
from atelier import Model

m = Model('striker')
pearl = m.material('Porcelain', 'fff0d7', .38, .30)
rim = m.material('Silver trim', 'bbc8d3', .58, .27)
carbon = m.material('Graphite', '343e50', .62)
seam = m.material('Recess', '10192c', .4)
steel = m.material('Titanium', '667387', .66, .29)
blue = m.material('Racing blue', '1969b5', .5, .28)
orange = m.material('Rescue orange', 'ff7f18', .26)
glass = m.material('Glacier canopy', '038ec4', .48, .13, .14)
ice = m.material('Reflection', '45e1ff', .34, .16, .38)
plasma = m.material('Ion core', '65ffff', .15, .21, 3)

# Top orthographic reference coordinates, nose at 21, trailing edge at 472.
def body(name, mat, stations, bevel=1.4, center=0):
    rings = []
    for y,w,lo,hi in stations:
        h = hi-lo
        rings.append([(center+x*w,246-y,lo+z*h) for x,z in [
            (-.66,0),(-1,.2),(-1,.62),(-.65,1),(.65,1),(1,.62),(1,.2),(.66,0)]])
    m.loft(name, mat, rings, bevel)


def plate(name, mat, side, shape, depth=7, bevel=1):
    m.loft(name,mat,[[(side*x,246-y,z+d) for x,y,z in shape] for d in [-depth,0]],bevel)


def pipe(name, mat, x, z, stations):
    m.oval(name,mat,[(x,246-y,z,r,r) for y,r in stations],16,False)


body('Keel',carbon,[(22,11,-6,7),(138,46,-30,48),(227,58,-51,40),
                     (312,46,-52,28),(435,23,-37,19),(471,10,-30,12)])
body('Spine',steel,[(223,30,12,38),(353,19,-16,30),(470,10,-18,14)])
body('Nose cap',pearl,[(21,12,-7,9),(39,19,-11,16)])
body('Bow',pearl,[(40,19,-12,17),(64,27,-17,23)])
body('Canopy gasket',seam,[(60,11,13,22),(104,29,18,43),(156,32,20,48),(202,20,23,46),(228,16,14,45)])
body('Canopy',glass,[(71,8,21,36),(113,25,34,70),(148,25,36,72),(194,14,34,51)],1)
body('Canopy glint',ice,[(74,1,37,40),(115,3,69,72),(148,2,71,74),(191,1,50,54)],.2)
body('Hatch',carbon,[(198,10,26,50),(221,11,26,48)])
body('Aft shield',pearl,[(223,22,16,49),(247,24,17,47),(283,22,18,43),(314,15,18,38)])
body('Cowl',pearl,[(248,14,42,48),(281,12,40,44)])
body('Jet divider',carbon,[(313,19,-10,36),(362,15,-10,34),(472,10,-23,19)])
body('Jet inset',seam,[(365,10,20,35),(460,6,10,22)])
for i in range(7):
    y = 375+i*12
    body('Louvre',steel,[(y,8-i*.45,13,36-i*1.7),(y+5,8-i*.45,13,35-i*1.7)],.6)

for s in [-1,1]:
    label = '.L' if s<0 else '.R'
    m.active = 'Root'
    for rows in [
        [(16,39,17,11,39,19),(43,114,41,30,114,55)],
        [(43,116,41,31,116,55),(49,149,43,31,149,56)],
        [(48,151,41,31,151,56),(43,191,40,23,197,51),(31,234,35,12,223,49)],
        [(31,235,35,14,225,49),(24,281,31,12,281,42)]]:
        plate('Cockpit rail',pearl,s,[(x,y,z) for x,y,z,*_ in rows]+[tuple(r[3:]) for r in rows[::-1]],37,1.6)
    plate('Intake',carbon,s,[(43,151,22),(86,210,10),(86,256,5),(57,236,20),(45,303,26),(23,302,26)],43,2)
    plate('Intake lip',rim,s,[(46,152,23),(87,210,12),(87,253,9),(81,246,9),(80,211,12)],6)
    plate('Chine',steel,s,[(50,162,24),(78,208,14),(78,235,14),(49,207,24)],25)
    plate('Flank inlet',seam,s,[(87,213,5),(87,243,4),(87,243,-18),(87,213,-15)],2,.4)
    for j in range(5):
        y=215+j*5
        body('Inlet baffle',steel,[(y,3,-18,6),(y+2,3,-18,6)],.2,s*86)
    for n in range(5):
        y=248+n*7
        plate('Vent',seam,s,[(33,y,28),(41,y,28),(41,y+4,28),(33,y+4,28)],4,.4)
    x = s*43
    pipe('Intake spike',steel,x,0,[(286,3),(320,19),(357,22)])
    pipe('Turbine',carbon,x,0,[(319,17),(330,21),(353,22),(405,24),(422,23),(454,22),(464,18)])
    for y,r in [(323,19),(336,21),(352,23),(395,24),(416,25),(450,23)]:
        pipe('Turbine collar',steel,x,0,[(y-3,r-1),(y-1,r+1),(y+3,r+1),(y+5,r-1)])
    pipe('Exhaust bell',steel,x,0,[(453,17),(465,21),(469,20)])
    pipe('Burner',seam,x,0,[(469,17),(470,17)])
    pipe('Flame ring',glass,x,0,[(470,14),(471,14)])
    pipe('Flame',plasma,x,0,[(471,10),(473,8)])
    # Fin hinge and the wing actuators have independent keyframes.
    m.bone('Fin'+label,(x,246-397,20),[(f,(0,s*a,0),(0,0,0)) for f,a in [(1,0),(25,8),(49,0)]])
    m.loft('Stabilizer',blue,[[(s*(u+d),246-y,z) for u,y,z in
        [(42,363,20),(65,409,84),(66,439,84),(45,425,15)]] for d in [-2,2]],.9)
    m.bone('Aileron'+label,(s*65,246-340,-9),[(f,(0,s*a,0),(0,0,0)) for f,a in [(1,0),(13,4),(25,0),(37,-4),(49,0)]])
    plate('Wing root shield',steel,s,[(76,388,10),(153,392,-3),(147,418,-5),(69,408,8)],15)
    plate('Wing core',carbon,s,[(45,226,5),(95,276,2),(243,379,-30),(243,431,-34),(174,402,-23),(62,419,-5)],16,1.6)
    plate('Root fairing',pearl,s,[(50,226,26),(87,272,17),(87,296,17),(68,286,18),(50,269,24)],26)
    plate('Root panel',pearl,s,[(68,287,18),(87,298,17),(87,342,15),(68,356,16)],23)
    plate('Stripe',blue,s,[(87,276,16),(154,328,-1),(154,349,-1),(87,299,16)],16)
    plate('Wing panel A',pearl,s,[(88,300,16),(154,350,-1),(154,385,-2),(88,342,15)],18)
    plate('Wing panel B',pearl,s,[(88,344,15),(154,387,-2),(154,410,-3),(88,390,14)],18)
    plate('Flap',carbon,s,[(68,358,16),(87,344,15),(87,391,14),(71,406,13)],22)
    plate('Wing tip',blue,s,[(193,346,-6),(237,378,-16),(237,426,-19),(193,407,-8)],16)
    plate('Aileron',blue,s,[(194,386,-5),(234,411,-15),(234,424,-16),(194,406,-6)],6)
    plate('Rescue stripe',orange,s,[(237,376,-15),(245,383,-17),(245,431,-20),(237,428,-18)],17)
    x = s*168
    body('Gun pod',carbon,[(316,28,-30,15),(340,35,-36,21),(410,35,-36,22),(443,24,-28,13)],2,x)
    body('Access hatch',steel,[(336,12,9,25),(353,17,10,29),(397,17,10,29),(418,12,7,23)],1.4,x)
    body('Latch',carbon,[(351,12,27,30),(396,12,27,30)],.6,x)
    for u in [-17,17]:
        body('Rail',steel,[(315,7,-18,22),(340,11,-20,26),(408,11,-20,24),(444,6,-19,16)],1.1,x+u)
    m.bone('Barrels'+label,(x,-77,0),[(f,(0,0,0),(0,d,0)) for f,d in [(1,0),(5,-8),(13,0),(25,0),(29,-8),(37,0),(49,0)]])
    for u in [-17,17]:
        pipe('Barrel',steel,x+u,0,[(234,7),(237,9),(263,9),(269,6),(302,6),(308,9),(326,9)])
        pipe('Muzzle',seam,x+u,0,[(233,5.5),(235,5.5)])
        for y in (240,264,303):
            pipe('Barrel band',carbon,x+u,0,[(y,9),(y+4,9)])
m.rig()
m.studio(render='--render' in sys.argv)
m.export('nova-striker/assets')
