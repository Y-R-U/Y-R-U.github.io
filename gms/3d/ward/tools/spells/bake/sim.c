// Smoke-and-fire simulator for the flipbooks. clang -O3 -ffast-math sim.c -o sim; ./sim <flame|boom|puff> <out.raw>
// Writes frames of RGBA8: heat, opacity, light arriving from above, light arriving from the left.
#include <dispatch/dispatch.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef float F;
static int X, Y, Z; static size_t N;
#define I(i,j,k) ((size_t)(k)*Y*X+(size_t)(j)*X+(i))
#define PAR(k,n) dispatch_apply(n, DISPATCH_APPLY_AUTO, ^(size_t k)
static F *u,*v,*w,*T,*S,*p,*d,*a,*b,*c,*e,*g;
static F cl(F x,F l,F h){return x<l?l:x>h?h:x;}
static F ss(F l,F h,F x){x=cl((x-l)/(h-l),0,1);return x*x*(3-2*x);}
static F hsh(int x,int y,int z){unsigned n=x*374761393u+y*668265263u+z*2147483647u*3u+z*1274126177u;n=(n^(n>>13))*1274126177u;return ((n^(n>>16))&0xffffff)/16777215.f;}
static F nz(F x,F y,F z){int i=floorf(x),j=floorf(y),k=floorf(z);F f=x-i,h=y-j,q=z-k;f=f*f*(3-2*f);h=h*h*(3-2*h);q=q*q*(3-2*q);
#define L(a,b,t) ((a)+((b)-(a))*(t))
return L(L(L(hsh(i,j,k),hsh(i+1,j,k),f),L(hsh(i,j+1,k),hsh(i+1,j+1,k),f),h),L(L(hsh(i,j,k+1),hsh(i+1,j,k+1),f),L(hsh(i,j+1,k+1),hsh(i+1,j+1,k+1),f),h),q);}
static F fbm(F x,F y,F z){return nz(x,y,z)*.5f+nz(x*2.1f,y*2.1f,z*2.1f+7)*.28f+nz(x*4.3f,y*4.3f,z*4.3f+3)*.15f+nz(x*8.7f,y*8.7f,z*8.7f)*.07f;}
static inline F smp(const F*q,F x,F y,F z){x=cl(x,0,X-1.001f);y=cl(y,0,Y-1.001f);z=cl(z,0,Z-1.001f);int i=x,j=y,k=z;F f=x-i,h=y-j,r=z-k;const F*s=q+I(i,j,k);size_t A=X,B=(size_t)X*Y;
return L(L(L(s[0],s[1],f),L(s[A],s[A+1],f),h),L(L(s[B],s[B+1],f),L(s[A+B],s[A+B+1],f),h),r);}
static void adv(const F*q,F*o,F dt){PAR(k,Z){for(int j=0;j<Y;j++)for(int i=0;i<X;i++){size_t n=I(i,j,k);o[n]=smp(q,i-dt*u[n],j-dt*v[n],k-dt*w[n]);}});}
static void mac(F*q,F dt,F*t1,F*t2){adv(q,t1,dt);adv(t1,t2,-dt);PAR(k,Z){for(int j=0;j<Y;j++)for(int i=0;i<X;i++){size_t n=I(i,j,k);F x=cl(i-dt*u[n],0,X-1.001f),y=cl(j-dt*v[n],0,Y-1.001f),z=cl(k-dt*w[n],0,Z-1.001f);const F*s=q+I((int)x,(int)y,(int)z);size_t A=X,B=(size_t)X*Y;F lo=1e9,hi=-1e9;size_t o[8]={0,1,A,A+1,B,B+1,A+B,A+B+1};for(int m=0;m<8;m++){F r=s[o[m]];if(r<lo)lo=r;if(r>hi)hi=r;}
 F r=t1[n]+.5f*(q[n]-t2[n]);g[n]=cl(r,lo,hi);}});memcpy(q,g,N*4);}
static void project(int it,int floorSolid,const F*src){PAR(k,Z){if(k<1||k>=Z-1)return;for(int j=1;j<Y-1;j++)for(int i=1;i<X-1;i++){size_t n=I(i,j,k);d[n]=.5f*(u[n+1]-u[n-1]+v[n+X]-v[n-X]+w[n+(size_t)X*Y]-w[n-(size_t)X*Y])-(src?src[n]:0);}});
 for(int q=0;q<it;q++)for(int col=0;col<2;col++)PAR(k,Z){if(k<1||k>=Z-1)return;for(int j=1;j<Y-1;j++)for(int i=1+((j+k+col)&1);i<X-1;i+=2){size_t n=I(i,j,k),B=(size_t)X*Y;F dn=(j==1&&floorSolid)?p[n]:p[n-X];F r=(p[n-1]+p[n+1]+dn+p[n+X]+p[n-B]+p[n+B]-d[n])/6;p[n]+=1.75f*(r-p[n]);}});
 PAR(k,Z){if(k<1||k>=Z-1)return;for(int j=1;j<Y-1;j++)for(int i=1;i<X-1;i++){size_t n=I(i,j,k),B=(size_t)X*Y;u[n]-=.5f*(p[n+1]-p[n-1]);v[n]-=.5f*(p[n+X]-((j==1&&floorSolid)?p[n]:p[n-X]));w[n]-=.5f*(p[n+B]-p[n-B]);}});}
