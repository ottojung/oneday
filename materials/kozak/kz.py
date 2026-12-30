import cv2,numpy as np
S=2;W,H=1672,941
rng=np.random.default_rng(5)
def P(p): return np.round(np.array(p,float)*S).astype(np.int32)
def poly(im,p,c): cv2.fillPoly(im,[P(p)],c,cv2.LINE_AA)
def line(im,p,c,w,closed=False): cv2.polylines(im,[P(p)],closed,c,max(1,int(w*S)),cv2.LINE_AA)
def ell(im,cx,cy,rx,ry,c,t=-1,a=0): cv2.ellipse(im,(int(cx*S),int(cy*S)),(int(rx*S),int(ry*S)),a,0,360,c,t if t<0 else int(t*S),cv2.LINE_AA)
art=cv2.imread('/workspace/jackie-book/public/scenes/kozak-close.webp')
# wall, window, pictures and lamps stay; the planters and the wooden ledge go
top=art[:575].copy()
hsv=cv2.cvtColor(top,cv2.COLOR_BGR2HSV)
green=((hsv[...,0]>22)&(hsv[...,0]<100)&(hsv[...,1]>60)).astype(np.uint8)*255
green[:470]=0;green[:, :330]=0
for a_,b_ in ((440,658),(766,980),(1094,1314),(1418,1634)): green[:546,a_:b_]=0
green=cv2.dilate(green,np.ones((9,9),np.uint8))
top=cv2.inpaint(top,green,7,cv2.INPAINT_TELEA)
im=np.zeros((H,W,3),np.uint8);im[:575]=top;im[575:]=(30,40,60)
im=cv2.resize(im,(W*S,H*S),interpolation=cv2.INTER_CUBIC)
yy,xx=np.mgrid[0:H*S,0:W*S]/S
# plum velvet bench, running up the wall
bx=178
def shade(mask,base,light):
    global im
    col=np.clip(np.array(base,float)+light[...,None],0,255)
    a=(mask/255.)[...,None];im=(col*a+im*(1-a)).astype(np.uint8)
m=np.zeros(im.shape[:2],np.uint8);poly(m,[(bx,570),(bx+26,556),(W,556),(W,H),(bx,H)],255)
light=38*np.exp(-((yy-572)/26)**2)+16*np.exp(-((yy-660)/80)**2)-45*np.clip((yy-700)/240,0,1)
for x in range(bx+360,W,370): light=light-22*np.exp(-((xx-x)/5)**2)+9*np.exp(-((xx-x-12)/9)**2)
light+=cv2.GaussianBlur(rng.normal(0,14,(H*S,W*S)).astype(np.float32),(0,0),2.5*S)
shade(m,(74,46,62),light)
# the warm strip of light behind the bench
g=np.exp(-((yy-550)/11)**2)*(xx>bx+10)
im=np.clip(im+g[...,None]*np.array([20,75,110]),0,255).astype(np.uint8)
line(im,[(bx+26,556),(W,556)],(120,95,120),4)
# seat
poly(im,[(bx-20,800),(W,800),(W,852),(bx-20,852)],(62,38,54));line(im,[(bx-20,800),(W,800)],(112,82,104),5);poly(im,[(bx-20,852),(W,852),(W,H),(bx-20,H)],(34,22,30))
# brick and dark timber at the left, under the window
poly(im,[(0,548),(bx,548),(bx,H),(0,H)],(34,48,92))
for r,y in enumerate(range(560,941,34)):
    for x in range(-40+(r%2)*38,bx,76):
        c=np.array([38,78,150])+rng.integers(-18,30)+np.array([0,8,20])*rng.random()
        poly(im,[(max(0,x+4),y+3),(min(bx-4,x+72),y+3),(min(bx-4,x+72),y+31),(max(0,x+4),y+31)] if x+72>8 and x+4<bx-8 else [(0,0),(0,0),(0,0)],[int(v) for v in np.clip(c,0,255)])
