# The family tree of the 148 drawn insects. A tuple is a fork; [name, key, tree] is a branch with a drawing of its own. More than two in a tuple: nobody knows the order.
G=lambda key,name,t:{'key':key,'name':name,'of':t}
swallow=G('swallowtails','Swallowtails',(109,(65,(6,88,(4,31)))))
skip=G('skippers','Skippers',((10,308),(49,35,66)))
whites=G('whites','Whites & sulphurs',(13,(57,136)))
blues=G('blues','Blues & hairstreaks',((826,133),(23,(542,96))))
satyrs=G('satyrs','Satyrs',(91,(87,135)))
frits=G('fritillaries','Fritillaries',(101,(215,29)))
commas=G('commas','Ladies & anglewings',((7,(34,93)),(767,((82,283),(52,53)))))
brush=G('brushfoots','Brushfoots',(0,(satyrs,(((36,26),frits),(33,(commas,(20,(11,121))))))))
silk=G('silkmoths','Silk & sphinx moths',(118,((151,85),((160,192),(201,(60,54))))))
tigers=G('tigers','Tiger moths',((55,51),(108,83),(95,16,41,56)))
owlets=G('owlets','Owlet moths',(142,((38,80,616,tigers),((154,454),74,894))))
geo=G('geometers','Inchworm moths',((69,97),(99,104,214,810)))
lep=G('lep','Butterflies & moths',(24,((swallow,(skip,(whites,(blues,brush)))),(owlets,geo,silk))))
flies=G('flies','Flies',(331,((44,75),(132,236))))
fire=G('fireflies','Fireflies & kin',((25,68),(175,(350,164))))
scarabs=G('scarabs','Scarabs & kin',(191,100,(115,(22,137))))
lady=G('ladybugs','Lady beetles',(3,(64,86)))
long=G('longhorns','Longhorns & kin',((152,(32,276)),(128,(46,98))))
beetles=G('beetles','Beetles',((42,307),(fire,(182,scarabs),(lady,long))))
bees=G('bees','Bees',(521,(8,107,(2,(92,(5,(183,1,19)))))))
hym=G('hym','Bees, wasps & ants',(((40,73),(72,47)),(162,((84,189),(116,(134,bees))))))
bugs=G('bugs','True bugs',(173,((43,71),((27,61),(18,120),(59,111)))))
kings=G('kings','King skimmers',(9,(263,(67,(15,94)))))
skim=G('skimmers','Skimmers',(kings,48,(79,122),14,12,30))
odo=G('odo','Dragonflies',((21,(62,(17,28))),(50,skim)))
poly=G('poly','Grasshoppers & mantises',((39,45),(240,((194,37),(250,165)))))
root=G('root','Family tree',(odo,(poly,(bugs,(hym,(beetles,(flies,lep)))))))
def leaves(t):
    if isinstance(t,int): return [t]
    if isinstance(t,dict): return leaves(t['of'])
    return [x for c in t for x in leaves(c)]
def clades(t,path=''):
    if isinstance(t,dict): yield from clades(t['of'],t['key'])
    elif isinstance(t,tuple):
        yield path,t
        for c in t: yield from clades(c,path)
