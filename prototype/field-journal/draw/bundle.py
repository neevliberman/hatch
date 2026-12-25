"""python draw/bundle.py out: joins the pictures of drawn/, young/, beds/, plants/ and kin/ into fewer files for the preview (Packs in app.js reads them).
Insects are grouped by how often they are photographed, so that those met together mostly come together; one insect's young stages are one file."""
import json,os,re,sys
here=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); out=sys.argv[1]; os.makedirs(out,exist_ok=True); at={}
cast=[int(i) for i in re.findall(r"\{ i: (\d+), name:",open(here+'/species.js').read())]; often=[r['photos'] for r in json.load(open(here+'/data/cast.json'))['species']]
order=[i for _,i in sorted(zip(often,cast),reverse=True)]; young=json.load(open(here+'/young/young.json'))
def pack(name,files):
    with open(f'{out}/{name}.webp','wb') as f:
        for p in files: b=open(f'{here}/{p}','rb').read(); at[p]=[name+'.webp',f.tell(),len(b)]; f.write(b)
def groups(name,files,n):
    for k in range(0,len(files),n): pack(f'{name}{k//n}',files[k:k+n])
groups('awake',[f'drawn/{i}.webp' for i in order],4); groups('winter',[f'young/{i}-winter.webp' for i in order if f'{i}-winter' in young],7)
groups('bed',[f'beds/{i}-bed.webp' for i in order if os.path.exists(f'{here}/beds/{i}-bed.webp')],6)
kinds=dict.fromkeys(k for y in re.findall(r"^  (\[\[60.*)$",open(here+'/plants.js').read(),re.M) for _,k in sorted((int(d),k) for d,k in re.findall(r"\[(\d+), '(\w+)'\]",y))); first={}
for d,k in re.findall(r"\[(\d+), '(\w+)'\]",open(here+'/plants.js').read()): first[k]=min(int(d),first.get(k,999))
groups('plants',[f'plants/{k}{n}.webp' for k in sorted(kinds,key=first.get) for n in range(3)],15)     # what blooms together comes together
tree=json.load(open(here+'/kin/kin.json')); groups('kin',[f'kin/{k}.webp' for k in sorted(tree,key=lambda k:-len(tree[k]['all']))],3)
for i in order:
    own=[f'young/{k}.webp' for k in young if k.startswith(f'{i}-') and not k.endswith('winter')]
    if own: pack(f'year{i}',own)
d=json.load(open(here+'/drawn/draw.json')); d['packs']=at; json.dump(d,open(out+'/draw.json','w'),separators=(',',':')); print(len(at),'pictures in',len(os.listdir(out))-1,'files')
