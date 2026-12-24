"""Which photo each young stage or winter sleeper is drawn from. key: (search, number in its sheet, options). z: how much room to leave round the animal; lens: draw everything inside a round window;
at: [x0,y0,x1,y1] the part of the photo to look in, as shares; rot: degrees to turn; kin: whose photo it is when it is not this species."""
D='Danaus plexippus:'; B='Papilio polyxenes:'; T='Papilio glaucus:'; M='Nymphalis antiopa:'; V='Limenitis archippus:'; W='Pieris rapae:'; H='Hyalophora cecropia:'; L='Actias luna:'; I='Pyrrharctia isabella:'; A='Harmonia axyridis:'
P={
'mo-egg':(D+'egg',4,dict(lens=1)),'mo-young1':(D+'larva',3,dict(lens=1)),'mo-young2':(D+'larva',2,{}),'mo-hang':(D+'larva',1,dict(at=[0,.4,.3,.85])),'mo-pupa':(D+'pupa',2,{}),
'bs-egg':(B+'egg',1,dict(lens=1,at=[.36,.3,.64,.72])),'bs-young1':(B+'~instar',5,dict(lens=1,at=[.25,.15,.8,.75])),'bs-young2':(B+'larva',17,{}),'bs-pupa':(B+'pupa',14,{}),'bs-pupabrown':(B+'pupa',16,{}),
'ts-egg':(T+'egg',0,dict(lens=1)),'ts-young1':(T+'larva',9,{}),'ts-young2':(T+'larva',17,{}),'ts-pupa':(T+'pupa',7,{}),
'mc-egg':(M+'egg',1,{}),'mc-young1':(M+'larva',14,dict(lens=1)),'mc-young2':(M+'larva',15,{}),'mc-pupa':(M+'pupa',19,{}),
'vi-egg':(V+'egg',2,dict(lens=1)),'vi-young1':(V+'larva',17,{}),'vi-young2':(V+'larva',10,{}),'vi-pupa':(V+'pupa',12,{}),'vi-bed':(V+'~hibernaculum',1,{}),
'cw-egg':(W+'egg',5,dict(lens=1)),'cw-young1':(W+'larva',3,{}),'cw-young2':(W+'larva',7,{}),'cw-pupa':(W+'pupa',5,{}),'cw-pupa2':(W+'pupa',9,{}),
'ce-egg':(H+'egg',15,dict(lens=1)),'ce-young1':(H+'~first instar',0,dict(at=[.02,.3,.32,.72],lens=1)),'ce-young2':(H+'~instar',9,{}),'ce-young3':(H+'larva',1,{}),'ce-cocoon':(H+'pupa',10,{}),
'lu-egg':(L+'egg',1,dict(lens=1)),'lu-young1':(L+'larva',17,{}),'lu-young2':(L+'larva',10,{}),'lu-cocoon':(L+'pupa',8,{}),'lu-cocoon2':(L+'pupa',2,{}),
'is-egg':(I+'egg',2,dict(lens=1,at=[.3,.3,.8,.75])),'is-young1':(I+'larva',5,{}),'is-young2':(I+'larva',13,{}),'is-cocoon':(I+'pupa',5,{}),'is-winter':(I+'larva',17,dict(oval=[.45,.42,.5,.47])),
'bb-egg':('Bombus:~nest',2,dict(lens=1,kin='another bumble bee’s nest')),'bb-young1':('Bombus:egg',1,dict(lens=1,kin='another bumble bee’s nest')),'bb-pupa':('Bombus:~nest',10,dict(lens=1,kin='another bumble bee’s nest')),'bb-nest':('Bombus:~nest',14,dict(lens=1,kin='another bumble bee’s nest')),'bb-colony':('Bombus:~nest',7,dict(lens=1,kin='another bumble bee’s nest')),
'wt-egg':('Pachydiplax longipennis:nymph',0,dict(lens=1,kin='a blue dasher’s eggs')),'wt-young1':('Plathemis lydia:nymph',14,{}),'wt-young2':('Plathemis lydia:nymph',0,{}),'wt-shell':('Libellulidae:molt',8,dict(kin='another skimmer’s empty skin')),
'al-egg':(A+'egg',11,{}),'al-young1':(A+'larva:2',9,{}),'al-young2':(A+'larva',7,{}),'al-pupa':(A+'pupa',15,{}),'al-shell':(A+'pupa',11,{}),'al-one':(A+'~cluster',8,{}),
'ff-young':('Photinus:larva',0,dict(kin='a related firefly')),104:('Geometridae:egg',8,dict(lens=1,kin='another geometer’s eggs')),'ff-pupa':('Lampyridae:pupa',2,dict(kin='a related firefly')),
'ma-egg':('Tenodera sinensis:egg',5,{}),'ma-hatch':('Tenodera sinensis:egg',1,dict(lens=1)),'ma-laying':('Tenodera sinensis:~laying',8,dict(lens=1)),'ma-young1':('Mantidae:~hatching',2,dict(kin='a related mantis')),'ma-young2':('Tenodera sinensis:nymph',12,{}),
'ka-egg':('Tettigoniidae:egg',8,dict(kin='another katydid')),'ka-young1':('Pterophylla camellifolia:nymph',19,{}),'ka-young2':('Pterophylla camellifolia:nymph',2,{}),
'ci-young2':('Neotibicen:nymph',17,dict(kin='a related cicada')),'ci-young1':('Neotibicen:nymph',11,dict(kin='a related cicada')),'ci-emerging':('Neotibicen:teneral',16,dict(kin='a related cicada')),'ci-egg':('Cicadidae:egg',9,dict(lens=1,kin='another cicada’s egg slits')),
# winter: butterflies and moths
26:('Limenitis arthemis:~hibernaculum',4,{}),82:(M+'adult',5,{}),52:('Polygonia comma:adult',6,{}),53:('Polygonia interrogationis:adult',6,{}),283:('Nymphalis l-album:adult',3,{}),767:('Aglais milberti:~ventral',2,{}),
31:('Papilio troilus:pupa',2,{}),65:('Battus philenor:pupa',2,{}),109:('Eurytides marcellus:pupa',8,{}),88:('Papilio cresphontes:pupa',1,{}),
57:('Colias eurytheme:larva',4,{}),136:('Colias philodice:larva',5,{}),11:('Phyciodes tharos:larva',7,{}),121:('Chlosyne nycteis:larva',1,{}),49:('Lon zabulon:larva',0,{}),35:('Lon zabulon:larva',0,dict(kin='a related skipper')),308:('Erynnis juvenalis:larva',9,{}),23:('Cupido comyntas:larva',5,{}),29:('Speyeria cybele:larva',3,dict(at=[.25,.3,.9,.75])),215:('Speyeria cybele:larva',8,dict(kin='a related fritillary')),33:('Asterocampa celtis:larva',8,{}),91:('Lethe anthedon:larva',4,{}),87:('Megisto cymela:larva',2,{}),135:('Cercyonis pegala:larva',2,{}),108:('Ctenucha virginica:larva',2,{}),83:('Cisseps fulvicollis:larva',6,{}),97:('Scopula limboundata:larva',2,{}),
10:('Epargyreus clarus:pupa',4,{}),542:('Celastrina:pupa',0,{}),133:('Strymon melinus:pupa',3,{}),'ly':('Lycaenidae:pupa',9,{}),'ge':('Geometridae:pupa',1,{}),'ge2':('Geometridae:pupa',9,{}),
54:('Antheraea polyphemus:pupa',7,{}),160:('Eacles imperialis:pupa',0,{}),192:('Dryocampa rubicunda:pupa',4,{}),'no':('Noctuidae:pupa',6,{}),142:('Notodontidae:pupa',2,dict(kin='a related prominent')),'sy':('Syrphidae:pupa',4,{}),'sy2':('Syrphidae:pupa',7,{}),331:('Bombylius major:pupa',2,{}),
85:('Hemaris diffinis:pupa',1,{}),41:('Halysidota tessellaris:pupa',6,dict(at=[.05,.5,.95,1],kin='a related tiger moth')),55:('Halysidota tessellaris:pupa',2,{}),51:('Euchaetes egle:pupa',1,{}),74:('Acronicta americana:pupa',1,{}),56:('Hyphantria cunea:pupa',1,dict(at=[0,.5,.4,1])),95:('Hypercompe scribonia:larva',6,{}),
118:('Malacosoma americana:egg',9,{}),80:('Lymantria dispar:egg',18,{}),99:('Campaea perlata:larva',2,{}),616:('Catocala:egg',2,dict(lens=1,kin='a related underwing’s egg')),43:('Arilus cristatus:egg',7,{}),
# winter: bees, wasps, ants
1:('Bombus impatiens:adult',4,{}),5:('Bombus griseocollis:adult',7,{}),19:('Bombus bimaculatus:adult',4,{}),183:('Bombus ternarius:adult',8,dict(at=[.55,.4,1,1])),92:('Bombus pensylvanicus:adult',6,{}),42:('Cicindela sexguttata:adult',6,{}),307:('Cicindela repanda:adult',0,{}),8:('Xylocopa virginica:~nest',7,{}),84:('Camponotus pennsylvanicus:adult',2,{}),191:('Odontotaenius disjunctus:adult',7,{}),2:('Apis mellifera:~comb',7,dict(lens=1)),521:('Colletes inaequalis:adult',5,{}),'hy':('Hymenoptera:larva',4,{}),
40:('Polistes fuscatus:adult',2,{}),73:('Polistes dominula:adult',7,{}),72:('Vespula maculifrons:adult',5,{}),47:('Dolichovespula maculata:adult',3,{}),350:('Photinus corruscus:adult',1,{}),111:('Leptoglossus occidentalis:adult',8,{}),27:('Halyomorpha halys:adult',2,{}),189:('Prenolepis imparis:any',9,dict(lens=1)),
64:('Coccinella septempunctata:~aggregation',5,{}),86:('Coleomegilla maculata:~aggregation',0,dict(lens=1)),59:('Boisea trivittata:~cluster',3,dict(lens=1)),3:(A+'~cluster',8,dict(lens=1)),
22:('Popillia japonica:larva',18,{}),115:('Cotinis nitida:larva',3,{}),128:('Chrysomelidae:larva',1,{}),137:('Pelidnota punctata:larva',3,{}),276:('Cerambycidae:larva',9,{}),152:('Megacyllene robiniae:larva',0,{}),100:('Lucanus capreolus:larva',9,{}),25:('Cantharidae:larva',6,{}),68:('Cantharidae:larva',0,{}),32:('Tetraopes:larva',0,{}),
98:('Labidomera clivicollis:adult',9,{}),182:('Necrophila americana:adult',4,{}),120:('Lygaeus kalmii:adult',2,{}),71:('Zelus luridus:adult',9,{}),61:('Chinavia hilaris:adult',4,{}),
67:('Libellula pulchella:nymph',1,{}),15:('Libellula:nymph',0,{}),94:('Libellula:nymph',4,{}),263:('Ladona julia:nymph',0,{}),12:('Erythemis simplicicollis:nymph',4,{}),14:('Pachydiplax longipennis:nymph',9,{}),30:('Perithemis tenera:nymph',1,{}),79:('Celithemis:nymph',2,{}),122:('Celithemis:nymph',6,{}),
21:('Calopteryx maculata:nymph',5,{}),17:('Ischnura verticalis:nymph',5,{}),28:('Ischnura posita:nymph',4,{}),62:('Argia:nymph',0,{}),'gr':('Acrididae:egg',1,dict(at=[.3,.3,.75,.75],lens=1)),250:('Chortophaga viridifasciata:nymph',6,{}),45:('Stagmomantis carolina:egg',4,{}),
# places
'hel':('Helophilus:pupa',3,{}),'eri':('Eristalinae:pupa',7,{}),
'cherry':('Prunus serotina:~leaf',1,{}),'milkweed':('Asclepias syriaca:~leaf',1,dict(at=[0,.2,.72,1])),
'leaf':('Quercus rubra:~dead leaves',6,{}),
}
