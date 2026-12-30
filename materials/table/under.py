import numpy as np, cv2, random
random.seed(5); rng=np.random.default_rng(5)
W,H=1672,941
im=np.zeros((H,W,3),np.uint8)
# planks
y=0
while y<H:
    h=random.randint(110,150); base=np.array([38,66,112])+random.randint(-9,11)
    im[y:y+h]=np.clip(base,0,255)
    for k in range(34):
        yy=y+random.randint(4,h-4); ph=random.random()*6; amp=random.uniform(1,7)
        pts=np.array([[x,int(yy+amp*np.sin(x/random.uniform(170,175)+ph))] for x in range(0,W+20,20)])
        cv2.polylines(im,[pts],False,[int(c) for c in np.clip(base+random.randint(-20,22),0,255)],random.choice([1,1,2,3]),cv2.LINE_AA)
    cv2.line(im,(0,y),(W,y),(20,34,60),4); y+=h
def ell(c,a,col,ang=0,t=-1): cv2.ellipse(im,c,a,ang,0,360,col,t,cv2.LINE_AA)
def shadow(c,a):
    m=np.zeros((H,W),np.float32); cv2.ellipse(m,(c[0]+16,c[1]+20),a,0,0,360,.55,-1); m=cv2.GaussianBlur(m,(0,0),14)
    im[:]=(im*(1-m[...,None])).astype(np.uint8)
def lace(c,r):
    ell(c,(r,r),(196,214,226))
    for i in range(36):
        a=i*np.pi/18; ell((int(c[0]+r*np.cos(a)),int(c[1]+r*np.sin(a))),(15,15),(196,214,226))
    for rr in (r-16,r-44,r-70):
        for i in range(int(rr/6)):
            a=i*2*np.pi/int(rr/6); ell((int(c[0]+rr*np.cos(a)),int(c[1]+rr*np.sin(a))),(6,6),(60,88,130))
def cup(c,r,drink):
    shadow(c,(int(r*1.6),int(r*1.6))); ell(c,(int(r*1.6),int(r*1.6)),(222,232,238)); ell(c,(int(r*1.6),int(r*1.6)),(60,60,150),0,5)
    cv2.ellipse(im,(c[0]+r+8,c[1]+10),(28,22),20,-100,120,(228,236,242),13,cv2.LINE_AA)
    ell(c,(r,r),(235,241,246)); ell(c,(r-10,r-10),drink); ell((c[0]-12,c[1]-12),(r//3,r//5),(90,140,190),-35)
lace((215,190),150); cup((215,190),62,(40,80,135))
# candle
c=(1440,150); shadow(c,(70,70)); ell(c,(78,78),(50,120,170)); ell(c,(62,62),(40,95,140)); ell(c,(38,38),(200,228,240)); ell(c,(7,13),(60,190,255))
# maple leaves
def leaf(c,s,ang,col):
    base=[(0,-1),(.18,-.55),(.55,-.7),(.45,-.25),(.95,-.2),(.6,.1),(.75,.45),(.25,.35),(.05,.75),(-.25,.35),(-.75,.45),(-.6,.1),(-.95,-.2),(-.45,-.25),(-.55,-.7),(-.18,-.55)]
    a=np.radians(ang); R=np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]])
    pts=(np.array(base)@R.T*s+c).astype(int); cv2.fillPoly(im,[pts],col,cv2.LINE_AA)
    for p in pts[::2]: cv2.line(im,c,tuple(int(v) for v in p),(20,60,110),2,cv2.LINE_AA)
for c,s,a,col in [((1500,470),80,30,(30,80,190)),((1565,560),62,-50,(25,120,215)),((1470,600),50,110,(30,50,150)),((150,520),55,70,(25,100,200)),((730,860),45,200,(30,60,170))]: leaf(c,s,a,col)
# flower sprig
for i in range(9):
    x0,y0=1360,890; x1=1430+random.randint(-20,230); y1=640+random.randint(-10,160)
    cv2.line(im,(x0,y0),(x1,y1),(50,110,90),3,cv2.LINE_AA)
    for k in range(14):
        p=(x1+random.randint(-22,22),y1+random.randint(-22,22)); ell(p,(8,8),random.choice([(200,225,240),(160,120,200),(60,190,235)]))
# postcards
def card(c,w,h,ang,col):
    pts=cv2.boxPoints((c,(w,h),ang)).astype(int); shadow(c,(w//2,h//2)); cv2.fillPoly(im,[pts],(205,225,236),cv2.LINE_AA)
    inner=cv2.boxPoints((c,(w-28,h-28),ang)).astype(int); cv2.fillPoly(im,[inner],col,cv2.LINE_AA)
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[inner],255)
    hill=np.array([[c[0]-w//2,c[1]+h],[c[0]-w//3,c[1]-8],[c[0],c[1]+18],[c[0]+w//4,c[1]-22],[c[0]+w//2,c[1]+h]])
    t=im.copy(); cv2.fillPoly(t,[hill],(110,85,50),cv2.LINE_AA); im[m>0]=t[m>0]
card((190,760),270,185,-14,(190,160,110)); card((310,830),220,150,11,(90,140,225))
# chess knights as tokens, a pencil
for c,col in [((1150,865),(60,170,225)),((1240,845),(205,205,205))]:
    shadow(c,(34,34)); ell(c,(34,34),col); ell(c,(22,22),tuple(int(v*.78) for v in col)); ell((c[0]-8,c[1]-9),(8,6),(245,245,245))
cv2.line(im,(470,875),(720,835),(40,170,225),14,cv2.LINE_AA); cv2.line(im,(720,835),(752,830),(140,190,220),14,cv2.LINE_AA)
yy,xx=np.mgrid[0:H,0:W]; lamp=np.clip(1.22-((xx-500)**2+(yy-200)**2)**.5/2100,.6,1.2)
im=np.clip(im*lamp[...,None]+rng.normal(0,4,(H,W,1)),0,255).astype(np.uint8)
cv2.imwrite('/tmp/jackie-desk/under.png',im)
