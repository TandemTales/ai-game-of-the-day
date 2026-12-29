"""Jewel beetle interceptor. Same workshop and options as striker.py."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from atelier import Model

m = Model('brood')
jade = m.material('Scarab', '307e68', .68, .28)
malachite = m.material('Carapace', '215546', .55, .31)
night = m.material('Joints', '0b2425', .33)
gold = m.material('Orichalcum', 'f1ae52', .72, .27)
brass = m.material('Bronze', '986233', .6)
red = m.material('Ruby', 'bc0815', .48, .18, .17)
ember = m.material('Iris', 'ff5800', .24, .16, .8)
sun = m.material('Pupil', 'ffef91', .2, .22, 2)
m.oval('Thorax', night, [(0,y,z,w,h) for y,z,w,h in [
    (-165,-19,4,5),(-140,-22,60,48),(-68,-9,93,72),(9,0,123,104),
    (73,2,135,118),(155,-3,110,87),(210,-12,58,48),(232,-15,3,5)]])
for i,(y,w,z) in enumerate([(85,132,14),(18,113,-9),(-45,91,-22)]):
    for d,mat in [(0,brass),(4,malachite if i!=1 else jade)]:
        m.oval('Ventral shield',mat,[(0,y+dy+d,z+oz,w*scale+d*.15,h+d*.27)
            for dy,oz,scale,h in [(115,0,.06,6),(82,-9,.7,65),(24,-8,1,94),
                                  (-15,-12,.97,94),(-53,-16,.66,73),(-80,-32,.12,32)]],12)
# Nested armor with overlapping gilt lips visible from above and in profile.
for i,(y,z,w,h) in enumerate([(142,35,111,63),(86,39,144,75),(23,31,118,77)]):
    for d,mat in [(0,gold),(5,malachite if i==1 else jade)]:
        m.oval('Mantle',mat,[(0,y+dy+d,z+oz,(w+d*.3)*k,(h+d*.32)*k) for dy,oz,k in
            [(88,-53,.02),(70,-28,.53),(41,-12,.83),(0,0,1),(-33,-3,.97),
             (-58,-9,.8),(-85,-28,.41),(-96,-32,.12)]],16)
for s in [-1,1]:
    for mat,shift in [(gold,0),(jade,3)]:
        m.oval('Gorget',mat,[(s*(x+shift*.4),y+shift,z+shift*.4,w,h)
            for x,y,z,w,h in [(87,67,73,7,8),(87,20,71,29,31),(74,-7,64,31,35),
                                (54,-40,57,29,34),(34,-68,55,27,20),(7,-86,55,8,12)]],12)
    m.oval('Cheek',malachite,[(s*x,y,z,w,h) for x,y,z,w,h in
           [(96,25,43,9,8),(92,-10,36,21,38),(78,-61,23,19,35),
            (64,-104,14,13,23),(36,-145,12,4,7)]],12)
    m.oval('Arch',gold,[(s*x,y,z,3,4) for x,y,z in
           [(2,195,72),(50,175,83),(86,143,84),(119,96,85),(137,70,74)]],8)
    m.oval('Brow',gold,[(s*x,y,z,2.5,3) for x,y,z in
           [(92,23,102),(84,4,101),(62,-29,94),(35,-53,85),(4,-78,72)]],8)
m.gem('Face',malachite,(0,-82,0),(83,87,69))
for title,mat,z,w,d,h in [('Bezel',gold,118,60,85,21),('Setting',night,122,56,79,24),
                          ('Ruby',red,127,49,71,35),('Specular',sun,158,6,12,3)]:
    m.gem(title,mat,(0 if title!='Specular' else -11,44 if title!='Specular' else 61,z),(w,d,h))
for mat,y,z,r in [(gold,-108,56,39),(night,-112,66,34),(red,-116,78,27),
                  (ember,-120,94,17),(sun,-123,105,9)]:
    m.gem('Sensor',mat,(0,y,z),(r,r,r*.85),12)
for s in [-1,1]:
    label = '.L' if s<0 else '.R'
    m.active = 'Root'
    m.oval('Epaulette',jade,[(s*x,y,z,w,h) for x,y,z,w,h in
           [(45,210,37,5,4),(76,183,54,22,27),(105,130,68,26,28),
            (119,89,60,26,32),(130,68,50,15,20)]],12)
    m.bone('Claw'+label,(s*106,19,0),[(frame,(a*.42,0,a*s),(0,0,0))
           for frame,a in [(1,0),(13,9),(25,3),(37,-5),(49,0)]])
    m.gem('Shoulder',night,(s*106,10,0),(51,56,56),12)
    outer = [(110,54,-4,20,25),(135,32,-6,43,53),(167,-11,-10,50,59),
             (185,-47,-13,46,54),(188,-85,-15,39,49),(185,-119,-21,30,39),
             (176,-159,-30,19,28),(160,-193,-46,10,16),(129,-231,-67,1,2)]
    m.oval('Pincer',malachite,[(s*x,y,z,w,h) for x,y,z,w,h in outer],12)
    m.oval('Claw ridge',jade,[(s*x,y,z+h*.52,w*.83,h*.63) for x,y,z,w,h in outer],12)
    m.oval('Cutting edge',gold,[(s*(x-w*.70),y,z+h*.87,max(1,w*.06),max(1,h*.06))
                               for x,y,z,w,h in outer],6)
    m.oval('Golden tip',gold,[(s*x,y,z+1,w*1.08,h*1.27) for x,y,z,w,h in outer[-3:]],10)
    m.bone('Tusk'+label,(s*56,-99,0),[(f,(0,0,a*s),(0,0,0))
           for f,a in [(1,0),(13,-9),(25,0),(37,12),(49,0)]])
    m.oval('Mandible',gold,[(s*x,y,z,w,w) for x,y,z,w in
        [(57,-78,-3,9),(68,-103,-6,18),(77,-146,-8,17),(80,-179,-12,13),
         (72,-208,-22,8),(52,-233,-25,1)]],10)
    m.oval('Inner guard',jade,[(s*x,y,z,w,w) for x,y,z,w in
        [(60,-84,0,11),(72,-107,1,18),(79,-145,0,16),(82,-185,-7,9)]],10)
m.rig()
m.studio(span=620,render='--render' in sys.argv)
m.export('nova-striker/assets')
