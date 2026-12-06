#pragma once
#include "flow.hpp"
#include "solar.hpp"
#include "optics.hpp"
// A source-generated, periodic material atlas. There are no baked movie frames.
struct Atlas {
    int w=2048,h=1024;
    struct Tex {V fire; float fault,slag,grit;};
    std::vector<Tex> tex;
    Atlas():tex(w*h){
        rows(h,[&](int j){for(int i=0;i<w;i++){
            V p=restDirection(PI*(j+.5f)/h,TAU*(i+.5f)/w);
            V v=p*3.3f+V(4.2,3.1,6.8);
            V q=v+V(fbm(v),fbm(v+V(12)),fbm(v-V(7)))*1.95f;
            float c=fbm(q*2.0f),fine=fbm(q*22);
            float layer=sin(71*c+8*fbm(q*3.8f)+2*fine);
            float slag=fbm(q*1.22f)+.12f*(fine-.5f);
            tex[j*w+i]={solar(p,1,0,0),smooth(.52f,.98f,layer)*(.34f+.72f*fine),slag,fine};
        }});
    }
    Tex sample(float u,float v)const{
        u-=std::floor(u);float x=u*w-.5f,y=std::clamp(v*h-.5f,0.f,float(h-1));
        int i=std::floor(x),j=int(y);float k=x-i,l=y-j;
        auto row=[&](int J){
            const Tex &a=tex[J*w+(i+w)%w],&b=tex[J*w+(i+1)%w];
            return Tex{mix(a.fire,b.fire,k),lerp(a.fault,b.fault,k),lerp(a.slag,b.slag,k),lerp(a.grit,b.grit,k)};
        };
        Tex a=row(j),b=row(min(j+1,h-1));
        return {mix(a.fire,b.fire,l),lerp(a.fault,b.fault,l),lerp(a.slag,b.slag,l),lerp(a.grit,b.grit,l)};
    }
};
