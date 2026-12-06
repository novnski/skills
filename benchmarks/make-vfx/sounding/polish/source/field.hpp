#pragma once
#include "flow.hpp"
#include "plate.hpp"
#include <vector>
// Rooted magnetic ropes are stored in the same Lagrangian chart as the skin.
// A strand therefore follows the sinking pole and the separated lips of the neck.
struct FiberPoint{float a,p,h,density;};
struct Fiber{std::vector<FiberPoint> points;float width,phase,power,speed;int family;};
struct Magnetism{
    std::vector<Fiber> fibers;
    Magnetism(int seed){
        Rand rng{uint32_t(seed+3815)};
        for(int g=0;g<100;g++){
            float a0=std::acos(rng.signed1()),p0=TAU*rng.next();
            float da=(.2f+.53f*rng.next())*rng.signed1(),dp=(.24f+.67f*rng.next())*rng.signed1();
            float high=.012f+.20f*pow(rng.next(),3.f),sway=.12f*rng.signed1(),theta=TAU*rng.next();
            int family=0,n=5+int(rng.next()*10);
            if(g<5){
                const float anchors[][6]={{.87f,2.81f,.62f,.77f,.27f,.12f},{1.52f,.09f,.40f,.99f,.32f,-.22f},
                    {.99f,4.8f,.94f,-.41f,.12f,.16f},{2.28f,3.5f,.38f,1.0f,.17f,.21f},{.83f,1.32f,.60f,-1.07f,.16f,-.14f}};
                const float* q=anchors[g];a0=q[0];p0=q[1];da=q[2];dp=q[3];high=q[4];sway=q[5];n=46;family=g+1;
            }
            float groupStrength=.3f+.72f*rng.next();
            for(int j=0;j<n;j++){
                float x=rng.normal(),y=rng.normal(),phase=TAU*rng.next(),hot=rng.next();
                Fiber f;f.width=.42f+.85f*pow(rng.next(),2.f);f.phase=theta+.32f*x;
                f.power=(.12f+.65f*hot*hot)*groupStrength*(family?1.30f:.94f);
                f.speed=.46f+.84f*rng.next();f.family=family;
                int steps=family?76:34;
                for(int k=0;k<=steps;k++){
                    float u=float(k)/steps,arch=sin(PI*u),w=sq(arch);
                    float a=a0+(u-.5f)*da+.018f*x+arch*(sway+.043f*y+.022f*sin(8*u+theta)+.008f*sin(18*u+phase));
                    float p=p0+((u-.5f)*dp+.024f*y+arch*(.052f*x+.065f*sin(4*u+theta)+.011f*sin(16*u+phase)))/max(.33f,sin(a));
                    float h=.002f+high*arch*(.88f+.13f*x+.17f*sin(TAU*u+theta))+.014f*w*sin(12*u+phase);
                    float d=.19f+.65f*sq(.5f+.5f*cos(15*u+1.93f*sin(6*u+theta)+.32f*x))+.27f*(1-w);
                    f.points.push_back({std::clamp(a,.001f,PI-.001f),p,h,d});
                }
                fibers.push_back(std::move(f));
            }
        }
    }
    void paint(const Flow& flow,Plate& plate)const{
        const Shot& s=flow.s;float res=s.h/720.f;
        for(const Fiber& f:fibers){
            V last;int oldChart=-1;
            for(size_t k=0;k<f.points.size();k++){
                const FiberPoint& b=f.points[k];float u=float(k)/(f.points.size()-1);
                float phase=s.clock*f.speed+f.phase;
                float packet=pow(.5f+.5f*cos(10*u-2.8f*phase+1.8f*sin(5*u+f.phase)),4.f);
                float a=b.a,p=b.p;
                int chart=flow.chart(a,p);
                float loft=b.h*(1+.09f*sin(phase+5*u));
                auto m=flow.eval(a,p,loft);
                V pos=s.project(m.pos);
                float kin=(f.family==2||f.family==4)?.94f:(f.family?.52f:.32f);
                float gain=lerp(1.f,kin,s.closeRepair())*f.power*b.density*(.56f+.85f*packet)*(1+.46f*m.strain+.54f*m.impact);
                V hue=mix(V(2.01,.29,.053),V(3.10,1.21,.48),sat(.34f*packet+.45f*m.impact));
                if(k&&(chart==oldChart||flow.age<-.10f)){
                    float width=f.width*res*(.70f+.56f*packet);
                    float gas=.53f+.66f*sq(.5f+.5f*sin(31*u+f.phase+2.3f*sin(7*u-phase*.51f)));
                    plate.strand(last,pos,width,hue*(gain*gas));
                    if(f.family&&k%2==0){
                        float knot=packet*b.density;
                        plate.dotAt(pos.x,pos.y,pos.z,(1.1f+2.6f*knot)*res,hue*(.081f*knot*f.power));
                    }
                }
                last=pos;oldChart=chart;
            }
        }
    }
};
