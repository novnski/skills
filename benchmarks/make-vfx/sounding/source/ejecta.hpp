#pragma once
#include "field.hpp"

struct Ash {float a,p,h,r,glow,noise;};
struct Shard {
    V start,velocity,bend,spin;float birth,r,glow,phase;
    V at(float t)const{
        float age=max(0.f,t-birth),drag=age/(1+.16f*age);
        return start+velocity*drag+bend*(age*drag)+spin*(.15f*sin(3.3f*age)*age);
    }
};
struct Ejecta {
    std::vector<Ash> ash;
    std::vector<Shard> shards;
    Ejecta(const Shot& s) {
        Rand rng{uint32_t(s.seed+5101)};
        for(int family=0;family<245;family++){
            float a=std::acos(rng.signed1()),p=TAU*rng.next(),lift=.023f+.083f*rng.next();
            float da=.21f*rng.signed1(),dp=.29f*rng.signed1(),heat=rng.next();
            for(int i=0;i<37;i++){
                float u=rng.next(),e=rng.normal();
                ash.push_back({std::clamp(a+da*u+.024f*e,.001f,PI-.001f),p+dp*u+.018f*rng.normal(),
                    lift*sin(PI*u)*(.70f+.23f*e)+.012f,.0032f+.011f*sq(rng.next()),heat,rng.next()});
            }
        }
        for(int group=0;group<124;group++){
            float p=TAU*rng.next(),a=.18f+2.71f*rng.next();
            float birth=s.contact+.83f*sq(rng.next())+.12f*rng.next();
            float theta=TAU*rng.next(),speed=.47f+2.7f*sq(rng.next()),heat=.28f+.82f*rng.next();
            if(s.variant==1)a=boundary(p)+.15f*rng.signed1();
            if(s.variant==0)p=(group%5)*TAU/5+.18f*rng.signed1();
            V curl=rng.dir()*.16f,dev=rng.dir()*.39f;
            for(int i=0;i<64;i++){
                float u=i/63.f,phase=sin(4*u+theta);
                float aa=std::clamp(a+.42f*(u-.5f)+.014f*rng.normal(),.002f,PI-.002f);
                float pp=p+.147f*(u-.5f)+.039f*phase+.008f*rng.normal();
                float t=birth+.46f*u+.025f*rng.next(),height=.007f+.020f*rng.next();
                V start=Flow(s,t).eval(aa,pp,height).pos;
                V inherited=(start-Flow(s,t-.012f).eval(aa,pp,height).pos)/.012f;
                V dir=unit(start+dev);
                if(s.variant==1)dir=unit(V(1.0f,.15f,.09f)+dir*.74f+dev);
                if(s.variant==2)dir=unit(V(start.z*.74f+.63f*start.x,start.y*.32f,-start.x*.74f+start.z*.63f));
                V v=inherited*.68f+dir*(speed*(.83f+.33f*u))+V(.10f*phase,0,0);
                v+=rng.dir()*(.04f+.07f*rng.next());
                shards.push_back({start,v,dev*.39f+V(0,-.095f,0),curl,t,
                    .0007f+.005f*pow(rng.next(),3.f),heat*(.27f+.84f*rng.next()),theta+4*u});
            }
        }
    }
    void paint(const Shot& s,const Flow& f,Plate& img)const{
        float res=s.h/720.f;
        for(const auto& v:ash){
            auto m=f.eval(v.a,v.p,v.h*(1+.14f*sin(v.noise*8+s.clock*.81f)));
            auto q=s.project(m.pos);if(q.z<.12f)continue;
            float radius=min(13*res,v.r*s.focal/q.z);
            V c=mix(V(.36f,.037f,.014f),V(1.29f,.31f,.085f),v.glow);
            img.dotAt(q.x,q.y,q.z,radius,c*((.035f+.14f*v.noise)*(1+.48f*m.impact)));
        }
        for(auto& v:shards){
            float age=s.clock-v.birth;if(age<=0)continue;
            V q=s.project(v.at(s.clock));if(q.z<.12f)continue;
            float r=min(9*res,v.r*s.focal/q.z);
            float light=smooth(0,.125f,age)*exp(-age*.62f)*v.glow;
            V col=mix(V(2.5f,.40f,.07f),V(4.18f,1.80f,.63f),sat(v.glow-.15f));
            img.dotAt(q.x,q.y,q.z,r,col*light*1.12f);
            for(int j=1;j<=3;j++){
                V end=s.project(v.at(s.clock-.020f*j));
                img.strand(q,end,max(.29f*res,r*(.76f-.15f*j)),col*(light*(.56f-.11f*j)));
                q=end;
            }
        }
    }
};
