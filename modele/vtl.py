"""Accès au modèle VocalTractLab (paquet vocaltractlab-cython, licence GPL 3)."""
import ctypes as C, glob, os, numpy as np
import importlib.util
S=os.path.dirname(importlib.util.find_spec('vocaltractlab_cython').origin)+'/'
L=C.CDLL(glob.glob(S+'libVocalTractLabApi.*')[0])   # .so sous Linux, .dylib sous macOS
assert L.vtlInitialize((S+'resources/JD3.speaker').encode())==0
NAMES='HX HY JX JA LP LD VS VO TCX TCY TTX TTY TBX TBY TRX TRY TS1 TS2 TS3'.split()
D=C.c_double
def shape(n):
    a=(D*19)(); r=L.vtlGetTractParams(n.encode(),a)
    if r: raise KeyError(n)
    return np.array(a[:])
def glottis(n):
    a=(D*11)(); r=L.vtlGetGlottisParams(n.encode(),a); return np.array(a[:])
def svg(p,f):
    a=(D*19)(*p); return L.vtlExportTractSvg(a,f.encode())
def limited(p):
    a=(D*19)(*p); b=(D*19)(); L.vtlInputTractToLimitedTract(a,b); return np.array(b[:])
def tube(p):
    a=(D*19)(*p); l=(D*40)();ar=(D*40)();t=(C.c_int*40)();i=D();s=D();v=D()
    L.vtlTractToTube(a,l,ar,t,C.byref(i),C.byref(s),C.byref(v))
    return np.array(l[:]),np.array(ar[:]),np.array(t[:]),i.value,s.value,v.value
def mesh(P,path,name):
    P=np.atleast_2d(P); n=len(P); a=(D*(19*n))(*P.ravel()); g=(D*(11*n))(*np.tile(glottis('modal'),n))
    s=(C.c_int*1)(16); v=(C.c_int*1)(115)
    return L.vtlTractSequenceToEmaAndMesh(a,g,19,11,n,1,s,v,path.encode(),name.encode())
class Opt(C.Structure):
    _fields_=[('spectrumType',C.c_int),('radiationType',C.c_int)]+[(k,C.c_bool) for k in 'boundaryLayer heatConduction softWalls hagenResistance innerLengthCorrections lumpedElements paranasalSinuses piriformFossa staticPressureDrops'.split()]
def spectrum(p,N=8192):
    o=Opt(); L.vtlGetDefaultTransferFunctionOptions(C.byref(o)); a=(D*19)(*p); m=(D*N)(); ph=(D*N)()
    L.vtlGetTransferFunction(a,N,C.byref(o),m,ph); return np.arange(N)*44100/N, np.array(m[:])
def formants(p,k=3):
    f,m=spectrum(p); m=20*np.log10(m+1e-12); r=[]
    for i in range(2,len(f)//2):
        if m[i]>m[i-1] and m[i]>=m[i+1] and f[i]>150: r.append(f[i])
    return [round(x) for x in r[:k]]
