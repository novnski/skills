#pragma once
#include "field.hpp"

// Curled ablation wisps: neighboring strands fold into the same vortex, with
// different turnover rates above each layer. Their lower ends stay in the fuel.
struct Fray {
    float a,p,span,twist,loft,phase,dye,cut;
    int chart;
};
struct Eddies {
    std::vector<Fray> fans;
    Eddies(int seed){
        Rand r{uint32_t(seed+264403)};
        for(int i=0;i<269;i++){
            int chart=i%5;
            float a=.08f+2.99f*r.next();
            float u=(chart+.06f+.88f*r.next())/5;
            fans.push_back({a,TAU*u+splitWarp(a),.125f+.49f*r.next(),r.signed1(),
                            .038f+.19f*sq(r.next()),TAU*r.next(),r.next(),r.next(),chart});
        }
    }
    void paint(const Shot& s,const Flow& flow,Plate& img)const{
        float on=smooth(1.40f,1.93f,s.clock)*smooth(4.35f,3.67f,s.clock);
        if(on<.001f)return;
        float res=s.h/1080.f;
        for(const auto& e:fans){
            for(int j=0;j<10;j++){
                float crosswind=(j-4.5f)*.16f,phase=e.phase+.40f*crosswind;
                V prev;float lastU=0;
                for(int i=0;i<=42;i++){
                    float u=i/42.f,arch=sin(PI*u);
                    float roll=phase+4.2f*u+3.75f*u*u+1.17f*s.clock;
                    float crest=sin(roll)+.38f*sin(1.81f*roll+.3f*crosswind);
                    float winding=sin(roll*1.50f+e.phase+crosswind*.48f);
                    float a=e.a+e.span*(u-.5f)+arch*(.058f*crest+.019f*crosswind);
                    float p=e.p+e.span*e.twist*(u-.5f)+arch*(.051f*cos(roll)+.019f*crosswind+.010f*winding);
                    float h=.014f+arch*e.loft*(1.17f+.66f*cos(roll)+.22f*winding+.25f*crosswind);
                    if(flow.chart(a,p)!=e.chart){prev.z=-1;continue;}
                    auto v=flow.eval(a,p,h);
                    V q=s.project(v.pos);
                    float compact=.5f+.5f*sin(roll*1.81f-1.6f*u+e.phase);
                    float heat=pow(compact,2.5f)*(.23f+.57f*e.dye)+.14f;
                    if(i && prev.z>.12f && q.z>.12f && u-lastU<.03f){
                        V col=mix(V(.93f,.071f,.029f),V(4.80f,2.08f,.55f),
                                  sat((.34f+.66f*heat)*(.32f+.78f*e.dye)));
                        float group=e.chart==1||e.chart==4?.73f:.30f;
                        float power=lerp(1.f,group,s.closeRepair())*(.12f+.73f*arch)*(.09f+.73f*heat)*on*
                                    (.43f+.49f*sin(PI*(j+.5f)/10));
                        float width=std::clamp(s.focal*.00110f/q.z,.48f*res,3.32f*res);
                        img.strand(prev,q,width,col*power);
                        if(j%3==0)img.strand(prev,q,width*2.55f,col*(power*.11f));
                    }
                    lastU=u;prev=q;
                }
            }
        }
    }
};
