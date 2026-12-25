#include <stdint.h>
#include <string.h>
/* unisce facce complanari con la stessa chiave (>0) in rettangoli di al massimo M x M. out: u,v,w,h,key */
int greedy(int32_t *m,int W,int H,int M,int32_t *out){int n=0;for(int v=0;v<H;v++)for(int u=0;u<W;u++){int32_t k=m[v*W+u];if(!k)continue;int w=1;while(w<M&&u+w<W&&m[v*W+u+w]==k)w++;int h=1;for(;h<M&&v+h<H;h++){int ok=1;for(int i=0;i<w;i++)if(m[(v+h)*W+u+i]!=k){ok=0;break;}if(!ok)break;}for(int b=0;b<h;b++)for(int a=0;a<w;a++)m[(v+b)*W+u+a]=0;out[0]=u;out[1]=v;out[2]=w;out[3]=h;out[4]=k;out+=5;n++;}return n;}
