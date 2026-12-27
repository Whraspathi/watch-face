# Wide Awake: the eye, the lids and the firefly, all generated from noise
import sys,os,math,numpy as np,cv2
from scipy.spatial import cKDTree
from PIL import Image,ImageDraw,ImageFont
OUT=sys.argv[1] if len(sys.argv)>1 else 'img/'; os.makedirs(OUT,exist_ok=True)
HERE=os.path.dirname(os.path.abspath(__file__))
rng=np.random.default_rng(7); K=2
def grid(w,h): y,x=np.mgrid[0:h*K,0:w*K].astype(np.float32); return (x+.5)/K,(y+.5)/K
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def ramp(t,stops):
    p=[s[0] for s in stops]; c=np.array([[int(s[1][i:i+2],16) for i in(1,3,5)] for s in stops],np.float32)/255
    return np.stack([np.interp(t,p,c[:,k]) for k in range(3)],-1).astype(np.float32)
def pol(u,v,nu,nv):      # value noise, periodic in u (0..1)
    g=rng.random((nv+3,nu)).astype(np.float32); x=(u%1)*nu; y=np.clip(v,0,1)*nv; i=x.astype(int); j=y.astype(int); a=x-i; b=y-j; a=a*a*(3-2*a); b=b*b*(3-2*b)
    G=lambda j,i:g[j,i%nu]; return (G(j,i)*(1-a)+G(j,i+1)*a)*(1-b)+(G(j+1,i)*(1-a)+G(j+1,i+1)*a)*b
def save(n,rgb,a=None,w=None):
    im=np.clip(rgb,0,1)
    if a is None: a=np.ones(im.shape[:2],np.float32)
    a=np.clip(a,0,1)[...,None]; pm=np.concatenate([im*a,a],-1); pm=cv2.resize(pm.astype(np.float32),None,fx=1/K,fy=1/K,interpolation=cv2.INTER_AREA)
    al=pm[...,3:]; o=np.concatenate([pm[...,:3]/np.maximum(al,1e-4),al],-1); im=Image.fromarray((np.clip(o,0,1)*255+.5).astype(np.uint8),'RGBA'); assert im.width%4==0,(n,im.size); im.save(OUT+n+'.png'); return im
# ---------- iris, 392 px, radius 192 ----------
def iris(name,stops,fleck):
    global rng; rng=np.random.default_rng(11)
    x,y=grid(392,392); dx,dy=x-196,y-196; r=np.hypot(dx,dy); th=np.arctan2(dy,dx)/(2*math.pi)+.5
    v=np.clip((r-96)/96,0,1); warp=(pol(th,v,14,5)-.5)*.035+(pol(th,v,40,7)-.5)*.012; u=th+warp*(.3+v)
    fib=.45*pol(u,v*.25,170,3)+.35*pol(u,v*.5,330,4)+.2*pol(u,v,620,6); fib=sm(.28,.78,fib)
    big=pol(u,v,22,4); cry=sm(.62,.8,pol(u,v,30,5))*sm(.15,.4,v)*sm(.95,.6,v)       # dark pits
    edge=.34+.09*(pol(th,v*0,26,1)-.5)+.05*(pol(th,v*0,70,1)-.5)                   # ragged gold frill
    t=np.clip(v+(big-.5)*.22,0,1); c=ramp(t,stops)*(.28+1.05*fib)[...,None]
    frill=np.exp(-((v-edge)/.045)**2); c+=np.array(fleck)*(frill*(.35+.9*fib))[...,None]
    c*=(1-.72*cry)[...,None]
    c+=np.array(fleck)*(sm(.86,.95,pol(u*1.0,v,120,14))*.0)[...,None]
    lit=.62+.75*sm(-150,170,dy+.35*dx)                                   # light pools on the lower side
    c*=(lit*(1-.92*sm(.78,1,v)))[...,None]
    c+=ramp(v,[(0,stops[0][1]),(1,stops[0][1])])*(np.exp(-((v-.23)/.07)**2)*.35)[...,None]
    save(name,c,sm(193,190,r))
