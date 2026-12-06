#pragma once
#include "scene.hpp"
#include <vector>
struct Plate{
    int w,h;std::vector<V> light;std::vector<float> depth;
    Plate(int W,int H):w(W),h(H),light(W*H),depth(W*H,1e6f){}
    // First dense boundary of the lifted atmosphere and its transmission.
    std::vector<float> veilDepth,veilTransmission;
    void prepareVeil(){
        veilDepth.assign(w*h,1e6f);veilTransmission.assign(w*h,1.f);
    }
    float transmission(int k,float z)const{
        return !veilDepth.empty() && z>veilDepth[k]+.012f?veilTransmission[k]:1.f;
    }
    void dotAt(float x,float y,float z,float radius,V color){
        if(x<-6||y<-6||x>=w+6||y>=h+6||z<.1f)return;
        float sigma=max(.44f,radius),radius2=sigma*sigma,reach=2.67f*sigma;
        float scale=min(1.f,sq(radius/sigma));
        for(int j=max(0,(int)std::floor(y-reach));j<=min(h-1,(int)(y+reach));j++)
          for(int i=max(0,(int)std::floor(x-reach));i<=min(w-1,(int)(x+reach));i++){
            int n=j*w+i;
            if(z>depth[n]+.0012f)continue;
            float r2=(sq(i+.5f-x)+sq(j+.5f-y))/radius2;
            if(r2<7.12f){
                static const auto gaussian=[](){
                    std::array<float,4096> a{};
                    for(int k=0;k<4096;k++)a[k]=exp(-.5f*k/575.f);
                    return a;
                }();
                light[n]+=color*(scale*gaussian[int(r2*575.f)]*transmission(n,z));
            }
        }
    }
    void strand(V a,V b,float width,V color){
        if(a.z<.15f||b.z<.15f||max(a.x,b.x)<-3||min(a.x,b.x)>w+3||
           max(a.y,b.y)<-3||min(a.y,b.y)>h+3)return;
        float dx=b.x-a.x,dy=b.y-a.y,ds=sqrt(dx*dx+dy*dy);
        if(ds<.03f||ds>w*.26f)return;
        int pieces=max(1,(int)std::ceil(ds/1.35f));
        V step=(b-a)/float(pieces);
        float pixel=ds/pieces;
        color=color*(pixel/(2.5066f*max(.36f,width)));
        for(int k=0;k<pieces;k++){
            V q=a+step*(k+.5f);dotAt(q.x,q.y,q.z,width,color);
        }
    }
};
void distantStars(Plate& img,const Shot& s){
    Rand rng{uint32_t(s.seed+1712)};
    float k=s.h/720.f;
    for(int i=0;i<38000;i++){
        V dir=rng.dir();
        float dist=lerp(35,220,rng.next()),size=rng.next(),temp=rng.next(),brite=rng.next();
        V q=s.project(dir*dist);
        float top=pow(size,15.f),radius=(.30f+.70f*top)*k;
        V col=mix(V(1.03,.68,.46),V(.61,.78,1.0),temp);
        float energy=(.065f+.42f*brite+1.46f*top)*(.44f+.56f*brite);
        img.dotAt(q.x,q.y,q.z,radius,col*(.83f*energy));
        if(size>.996f && brite>.80f){
            img.dotAt(q.x,q.y,q.z,2.5f*k,col*.062f);
            for(int j=1;j<=5;j++)for(float sign:{-1.f,1.f}){
                img.dotAt(q.x+j*k*sign,q.y,q.z,.44f*k,col*(.24f/j));
                img.dotAt(q.x,q.y+j*k*sign,q.z,.43f*k,col*(.20f/j));
            }
        }
    }
}
