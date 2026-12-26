"""2. Choisit la position des 36 sons et exporte leurs surfaces 3D."""
import json, os, shutil
from voyelles import *
V={k:np.array(v) for k,v in json.load(open('vowels.json')).items()}
# Réglages sur la langue médiane de francophones (calage.py). Les sons déduits d'un autre en profitent aussi.
CAL={} if os.environ.get('SANS_CALAGE') else {k:np.array(v) for k,v in json.load(open('irm/calages.json')).items()}
V.update({k:v for k,v in CAL.items() if k in V})
P=dict(V)
lab,tt,la,sz,sh,fv,k_,r_=[shape(n+'(a)') for n in ['ll-labial-closure','tt-alveolar-closure','tt-alveolar-lateral','tt-alveolar-fricative','tt-postalveolar-fricative','ll-dental-fricative','tb-velar-closure','tb-uvular-fricative']]
N=.5
def m(a,b,t): return (1-t)*a+t*b
P['ə']=m(V['ø'],V['œ'],.5)
# Nasales : écarts décrits par Delvaux et al. (IRM, 4 locuteurs) et Carignan (EMA, 3 locutrices)
P['ɛ̃']=tw(m(V['ɛ'],V['a'],.55),VO=N)
P['œ̃']=tw(m(V['œ'],V['a'],.40),VO=N,LD=.42,LP=.45)
P['ɑ̃']=m(V['a'],V['ɔ'],.35); P['ɑ̃']=tw(P['ɑ̃'],VO=N,LD=.75,LP=.35,TCX=P['ɑ̃'][8]-.30,TCY=P['ɑ̃'][9]-.55)
P['ɔ̃']=tw(V['ɔ'],VO=N,LD=.32,LP=.75,TCX=V['ɔ'][8]-.25,TCY=V['ɔ'][9]-.50)
for s in 'pb': P[s]=lab
P['m']=tw(lab,VO=N)
den=tw(tt,TTX=4.95,TTY=-.10,TS1=.5,TS2=.75,TS3=.45)
for s in 'td': P[s]=den
P['n']=tw(den,VO=N)
P['l']=la
for s in 'sz': P[s]=sz
for s in 'ʃʒ': P[s]=sh
for s in 'fv': P[s]=fv
for s in ('k','ɡ'): P[s]=k_
P['ŋ']=tw(k_,VO=N)
P['ʁ']=r_
pal=shape('tb-palatal-fricative(i)')
P['ɲ']=tw(pal,TBY=2.1,TCY=-.45,TS3=0,VO=N)
P['j']=tw(shape('i'))
P['ɥ']=tw(shape('y'))
P['w']=tw(shape('u'))
for n,v in CAL.items():
    if n not in V: P[n]=v
for a_,b_ in ('pb','td','fv','sz','ʃʒ','kɡ'):
    if a_ in CAL: P[b_]=P[a_]
if 'ŋ' in CAL: P['ŋ']=tw(P['ŋ'],VO=N)
if 'p' in CAL: P['m']=tw(P['p'],VO=N)
if 't' in CAL: P['n']=tw(P['t'],VO=N)
P['repos']=tw(shape('@'),LD=-.1,JA=-1.2,VO=N,VS=0,TTY=-.75)
if __name__=='__main__':
    shutil.rmtree('mesh',ignore_errors=True); os.mkdir('mesh')
    names=list(P); Q=np.array([limited(P[n]) for n in names]); print(mesh(Q,os.path.abspath('mesh'),'p'))
    json.dump({v:{'cible':list(t),'modele':formants(P[v]),'irm':formants(shape(BASE[v]))} for v,t in TARGET.items()},open('formants.json','w'),ensure_ascii=False)
    json.dump({'names':names,'P':Q.tolist()},open('poses.json','w'))
