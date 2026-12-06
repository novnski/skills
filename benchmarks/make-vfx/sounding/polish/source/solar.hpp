// Granulation and umbrae developed from the supplied Negative Mass photosphere.
#pragma once
#include "scene.hpp"
float cellEdge(V p){
    int x=std::floor(p.x),y=std::floor(p.y),z=std::floor(p.z);
    V base=p-V(x,y,z);
    float d1=8,d2=9;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
        uint32_t n=index3(x+i,y+j,z+k);
        V a=V(i+.12f+.76f*hash(n),j+.12f+.76f*hash(n+1),k+.12f+.76f*hash(n+2))-base;
        float d=dot(a,a);
        if(d<d1){d2=d1;d1=d;}else d2=min(d,d2);
    }
    return sqrt(d2)-sqrt(d1);
}
V solar(V p,float facing,float clock, float heat){
    p=unit(p);V v=p*2.45f+V(0,0,clock*.065f);
    V warped=v+V(fbm(v+V(9)),fbm(v+V(18)),fbm(v+V(28)))*1.76f;
    float spots=fbm(warped*1.9f);
    V curl=warped+V(noise(warped*2.8f+V(31)),noise(warped*2.8f+V(13)),noise(warped*2.8f))* .47f;
    float fine=fbm(curl*9.8f);
    float cells=cellEdge(curl*8.4f);
    float vein=exp(-cells*10)*(.26f+.74f*fine);
    float convection=sat((spots-.24f)*1.90f+.49f*(fine-.5f)+.22f*vein);
    float plume=pow(sat(1-abs(fbm(curl*4)-.52f)*8),4.f);
    float filigree=.12f*sin(145*fbm(curl*2.1f)+5*fine);
    float granules=noise(curl*50.f);
    V grainWarp=warped*1.3f+V(fine,.37f*fine,-.4f*fine);
    float granular=cellEdge(p*60+grainWarp);
    float cellular=smooth(.008f,.165f,granular);
    float spotmask=fbm(warped*1.13f+V(3.9f,1.65f,8.1f))+.07f*(fine-.5f);
    float umbra=1-.94f*smooth(.565f,.689f,spotmask);
    float plage=gauss((spotmask-.526f)/.025f)*(.45f+.55f*vein);
    float power=(.066f+2.82f*sq(convection)+.49f*vein+.21f*plume+filigree+.13f*(granules-.5f))
              *(.27f+.74f*sqrt(facing))*(.23f+.77f*umbra)+.31f*plage;
    power=max(.018f,power)*(.70f+.39f*cellular+.13f*granules);
    power+=.14f*pow(cellular,4.f)*smooth(.45,.65,fine);
    V col(power*(1.64f+heat*.35f),pow(max(.015f,power),1.75f)*(.292f+.40f*heat),
          pow(max(.015f,power),2.9f)*(.023f+.22f*heat));
    col+=V(1.38f,.20f,.022f)*pow(1-facing,4.f);
    return col*(1+heat*.60f);
}
