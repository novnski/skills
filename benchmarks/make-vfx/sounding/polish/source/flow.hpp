#pragma once
#include "scene.hpp"
struct Parcel {V pos; float strain,ember,impact;};
V restDirection(float a,float p){return {sin(a)*cos(p),sin(a)*sin(p),cos(a)};}
float angleDiff(float a,float b){return std::atan2(sin(a-b),cos(a-b));}
float boundary(float p){return 1.22f+.105f*sin(3*p+.6f)+.045f*cos(7*p-.3f)+.034f*sin(12*p);}
// Meandering fault coordinates. Their paths are cut into the fuel chart, so
// both sides meet exactly before the pressure front arrives.
float splitWarp(float a) {return .17f*sin(4*a+.56f)+.075f*sin(9*a)-.039f*sin(17*a+.65f);}
struct Flow {
    const Shot& s;
    float t,age,wind,tear,draw;
    Flow(const Shot& shot,float moment):s(shot),t(moment),age(t-s.contact),
        wind(smooth(-.08f,1.55f,age)),tear(smooth(.02f,1.38f,age)),draw(smooth(.03f,s.contact,t)) {}
    Flow(const Shot& shot):Flow(shot,shot.clock){}
    int chart(float a,float p)const {
        if(s.variant==1)return a<boundary(p)?0:1;
        if(s.variant==2)return 0;
        return min(4,int(frac((p-splitWarp(a))/TAU)*5));
    }
    Parcel eval(float a,float p,float h=0,int piece=-1)const {
        float sa=sin(a),ca=cos(a),tim=t;
        if(piece<0)piece=chart(a,p);
        float theta=p+.23f+.20f*t+.14f*draw*ca;
        float warp=sin(3*p+2*ca)+.45f*sin(7*p-2.3f*ca)+.18f*sin(13*p+a);
        float ripple=.004f*sin(17*p+7*a+warp)+.008f*sin(8*p-12*a+1.4f*warp);
        float hot=0,aged=0,strain=0;
        V pos;
        if(s.variant==0) {
            float zip=smooth(-.09f+.14f*sa,.57f+.18f*sa,age);
            float pinch=draw*(1-zip);
            float r=sa*(1-.10f*draw)+zip*(.42f+.38f*sq(ca)+.15f*warp);
            float z=ca*(1-.12f*draw)-.76f*pinch*gauss(a/.77f)+.21f*pinch*gauss((PI-a)/.71f);
            // The two polar boundaries touch and unzip. A pressure pulse runs down
            // the common wall before separate azimuthal sectors peel downstream.
            z=lerp(z,.58f*sin(2*a)+.17f*warp,zip);
            float local=p-splitWarp(a)-piece*TAU/5;
            if(local<-.001f||local>TAU/5+.001f)local=frac((p-splitWarp(a))/TAU)*TAU-piece*TAU/5;
            float span=sat(local/(TAU/5)), freeEdge=2*span-1;
            float lag=.12f*(1+sin(2.1f*piece))+.20f*sa;
            float peel=smooth(.12f+lag,2.12f+lag,age);
            float lobe=.5f+.5f*cos(p-1.2f);
            float fjord=sin(2.1f*p+3*a+1.22f*sin(3*p)-.45f*t);
            r+=peel*(.22f+.60f*sa*sa+.73f*sq(ca)+.29f*warp+.20f*fjord);
            r+=peel*(.43f*freeEdge+.17f*sin(4*a+3*span));
            theta+=zip*.42f*ca+peel*(1.42f*ca-.77f*freeEdge+.25f*fjord);
            z+=peel*(2.15f*ca-1.10f+1.34f*sin(p+1.55f*a)+1.15f*freeEdge+.63f*fjord);
            z-=peel*1.30f*(1-ca)*lobe;
            r+=peel*.16f*sin(9*a-3*p+.83f*t+1.4f*fjord);
            float pleat=peel*(.17f*sin(5*p+5*a+1.8f*fjord)+.054f*sin(11*p-7*a+warp));
            r+=pleat+ripple*(.18f+zip);z+=.69f*pleat;
            r+=h*(sa+zip*(.46f+.93f*sa)); z+=h*ca*(1+1.8f*peel);
            theta+=h*peel*(.43f+.39f*sin(p+2*a));
            pos=V(r*cos(theta),r*sin(theta),z);
            // The terminal cap sends a rarefaction back through the throat.
            // Neighboring sectors unseat in opposite axial directions. Rooted
            // arches and lifted gas use this same transport.
            float unseat=smooth(4.46f+.14f*sin(p),6.60f+.12f*cos(p),t);
            float bank=sin((piece+.32f)*TAU/5);
            pos.z+=unseat*(3.62f*bank+1.14f*ca+.67f*sin(a*3+p));
            pos.x-=unseat*(.96f*bank+.38f*sa);
            pos.y+=unseat*(1.08f*cos(p+.62f)+.38f*sin(4*a+p));
            pos=rz(pos,unseat*(.33f*bank-.14f*ca));
            // Compression reaches the two banks at different times. Each petal
            // hinges about its attached shoulder. The far ends fold back and
            // leave a persistent opening where the returning front crossed.
            if(t>5.08f){
                V shoulder=pos;
                float arrival=5.22f+.26f*bank+.15f*ca;
                float ageWave=t-arrival;
                float load=smooth(5.08f,5.43f,t);
                float clampIn=load*gauss((ageWave-.08f)/.24f);
                float sprung=load*smooth(.015f,.79f,ageWave);
                float lever=.19f+.81f*smooth(.02f,.98f,abs(freeEdge)*.70f+abs(ca)*.58f);
                V across=unit(V(cos(theta),sin(theta),0));
                V tangent(-across.y,across.x,0);
                float curl=sprung*(.39f+.27f*abs(bank))*lever;
                V pivot=across*(1.02f+.15f*sa)+V(0,0,-1.3f+1.65f*bank);
                V arm=pos-pivot;
                float bend=(bank>0?1.f:-1.f)*curl;
                pos=pivot+arm*cos(bend)+cross(tangent,arm)*sin(bend)+tangent*(dot(tangent,arm)*(1-cos(bend)));
                pos+=across*lever*(.83f*sprung-.75f*clampIn)+V(0,0,bank*lever*(1.39f*sprung-.61f*clampIn));
                // The massive lower attachment resists the lateral excursion.
                // Its outer end rolls while the shoulder keeps its bearing.
                float tether=smooth(-.55f,-2.55f,shoulder.y)*smooth(-.30f,1.95f,shoulder.z);
                pos.y=lerp(pos.y,shoulder.y,.95f*tether);
                pos.x=lerp(pos.x,shoulder.x,.49f*tether);
            }
            hot=gauss((age-.23f*sa-.07f*warp)/.22f)+.53f*peel*sq(freeEdge)+.83f*gauss((t-5.27f-.18f*bank-.17f*ca)/.27f);
            aged=zip*(.19f+.53f*peel+.15f*fjord);
            strain=pinch*gauss((a-.68f)/.42f)+peel*(.45f+.55f*sq(freeEdge));
        } else if(s.variant==1) {
            // A jagged small circle divides the mesh into an advecting cap and
            // a recoiling reservoir. Both share coordinates until release.
            float fault=boundary(p),delta=a-fault,edge=gauss(delta/.36f);
            float rel=smooth(-.08f+.13f*sin(p),.95f+.13f*sin(p),age);
            float drift=max(0.f,age)*smooth(-.07f,.87f,age);
            float plunge=draw*(1-rel);
            float rad=sa*(1+.15f*plunge*edge),z=ca-.33f*plunge*gauss(a/.68f);
            if(piece==0){
                rad*=1+.42f*rel+drift*(.19f+.14f*warp);
                z+=(.93f+.37f*ca)*drift+.47f*rel*sin(2*p+4*a)*sa;
                z+=rel*(.55f*cos(p+.4f)*sa+.29f*warp*edge);
                theta+=drift*(.38f*ca+.16f*warp);rad+=rel*.12f*edge*sin(11*p+3*a);
            } else {
                rad*=1-.26f*rel*edge;z-=.25f*rel+.25f*drift;
                z+=rel*edge*(.25f*sin(3*p-.45f*t)+.20f*sin(6*p+a));
                rad+=rel*.16f*warp*edge;
            }
            rad+=h*sa*(1+edge*rel*2)+ripple*(.16f+rel);
            z+=h*ca*(1+rel*edge*5);
            pos=rz(ry(V(rad*cos(theta),rad*sin(theta),z),1.47f),.145f);
            hot=gauss((age-.14f*sin(p))/.20f)*(.26f+.9f*edge)+edge*.85f*rel;
            aged=rel*(.26f+.35f*(piece==0)+.14f*sin(p+3*a));
            strain=edge*(plunge+rel);
        } else {
            // Differential shear pulls opposite latitudes into long curved arms.
            float k=smooth(-.04f,2.46f,age),ext=pow(abs(ca),1.54f);
            float pinch=draw*(1-smooth(-.04f,.46f,age));
            V d=restDirection(a,theta);
            float phase=.40f+3.62f*ext*k+.18f*t+.22f*sin(a*5)*k;
            float whip=smooth(1.44f,2.92f,age)*smooth(.08f,.85f,ca);
            float reach=ca*(1+3.29f*k*ext)+1.04f*whip;
            phase+=whip*.71f-.23f*k*ca;
            V axis(cos(phase),0,sin(phase)),side(-axis.z,0,axis.x);
            float whorl=sin(4*p+9*a+1.43f*sin(3*p-a));
            float width=1+.09f*pinch-.26f*k+.28f*k*ext+.67f*whip;
            pos=axis*(reach+h*ca)+side*(d.x*(width+h)+.12f*k*whorl*sa);
            pos.y=(d.y*(1-.72f*k)+k*(.21f*whorl+.45f*sin(7*a+.7f*t)))*sa+h*d.y;
            pos.y+=.28f*k*ca*ext+.11f*k*sa*sin(6*p+12*a+warp);
            hot=gauss((age-.46f*abs(ca))/.23f)*(.37f+.63f*sa)+.46f*k*ext;
            aged=k*(.56f+.28f*cos(5*a+p));
            strain=k*(.3f+.88f*ext)+pinch*.37f;
        }
        return {pos,strain,sat(aged),hot};
    }
};
