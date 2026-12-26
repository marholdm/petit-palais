"""a. Prend les IRM 3D utiles d'Isaieva et coll. (2021, licence CC0), sans charger les archives entières (2,4 Go par personne)."""
import io, os, sys, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor
# Les quatre personnes dont l'article juge les images bonnes, consonnes comprises.
SUJETS={'P1':28531992,'P5':28532028,'P6':28531998,'P10':28532016}
SONS='i e E a O o u y 2 9 an on en la ra pa ta ka sha sa fa ma na ji wa'.split()
# macOS confond « e » et « E » : ces dossiers changent de nom.
NOM={'e':'e_ferme','E':'e_ouvert','o':'o_ferme','O':'o_ouvert'}
class Distant(io.RawIOBase):
    """Un fichier en ligne, lu par morceaux."""
    def __init__(s,u):
        s.src=u; s.p=0; r=s.demande(u,0,0); s.u=r.geturl(); s.n=int(r.headers['Content-Range'].split('/')[1])
    def demande(s,u,a,b): return urllib.request.urlopen(urllib.request.Request(u,headers={'Range':f'bytes={a}-{b}'}),timeout=90)
    def seekable(s): return True
    def readable(s): return True
    def tell(s): return s.p
    def seek(s,o,w=0): s.p={0:0,1:s.p,2:s.n}[w]+o; return s.p
    def readinto(s,b):
        if s.p>=s.n: return 0
        e=min(s.n,s.p+len(b))-1
        for k in range(4):
            try: d=s.demande(s.u,s.p,e).read(); break
            except OSError:
                if k==3: raise
                s.u=s.demande(s.src,0,0).geturl()   # l'adresse directe expire
        b[:len(d)]=d; s.p+=len(d); return len(d)
def lot(sujet,sons):
    z=zipfile.ZipFile(io.BufferedReader(Distant(f'https://ndownloader.figshare.com/files/{SUJETS[sujet]}'),1<<18))
    for v in sons:
        d=f'brut/{sujet}/{NOM.get(v,v)}'; os.makedirs(d,exist_ok=True)
        L=sorted((i for i in z.infolist() if f'/DCM_3D/{v}/' in i.filename and not i.is_dir()),key=lambda i:i.header_offset); assert len(L)==36,(sujet,v,len(L))
        for k,i in enumerate(L):
            with open(f'{d}/{k:02d}.dcm','wb') as f: f.write(z.read(i))
if __name__=='__main__':
    sujets=sys.argv[1].split(',') if len(sys.argv)>1 else list(SUJETS); sons=sys.argv[2].split(',') if len(sys.argv)>2 else SONS
    with ThreadPoolExecutor(8) as e: list(e.map(lambda a:lot(*a),[(p,sons[k::3]) for p in sujets for k in range(3) if sons[k::3]]))
