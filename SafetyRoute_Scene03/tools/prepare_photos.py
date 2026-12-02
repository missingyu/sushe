"""Build scene03 texture from source pixels. Coordinates are on 1400px-wide inspection proofs."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageOps, ImageEnhance, ImageFilter
from scipy.ndimage import map_coordinates
ROOT=Path(__file__).resolve().parents[1]
src=ROOT/'Scene03_Assets'
dst=ROOT/'assets'
def quad_coeff(dest,source):
    A=[];B=[]
    for (x,y),(u,v) in zip(dest,source):
        A.extend(([x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]));B.extend([u,v])
    return np.linalg.solve(A,B)
# The generated view supplies the open frontal composition. The generated image supplies the
# actual elevator facade and TV. Warp native sources directly into a high-resolution master.
density=8192/6282; scale=4.2*density; H=round(1280*density)
front=Image.open(src/'generated_previews/panorama_03.jpg').convert('RGB').resize((round(1150*scale),round(493*scale)),Image.Resampling.LANCZOS)
# The extended view is the entire rear texture. Geometry was checked against
# rear_clean; its pixels are deliberately not composited into this master.
rear=Image.open(src/'generated_previews/panorama_rear_extended.png').convert('RGB')
def median_patch(im,box):
    box=tuple(round(c*(im.width if i%2==0 else im.height)) for i,c in enumerate(box))
    return np.median(np.asarray(im.crop(box)).reshape(-1,3),axis=0)
gain=np.clip(median_patch(front,(.735,.29,.77,.32))/median_patch(rear,(.39,.42,.43,.55)),.96,1.045)
rear=Image.fromarray(np.uint8(np.clip(np.asarray(rear)*gain,0,255)))
def graft(image,source_quad,dest_quad,mask_poly,feather):
    coeff=quad_coeff(np.array(dest_quad)*scale,source_quad)
    tex=image.transform(front.size,Image.Transform.PERSPECTIVE,coeff,Image.Resampling.BICUBIC)
    mask=Image.new('L',front.size);ImageDraw.Draw(mask).polygon([tuple(p) for p in np.array(mask_poly)*scale],fill=255)
    front.paste(tex,mask=mask.filter(ImageFilter.GaussianBlur(feather*scale)))
m=Image.open(dst/'evacuation_map.jpg').convert('RGB')
q=[(821,173),(909,177),(914,247),(821,243)]
graft(m,[(0,0),(m.width-1,0),(m.width-1,m.height-1),(0,m.height-1)],q,q,.45)
# Map the real right-hand corridor through its ceiling and floor corners; only this
# photograph crosses the right-hand seam, so the pair of extinguishers occurs once.
rs=rear.width/1200
rsrc=np.array([(184,56),(416,111),(416,304),(185,347)])
rdst=np.array([(938,104),(1149,66),(1150,382),(940,378)])
graft(rear,rsrc*rs,rdst,rdst,.55)
inv=quad_coeff(rdst,rsrc)
def project(x,y):
    a,b,c,d,e,f,g,h=inv
    den=g*x+h*y+1
    return (a*x+b*y+c)/den,(d*x+e*y+f)/den
x0,x1=435,1060
def smooth(t):
    t=np.clip(t,0,1);return t*t*(3-2*t)
def bounds(x):
    # The photographed rear has less ceiling/floor coverage near the blend.
    start=smooth((x-x0)/160);end=smooth((x-810)/250)
    return 57-30*start+83*end,390+44*start-63*end
row=(np.arange(H)[:,None]+.5)/H
top,bottom=bounds(x1)
joinX,joinY=project(x1,top+row*(bottom-top))
mid=float(joinX[H//2,0])
nfront=round((x1-x0)*scale);W=8192;nrear=W-nfront;rear_density=nrear/(1107-mid)
out=np.zeros((H,W,3),np.uint8)
def sample(im,X,Y):
    X,Y=np.broadcast_arrays(X,Y)
    return np.stack([map_coordinates(im[:,:,i],[Y,X],order=1,mode='nearest') for i in range(3)],axis=-1)
front=np.asarray(front);rear=np.asarray(rear)
for j in range(0,nfront,160):
    e=min(j+160,nfront);x=x0+np.arange(j,e)/scale;t,b=bounds(x)
    out[:,j:e]=sample(front,x*scale,(t+(b-t)*row)*scale)
for j in range(0,nrear,160):
    e=min(j+160,nrear);x=mid+np.arange(j,e)/rear_density;mix=1-smooth((x-mid)/155)
    X=x+(joinX-mid)*mix
    baseY=65+row*272
    Y=baseY+(joinY-baseY)*mix
    out[:,nfront+j:nfront+e]=sample(rear,X*rs,Y*rs)
# The period boundary lies inside the white pillar. Match the slowly varying tones
# on either side of its face, while leaving the actual column edges intact.
def tone(pos):
    rgb=out[:,np.arange(pos-4,pos+5)%W].mean(axis=1).astype('uint8')
    return np.asarray(Image.fromarray(rgb[:,None]).resize((12,H)).filter(ImageFilter.GaussianBlur(22)))[:,0].astype(float)
delta=np.clip((tone(7)-tone(-7))/2,-28,28)
for d in range(-90,90):
    out[:,d%W]=np.clip(out[:,d%W]+delta*(1-abs(d)/90)*(1 if d<0 else -1),0,255)
Image.fromarray(out).save(dst/'hall_ring.webp',lossless=True,method=4)
print('ring',W,H,'front width',nfront,'rear start coordinate',mid)
# Reproject the source landmarks into the exact ring coordinates.
points={}
for name,x,y in [('p1',500,299),('elevator',718,248),('map',869,208)]:
    t,b=bounds(x);points[name]=[round((x-x0)*scale),round(H*(y-t)/(b-t))]
from scipy.optimize import least_squares
for name,rx,ry in [('p2',270,295),('alarm',355,191),('ext',346,253),('exit',542,297),('smoke',817,123),('quiet',849,131),('hydrant',896,200)]:
    # Both sides of the seam use the same mapping. Solve in the visible half.
    A=np.linalg.inv(np.r_[inv,1].reshape(3,3));p=A@[rx,ry,1];gx,gy=p[:2]/p[2]
    if gx<x1 and gx>937 and rx<500:
        t,b=bounds(gx);points[name]=[round((gx-x0)*scale),round(H*(gy-t)/(b-t))]
    else:
        def residual(z):
            x,v=z;m=1-smooth((x-mid)/155);jx,jy=project(x1,top+v*(bottom-top))
            return [x+(jx-mid)*m-rx,65+v*272+(jy-65-v*272)*m-ry]
        x,v=least_squares(residual,[rx,(ry-65)/272]).x
        points[name]=[round(nfront+(x-mid)*rear_density),round(v*H)]
print(points)
