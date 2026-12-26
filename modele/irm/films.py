"""d. Même mesure sur les IRM filmées (50 images par seconde, vraies phrases), pour les sons sans image fixe et pour contrôler les autres.
python films.py telecharge P1 ; python films.py contours P1 (puis P5, P6, P10) ; python films.py compare. Compter 7 Go dans brut/."""
import glob,io,json,os,re,sys,zipfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np
SERIES=['S2','S11','S13','S14','S15']   # celles qui contiennent « agneaux », « parking », « bing » et la plupart des « un »
VOYELLES=set('a i u y e E o O 2 9 @ E/ O/ a~ o~ U~/ e~'.split())
# Notre son : le repère du jeu de données, et la durée minimale. Les consonnes sont prises devant « a », comme dans le modèle, quand il y en a assez.
SONS={'i':('i',.08),'y':('y',.08),'u':('u',.08),'e':('e',.07),'ɛ':('E',.07),'o':('o',.07),'ɔ':('O',.06),'œ':('9',.06),'a':('a',.09),'ə':('@',.045),'œ̃':('U~/',.08),'ɑ̃':('a~',.1),'ɔ̃':('o~',.08),
 't':('t',.08),'k':('k',.07),'n':('n',.05),'ɲ':('J',0),'ŋ':('n',0),'s':('s',.07),'ʃ':('S',.07),'f':('f',.06),'l':('l',.05),'p':('p',.07),'m':('m',.05),'ʁ':('R',.04)}
def lit(f):
    b=open(f,'rb').read(); t=b.decode('utf-16') if b[:2] in (b'\xff\xfe',b'\xfe\xff') else b.decode('utf8','replace')
    return [[(float(x),float(y),c.strip()) for x,y,c in re.findall(r'xmin = ([\d.]+)\s*\n\s*xmax = ([\d.]+)\s*\n\s*text = "([^"]*)"',bloc)] for bloc in re.split(r'item \[\d+\]:',t)[1:]]
def telecharge(p):
    import pydicom; from telecharge import Distant,SUJETS
    def lot(s):
        z=zipfile.ZipFile(io.BufferedReader(Distant(f'https://ndownloader.figshare.com/files/{SUJETS[p]}'),1<<18)); d=f'brut/films/{p}/{s}'; os.makedirs(d,exist_ok=True); L=[]
        for i in sorted((i for i in z.infolist() if not i.is_dir() and (f'/DCM_2D/{s}/' in i.filename or (f'/OTHER/{s}/' in i.filename and i.filename.endswith('.textgrid')))),key=lambda i:i.header_offset):
            b=z.read(i); n=os.path.basename(i.filename)
            if n.endswith('.textgrid'): open(f'brut/films/{p}/{s}.textgrid','wb').write(b); continue
            open(f'{d}/{n}','wb').write(b); t=pydicom.dcmread(io.BytesIO(b),specific_tags=['AcquisitionTime']).AcquisitionTime; L.append((int(t[:2])*3600+int(t[2:4])*60+float(t[4:]),n))
        L.sort(); return s,[(round(t-L[0][0],3),n) for t,n in L]
    with ThreadPoolExecutor(3) as e: json.dump(dict(e.map(lot,SERIES)),open(f'brut/films/{p}.json','w'))
def moments(p):
    """Les moments à regarder, par son : (série, milieu, mot)."""
    C={s:[] for s in SONS}
    for serie in SERIES:
        mots,ph=lit(f'brut/films/{p}/{serie}.textgrid')
        for i,(a,b,x) in enumerate(ph):
            mot=next((y.strip(" '.").lower() for c,d,y in mots if c-.001<=a<d-.001),''); ap=ph[i+1][2] if i+1<len(ph) else ''; av=ph[i-1][2] if i else ''; ng=mot in ('bing','parking') and x=='n'
            for s,(r,duree) in SONS.items():
                if x!=r or b-a<duree or ng!=(s=='ŋ'): continue
                if s=='œ̃' and mot!='un' or s=='ə' and (mot not in ('le','de','que','ce','se','ne','me','te') or b-a>.2) or s=='ʁ' and not (av in VOYELLES and ap in VOYELLES) or s in 'kpfʃ' and ap!='a' or s in 'iyu' and b-a>.4: continue
                C[s].append((serie,(a+(ph[i+1][1] if s=='ŋ' else b))/2,mot))   # NG : le N et le G du repérage font un seul son
    return {s:v[:14] for s,v in C.items()}
