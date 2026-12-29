"""Procedural wool, feather and herringbone swatches for Turntide Links.

The dressing is constructed from yarn paths and repeating weave coordinates.
No images from the turnaround sheet are projected onto the animated model.
"""
from math import pi
import bpy
import numpy as np

rng=np.random.default_rng(1031)

def yarn_colour(h):
    return np.array([int(h[i:i+2],16) for i in (0,2,4)],dtype=np.float32)/255

def plane(w,h):
    x=(np.arange(w,dtype=np.float32)[None,:]+.5)/w
    y=(np.arange(h,dtype=np.float32)[:,None]+.5)/h
    return x,y

def textile(m,label,rgb,rough=.673):
    height,width=rgb.shape[:2]
    image=bpy.data.images.new(label,width=width,height=height,alpha=False)
    image.colorspace_settings.name='sRGB'
    a=np.ones((height,width,4),np.float32)
    a[:,:,:3]=np.clip(rgb,.003,1)
    image.pixels.foreach_set(a.ravel())
    image.update()
    image.pack()
    mat=m.material(label,'ffffff',.012,rough)
    nt=mat.node_tree
    dye=nt.nodes.new('ShaderNodeTexImage')
    dye.image=image
    dye.location=(-475,320)
    shader=nt.nodes['Principled BSDF']
    nt.links.new(dye.outputs[0],shader.inputs['Base Color'])
    return mat

def ribs(x,y,stitches,rows):
    # Two interlocked wings form a single stockinette stitch. Use the
    # local slope of a wing for the twist of its individual fibres.
    u=x*stitches+.5
    v=y*rows+.32*np.sin(2*pi*x*7)/7
    u=u+.036*np.sin(2*pi*v)*np.cos(2*pi*x)
    a=u%1-.5
    q=v+np.abs(a)*1.45
    groove=.5+.5*np.cos(q*2*pi)
    shine=np.abs(np.sin(2*pi*(a-.023)))**.52
    fibre=np.cos((q*3+a*2.3)*2*pi)
    return .57+.42*shine+.19*groove+.059*fibre+.057*np.sin(2*pi*u*2)

def vest(m):
    # The seam is at the back. An angle of one radian is 118
    # drawing units along the front of the sweater at the waist.
    x,y=plane(1792,368)
    h=(x-.5)*2*pi*118
    v=389-y*150
    k=ribs(x,y,76,18)
    cloth=np.broadcast_to(yarn_colour('1b6055'),(368,1792,3)).copy()
    for centre,tint in [(-59,'ffe2b3'),(0,'f9a923'),(59,'ffe2b3')]:
        d=np.abs(h-centre)/29.5+np.abs(v-327)/37
        cloth[d<=1]=yarn_colour(tint)
    p=np.abs((h+29.5)%59-29.5)
    d=np.abs(np.abs(v-327)-p*1.211)
    cross=(np.abs(h)<89)&(np.abs(v-327)<33)&(d<1.26)
    cloth[cross]=yarn_colour('8d3813')
    return textile(m,'Harbour argyle',cloth*(k+.113*rng.normal(size=k.shape))[:,:,None])

def hem(m):
    x,y=plane(256,128)
    k=ribs(x,y,7,3)
    k=(k+.076*rng.normal(size=k.shape))*(.82+.2*np.cos(x*14*pi))
    return textile(m,'Rib knit',yarn_colour('18534b')*k[:,:,None])

def tweed(m):
    x,y=plane(512,512)
    w=x*14
    column=np.floor(w)
    step=1-2*(column%2)
    along=y*38+(w%1-.5)*step*1.86
    nap=np.sin(2*pi*along)
    rib=.5+.5*np.cos((w%1-.5)*pi*5)
    tuck=np.maximum(0,nap)**1.65*(.26+.74*rib)
    seed=rng.normal(size=tuck.shape)
    k=.925+.058*nap+.066*rib+.078*seed
    tint=yarn_colour('c84115')*k[:,:,None]
    light=tuck[:,:,None]*yarn_colour('905e43')
    grain=(rng.random(tuck.shape)>.967).astype(np.float32)
    return textile(m,'Burnt orange herringbone',tint+light+grain[:,:,None]*.17,.744)

def plumage(m,label,colour,depth):
    x,y=plane(384,384)
    u=2*pi*x
    v=2*pi*y
    fiber=88*u+1.815*np.sin(3*v+2*u)+3*np.sin(u+v)+.95*np.sin(v*7+u*4)
    barb=.42*np.cos(fiber)+.38*np.sin(fiber*1.24-.35*v)+.25*np.cos(49*u+v)
    fuzz=.25*rng.normal(size=barb.shape)
    return textile(m,label,yarn_colour(colour)*(1+depth*(barb+fuzz))[:,:,None],.588)