iris('iris_calm',[(0,'#e9ff5a'),(.22,'#8dfc5e'),(.45,'#12d8b0'),(.7,'#1673f0'),(1,'#4a1fd0')],(1,.72,.16))
iris('iris_gold',[(0,'#fff7a0'),(.22,'#ffd21f'),(.45,'#ff7a1a'),(.7,'#ff2468'),(1,'#a30fc0')],(1,.95,.55))
# ---------- pupils: a small night sky ----------
def pupil(k,R):
    global rng; rng=np.random.default_rng(3); S=320
    x,y=grid(S,S); dx,dy=x-S/2,y-S/2; r=np.hypot(dx,dy); th=np.arctan2(dy,dx)/(2*math.pi)+.5
    rr=r+3.2*(pol(th,r*0,48,1)-.5)+2*(pol(th,r*0,120,1)-.5)
    n=pol(th+r/900,r/R/1.05,7,5); c=ramp(np.clip(r/R,0,1),[(0,'#07041a'),(.75,'#0a0524'),(1,'#1a0a45')])+np.array([.16,.05,.34])*(sm(.55,.95,n)*sm(.45,1,r/R))[...,None]
    for _ in range(46):
        a=rng.random()*6.283; q=R*(.62+.34*rng.random()); s=.5+rng.random()*.8; c+=np.exp(-((dx-q*math.cos(a))**2+(dy-q*math.sin(a))**2)/(s*s))[...,None]*(.35+.6*rng.random())
    save(f'pupil_{k}',c,sm(R+1,R-2,rr))
for k,R in enumerate((118,121,126,134,144,155)): pupil(k,R)
# ---------- white of the eye, with veins ----------
def ball():
    global rng; rng=np.random.default_rng(5); x,y=grid(468,466); dx,dy=x-233,y-233; r=np.hypot(dx,dy); th=np.arctan2(dy,dx)/(2*math.pi)+.5; v=np.clip((r-150)/90,0,1)
    c=ramp(np.clip(r/240,0,1),[(0,'#d9c8ff'),(.7,'#c9aef5'),(.9,'#8d5fc9'),(1,'#4b2380')])
    im=np.zeros(x.shape,np.float32)
    def vein(px,py,a,l,w):
        for _ in range(int(l)):
            nx,ny=px+3*math.cos(a),py+3*math.sin(a); cv2.line(im,(int(px*K*8),int(py*K*8)),(int(nx*K*8),int(ny*K*8)),1.,max(1,int(w*K)),cv2.LINE_AA,3); px,py=nx,ny; a+=rng.normal(0,.22); w*=.985
            if rng.random()<.07 and l>8: vein(px,py,a+rng.choice([-1,1])*.6,l*.5,w*.7)
    for k in range(17):
        a=k/17*6.283+rng.normal(0,.08); vein(233+238*math.cos(a),233+238*math.sin(a),a+math.pi+rng.normal(0,.3),14+rng.random()*8,1.7)
    im=cv2.GaussianBlur(im,(0,0),.8); c=c*(1-.5*im[...,None])+np.array([.93,.2,.55])*.5*im[...,None]
    c*=(1-.45*np.exp(-((r-186)/16)**2))[...,None]; save('ball',c)
ball()
# ---------- lids: iridescent scales ----------
def lid(name,H,edge,up,seed):
    # edge(x) = distance from the lid's free edge to the image bottom (upper) or top (lower)
    rs=np.random.default_rng(seed); x,y=grid(468,H); e=edge(x-233); d=(e-y) if up else (y-e)      # px inside the lid
    pts=[]; row=0; q=4.
    while q<H+130:
        s=7+q*.075; n=int(480/s)+3
        for i in range(n):
            X=(i+.5*(row%2))*s-6+rs.normal(0,s*.07); E=edge(np.float32(X-233)); pts.append((X,(E-q) if up else (E+q)))
        q+=s*.72; row+=1
    P=np.array(pts); D,I=cKDTree(P).query(np.stack([x.ravel(),y.ravel()],-1),k=2); d1=D[:,0].reshape(x.shape); d2=D[:,1].reshape(x.shape); I=I[:,0].reshape(x.shape)
    size=7+np.maximum(d,0)*.075; ed=np.clip((d2-d1)/size,0,1); nx=(x-P[I,0])/size; ny=(y-P[I,1])/size
    hue=np.random.default_rng(1).random(len(P))[I]; t=np.clip(.5+.55*nx-.6*ny+.25*(hue-.5)+.12*np.sin(x/42+d/30),0,1)
    c=ramp(t,[(0,'#08061f'),(.3,'#1a1258'),(.52,'#3a1f9a'),(.7,'#0f7f9c'),(.86,'#28e0b8'),(1,'#ff6fd0')])
    dome=np.clip(1-(nx**2+ny**2)*1.3,0,1); c*=((.25+.85*sm(0,.35,ed))*(.35+.75*dome))[...,None]
    c+=np.array([.75,.95,1])*(sm(.8,1,np.clip(1-((nx+.16)**2+(ny+.2)**2)*16,0,1))*.42*(.4+hue))[...,None]
    c*=(1.05-.72*sm(20,190,d))[...,None]
    rim=np.exp(-((d-4)/3.4)**2); c=c*(1-.85*sm(10,3,d))[...,None]+np.array([1,.25,.55])*(.85*rim)[...,None]+np.array([1,.85,.95])*(np.exp(-((d-5.5)/1.1)**2)*.55)[...,None]
    a=sm(-.6,.6,d); sh=np.where(d<0,.62*np.exp(d/9),0)       # soft shadow onto the eye
    A=np.maximum(a,sh); save(name,c*a[...,None],A)
