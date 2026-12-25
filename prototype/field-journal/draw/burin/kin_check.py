import sys,os,json,urllib.request,re; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from kin import *
S=json.load(open('data/cast.json'))['species']; N={q['i']:q['latin'] for q in S}
L=leaves(root); print(len(L),len(set(L)),'missing',set(N)-set(L),'extra',set(L)-set(N))
def api(p,d): r=urllib.request.Request('https://api.opentreeoflife.org/v3/'+p,json.dumps(d).encode(),{'content-type':'application/json'}); return json.load(urllib.request.urlopen(r,timeout=60))
names=[' '.join(n.split()[:2]) for n in N.values()]; R=api('tnrs/match_names',{'names':names,'context_name':'Insects','do_approximate_matching':False}); ott={}
for r in R['results']:
    if r['matches']: ott[r['name']]=r['matches'][0]['taxon']['ott_id']
print('unmatched',[n for n in names if n not in ott]); id_={ott[' '.join(n.split()[:2])]:i for i,n in N.items() if ' '.join(n.split()[:2]) in ott}
try: T=api('tree_of_life/induced_subtree',{'ott_ids':list(id_),'label_format':'id'})
except urllib.error.HTTPError as e:
    b=json.loads(e.read()); bad=[int(k[3:]) for k in b.get('unknown',{})]; print('dropped',[N[id_[k]] for k in bad]); T=api('tree_of_life/induced_subtree',{'ott_ids':[k for k in id_ if k not in bad],'label_format':'id'})
nw=T['newick']; print('broken',T.get('broken'))
# parse
stack=[];cur=[];sets=[]
for tok in re.findall(r'[(),;]|[^(),;]+',nw):
    if tok=='(': stack.append(set())
    elif tok==')': last=stack.pop(); sets.append(frozenset(last)); 
    elif tok in',;':0
    else:
        m=re.match(r'ott(\d+)',tok); prev=prevtok
        if prev!=')' and m and int(m[1]) in id_:
            for s in stack: s.add(id_[int(m[1])])
        elif m and int(m[1]) in id_ :
            sets.append(None)
    prevtok=tok
sets=[s for s in sets if s]; have=set().union(*sets); print('in tree',len(have),'lost',[N[i] for i in L if i not in have])
for path,t in clades(root):
    c=frozenset(leaves(t))&have
    if len(c)<2: continue
    small=min((s for s in sets if c<=s),key=len)
    if small!=c:
        x=small-c; print('DIFF',path,[N[i] for i in list(c)[:4]],len(c),'| synth also holds',len(x),[N[i] for i in list(x)[:5]])