def contours(p):
    import pydicom; from scipy.ndimage import gaussian_filter,map_coordinates
    import contours as fixe
    m,cy,cx=fixe.CF[p]; ANG=fixe.ANG; IX=json.load(open(f'brut/films/{p}.json'))
    # Recalage sur l'image fixe du même sujet, par le nez, le crâne et la nuque. Pas par le palais : sa muqueuse est trop fine pour ces images.
    ref=gaussian_filter(fixe.vol(p,'a')[m-3:m+4].mean(0),1.6); box=(slice(50,112,2),slice(50,215,2)); rb=ref[box]; rb=(rb-rb.mean())/rb.std(); gy,gx=np.mgrid[box]; K=.6875/1.6176; pv=(80,120)
    def coord(y,x,q): c,s=np.cos(q[2]),np.sin(q[2]); u,v=y-pv[0],x-pv[1]; return K*(c*u-s*v)+K*pv[0]+q[0],K*(s*u+c*v)+K*pv[1]+q[1]
    def corr(I,q): b=map_coordinates(I,coord(gy,gx,q),order=1); return ((b-b.mean())*rb).mean()/(b.std()+1e-9)
    def cale(I,q=None):
        pas=[.5,.5,.03]
        if q is None: q=max((corr(I,r),r) for r in ((dy,dx,a) for dy in range(-22,23,2) for dx in range(-22,23,2) for a in (-.25,-.12,0,.12,.25)))[1]; pas=[1,1,.06]
        c=corr(I,q)
        while pas[0]>.1:
            ok=False
            for i in range(3):
                for s in (1,-1):
                    r=list(q); r[i]+=s*pas[i]; k=corr(I,r)
                    if k>c: c,q,ok=k,tuple(r),True
            if not ok: pas=[x/2 for x in pas]
        return q
    R=np.arange(0,95,.5); Q={}; out={}; vus=[]
    for s,L in moments(p).items():
        out[s]=[]
        for serie,t,mot in L:
            T=IX[serie]; n=min(T,key=lambda x:abs(x[0]+.01-t))[1]; I=pydicom.dcmread(f'brut/films/{p}/{serie}/{n}').pixel_array.astype(float); q=Q[serie]=cale(I,Q.get(serie)); hi=np.percentile(I[20:110,15:95],90); r=[]
            for a in ANG:
                v=map_coordinates(I,coord(cy-R*np.sin(a),cx-R*np.cos(a),q),order=1,mode='nearest')/hi; seuil=.5*np.median(v[24:44]); k=44 if np.sin(a)>.3 else 34
                while k<len(R)-6 and v[k:k+3].max()>=seuil: k+=1
                r.append(float(R[k]) if k<len(R)-6 else None)
            out[s].append(dict(mot=mot,lang=r))
            if len(out[s])==1: vus.append((s,mot,I,[coord(cy-x*np.sin(a),cx-x*np.cos(a),q) for x,a in zip(r,ANG) if x]))
    json.dump(out,open(f'brut/films/{p}_contours.json','w'),ensure_ascii=False)
    import matplotlib.pyplot as plt
    f,ax=plt.subplots(4,7,figsize=(24,15)); [a.axis('off') for a in ax.flat]
    for a,(s,mot,I,P) in zip(ax.flat,vus): a.imshow(I,cmap='gray',vmax=np.percentile(I,97)); a.plot([x for _,x in P],[y for y,_ in P],'r.',ms=3); a.set_xlim(8,105); a.set_ylim(112,18); a.set_title(f'{p} {s} « {mot} »')
    plt.tight_layout(); plt.savefig(f'brut/films/{p}.png',dpi=52); print(p,{s:len(v) for s,v in out.items()})
def compare():
    import warnings; warnings.simplefilter('ignore'); import compare as fixe
    e=lambda u,w:10*np.sqrt(np.nanmean((u-w)**2)); I=json.load(open('langues.json')); O={}
    print('\nFILMS\nson  nombre de moments   film-fixe | modèle-film | entre sujets (max)')
    for s in SONS:
        X=[]; n=[]
        for p in fixe.CF:
            L=json.load(open(f'brut/films/{p}_contours.json'))[s]; n.append(len(L))
            if L: X.append(np.nanmedian(np.array([fixe.rayon(fixe.TR[p](fixe.xy(fixe.net(o['lang'])))) for o in L]),0))
        if len(X)<3: print(s,n,'trop peu'); continue
        X=np.array(X); X[:,(~np.isnan(X)).sum(0)<3]=np.nan; m=np.nanmedian(X,0); O[s]=[None if np.isnan(k) else round(float(k),3) for k in m]
        fx=e(np.array([np.nan if k is None else k for k in I['rayons'][s]],float),m) if s in I['rayons'] else np.nan; mo=e(fixe.rayon(fixe.g(fixe.D['sons'][s]['T'],37,7)[:,0,:2]),m); ei=[e(X[i],np.nanmedian(np.delete(X,i,0),0)) for i in range(len(X))]
        print(f"{s:3s} {str(n):18s} {fx:5.1f} | {mo:4.1f} | {np.mean(ei):4.1f} ({max(ei):.1f}) {'HORS' if mo>max(ei) else ''}")
    I['films']=O; json.dump(I,open('langues.json','w'),ensure_ascii=False)
if __name__=='__main__': {'telecharge':telecharge,'contours':contours,'compare':compare}[sys.argv[1]](*sys.argv[2:])
