#pragma once
#include "optics.hpp"
#include "solar.hpp"

// Solid convection texture. The coordinates at the instant of opening travel
// with each triangle. Sampling three planes avoids singularities at a pole.
// Its channels describe the depth of a coal pocket, its incandescent front,
// and the relief of that front in raking light.
struct ConvectionCells {
    static constexpr int side=1024;
    static constexpr float period=8.f;
    std::vector<V> bed;
    ConvectionCells():bed(side*side) {
        rows(side,[&](int y){for(int x=0;x<side;x++){
            float px=(x+.5f)*period/side, py=(y+.5f)*period/side;
            V p(px,py,3.12f);
            // Backtrace through two fields of compact rotating plumes.
            for(int level=0;level<2;level++){
                float scale=level?2.f:1.f;
                V q=p*scale,off;
                int ix=int(floor(q.x)),iy=int(floor(q.y));
                for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
                    int u=ix+i,v=iy+j;
                    uint32_t tag=index3(u,v,19+level);
                    float dx=q.x-u-.20f-.60f*hash(tag);
                    float dy=q.y-v-.20f-.60f*hash(tag+4);
                    float turn=(hash(tag+8)>.5f?1.f:-1.f)*
                               (.74f+1.05f*hash(tag+13))*exp(-5.4f*(dx*dx+dy*dy));
                    off+=V(dx*(cos(turn)-1)-dy*sin(turn),
                           dy*(cos(turn)-1)+dx*sin(turn),0);
                }
                p+=off/scale;
            }
            float large=fbm(p*1.65f+V(12,3,2));
            float medium=fbm(p*5.2f+V(5*large,2*large,1));
            float grit=fbm(p*23.f+V(medium,7,2));
            float fold=2.9f*large+1.20f*medium+.24f*grit;
            float trough=smooth(.31f,.70f,.68f*large+.32f*medium);
            float bank=gauss((frac(2.4f*fold)-.46f)/.17f);
            float hot=bank*(.18f+.82f*smooth(.33f,.70f,medium));
            float vesicles=smooth(.51f,.68f,grit)*smooth(.39f,.66f,medium);
            V seed=V(px,py,1.7f);
            V granule=mix(seed,p,.23f)*5.9f+V(1.4f*large+.43f*medium,1.7f*medium,4);
            float frost=fbm(seed*15.2f+V(4*large,2*medium,3));
            granule+=V(1.11f*frost,.61f*frost,.44f*grit);
            float edge=cellEdge(granule), bubble=smooth(.016f,.29f,edge);
            float interior=.52f*large+.28f*medium+.20f*frost+.18f*(bubble-.5f);
            float height=.44f*large+.24f*medium+.12f*bank+.13f*bubble+.07f*grit;
            bed[y*side+x]=V(smooth(.33f,.69f,interior),
                    (.32f*hot+.18f*vesicles+.82f*bubble*(.21f+.79f*frost))*(.53f+.72f*trough),height);
        }});
        auto relief=bed;
        rows(side,[&](int y){for(int x=0;x<side;x++){
            int j=y*side+x;
            float d=relief[y*side+max(0,x-2)].z-relief[min(side-1,y+2)*side+x].z;
            bed[j].z=std::clamp(6.f*d,-1.f,1.f);
        }});
    }
    V sample(float u,float v)const{
        // Mirroring makes the whole solid continuous at cell-brick edges.
        float x=abs(std::remainder(u,2.f))*(side-1),y=abs(std::remainder(v,2.f))*(side-1);
        int i=int(x),j=int(y),k=min(side-1,i+1),l=min(side-1,j+1);
        return mix(mix(bed[j*side+i],bed[j*side+k],x-i),mix(bed[l*side+i],bed[l*side+k],x-i),y-j);
    }
    V at(V p,V normal,float t)const{
        V w=normal*normal;w=w*w;
        w=w/max(.0001f,w.x+w.y+w.z);
        // The slow roll of the local hot gas is relative to the carrier.
        p+=V(.018f*sin(5*p.y+.86f*t),.016f*sin(5*p.z-.71f*t),.014f*cos(5*p.x+.61f*t));
        p=p*1.43f+V(.31f,.58f,.94f);
        return sample(p.y,p.z)*w.x+sample(p.z,p.x)*w.y+sample(p.x,p.y)*w.z;
    }
};
