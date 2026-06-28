import numpy as np, subprocess, sys, re, json
from PIL import Image
from collections import Counter

def load(path):
    rgb=np.array(Image.open(path).convert('RGB')).astype(int)
    gray=np.array(Image.open(path).convert('L'))
    R,G,B=rgb[:,:,0],rgb[:,:,1],rgb[:,:,2]
    variants={'g128':np.where(gray<128,0,255).astype('uint8'),
              'g150':np.where(gray<150,0,255).astype('uint8'),
              'blk':np.where((R<120)&(G<120)&(B<120),0,255).astype('uint8')}
    return gray,variants
def lines(g,axis,frac):
    h,w=g.shape; dark=(g<128); s=dark.sum(axis=axis)
    L=w if axis==1 else h; n=h if axis==1 else w; th=frac*L
    ls=[i for i in range(n) if s[i]>th]; out=[]
    if not ls: return out
    cur=[ls[0]]
    for i in ls[1:]:
        if i-cur[-1]<=3: cur.append(i)
        else: out.append(sum(cur)//len(cur)); cur=[i]
    out.append(sum(cur)//len(cur)); return out
def tess(cell,lang,psm,wl=None,scale=4):
    im=Image.fromarray(cell).resize((cell.shape[1]*scale,cell.shape[0]*scale),Image.LANCZOS)
    im.save('/tmp/c%d.png'%psm)
    cmd=['tesseract','/tmp/c%d.png'%psm,'stdout','-l',lang,'--psm',str(psm)]
    if wl: cmd+=['-c','tessedit_char_whitelist='+wl]
    try: return subprocess.run(cmd,capture_output=True,text=True,timeout=20).stdout.strip().replace('\n','').replace(' ','')
    except: return ''
def score_ocr(variants,y0,y1,sx):
    cands=[]
    for v in variants.values():
        s=tess(v[y0:y1,sx[0]+4:sx[1]-3],'eng',8,'0123456789')
        if s.isdigit() and 150<=int(s)<=710: cands.append(int(s))
    return Counter(cands).most_common(1)[0][0] if cands else None
def process(path):
    gray,variants=load(path)
    H=lines(gray,1,0.5); V=lines(gray,0,0.45)
    def nr(v): return min(V,key=lambda x:abs(x-v))
    C={'code':(nr(48),nr(227)),'name':(nr(227),nr(964)),'sub':(nr(964),nr(1083)),'score':(nr(1083),nr(1201)),'note':(nr(1823),nr(2068))}
    rows=[y for y in H if y>=290]; g=variants['g128']; out=[]
    for i in range(len(rows)-1):
        y0,y1=rows[i]+2,rows[i+1]-2
        if y1-y0<28: continue
        score=score_ocr(variants,y0,y1,C['score'])
        if score is None: continue
        code=tess(g[y0:y1,C['code'][0]+4:C['code'][1]-3],'eng',7,'ABCDEFGHJKLMN0123456789').replace('O','0').replace('Q','0')
        name=tess(g[y0:y1,C['name'][0]+4:C['name'][1]-3],'chi_sim',7)
        sub=tess(g[y0:y1,C['sub'][0]+4:C['sub'][1]-3],'chi_sim',7)
        note=tess(g[y0:y1,C['note'][0]+4:C['note'][1]-3],'chi_sim',7)
        grp=re.search(r'(\d+)\s*组',name)
        grp=grp.group(1).zfill(2) if grp else (code[-2:] if len(code)>=2 else '')
        out.append(dict(code=code,grp=grp,sub=sub,score=score,note=note,raw=name))
    return out
if __name__=='__main__':
    res=process(sys.argv[1])
    json.dump(res,open(sys.argv[2],'w'),ensure_ascii=False,indent=0)
    print(sys.argv[1],"->",len(res),"rows")