static void vort(F eps){size_t B=(size_t)X*Y;PAR(k,Z){if(k<1||k>=Z-1)return;for(int j=1;j<Y-1;j++)for(int i=1;i<X-1;i++){size_t n=I(i,j,k);a[n]=.5f*(w[n+X]-w[n-X]-v[n+B]+v[n-B]);b[n]=.5f*(u[n+B]-u[n-B]-w[n+1]+w[n-1]);c[n]=.5f*(v[n+1]-v[n-1]-u[n+X]+u[n-X]);e[n]=sqrtf(a[n]*a[n]+b[n]*b[n]+c[n]*c[n]);}});
 PAR(k,Z){if(k<2||k>=Z-2)return;for(int j=2;j<Y-2;j++)for(int i=2;i<X-2;i++){size_t n=I(i,j,k);F x=e[n+1]-e[n-1],y=e[n+X]-e[n-X],z=e[n+B]-e[n-B],l=eps/(sqrtf(x*x+y*y+z*z)+1e-4f);x*=l;y*=l;z*=l;u[n]+=y*c[n]-z*b[n];v[n]+=z*a[n]-x*c[n];w[n]+=x*b[n]-y*a[n];}});}
static void smooth(F*q){size_t B=(size_t)X*Y;PAR(k,Z){for(int j=0;j<Y;j++)for(int i=0;i<X;i++){size_t n=I(i,j,k);g[n]=(k<1||j<1||i<1||k>=Z-1||j>=Y-1||i>=X-1)?q[n]:q[n]*.88f+.02f*(q[n-1]+q[n+1]+q[n-X]+q[n+X]+q[n-B]+q[n+B]);}});memcpy(q,g,N*4);}
static unsigned char*img;static int boomR;static F fbmc(size_t n){int k=n/((size_t)X*Y),j=(n/X)%Y,i=n%X;return nz(i*.11f,j*.06f-40,k*.11f);}
static void render(int f,int PX,int PY,F kh,F ks,F kl,F gam){F*tu=a,*tl=b;
 PAR(k,Z){for(int i=0;i<X;i++){F t=0;for(int j=Y-1;j>=0;j--){size_t n=I(i,j,k);t+=S[n]*kl/X;tu[n]=expf(-t);}}for(int j=0;j<Y;j++){F t=0;for(int i=0;i<X;i++){size_t n=I(i,j,k);t+=S[n]*kl/X;tl[n]=expf(-t);}}});
 unsigned char*o=img+(size_t)f*PX*PY*4;PAR(yy,PY){for(int x=0;x<PX;x++){F fx=(x+.5f)*X/PX-.5f,fy=(PY-1-yy+.5f)*Y/PY-.5f,tr=1,H=0,lu=0,ll=0,ds=1.f/X;for(int k=0;k<Z;k++){F s=smp(S,fx,fy,k),h=smp(T,fx,fy,k),al=1-expf(-s*ks*ds);H+=tr*h*h*(boomR?h*1.6f:1)*(h>.12f?1:h/.12f)*kh*ds;lu+=tr*al*smp(tu,fx,fy,k);ll+=tr*al*smp(tl,fx,fy,k);tr*=1-al;}
 F A=1-tr,m=fmaxf(A,1e-4f),bx=fminf(x,PX-1-x)/(F)PX,by=(PY-1-yy)<1?0:yy/(F)PY,ed=ss(0,.05f,bx)*ss(0,.03f,by);unsigned char*q=o+(yy*PX+x)*4;q[0]=255*powf(cl((1-expf(-H))*ed,0,1),gam);q[1]=255*cl(A*ed,0,1);q[2]=255*cl(lu/m,0,1);q[3]=255*cl(ll/m,0,1);}});}
