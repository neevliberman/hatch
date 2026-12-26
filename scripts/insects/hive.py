"""The honey bees' winter cluster and the bumble bees' nest with the new bees: python3 hive.py out"""
import sys; out=sys.argv[1]; import asleep, lens, os; from asleep import P,cv2,np
def hive():
    pg=lens.Page(); lens.hexcomb(pg); pg.c=pg.c*.72+lens.C3(246,240,222)*.28
    for j in range(24): q=.33*np.sqrt((23.6-j)/24); lens.put(pg,2,.5+q*np.cos(j*2.4),.5+q*np.sin(j*2.4),.235,(j*137+20)%360,72)
    return pg.out()
lens.K['2-winter']=hive; lens.OUT=out; os.makedirs(out+'/beds',exist_ok=True)
lens.run('2-winter')
