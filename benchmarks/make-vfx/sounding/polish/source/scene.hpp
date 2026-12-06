#pragma once
#include "math.hpp"
#include <map>
#include <string>
#include <fstream>
#include <sstream>
#include <stdexcept>

struct Scene {
    std::map<std::string,float> values;
    Scene(const std::string& path) {
        std::ifstream input(path);
        if(!input) throw std::runtime_error("Cannot read "+path);
        std::string line;
        while(std::getline(input,line)) {
            line=line.substr(0,line.find('#'));
            std::replace(line.begin(),line.end(),'=',' ');
            std::istringstream row(line);
            std::string key; float value;
            if(row>>key>>value) values[key]=value;
        }
    }
    float get(const std::string& key) const {return values.at(key);}
};
struct Shot {
    int w,h,frame,seed,variant;
    float clock,contact,speed,focal;
    V eye,forward,right,up;
    Shot(const Scene& scene,int W,int H,int n,float alternative,int treatment):
        w(W),h(H),frame(n),seed(scene.get("seed")),variant(treatment),
        clock(n*scene.get("clock_scale")/scene.get("fps")),contact(scene.get("contact")),speed(scene.get("propagation")) {
        contact+=variant==1?.23f:(variant==2?-.13f:0.f);
        float t=clock,grip=smooth(.1f,contact,t), release=smooth(contact,2.8f,t);
        V aim; float angle=0,roll=0,fov=48;
        if(variant==0) {
            float go=smooth(.73f,4.49f,t),look=smooth(2.12f,4.48f,t);
            eye=V(.70f*(1-go)-.20f*sin(PI*go)-4.39f*look,
                  .40f*(1-go)+.13f*sin(TAU*go)+1.85f*look,
                  4.35f-.33f*grip-11.45f*go-4.98f*look);
            float skirt=gauss((t-2.58f)/.39f),exit=gauss((t-3.03f)/.37f);
            eye+=V(-.80f*skirt+1.43f*exit,.80f*skirt-.70f*exit,0);
            angle=-.12f+.21f*go+2.68f*look;
            forward=unit(V(sin(angle),-.055f+.13f*sin(PI*look)-.16f*look,-cos(angle)));
            roll=-.09f-.21f*go+.25f*look+.085f*sin(PI*look);
            fov=44+16*go-7*look;
            // Leave the discharge on its original heading. Swing out along the
            // returning shock, putting its opposed polar cavities in profile.
            float bank=smooth(3.20f,6.75f,t);
            eye+=V(-13.8f*bank,2.8f*bank,5.85f*bank);
            V waist=V(.10f,-.12f,-1.30f-.72f*bank);
            forward=unit(mix(forward,unit(waist-eye),smooth(3.44f,4.98f,t)));
            roll+=.52f*bank;
            fov-=6.4f*bank;
        } else if(variant==1) {
            // Observer is first anchored on the upwind side, then carried broadside.
            float track=smooth(1.33f,3.97f,t);
            eye=V(.56f+.90f*track,.83f+.50f*track,4.40f+2.82f*track);
            aim=V(.27f+1.58f*track,-.04f+.24f*track,0);
            forward=unit(aim-eye);roll=-.115f+.058f*track;fov=45.5f;
        } else {
            // Rise from a grazing view to a view down the system's angular momentum.
            float rise=smooth(.50f,3.67f,t),yaw=-.67f+1.22f*rise;
            float pitch=.115f+1.09f*rise,d=2.34f+5.32f*rise;
            eye=V(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))*d;
            aim=V(.49f-.25f*rise,.25f-.24f*rise,.18f-.27f*rise);
            forward=unit(aim-eye);roll=.11f-.39f*rise;fov=43;
        }
        if(alternative!=0) {
            // Fixed witness from the lee side; same evolving scene for all timestamps.
            eye=ry(V(0,4.80f,15.9f),alternative*PI/180);
            forward=unit(V(.04f,0,-1.25f)-eye); fov=46; roll=.04f;
        }
        V horizon=unit(cross(forward,V(0,1,0))),vertical=cross(horizon,forward);
        right=horizon*cos(roll)+vertical*sin(roll);up=cross(right,forward);
        focal=h*.5f/std::tan(fov*PI/360);
    }
    // The gate is exactly closed outside these two shoulders.
    float closeRepair()const{return variant==0?smooth(96,116,frame)*smooth(168,143,frame):0;}
    V ray(float x,float y)const{return unit(forward+right*((x-w*.5f)/focal)+up*((h*.5f-y)/focal));}
    V project(V p)const{
        V d=p-eye;float z=dot(d,forward),div=abs(z)<.00001f?.00001f:z;
        return {w*.5f+focal*dot(d,right)/div,h*.5f-focal*dot(d,up)/div,z};
    }
};
