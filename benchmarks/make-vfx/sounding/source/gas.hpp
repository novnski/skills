#pragma once
#include "optics.hpp"
struct GasTexture {
    static constexpr int S=128;
    struct Sample {float dust,ridge,thread;};
    std::vector<Sample> grid;
    GasTexture():grid(S*S*S){
        rows(S,[&](int z){for(int y=0;y<S;y++)for(int x=0;x<S;x++){
            V v=V(x,y,z)*(1.f/18);
            V off=V(fbm(v*.72f+V(6)),fbm(v*.76f+V(11)),fbm(v*.70f-V(8)))*3.8f;
            V w=v+off;
            float dust=fbm(w*1.48f),fine=fbm(w*5.0f);
            float ridge=gauss((dust+.12f*fine-.558f)/.052f);
            float thread=pow(.5f+.5f*cos(83*dust+8*fine),5.f);
            grid[(z*S+y)*S+x]={dust,ridge,thread};
        }});
    }
    Sample at(V p)const {
        // Mirrored extension keeps the finite texture continuous at brick boundaries.
        auto coord=[](float f,int& a,int& b,float& k){
            float v=abs(std::remainder(f,float(2*(S-1))));
            a=min(S-1,int(v));b=min(S-1,a+1);k=v-a;
        };
        int x,i,y,j,z,k;float u,v,w;coord(p.x,x,i,u);coord(p.y,y,j,v);coord(p.z,z,k,w);
        auto interp=[](Sample a,Sample b,float t){return Sample{lerp(a.dust,b.dust,t),lerp(a.ridge,b.ridge,t),lerp(a.thread,b.thread,t)};};
        auto plane=[&](int z){const auto* a=&grid[(z*S+y)*S],*b=&grid[(z*S+j)*S];
            return interp(interp(a[x],a[i],u),interp(b[x],b[i],u),v);};
        return interp(plane(z),plane(k),w);
    }
};

// Isotropic world-space embers keep the closest stretched fuel charts resolved.
// The long eddies carry smaller, faster rolls through the material.
V convection(const GasTexture& gas,V p,float u,float v,float t,int layer){
    float orbit=1.7f*t+layer*.71f;
    V bend(sin(3.1f*p.y+1.4f*p.z-orbit),sin(2.7f*p.z-2.3f*p.x+.71f*orbit),
           sin(3.5f*p.x+2.1f*p.y+.45f*orbit));
    V q=p*V(23,25,19)+bend*4.5f+V(17*u+.85f*t,28*v-t,11*layer);
    auto wide=gas.at(q);
    auto fine=gas.at(q*3.75f+V(16*wide.dust,13*wide.ridge+2*t,7*wide.dust));
    float whorl=wide.dust+.103f*(fine.dust-.5f);
    float crease=gauss((frac(8.7f*whorl+.38f*fine.dust)-.5f)/.134f);
    return {smooth(.35f,.681f,whorl),crease*(.39f+.61f*fine.ridge),fine.thread};
}
