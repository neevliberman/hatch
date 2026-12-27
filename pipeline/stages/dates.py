import json,requests,time
from cnt import load
from win import window,dedup,doy
from sp import SP
R=list(load('young.jsonl'))
def key(r):return r['id']
e1=json.load(open('eye1.json'));e3=json.load(open('eye3.json'))
add=[e1[i] for i in(46,47,48,49,50,51,52,53,54,55,56,58,60,61,63)]+[e3[i] for i in range(51) if i not in(1,34,36,40,43,46,47,49,50)]+[e3[i] for i in(51,52,54)]
off=[r for r in json.load(open('scored.json')) if r['kind']=='fritillary' and r['day'][5:]=='05-07' and r['chi'] and r['p'][0]>.7];print('off',[(r['id'],r['day']) for r in off])
have={r['id'] for r in R};n=0
for r in {r['id']:r for r in add+off}.values():
    if r['id'] not in have:r['st']='young';r['how']='eye';R.append(r);n+=1
print('added by eye',n)
wrong=lambda r:(r['kind']=='fritillary' and r['day'][5:]>='08-01') or r['kind'] in('woodnymph','brownbelted','impatiens') or (r['kind']=='tailedblue' and r['day'][5:]=='09-28')
R=[r for r in R if not wrong(r)]
out={}
def go(name,v):
    if len(dedup(v))>=4:out[name]=window(v);print(name,out[name],flush=True)
    else:print(name,'n',len(v))
for k in SP:
    for s in('egg','young','pupa'):
        v=[r for r in R if r['kind']==k and r['st']==s]
        if not v or k=='isabella' and s=='young':continue
        for b in('chi','band'):go(f'{k} {s} {b}',[r for r in v if b=='band' or r['chi']])
v=[r for r in R if r['kind']=='isabella' and r['st']=='young']
for b in('chi','band'):
    for part,f in(('spring',lambda d:d<='06-15'),('summer-winter',lambda d:d>'06-15')):go(f'isabella young {part} {b}',[r for r in v if (b=='band' or r['chi']) and f(r['day'][5:])])
import collections;print('isabella by month chi',sorted(collections.Counter(r['day'][5:7] for r in v if r['chi']).items()))
json.dump(out,open('dates.json','w'),indent=1)
# few-photo stages against the tool's worked window
T={('viceroy','egg'):('06-05','09-15'),('viceroy','pupa'):('05-15','09-15'),('tussock','egg'):('06-08','08-05'),('crescent','young'):('05-25','10-10'),('tailedblue','young'):('05-20','10-10'),('isabella','pupa'):('04-15','06-01'),('fritillary','young'):('04-15','06-15'),('grasshopper','young'):('06-01','08-27')}
for (k,s),(a,b) in T.items():
    d=sorted(r['day'][5:] for r in dedup([r for r in R if r['kind']==k and r['st']==s]));o=[x for x in d if not a<=x<=b];print(k,s,'inside',len(d)-len(o),'of',len(d),'outside',o)
