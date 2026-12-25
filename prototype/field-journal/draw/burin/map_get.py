import subprocess,math,sys,os; from concurrent.futures import ThreadPoolExecutor
W,E,S,N=-89-7.3/math.cos(math.radians(43.2)),-89+7.3/math.cos(math.radians(43.2)),35.7,50.3
J=[]
for j in range(4):
  for i in range(4):
    w=W+(E-W)*i/4;n=N-(N-S)*j/4
    J.append((f'nl/{j}_{i}.png',f"https://www.mrlc.gov/geoserver/mrlc_display/wms?service=WMS&version=1.1.1&request=GetMap&layers=NLCD_2021_Land_Cover_L48&styles=&srs=EPSG:4326&format=image/png&width=2048&height=2048&bbox={w},{n-(N-S)/4},{w+(E-W)/4},{n}"))
z=8;n2=2**z;tx=lambda l:(l+180)/360*n2;ty=lambda a:(1-math.asinh(math.tan(math.radians(a)))/math.pi)/2*n2
for y in range(int(ty(N)),int(ty(S))+1):
  for x in range(int(tx(W)),int(tx(E))+1): J.append((f'el/{x}_{y}.png',f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'))
def g(j):
  if os.path.exists(j[0]) and os.path.getsize(j[0])>500: return
  subprocess.run(['curl','-sf','-m','80','--retry','3','-o',j[0],j[1]])
with ThreadPoolExecutor(12) as p: list(p.map(g,[j for j in J if j[0][0]=='e']))
with ThreadPoolExecutor(4) as p: list(p.map(g,[j for j in J if j[0][0]=='n']))