int main(int n_,char**av){char*m=av[1];int flame=!strcmp(m,"flame"),boom=!strcmp(m,"boom"),frames=flame?64+14:36,PX=flame?128:boom?256:128,PY=flame?256:PX,sub=flame?5:boom?4:4,warm=flame?260:0;
 X=flame?128:boom?160:112;Y=flame?256:X;Z=flame?112:X;N=(size_t)X*Y*Z;F**all[]={&u,&v,&w,&T,&S,&p,&d,&a,&b,&c,&e,&g};for(int i=0;i<12;i++)*all[i]=calloc(N,4);boomR=boom;img=calloc((size_t)frames*PX*PY,4);
 F R=X;if(!flame)PAR(k,Z){for(int j=0;j<Y;j++)for(int i=0;i<X;i++){F x=(i-X*.5f)/R,y=(j-Y*(boom?.44f:.45f))/R,z=(k-Z*.5f)/R,r=sqrtf(x*x+y*y+z*z),q=boom?.12f:.17f,f=fbm(x*13+20,y*13+20,z*13+20)-.5f;F in=ss(q*(1+f*1.5f)+.02f,q*(1+f*1.5f)-.02f,r);size_t n=I(i,j,k);T[n]=boom?in:0;S[n]=in*(boom?.25f:1);F sp=in*(boom?3.6f:2.0f)*(1+2.4f*(fbm(x*7+3,y*7,z*7+9)-.5f)*2)/q*X/160;u[n]=x*sp;v[n]=y*sp;w[n]=z*sp;}});
 F*src=calloc(N,4);int step=0;for(int f=-warm/sub-1;f<frames;f++){int ns=sub;if(boom)ns=f<8?2:f<18?4:6;if(!flame&&!boom)ns=f<8?3:6;if(f>=0)render(f,PX,PY,flame?2.6f:boom?11:0,flame?1.2f:boom?20:13,boom?13:10,flame?.8f:.6f);
  for(int s=0;s<ns;s++,step++){F t=step*.05f;
   if(flame)PAR(k,Z){for(int j=0;j<14;j++)for(int i=0;i<X;i++){F x=(i-X*.5f)/R,z=(k-Z*.5f)/R,r=sqrtf(x*x+z*z),q=fbm(x*8+40,t*.8f+j*.04f,z*8+40),in=ss(.27f,.15f,r+(.5f-q)*.8f)*ss(14,7,j);size_t n=I(i,j,k);F h=in*(.55f+.9f*q);if(h>T[n])T[n]+=(cl(h,0,1)-T[n])*.35f;v[n]+=in*.004f;u[n]+=in*(nz(t*1.7f,x*6,z*6)-.5f)*.12f;w[n]+=in*(nz(t*1.7f+9,x*6,z*6)-.5f)*.35f;}});
   F bu=flame?.013f:boom?.052f:.006f,cool=flame?.0082f:boom?.0085f:0;
   PAR(k,Z){for(size_t n=I(0,0,k);n<I(0,0,k+1);n++){v[n]+=bu*T[n]-(boom?.0015f*S[n]:0);F h=T[n];F dT=flame?cool*(.55f+2.6f*(1-h)*(1-h)+.6f*fbmc(n)):cool*(.35f+1.9f*h*h);T[n]=h>dT?h-dT:0;if(flame)S[n]=S[n]*.95f+(h>.05f&&h<.4f?.012f:0)+.03f*h;else if(boom){S[n]+=h>.05f?.012f*h*(1-S[n]*.5f):0;S[n]*=.9965f;}else S[n]*=.9945f;}});
   if(boom){F k0=step<26?.11f*(1-step/26.f):0;PAR(k,Z){for(size_t n=I(0,0,k);n<I(0,0,k+1);n++)src[n]=k0*T[n]+.010f*T[n];});}
   if(!flame&&!boom){F k0=step<24?.075f*(1-step/24.f):0;PAR(k,Z){for(size_t n=I(0,0,k);n<I(0,0,k+1);n++)src[n]=k0*S[n];});}
   if(flame)PAR(k,Z){for(size_t n=I(0,0,k);n<I(0,0,k+1);n++)src[n]=.002f*T[n];});
   vort(flame?.3f:boom?.6f:.42f);project(36,flame,src);
   mac(T,1,a,b);mac(S,1,a,b);adv(u,a,1);adv(v,b,1);adv(w,c,1);F dr=flame?.997f:.988f;PAR(k,Z){for(size_t n=I(0,0,k);n<I(0,0,k+1);n++){u[n]=a[n]*dr;v[n]=b[n]*dr;w[n]=c[n]*dr;}});smooth(u);smooth(v);smooth(w);}}
 int out=flame?64:frames;if(flame){int K=14;size_t fs=(size_t)PX*PY*4;for(int f=0;f<K;f++){F q=(f+.5f)/K;unsigned char*A=img+f*fs,*B=img+(64+f)*fs;for(size_t i=0;i<fs;i++)A[i]=B[i]*(1-q)+A[i]*q;}}
 FILE*o=fopen(av[2],"wb");fwrite(img,4,(size_t)out*PX*PY,o);fclose(o);return 0;}
