"""python near.py <beds folder> out: the twig or stem of a winter sleeper goes on past the page, for the close view. The sleeper itself is not touched: the new wood lies under its own piece, in its colour."""
import sys,re,json
sys.path.insert(0,'/tmp/burin'); src=open('/tmp/burin/pages.py').read(); from PIL import Image; from multiprocessing import Pool
# N, points in the picture's own pixels (545 to a unit), widths, colour, and whether snow lies on it
J={i:(2100,[(x0-.023*900-26,-900),(x0-.023*420-4,-420),(x0,6),((x0+x1)/2-2,300),(x1,594),(x1+16,1010),(x1+44,1520)],14,24,(196,158,108),0) for i,x0,x1 in((6,238,252),(13,135,150),(31,245,259),(45,140,154),(65,202,217),(88,229,244),(109,156,171))}
J[36]=(2100,[(-330,-900),(-128,-420),(16,8),(45,104),(82,204),(114,304),(146,404),(172,454),(206,560),(322,960),(430,1500)],20,44,(196,152,132),0)
J[201]=(2100,[(-90,-900),(0,-420),(63,3),(150,300),(230,592),(330,1000),(470,1500)],19,30,(116,96,84),0)
J[118]=(3000,[(-1300,760),(-560,452),(6,246),(300,134),(594,14),(1150,-150),(1950,-300)],52,34,(146,112,86),1)
J[26]=(3000,[(-1400,-230),(-600,-70),(-40,-3),(200,2),(520,-30),(1100,-134),(1800,-314)],46,30,(128,98,84),1)
J[99]=(3000,[(-1250,330),(-500,170),(20,104),(260,74),(500,56),(1100,-20),(1800,-190)],54,40,(140,110,90),1)
J[39]=(2100,[(250,-900),(222,-400),(214,0),(206,240),(196,480),(176,900),(120,1500)],24,40,(150,116,86),0)
MORE={135:[([(140,-900),(100,-400),(67,6),(51,150),(34,300),(20,450),(10,594),(-14,1000),(-30,1500)],10,20,(196,164,104)),([(90,-900),(140,-400),(180,6),(200,150),(220,300),(237,450),(248,594),(268,1000),(280,1500)],9,19,(206,176,116))]}   # blades beside it
J[135]=(2100,[(150,-900),(141,-400),(129,6),(124,150),(119,300),(115,450),(112,594),(106,1000),(100,1500)],22,44,(214,184,122),0)
def job(a):
    i,F,out=a; N,p,w0,w1,col,cap=J[i]; g=dict(__name__='x'); exec(compile(re.sub(r'^N=1040;',f'N={N};',src.split("if __name__")[0],flags=re.M),'pages','exec'),g); np,cv2=g['np'],g['cv2']; ribbon,over,shade=g['ribbon'],g['over'],g['shade']
    H,box=json.load(open(f'{F}/beds.json'))['of'][str(i)][9],json.load(open(f'{F}/beds.json'))['of'][str(i)][5:9]
    im=np.asarray(Image.open(f'{F}/{i}-bed.webp').convert('RGBA')).astype(np.float32); own=im[:H]; h,w=own.shape[:2]; ox,oy=N//2-w//2,N//2-h//2; T=lambda q:[((x+ox)/N,(y+oy)/N) for x,y in q]
    b=g['blank'](); r=np.random.RandomState(i); C=g['curve'](T(p),200)/N; d=np.gradient(C,axis=0); bark=col[0]<150 or i==36
    for k in(range(18,196,23) if bark else range(20,196,40)):          # side twigs with a bud, or a dry leaf's joint; none beside the animal
        x,y=C[k]*N-[ox,oy]
        if -60<x<w+60 and -60<y<h+60 or not(.06<C[k][0]<.94 and .06<C[k][1]<.94): continue
        s=(-1)**(k//20); a=np.arctan2(d[k,1],d[k,0])+(np.pi if d[k,1]>.3*abs(d[k,0]) else 0)+s*r.uniform(.55,.85); L=r.uniform(70,190) if bark else 0; W=np.interp(k,[0,199],[w0,w1])
        if bark: q=[(C[k][0]+t*L/N*np.cos(a+s*.25*t),C[k][1]+t*L/N*np.sin(a+s*.25*t)) for t in(0,.35,.7,1)]; b=over(b,ribbon(q,W*.5/N,W*.24/N,col,k,.55,.10,bark=True)); b=g['ball'](b,q[-1][0]+W*.12/N*np.cos(a),q[-1][1]+W*.12/N*np.sin(a),W*.42/N,W*.24/N,-a,tuple(np.float32(col)*.95))
        else: b=over(b,ribbon([(C[k][0],C[k][1]-W*.42/N),(C[k][0],C[k][1]+W*.42/N)],W*1.35/N,W*1.35/N,np.float32(col)*.92,k,.6))
    for p_,u0,u1,c_ in MORE.get(i,[]): b=over(b,ribbon(T(p_),u0/N,u1/N,c_,i,.35))
    b=over(b,ribbon(T(p),w0/N,w1/N,col,i,.55,.10 if bark else .03,bark=bark))
    if cap:      # snow on the upper side, away from the animal
        for a_,z in((12,52),(140,168)):
            t=np.arange(a_,z,5); q=[tuple(C[k]-[0,np.interp(k,[0,199],[w0,w1])*.36/N]) for k in t]; b=over(b,g['snow'](q,17/N,i))
    full=g['blank'](); a=own[...,3:]/255; full[oy:oy+h,ox:ox+w]=np.dstack([own[...,:3]*a,a]); m=full[...,3:]
    b=over(shade(b,full,.4,8,8),full)
    a=b[...,3]; ys=np.nonzero((a>.03).any(1))[0]; xs=np.nonzero((a>.03).any(0))[0]; x0,x1,y0,y1=xs[0],xs[-1]+1,ys[0],ys[-1]+1; s=b[y0:y1,x0:x1]; A=s[...,3:]; c=s[...,:3]/np.maximum(A,1/255); l=c@np.float32([.3,.59,.11]); hh,ww=l.shape
    pen=np.clip((160-l)/150,0,1)*A[...,0]*255; pf=np.zeros((N,N),np.float32); pf[oy:oy+h,ox:ox+w]=im[H:2*H,:w,0]; mm=full[y0:y1,x0:x1,3]; pen=pen*(1-mm)+pf[y0:y1,x0:x1]
    o=np.zeros((2*hh,ww,4),np.float32); o[:hh]=np.dstack([c,A*255]); o[hh:,:,:3]=pen[...,None]; o[hh:,:,3]=255; Image.fromarray(o.clip(0,255).round().astype(np.uint8)).save(f'{out}/{i}-near.webp',quality=62,method=5,alpha_quality=75)
    u=box[2]/w; json.dump([hh,[round(float(v),4) for v in((x0-ox)*u,(h-(y1-oy))*u,ww*u,hh*u)]],open(f'{out}/{i}-near.json','w')); print(i,o.shape,flush=True)
if __name__=='__main__':
    import os; os.makedirs(sys.argv[2],exist_ok=True)
    with Pool(2) as p: p.map(job,[(i,sys.argv[1],sys.argv[2]) for i in([int(x) for x in sys.argv[3:]] or J)],chunksize=1)
