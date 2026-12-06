#pragma once
#include "surface.hpp"
#include <array>

// Stratified interstellar gas, integrated along each camera ray. Samples are
// accumulated in depth order so the same curtain can lie in front of one torn
// wall and behind its neighbor. The cache stores integrated light + throughput.
#include "gas.hpp"
struct MediumPixel {V light;float trans=1;};
MediumPixel blend(MediumPixel a,MediumPixel b,float t){return {mix(a.light,b.light,t),lerp(a.trans,b.trans,t)};}
struct Medium {
    static constexpr int bins=24;
    int w,h;
    float far=16;
    std::vector<MediumPixel> cache;
    Image sky;
    Medium(const Shot& s,const GasTexture& tex):w(s.w/5),h(s.h/5),cache(w*h*(bins+1)),sky(w,h){
        float age=s.clock-s.contact;
        float shock=.65f+max(0.f,age)*s.speed;
        V center=s.variant==1?V(age*.48f,age*.08f,0):V(0);
        float swell=smooth(-.065f,.37f,age);
        rows(h,[&](int j){for(int i=0;i<w;i++){
            V ray=s.ray((i+.5f)*s.w/w,(j+.5f)*s.h/h);
            float cosView=dot(ray,s.forward);
            float skyBand=ray.y+.29f*ray.x+.21f*sin(4*ray.x+3*ray.z)+.11f;
            auto milky=tex.at(ray*83+V(53,37,32));
            sky.pix[j*w+i]=V(.0012,.0022,.006)+mix(V(.012,.020,.041),V(.046,.018,.030),milky.dust)*
                ((.12f+gauss(skyBand/.22f))*(.17f+1.25f*milky.ridge)*milky.dust);
            auto* col=&cache[(j*w+i)*(bins+1)];
            MediumPixel current;
            for(int b=1;b<=bins;b++){
                // Quadratic slice spacing holds more samples near the lens.
                float nearZ=far*sq(float(b-1)/bins),farZ=far*sq(float(b)/bins);
                float step=(farZ-nearZ)/(3*cosView);
                for(int n=0;n<3;n++){
                    V p=s.eye+ray*(nearZ/cosView+step*(n+.5f));
                    V d=p-center;
                    if(s.variant==1)d=V(d.x*.74f,d.y*1.12f,d.z);
                    else if(s.variant==2)d=V(d.x*.88f,d.y*1.68f,d.z*.88f);
                    float r=len(d),invR=1/max(.08f,r);
                    float uneven=.26f*sin(3.6f*d.x*invR+2.5f*d.y*invR)+.13f*sin(6.7f*d.z*invR-3.2f*d.y*invR);
                    float delay=r-shock*(1+.13f*uneven)-uneven;
                    float wake=swell*smooth(.18f,-.60f,delay);
                    float wave=swell*gauss(delay/(.155f+.026f*r));
                    // The swept material piles up against the leading surface;
                    // the space behind loses diffuse dust and develops striations.
                    V drift=unit(d)*wake*(.34f+.12f*r);
                    V rest=p-drift;
                    float tilt=.29f*rest.x+.83f*rest.y+.32f*rest.z;
                    float bed=tilt+.32f*sin(rest.x*.88f-rest.z*.54f)+.17f*sin(1.46f*rest.z);
                    float bank=gauss(bed/.52f)*exp(-r*.14f);
                    float farBank=gauss((rest.z+3.5f+.42f*rest.y-.30f*rest.x)/.69f)*
                        gauss((rest.y+.35f*rest.x-.63f*sin(rest.x*.89f)+.04f*rest.z)/1.75f);
                    float nearBank=gauss((rest.z-2.07f+.58f*rest.x+.35f*rest.y)/.47f)*
                        gauss((rest.y-.65f*rest.x+.63f)/1.13f);
                    float env=bank+.81f*farBank+.34f*nearBank;
                    if(env+.42f*wave<.012f||r<.39f)continue;
                    V q=rest*V(8.4f,16.4f,8.7f)+V(29,47,72);
                    q.y+=10.1f*sin(rest.x*.56f+rest.z*.38f)+wake*(5.3f*sin(rest.z+rest.x)+rest.y*3.4f);
                    q.z+=7.6f*sin(.49f*rest.x-rest.y*.94f);
                    auto g=tex.at(q);
                    float clump=smooth(.28f,.72f,g.dust);
                    float wisps=.13f+.81f*g.ridge+.74f*g.thread*g.ridge;
                    float density=env*(.085f+clump*wisps)*(.69f-.32f*wake);
                    float front=wave*(.032f+1.12f*env)*(.047f+.97f*g.ridge)*(.09f+clump*1.50f);
                    float sigma=.65f*density+.53f*front;
                    float opacity=1-exp(-sigma*step);
                    V c=mix(V(.096f,.022f,.015f),V(.022f,.042f,.071f),sat(.17f+.82f*farBank+.35f*(1-clump)));
                    c=c*(.45f+1.18f*g.ridge)*(1+.61f/(.33f+r*r));
                    V residue=mix(V(.007f,.025f,.066f),V(.034f,.18f,.245f),g.ridge*clump);
                    V ions=mix(V(.032f,.42f,1.18f),V(1.15f,1.82f,1.91f),smooth(.36f,.80f,g.dust)*(.54f+.45f*g.thread));
                    V emission=mix(c,residue,wake)*density+ions*(front*(1.67f+.54f*g.thread));
                    current.light+=emission*(current.trans*opacity/max(.000001f,sigma));
                    current.trans*=1-opacity;
                }
                col[b]=current;
            }
        }});
    }
    MediumPixel fetch(int i,int j,int b,float t)const{
        const auto* q=&cache[(std::clamp(j,0,h-1)*w+std::clamp(i,0,w-1))*(bins+1)];
        return blend(q[b],q[b+1],t);
    }
    void finish(Plate& plate)const{
        rows(plate.h,[&](int y){for(int x=0;x<plate.w;x++){
            int k=y*plate.w+x;
            float u=(x+.5f)*w/plate.w-.5f,v=(y+.5f)*h/plate.h-.5f;
            int i=std::floor(u),j=std::floor(v);
            float z=sqrt(sat(plate.depth[k]/far))*bins;
            int b=min(bins-1,int(z));float t=z-b;
            auto m=blend(blend(fetch(i,j,b,t),fetch(i+1,j,b,t),u-i),
                         blend(fetch(i,j+1,b,t),fetch(i+1,j+1,b,t),u-i),v-j);
            plate.light[k]=plate.light[k]*m.trans+m.light;
        }});
    }
};
