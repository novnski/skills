#pragma once
#include "plate.hpp"
// Warped laminae in the receiver. Each row follows the magnetic folds of a
// continuous sheet. Tangent viewing angles accumulate many more emitting rows
// and expose narrow, tangled caustics along the lip of the compressed gas.
struct VeilPoint {V p,n;float root,cusp,heat,size,mist;};
struct Veil {
    std::vector<std::vector<VeilPoint>> lines;
    Veil(int seed,int variant) {
        Rand rng{uint32_t(seed+1957)};
        for(int bank=0;bank<10;bank++){
            V center,axis,vertical;
            float phase=TAU*rng.next(),span=2.5f+1.7f*rng.next(),height=.36f+.65f*rng.next();
            switch(bank){
              case 0:center=V(1.32f,.15f,-5.55f);axis=unit(V(1,.53f,-.1f));vertical=unit(V(-.46f,1,.28f));span=4.7f;break;
              case 1:center=V(3.6f,.45f,-4.63f);axis=unit(V(.48f,.89f,.18f));vertical=unit(V(-.94f,.4f,.30f));break;
              case 2:center=V(-2.7f,.36f,-1.3f);axis=unit(V(.32f,1,-.54f));vertical=unit(V(1,-.30f,.23f));break;
              case 3:center=V(1.87f,-1.26f,-.60f);axis=unit(V(1,.20f,.35f));vertical=unit(V(-.32f,.25f,.94f));break;
              case 4:center=V(1.05f,1.40f,-1.23f);axis=unit(V(1,-.27f,-.06f));vertical=unit(V(.21f,1,.31f));break;
              case 5:center=V(-1.41f,-1.51f,.87f);axis=unit(V(1,-.48f,-.4f));vertical=unit(V(.2f,.61f,-1));break;
              default:center=rng.dir()*(3.45f+1.1f*rng.next());axis=rng.dir();vertical=unit(cross(axis,rng.dir()));break;
            }
            if(variant==1)center.x+=.76f;
            if(variant==2){center=rx(center,.77f);axis=rx(axis,.77f);vertical=rx(vertical,.77f);}
            V normal=unit(cross(axis,vertical));
            for(int j=0;j<105;j++){
                float v=std::clamp(rng.normal()*.49f,-1.45f,1.45f);
                float twistSeed=rng.normal();
                float fleck=rng.next(),power=.21f+.89f*sq(fleck),seedV=rng.next();
                std::vector<VeilPoint> line;
                for(int i=0;i<=182;i++){
                    float u=sat((i+.42f*rng.signed1())/182.f),rail=(u-.5f)*2,edge=sin(PI*u);
                    float fold=sin(6.4f*u+phase+.56f*v)+.40f*sin(13*u+phase-1.1f*v);
                    float rolling=fbm(V(7.3f*u+phase,1.94f*v+.24f*fold,phase));
                    float turb=fbm(V(26*u+6*rolling,4*v+1.5f*fold,10*rolling));
                    float curl=3.3f*v+3.2f*(rolling-.5f)+3.45f*fold+.87f*sin(16*u+v*2);
                    float pleat=sin(curl)+.34f*sin(2.7f*curl-7*u+.22f*sin(11*v));
                    float filament=.7f*sin(28*u+v+.9f*fold)+.3f*sin(59*u+3*v+3*pleat);
                    float fray=(turb-.5f)*.43f+.013f*twistSeed*sin(15*u+v)+.055f*(rolling-.5f)*twistSeed;
                    V p=center+vertical*(fray+.17f*(rolling-.5f))+normal*(.77f*fray)+axis*(rail*span+.27f*pleat+.19f*v)+vertical*(height*v+.73f*fold+.47f*pleat+.045f*filament)+
                        normal*(.64f*cos(curl)+.40f*v+.16f*fold+.11f*sin(5*v+phase+10*u));
                    float str=lerp(.18f,1.16f,sq(.5f+.5f*cos(6*u+phase+.72f*v)));
                    str*=pow(max(0.f,edge),.84f)*power*exp(-1.8f*v*v);
                    float cusp=.18f+.82f*sq(.5f+.5f*sin(7*u+phase+v*1.7f+2.2f*pleat));
                    float knots=.07f+1.58f*smooth(.36f,.68f,turb)*smooth(.27f,.65f,rolling);
                    line.push_back({p,normal,str*knots,cusp,seedV,.32f+.68f*fleck,.013f+.016f*rolling});
                }
                lines.push_back(std::move(line));
            }
        }
    }
    void paint(const Shot& s,Plate& img)const {
        float age=s.clock-s.contact,radius=.65f+max(0.f,age)*s.speed,res=s.h/720.f;
        V center=s.variant==1?V(age*.48f,age*.08f,0):V(0);
        for(auto& line:lines){
            V prev;
            for(int i=0;i<(int)line.size();i++){
                auto& v=line[i];V d=v.p-center;
                V m=s.variant==1?d*V(.74f,1.12f,1):(s.variant==2?d*V(.88f,1.68f,.88f):d);
                float r=len(m),k=1/max(.02f,r);
                float waveShape=.26f*sin((3.6f*m.x+2.5f*m.y)*k)+.13f*sin((6.7f*m.z-3.2f*m.y)*k);
                float behind=radius*(1+.13f*waveShape)+waveShape-r;
                float wake=smooth(-.065f,.28f,age)*smooth(-.13f,.97f,behind);
                float flare=smooth(-.045f,.28f,age)*gauss((behind-.15f)/.46f);
                V p=v.p+unit(d)*(wake*(.32f+.21f*v.cusp));
                p+=v.n*(wake*(.23f*sin(i*.055f+age*.61f)+.19f*v.cusp)+.17f*flare);
                V q=s.project(p);
                float thread=v.root*(.25f+1.5f*v.cusp);
                V residue=mix(V(.047f,.145f,.224f),V(.18f,.48f,.52f),v.heat);
                V light=V(.34f,.066f,.068f)*(.13f+.15f*v.cusp)+residue*(wake*.90f)+V(.94f,1.17f,1.06f)*(1.15f*flare);
                if(i&&q.z>.18f&&prev.z>.18f){
                    float pix=v.mist*s.focal/q.z;
                    float core=.015f+v.heat*v.heat*.19f;
                    img.strand(prev,q,res*v.size,light*(thread*core));
                    float step=min(9.f,len(V(q.x-prev.x,q.y-prev.y,0)));
                    float width=std::clamp(pix,.67f*res,7.0f*res);
                    img.dotAt(q.x,q.y,q.z,width,light*(thread*.37f*step/(2.3f*width)));
                }
                prev=q;
            }
        }
    }
};