UP=344; LO=280
lid('lid_up',UP,lambda u:UP-68+38*(np.abs(u)/233)**2,True,2)
lid('lid_low',LO,lambda u:62-26*(np.abs(u)/233)**2,False,4)
# ---------- firefly, light spots ----------
def fly(k):
    x,y=grid(72,72); dx,dy=x-36,y-36; r=np.hypot(dx,dy); g=[1,.72][k]
    gl=np.exp(-(r/16)**2)*.85*g+np.exp(-(r/5)**2); c=ramp(np.clip(r/26,0,1),[(0,'#ffffff'),(.2,'#f6ffb0'),(.5,'#c8ff3a'),(1,'#5dff6a')]); a=np.clip(gl,0,1)*sm(36,26,r)
    for s in(-1,1):          # wings
        w=[.95,.35][k]; u=(dx*math.cos(w)+s*dy*math.sin(w)); v=(-dx*math.sin(w)*s+dy*math.cos(w)); m=np.exp(-(((dx*s-9)/9)**2+((dy+6+[3,-3][k])/3.6)**2)**2); a=np.maximum(a,m*.75); c=c*(1-m[...,None])+np.array([.85,1,.95])*m[...,None]
    b=sm(1,.8,np.hypot(dx/3.2,(dy+4)/5)); c=c*(1-b[...,None])+np.array([.12,.05,.25])*b[...,None]; a=np.maximum(a,b); save(f'fly_{k}',c,a)