poly(im,[(0,500),(bx+14,512),(bx+14,570),(0,566)],(18,26,40))
for y in (515,532,549): line(im,[(0,y),(bx+10,y+9)],(30,44,66),3)
def wood(w,h):
    g=cv2.resize(rng.normal(0,1,(h//2,w//90)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC)
    fine=cv2.resize(rng.normal(0,1,(h,w//24)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC)
    return np.clip(np.array([34,88,158],float)+(g*14+fine*7)[...,None]*np.array([.6,1,1.4]),0,255).astype(np.uint8)
def table(q,edge=26):
    global im
    sh=np.zeros(im.shape[:2],np.float32)
    cv2.fillPoly(sh,[P([(q[0][0]-30,q[0][1]+10),(q[1][0]+30,q[1][1]+10),(q[2][0]+40,q[2][1]+60),(q[3][0]-40,q[3][1]+60)])],1)
    im=np.clip(im*(1-.5*cv2.GaussianBlur(sh,(0,0),16*S)[...,None]),0,255).astype(np.uint8)
    t=wood(1400*S,800*S)
    M=cv2.getPerspectiveTransform(np.float32([[0,0],[1400*S,0],[1400*S,800*S],[0,800*S]]),np.float32(P(q)))
    wt=cv2.warpPerspective(t,M,(W*S,H*S),flags=cv2.INTER_AREA)
    cm=np.zeros(im.shape[:2],np.uint8);cv2.fillPoly(cm,[P(q)],255)
    a=(cm/255.)[...,None];im=(wt*a+im*(1-a)).astype(np.uint8)
    line(im,[q[0],q[1]],(70,140,210),4);line(im,[q[0],q[3]],(20,48,90),6);line(im,[q[1],q[2]],(20,48,90),6)
table([(392,690),(1290,690),(1450,990),(232,990)])
table([(1440,700),(1760,700),(1900,990),(1570,990)])
# borscht on its board, with rye bread and sour cream
poly(im,[(560,716),(975,716),(990,790),(545,790)],(30,52,88));line(im,[(545,790),(990,790)],(16,28,50),7)
ell(im,770,737,108,42,(22,20,22));ell(im,770,732,96,33,(24,22,150));ell(im,770,730,80,25,(30,30,185))
ell(im,740,727,13,6,(60,60,215));ell(im,800,735,10,5,(40,120,60))
poly(im,[(577,736),(640,718),(678,752),(610,776)],(62,98,140));poly(im,[(588,740),(638,727),(666,752),(614,768)],(78,120,168))
ell(im,915,750,44,21,(120,150,205));ell(im,915,747,33,14,(228,234,240))
# potato pancakes with mushrooms on a blue-grey plate
ell(im,800,862,226,70,(150,160,165));ell(im,800,857,215,63,(112,88,70))
for cx,cy,rx,ry in ((720,860,82,30),(830,850,88,32),(880,872,70,25),(775,875,80,28)):
    ell(im,cx,cy,rx,ry,(40,100,170));ell(im,cx,cy-3,rx-12,ry-8,(55,125,196))
for _ in range(85):
    cx=rng.normal(800,70);cy=rng.normal(848,17);r=rng.uniform(8,19)
    ell(im,cx,cy,r,r*.6,[int(v) for v in np.array([30,58,92])+rng.integers(-12,45)],-1,rng.uniform(0,180))
for _ in range(34): ell(im,rng.normal(800,85),rng.normal(838,18),7,4,(60,170,120),-1,rng.uniform(0,180))
def glass(x,y,w,h,drink=None):
    body=[(x-w/2,y-h),(x+w/2,y-h),(x+w*.42,y),(x-w*.42,y)]
    o=im.copy();poly(o,body,(215,225,230));cv2.addWeighted(o,.32,im,.68,0,im)
    if drink: poly(im,[(x-w*.46,y-h*.72),(x+w*.46,y-h*.72),(x+w*.39,y-9),(x-w*.39,y-9)],drink);ell(im,x,y-h*.72,w*.46,7,(52,30,130))
    line(im,body,(225,238,245),2,True);ell(im,x,y-h,w/2,9,(230,240,248),2);ell(im,x,y,w*.42,8,(200,215,225),2)
    if not drink:
        for dx in (-22,0,22): line(im,[(x+dx-10,y-55),(x+dx,y-12),(x+dx+10,y-55)],(235,245,250),2)
glass(1085,800,76,165,(42,20,96));glass(505,800,92,150)
# cutlery on a napkin
poly(im,[(1055,830),(1155,828),(1205,925),(1095,930)],(225,230,235))
line(im,[(1090,845),(1140,915)],(170,170,175),7);ell(im,1118,838,15,9,(190,192,196),-1,55);line(im,[(1124,848),(1178,915)],(170,170,175),6)
im=cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA)
cv2.imwrite('kzu.png',im)
