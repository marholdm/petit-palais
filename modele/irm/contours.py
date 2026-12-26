"""b. Relève la langue dans la coupe du milieu : des rayons partent du milieu de la langue et s'arrêtent à l'air.
python contours.py P1 (puis P5, P6, P10). Écrit brut/P1.json et une planche brut/P1.png, à regarder : rouge la langue, bleu la paroi d'en face."""
import glob,json,sys,numpy as np,pydicom
from scipy.ndimage import gaussian_filter,map_coordinates,shift

def vol(p,v):
    S=[pydicom.dcmread(f) for f in sorted(glob.glob(f'brut/{p}/{v}/*.dcm'))]
    n=np.cross(*np.array(S[0].ImageOrientationPatient,float).reshape(2,3)); S.sort(key=lambda s:float(np.dot(n,np.array(s.ImagePositionPatient,float))))
    return np.stack([s.pixel_array for s in S]).astype(float)
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
V='i e_ferme e_ouvert a o_ouvert o_ferme u y 2 9 en an on ra la ta ka na sa sha fa ma pa ji wa'.split()
CF={'P1':(17,189,89),'P5':(18,195,89),'P6':(16,172,95),'P10':(18,178,89)}   # coupe du milieu, centre de la langue (ligne, colonne)
MM=.06875; ANG=np.radians(np.arange(-20,206,3))   # 0 = vers l'avant, 90 = vers le haut, 180 = vers l'arrière
if __name__=='__main__':
    p=sys.argv[1]; m,cy,cx=CF[p]
    def img(v): A=vol(p,v); I=gaussian_filter(A[m-1:m+2].mean(0),.7); return I/np.percentile(I[60:240,40:200],90)
    ref=img('a'); box=(slice(45,118),slice(45,190))   # nez, palais dur, base du crâne : immobile
    def recale(I):
        a=ref[box]-ref[box].mean(); best=(-9,0,0)
        for dy in range(-10,11):
            for dx in range(-10,11):
                b=np.roll(I,(dy,dx),(0,1))[box]; b=b-b.mean(); c=(a*b).sum()/np.sqrt((a*a).sum()*(b*b).sum())
                if c>best[0]: best=(c,dy,dx)
        return np.roll(I,best[1:],(0,1)),best
    R=np.arange(0,95,.5); out={}; f,ax=plt.subplots(5,5,figsize=(20,20))
    for a,v in zip(ax.flat,V):
        I,b=recale(img(v)); seuil=.36; L=[];W=[]
        for t in ANG:
            y=cy-R*np.sin(t); x=cx-R*np.cos(t); q=map_coordinates(I,[y,x],order=1,mode='nearest'); s=q<seuil; li=wa=None
            k=40 if np.sin(t)>.3 else 30
            while k<len(R)-4:
                if s[k:k+4].all():
                    li=R[k]; j=k+4
                    while j<len(R)-6 and not (~s[j:j+5]).all(): j+=1
                    wa=R[j]; break
                k+=1
            L.append(li); W.append(wa)
        out[v]=dict(corr=round(float(b[0]),3),dep=b[1:],lang=L,paroi=W)
        a.imshow(I[70:250,30:180],cmap='gray',vmax=1.3); a.set_title(f'{p} {v} {b[0]:.2f}'); a.axis('off')
        for A2,c in ((L,'r'),(W,'c')):
            P=np.array([(cx-r*np.cos(t)-30,cy-r*np.sin(t)-70) for r,t in zip(A2,ANG) if r is not None]); a.plot(P[:,0],P[:,1],c+'.',ms=4)
    plt.tight_layout(); plt.savefig(f'brut/{p}.png',dpi=50); json.dump(out,open(f'brut/{p}.json','w'),default=int)
    print(p,'recalages douteux :',[v for v,o in out.items() if o['corr']<.7])
