// Evenly spaced pen strokes that follow a field of directions (after Jobard and Lefer, 1997), thick where the picture is dark.
// trace W H field.f32(cos,sin of the line's direction) tone.f32 sep.f32 mask.u8 out.txt minTone seed minLen wander
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <deque>
#include <random>
#include <algorithm>
using namespace std; typedef float F; struct P{F x,y,w;};
int W,H; vector<F> D,T,S; vector<unsigned char> M;
F bil(const vector<F>&a,F x,F y,int c=0,int n=1){int i=min(max((int)x,0),W-2),j=min(max((int)y,0),H-2);F u=x-i,v=y-j;auto g=[&](int p,int q){return a[(q*W+p)*n+c];};return (g(i,j)*(1-u)+g(i+1,j)*u)*(1-v)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*v;}
bool in(F x,F y){return x>=1&&y>=1&&x<W-2&&y<H-2&&M[(int)y*W+(int)x]>127;}
int C=6,gw,gh; vector<vector<P>> G;
bool free_(F x,F y,F d,const deque<P>*own=nullptr,int back=0){int r=(int)(d/C)+1,a=x/C,b=y/C;for(int j=max(0,b-r);j<=min(gh-1,b+r);j++)for(int i=max(0,a-r);i<=min(gw-1,a+r);i++)for(auto&q:G[j*gw+i]){F dx=q.x-x,dy=q.y-y;if(dx*dx+dy*dy<d*d)return false;}
 if(own&&own->size()>40){for(size_t k=0;k+30<own->size();k+=3){auto&q=(*own)[back?own->size()-1-k:k];F dx=q.x-x,dy=q.y-y;if(dx*dx+dy*dy<d*d*.6)return false;}}return true;}
int main(int c,char**v){W=atoi(v[1]);H=atoi(v[2]);auto rd=[&](const char*f,void*p,size_t n){FILE*h=fopen(f,"rb");size_t g=fread(p,1,n,h);(void)g;fclose(h);};size_t N=(size_t)W*H;D.resize(N*2);T.resize(N);S.resize(N);M.resize(N);rd(v[3],D.data(),N*8);rd(v[4],T.data(),N*4);rd(v[5],S.data(),N*4);rd(v[6],M.data(),N);F mt=atof(v[8]);mt19937 r(atoi(v[9]));F ml=atof(v[10]),wa=atof(v[11]);uniform_real_distribution<F> u(0,1);
 gw=W/C+1;gh=H/C+1;G.resize(gw*gh);vector<deque<P>> L;FILE*o=fopen(v[7],"w");deque<size_t> Q;
 auto grow=[&](F x0,F y0)->bool{ if(!in(x0,y0)||bil(T,x0,y0)<mt)return false;F s=bil(S,x0,y0);if(!free_(x0,y0,s*.96))return false;deque<P> l;l.push_back({x0,y0,bil(T,x0,y0)});const F h=1.6;
  for(int dir=1;dir>=-1;dir-=2){F x=x0,y=y0,px=0,py=0,wob=0;bool first=true;for(int k=0;k<4000;k++){auto f=[&](F x,F y,F&a,F&b){a=bil(D,x,y,0,2);b=bil(D,x,y,1,2);F n=hypot(a,b)+1e-6;a/=n;b/=n;if(first){a*=dir;b*=dir;}else if(a*px+b*py<0){a=-a;b=-b;}};F a,b,a2,b2;f(x,y,a,b);bool ff=first;if(first){px=a;py=b;first=false;}f(x+a*h*.5,y+b*h*.5,a2,b2);(void)ff;wob=wob*.96+(u(r)-.5)*wa;F nx=x+(a2-b2*wob)*h,ny=y+(b2+a2*wob)*h;if(!in(nx,ny))break;F t=bil(T,nx,ny);if(t<mt*.8)break;if(a2*px+b2*py<.55)break;if(k%2==0&&!free_(nx,ny,bil(S,nx,ny)*.52,&l,dir<0))break;px=a2;py=b2;x=nx;y=ny;if(dir>0)l.push_back({x,y,t});else l.push_front({x,y,t});}}
  if(l.size()*h<ml)return false;for(size_t k=0;k<l.size();k+=2)G[(int)(l[k].y/C)*gw+(int)(l[k].x/C)].push_back(l[k]);L.push_back(l);Q.push_back(L.size()-1);return true;};
 vector<pair<int,int>> sd;for(int y=2;y<H-2;y+=5)for(int x=2;x<W-2;x+=5)if(M[y*W+x]>127)sd.push_back({x,y});shuffle(sd.begin(),sd.end(),r);
 for(auto&p:sd){grow(p.first,p.second);while(!Q.empty()){size_t i=Q.front();Q.pop_front();for(size_t k=0;k<L[i].size();k+=4){P q=L[i][k];size_t j=min(k+1,L[i].size()-1),m=j?j-1:0;F dx=L[i][j].x-L[i][m].x,dy=L[i][j].y-L[i][m].y,n=hypot(dx,dy)+1e-6;F s=bil(S,q.x,q.y)*1.0;for(int e=-1;e<=1;e+=2)grow(q.x-dy/n*s*e,q.y+dx/n*s*e);}}}
 for(auto&l:L){fprintf(o,"%zu",l.size());for(auto&p:l)fprintf(o," %.2f %.2f",p.x,p.y);fprintf(o,"\n");}fclose(o);printf("%zu strokes\n",L.size());}