fly(0); fly(1)
x,y=grid(84,60); u=(x-42)*.9+(y-30)*.35; v=(y-30)*.95-(x-42)*.3; s=sm(1.05,.8,np.hypot(u/30,v/15)); save('shine',np.ones(x.shape+(3,))*np.array([.93,.98,1]),s*(.55+.4*sm(20,-20,v)))
x,y=grid(28,28); save('shine2',np.ones(x.shape+(3,)),sm(9,6,np.hypot(x-14,y-14))*.6)
# ---------- type ----------
def text(n,s,w,h,size,fill,wt=700,glow=None,line=0,anchor='mm',dx=0):
    k=4; F=ImageFont.truetype(f'{HERE}/a{wt}.ttf',size*k); im=Image.new('L',(w*k,h*k),0); d=ImageDraw.Draw(im); X={'mm':w*k/2,'lm':0,'rm':w*k}[anchor]+dx*k
    if line:
        o=Image.new('L',im.size,0); ImageDraw.Draw(o).text((X,h*k/2),s,255,font=F,anchor=anchor); a=np.array(o); er=cv2.erode(a,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(line*k*2+1),)*2)); im=Image.fromarray(a-np.minimum(a,er))
    else: d.text((X,h*k/2),s,255,font=F,anchor=anchor)
    a=cv2.resize(np.array(im),(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)/255; col=np.array([int(fill[i:i+2],16) for i in(1,3,5)],np.float32)/255; c=np.ones((h,w,3),np.float32)*col
    if glow is not None:
        g=cv2.GaussianBlur(a,(0,0),glow[1]); gc=np.array([int(glow[0][i:i+2],16) for i in(1,3,5)],np.float32)/255; A=a+(1-a)*np.clip(g*glow[2],0,1); c=(c*a[...,None]+gc*((1-a)*np.clip(g*glow[2],0,1))[...,None])/np.maximum(A,1e-4)[...,None]; a=A
    Image.fromarray((np.clip(np.dstack([c,a]),0,1)*255+.5).astype(np.uint8),'RGBA').save(OUT+n+'.png')
for n in range(10):
    text(f'time_{n}',str(n),48,108,90,'#fbffe0',700,('#a8ff4a',3.6,.7)); text(f'line_{n}',str(n),48,108,90,'#b9a8f0',700,None,1.5)
    text(f's_{n}',str(n),12,28,22,'#e6dcff',700)
text('colon',':',20,108,74,'#d6ff6a',700,('#a8ff4a',3.6,.7)); text('colon_line',':',20,108,74,'#b9a8f0',700,None,1.5)
for a,b in enumerate('MON TUE WED THU FRI SAT SUN'.split()): text(f'day_{a+1}',b,40,28,22,'#c8ff5a',700,None,0,'rm',-2)
for a,b in enumerate('JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split()): text(f'month_{a+1}',b,40,28,22,'#e6dcff',700,None,0,'lm',2)
text('pct','%',20,28,19,'#e6dcff'); text('deg','°',8,28,22,'#e6dcff'); text('minus','-',12,28,22,'#e6dcff'); text('none','--',24,28,22,'#e6dcff'); text('am','AM',28,24,17,'#c8ff5a'); text('pm','PM',28,24,17,'#c8ff5a')
def icon(n,f,col):
    x,y=grid(20,20); save(n,np.ones(x.shape+(3,))*np.array(col),f(x-10,y-10))
icon('ic_heart',lambda x,y:sm(.12,-.12,((x/7.4)**2+(-(y-.5)/7.0)**2-1)**3-(x/7.4)**2*(-(y-.5)/7.0)**3),(1,.32,.55))
icon('ic_step',lambda x,y:np.maximum(np.maximum(sm(1.1,.9,np.hypot((x+4)/3,(y+3)/4.6)),sm(1.1,.9,np.hypot((x+3.6)/2.2,(y-5)/2.2))),np.maximum(sm(1.1,.9,np.hypot((x-4)/3,(y-0)/4.6)),sm(1.1,.9,np.hypot((x-3.6)/2.2,(y-8)/2.0)))),(.3,.9,.8))
icon('ic_batt',lambda x,y:np.maximum(sm(.5,-.5,np.maximum(np.abs(x)-5,np.abs(y-1)-7)),sm(.5,-.5,np.maximum(np.abs(x)-2,np.abs(y+7.5)-1.5))),(.78,1,.35))
# always-on: the sleeping lid line with a few scales
im=Image.new('RGBA',(468*4,466*4),(0,0,0,0)); d=ImageDraw.Draw(im); pt=lambda u,off=0:((233+u)*4,(318+off-26*(u/233)**2)*4)
arc=[pt(u) for u in range(-170,171,4)]; d.line(arc,fill='#ff5a9a',width=12,joint='curve')
for k in range(-5,6): u=k*30; a=(k/5)*.55; x0,y0=pt(u); d.line((x0,y0,x0+math.sin(a)*4*22,y0+math.cos(a)*4*22),fill='#5a45b8',width=9)
im.resize((468,466),Image.LANCZOS).save(OUT+'asleep.png')
Image.new('RGBA',(100,60),(0,0,0,0)).save(OUT+'tap.png')
# look at it
b=Image.new('RGBA',(468,466),(0,0,0,255)); P=lambda n,x,y:b.alpha_composite(Image.open(OUT+n+'.png').convert('RGBA'),(max(0,x),max(0,y)),(max(0,-x),max(0,-y)))
sheet=Image.new('RGB',(468*3,466))
for i,(ir,up,lo,gx,gy,pu) in enumerate((('calm',-262,376,0,0,0),('gold',-262,376,10,-8,0),('calm',-50,214,0,0,3))):
    b=Image.new('RGBA',(468,466),(0,0,0,255)); P('ball',0,0); P('iris_'+ir,37+gx,37+gy); P(f'pupil_{pu}',73+int(gx*1.2),73+int(gy*1.2)); P('shine',118-gx//2,88-gy//2); P('shine2',318,330); P('lid_low',0,lo); P('lid_up',0,up); P('fly_0',360,60)
    for k,(n,x) in enumerate((('time_2',131),('time_3',177),('colon',223),('time_4',243),('time_8',289))): P(n,x,179)
    sheet.paste(b.convert('RGB'),(i*468,0))
sheet.save('look.png')
