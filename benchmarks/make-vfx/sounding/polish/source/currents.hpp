#pragma once
#include "field.hpp"
// Dust and charge occupy extended, folded ribbons throughout the volume.
// Retarded pressure arrival depends on position along each individual ribbon.
struct CurrentPoint {V p;float density,calibre;};
struct Current {std::vector<CurrentPoint> v;float hue,power,phase;};
struct Currents {
    std::vector<Current> ribbons;
    Currents(int seed,int variant){
        Rand rng{uint32_t(seed+3107+57*variant)};
        for(int family=0;family<33;family++){
            float phase=TAU*rng.next(),twist=rng.signed1(),bend=rng.signed1(),r0=.82f+2.9f*rng.next();
            float base=TAU*rng.next(),extent=2.6f+5.8f*rng.next();
            float lift=.29f*rng.normal(),dye=rng.next();
            bool wake=family%3==0;
            int count=family<6?49:17;
            for(int j=0;j<count;j++){
                float side=rng.normal(),depth=rng.normal(),pore=rng.next(),heat=rng.next();
                Current row;row.phase=phase;row.hue=dye;row.power=.05f+.56f*pow(heat,2.f);
                for(int i=0;i<=106;i++){
                    float u=i/106.f,y=(u-.5f)*extent,fan=sin(PI*u);
                    float f=.72f*sin(4.9f*u+phase)+.28f*sin(11*u+twist);
                    float a=base+(.54f+.86f*twist)*log(1+extent*u)+.17f*f;
                    float r=r0+extent*u+.13f*side;
                    float flare=(.032f+.10f*fan)*side;
                    float kink=sin(7*u+phase+side*.20f)+.29f*sin(21*u-4*side);
                    float z=lift+.54f*f+flare+.12f*depth+.09f*fan*kink;
                    a+=.008f*side+.014f*depth*fan+.013f*kink;
                    V p;
                    if(variant==0 && wake){
                        // A family plunges behind the breach; it persists after the crossing.
                        p=V((1.3f+.19f*side+u*3.6f)*cos(a),(1.5f+.14f*depth+u*2.3f)*sin(a),
                            -.6f-7.3f*u+z+.60f*sin(a*2));
                    }else if(variant==1 && wake){
                        p=V(y*1.72f+1.4f,.65f*sin(4*u+phase)+z+.48f*depth,
                            1.53f*cos(4*u+phase)+.48f*side+.46f*y);
                    }else {
                        p=rz(rx(V(r*cos(a),z,r*sin(a)),.28f+.21f*bend),-.23f);
                    }
                    float gate=pow(max(0.f,fan),.64f)*(.12f+.88f*sq(.5f+.5f*sin(8*u+phase+.75f*side+2.6f*f)));
                    row.v.push_back({p,gate*(.42f+.54f*sq(sin(20*u+phase+2*kink))),.36f+.62f*pore*pore});
                }
                ribbons.push_back(std::move(row));
            }
        }
    }
    void paint(const Shot& s,Plate& img)const{
        float age=s.clock-s.contact,res=s.h/720.f;
        float shock=.65f+max(0.f,age)*s.speed;
        V center=s.variant==1?V(age*.48f,age*.08f,0):V(0);
        for(auto& row:ribbons){
            V prev;
            for(int i=0;i<(int)row.v.size();i++){
                const auto& v=row.v[i]; V d=v.p-center,metric=d;
                if(s.variant==1)metric=metric*V(.74f,1.12f,1);
                if(s.variant==2)metric=metric*V(.88f,1.68f,.88f);
                float r=len(metric),k=1/max(.01f,r);
                float shape=.26f*sin((3.6f*metric.x+2.5f*metric.y)*k)+.13f*sin((6.7f*metric.z-3.2f*metric.y)*k);
                float delay=shock*(1+.13f*shape)+shape-r;
                float wake=smooth(-.08f,.30f,age)*smooth(-.09f,.93f,delay);
                float pulse=smooth(-.08f,.30f,age)*gauss(delay/(.22f+.029f*r));
                V p=v.p+unit(d)*(.45f+wake*.39f)*wake;
                float u=i/106.f;
                p.y+=wake*(.37f*sin(5*u+row.phase+.31f*age)+.11f*sin(14*u+row.phase))+.24f*pulse;
                p=ry(p,.034f*s.clock/(1+.22f*r)+wake*.21f/(1+.09f*r));
                V q=s.project(p);
                V neutral=mix(V(.42f,.15f,.072f),V(.12f,.19f,.30f),row.hue);
                V residue=mix(V(.083f,.28f,.43f),V(.25f,.52f,.56f),row.hue);
                V col=mix(neutral*.30f,residue*1.01f,wake)+V(1.12f,1.06f,.79f)*pulse*2.9f;
                if(i)img.strand(prev,q,v.calibre*res,col*(v.density*row.power));
                prev=q;
            }
        }
    }
};
