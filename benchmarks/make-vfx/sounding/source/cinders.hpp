#pragma once
#include "ejecta.hpp"

// Flakes inherit the actual launch position and tangent velocity of the torn
// skin. Their bright edge and trailing wake tip together through perspective.
struct Flake {
    Shard path;
    V axis,crossAxis;
    float size,aspect,spin,tone;
};
struct Cinders {
    std::vector<Flake> flakes;
    Cinders(const Shot& s,const Ejecta& e){
        Rand r{uint32_t(s.seed+7141)};
        for(int i=0;i<(int)e.shards.size();i+=11){
            Shard motion=e.shards[i];
            V u=r.dir(),v=unit(cross(u,r.dir()));
            float large=pow(r.next(),3.3f);
            flakes.push_back({motion,u,v,.004f+.036f*large,
                              .18f+.55f*r.next(),r.signed1()*3.7f,r.next()});
        }
    }
    void paint(const Shot& s,Plate& img)const{
        float res=s.h/1080.f;
        for(const Flake& f:flakes){
            float t=s.clock-f.path.birth;
            if(t<0)continue;
            float heat=smooth(.008f,.12f,t)*(.36f+.78f*f.tone)*exp(-.26f*t);
            V p=f.path.at(s.clock),q=s.project(p);
            if(q.z<.11f || q.x<-100*res || q.x>s.w+100*res || q.y<-100*res || q.y>s.h+100*res)continue;
            float theta=t*f.spin+f.path.phase;
            V u=(f.axis*cos(theta)+f.crossAxis*sin(theta))*f.size;
            V v=(cross(f.axis,f.crossAxis)*cos(.76f*theta)+
                 (f.crossAxis*cos(theta)-f.axis*sin(theta))*sin(.76f*theta))*(f.aspect*f.size);
            V tip=s.project(p+u),base=s.project(p-u*.76f+v*.18f);
            V upper=s.project(p+u*.14f+v),lower=s.project(p-u*.23f-v*.62f);
            if(min({tip.z,base.z,upper.z,lower.z})<.085f)continue;
            V ember=mix(V(1.00f,.095f,.036f),V(3.6f,1.19f,.29f),f.tone)*heat;
            float pix=min(6.5f*res,f.size*s.focal/q.z*.21f);
            img.dotAt(q.x,q.y,q.z,pix,ember*.28f);
            img.strand(base,upper,.65f*res,ember*.75f);
            img.strand(upper,tip,.80f*res,ember*1.3f);
            img.strand(tip,lower,.65f*res,ember*.58f);
            img.strand(lower,base,.52f*res,ember*.27f);
            img.strand(base,tip,.71f*res,ember*.80f);
            V last=base;
            for(int n=1;n<=4;n++){
                float lag=.016f*n;
                V drift=f.path.at(s.clock-lag)-u*.70f+v*(.17f*n*sin(3*theta+n*.6f));
                V end=s.project(drift);
                img.strand(last,end,max(.38f*res,pix*.34f),ember*(.29f-.052f*n));
                last=end;
            }
        }
    }
};
