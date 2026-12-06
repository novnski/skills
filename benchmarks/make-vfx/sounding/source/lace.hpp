#pragma once
#include "optics.hpp"

// Periodic in longitude. A common fuel coordinate feeds the cut face, lifted
// chromosphere and gas swept up by the poles. Sample in material space so
// the bright ridges survive camera motion and remain attached to their folds.
struct Lace {
    static constexpr int W=2048,H=1024;
    std::vector<V> texels;
    Lace():texels(W*H) {
        rows(H,[&](int j){for(int i=0;i<W;i++){
            float a=TAU*(i+.5f)/W,b=(j+.5f)/H;
            V p(2.75f*cos(a)+3.7f,2.75f*sin(a)-2,8*b+1);
            float roll=fbm(p*1.14f),undercut=fbm(p*1.44f+V(3,6,11));
            // Two successive shears roll the bands back into their neighbors.
            float angle=a+1.26f*(roll-.5f)+.21f*sin(13*b+4*a+8*undercut);
            V q(3.6f*cos(angle),3.6f*sin(angle),5*b+4.1f*undercut);
            float w=fbm(q*2.12f),t=fbm(q*6.34f+V(2*w,3*w,-w));
            float small=fbm(q*31+V(3*t,w,2*t));
            float fold=6.1f*b+2.5f*roll+3.25f*w+1.1f*t+.145f*small;
            float ridges=gauss((frac(3.58f*fold)-.5f)/.107f);
            float finer=gauss((frac(11.4f*fold+.27f*t)-.5f)/.157f);
            float body=smooth(.30f,.71f,.55f*w+.30f*t+.15f*roll);
            float flare=smooth(.38f,.73f,t*.6f+small*.4f);
            texels[j*W+i]={body,.66f*ridges+.34f*finer,flare};
        }});
    }
    V at(float u,float v)const{
        float x=(u-std::floor(u))*W,y=std::clamp(v*H,0.f,float(H-1));
        int i=int(x)&(W-1),j=int(y),ii=(i+1)&(W-1),jj=min(H-1,j+1);
        return mix(mix(texels[j*W+i],texels[j*W+ii],x-int(x)),
                   mix(texels[jj*W+i],texels[jj*W+ii],x-int(x)),y-j);
    }
};
