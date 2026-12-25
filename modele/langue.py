"""Forme complète de la langue : le dos vient du modèle, le reste est complété d'après l'anatomie.

VocalTractLab ne décrit que la surface qui borde le passage de l'air. Ses quatre dernières sections, sous la pointe,
sont un repli à angle droit qui ferme le tube : ce n'est pas une forme de langue. Et sa langue est étroite (3,2 cm).
On garde le dos, on arrondit la pointe, on ajoute le dessous, et on élargit jusqu'aux dents.
Le dessous suit les IRM fixes de francophones (Isaieva et coll., 2021) : bout rond et libre, pli, puis corps collé à la mâchoire.
"""
import numpy as np
# Voûte et arcade du locuteur JD3 (fichier JD3.speaker) : x, demi-largeur entre les dents.
ARCADE=np.array([[-3.4,1.7],[-1.6,1.85],[-.6,2.15],[.2,2.27],[.9,2.18],[1.8,2.],[2.8,1.8],[3.5,1.62],[4.15,1.45],[4.55,1.3],[5.2,1.2]])
POINTE=26      # à partir de cette section, le bout de la langue a un dessous
S=np.array([0,.17,.34,.52,.7,.86,1.])
def abscisse(p): return np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]
def en(p,s,t): return np.stack([np.interp(t,s,p[:,k]) for k in range(p.shape[1])],1)
def cubique(a,b,c,d,n=40):
    t=np.linspace(0,1,n)[:,None]; return (1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t**2*c+t**3*d
def langue(T,F,voute):
    """T : 37 sections x 7 points du modèle. F : plancher (17 points, coupe). voute(x,z) : hauteur du palais.
    Rend le dos (37 x 7) et le dessous (37 x 4). La dernière section est la pointe ; la dernière colonne du dessous est dans la coupe."""
    m=T[:,0,:2]; A=m[33].copy(); dos=np.vstack([m[:33],A]); src=np.r_[np.arange(33),32.]
    garde=np.r_[True,np.hypot(*np.diff(dos,axis=0).T)>.02]; garde[-1]=True
    if not garde[-2] or np.hypot(*(dos[-1]-dos[-2]))<.02: garde[-2]=False
    dos,src=dos[garde],src[garde]; s=abscisse(dos); L=s[-1]
    # Sections resserrées vers la pointe, pour un bout bien rond.
    u=np.linspace(0,1,37-POINTE); libre=np.sin(u*np.pi/2); lg=2.1
    t=np.r_[np.linspace(0,L-lg,POINTE+1)[:-1],L-lg+lg*libre]
    fin=np.linspace(0,L,400); lis=en(dos,s,fin); sortie=np.clip(1-(4.6-A[0])/2.3,0,1)   # langue avancée (1) ou reculée (0)
    g=np.exp(-.5*(np.arange(-30,31)/(5+7*(1-sortie)))**2); g/=g.sum()
    q=np.pad(lis,((30,30),(0,0)),mode='reflect',reflect_type='odd'); lis=np.stack([np.convolve(q[:,k],g,'valid') for k in (0,1)],1)
    M=en(lis,fin,t); M[-1]=A; r=np.interp(t,s,src); reste=L-t
    # Profil d'un bord à l'autre : celui du modèle, prolongé à plat jusqu'aux dents.
    k=np.clip(r.astype(int),0,31); f=(r-k)[:,None,None]; sec=T[k]*(1-f)+T[k+1]*f
    haut=np.interp(M[:,0],ARCADE[:,0],ARCADE[:,1]); base=np.clip((M[:,1]+3.6)/2.4,0,1); arr=np.clip((M[:,0]+.5)/1.5,0,1)
    large=np.maximum(haut*(1-(1-base)*(1-arr)*.22), sec[:,-1,2])
    bout=1.95*np.sqrt(np.clip(1-(1-np.minimum(reste/2.6,1))**2,0,1)); large=np.where(reste<2.6,np.minimum(large,bout),large); large[-1]=0
    D=np.zeros((37,7,3))
    for i in range(37):
        z=S*large[i]; d=sec[i]-sec[i,:1]; ap=np.clip(reste[i]/.8,0,1)*np.clip(i/7,0,1)   # à la pointe et à la racine, le creux et les bords relevés s'effacent
        for c in range(2): D[i,:,c]=M[i,c]+np.interp(z,sec[i,:,2],d[:,c])*ap
        D[i,:,2]=z; D[i,6,1]-=.07*ap; D[i,5,1]-=.02*ap
        for j in range(1,7): D[i,j,1]=min(D[i,j,1],max(voute(D[i,j,0],z[j])-.02,M[i,1]-.9))
    # Dessous. Le bout est une lame ronde et libre ; dessous, un pli recule un peu, puis la langue repart vers l'avant,
    # collée à la mâchoire (ce corps est ajouté par src/pose.ts, car il suit l'os du menton). Plus la langue recule ou se lève, plus le bout est libre.
    g=F[16]; recul=np.clip((g[0]-A[0])/1.2,0,1); leve=np.clip((A[1]-g[1]-.6)/1.2,0,1)
    N=np.array([min(A[0]-.22-.33*recul-.3*leve,g[0]-.05),min(g[1]-.3+.08*recul,A[1]-.6)])
    d=M[-1]-M[-4]; d/=np.hypot(*d); e=np.hypot(*(A-N)); d=np.array([min(d[0],.35+.5*recul),d[1]]); d/=np.hypot(*d)
    des=cubique(A,A+d*e*.42,N+np.array([.62,.12])*e*(.35+.3*recul),N,80); sd=abscisse(des); V=en(des,sd,(1-libre)*sd[-1])
    U=np.zeros((37,4,3))
    for i in range(37):
        e=D[i,6]; w=large[i]
        if i<POINTE: v3=np.array([e[0],min(e[1],max(min(e[1],M[i,1])-2.3,M[0,1]))]); T4,Z4=(.12,.4,.7,1),(1,.96,.9,.8)
        else: v3=V[i-POINTE]; T4,Z4=(.3,.65,.92,1),(.97,.76,.42,0)
        for c in range(4): U[i,c,:2]=e[:2]*(1-T4[c])+v3*T4[c]; U[i,c,2]=w*Z4[c]
    return D,U
