#pragma once
#include "flow.hpp"
#include "lace.hpp"

// Thin emitting volume boundaries. Integrate line radiation on all visible
// folds, with perspective-correct coordinates and the opaque skin's z-buffer.
struct MembraneVertex { V p,q; float u,v,front,facet; };
struct Membranes {
    const Shot& s;
    Plate& plate;
    const Lace& lace;
    const GasTexture& gas;
    void triangle(const MembraneVertex& a,const MembraneVertex& b,const MembraneVertex& c,
                  int layer,int lo,int hi) const {
        if(min({a.q.z,b.q.z,c.q.z})<.075f)return;
        float dx=b.q.x-a.q.x,dy=b.q.y-a.q.y,ex=c.q.x-a.q.x,ey=c.q.y-a.q.y;
        float det=dx*ey-dy*ex;
        if(abs(det)<.0001f)return;
        int l=max(0,int(ceil(min({a.q.x,b.q.x,c.q.x})-.5f))),r=min(s.w-1,int(floor(max({a.q.x,b.q.x,c.q.x})-.5f)));
        int top=max(lo,int(ceil(min({a.q.y,b.q.y,c.q.y})-.5f))),bot=min(hi,int(floor(max({a.q.y,b.q.y,c.q.y})-.5f)));
        float za=1/a.q.z,zb=1/b.q.z,zc=1/c.q.z;
        for(int y=top;y<=bot;y++)for(int x=l;x<=r;x++){
            float X=x+.5f-a.q.x,Y=y+.5f-a.q.y;
            float B=(X*ey-Y*ex)/det,C=(dx*Y-dy*X)/det,A=1-B-C;
            if(min({A,B,C})<0)continue;
            float z=1/(A*za+B*zb+C*zc);
            int k=y*s.w+x;if(z>=plate.depth[k])continue;
            A*=za*z;B*=zb*z;C*=zc*z;
            float u=A*a.u+B*b.u+C*c.u,v=A*a.v+B*b.v+C*c.v;
            float receive=max(0.f,A*a.front+B*b.front+C*c.front);
            if(receive<.003f)continue;
            float path=A*a.facet+B*b.facet+C*c.facet;
            if(layer<3){
                float off=.011f*s.clock+.076f*layer;
                V m=lace.at(u+off+.021f*sin(13*v-.73f*s.clock+.74f*layer),
                             v+.018f*sin(TAU*u*3+.52f*s.clock+layer)*sin(v*PI));
                float pocket=smooth(.34f+.026f*layer,.82f,m.x+.15f*(m.z-.5f));
                V heat=mix(V(1.19f,.075f,.023f),V(5.4f,2.54f,.85f),
                           smooth(.40f,.79f,.62f*m.z+.38f*m.x));
                float crossing=smooth(1.40f,1.93f,s.clock)*smooth(4.35f,3.67f,s.clock);
                float repair=s.closeRepair();
                if(repair>0){
                    int parent=min(4,int(frac(u-splitWarp(v*PI)/TAU)*5));
                    float deep=smooth(1.2f,4.3f,z);
                    float keep=(parent==0||parent==3?.43f:.74f)-.33f*deep;
                    if(z<plate.veilDepth[k] && pocket>.07f){
                        plate.veilDepth[k]=z;
                        plate.veilTransmission[k]=1-repair*pocket*(.29f+.47f*path);
                    }
                    receive*=lerp(1.f,keep,repair);
                }
                if(crossing>0){
                    V world=a.p*A+b.p*B+c.p*C;
                    V cell=convection(gas,world,u,v,s.clock,layer+1);
                    float curl=pocket*cell.x*cell.x*(.18f+1.45f*cell.y+.29f*cell.z);
                    plate.light[k]+=mix(V(2.45f,.153f,.048f),V(6.0f,3.33f,1.39f),cell.x*cell.z)*
                            (receive*crossing*curl*(.26f+.86f*path));
                }
                plate.light[k]+=heat*((1-.47f*smooth(3.35f,4.85f,s.clock))*receive*(.27f+.92f*path)*pocket*
                    (.051f+.72f*m.y+.12f*m.z)/(1+.47f*layer));
            }else{
                float sign=layer==3?1.f:-1.f;
                V m=lace.at(u+.053f*sign+.024f*v-.009f*s.clock,
                            v+.026f*sin(13*u+sign+s.clock*.44f)*sin(PI*v));
                float arch=smooth(.11f,.89f,v);
                float pocket=smooth(.30f,.76f,m.x+.14f*(m.z-.5f));
                float ribs=gauss((frac(4.3f*v+.51f*sin(TAU*u*2+5*v+sign)+.68f*m.x)-.52f)/.106f);
                float edge=pow(max(0.f,path),2.5f);
                float bright=receive*(.16f+.63f*pocket+1.23f*edge)*
                    (.035f+.17f*m.x+.87f*m.y*pocket+.31f*ribs*pocket);
                // A warm core in the flow, a green-white limb and a deeper
                // cobalt extinction trough just inside the ionization front.
                V cool=mix(V(.012f,.151f,.35f),V(.18f,.72f,.91f),arch*.54f+.46f*m.x);
                V gas=mix(V(1.45f,.29f,.077f),cool,smooth(.02f,.67f,v+.21f*(m.x-.5f)));
                gas+=V(.50f,.88f,.87f)*(edge*(.28f+m.z));
                // Ionized gas re-radiates as the reflected compression sweeps
                // down the near cavity, through the waist, and out the far lip.
                float phase=5.26f-sign*v*(sign>0?.99f:1.18f)+.14f*(m.x-.5f)+.078f*sin(TAU*u*2+4*v);
                float elapsed=s.clock-phase;
                float returnFront=gauss(elapsed/.16f);
                float tail=smooth(-.06f,.34f,elapsed)*exp(-max(0.f,elapsed)*.68f);
                V returning=mix(V(1.35f,.105f,.11f),V(4.24f,2.35f,1.29f),
                                smooth(.37f,.83f,.49f*m.z+.51f*edge));
                float hot=returnFront*(.34f+2.9f*pocket*(.15f+m.y)+.81f*edge);
                gas=mix(gas,gas*.47f+V(.51f,.071f,.079f)*(.35f+1.2f*edge),tail*.86f);
                plate.light[k]+=(gas*bright+returning*(receive*hot*(.13f+.44f*edge+.36f*ribs)));

            }
        }
    }
    template<class F> void mesh(int nu,int nv,int layer,F position) const {
        std::vector<MembraneVertex> g((nu+1)*(nv+1));
        rows(nv+1,[&](int j){for(int i=0;i<=nu;i++){
            auto &a=g[j*(nu+1)+i];position(float(i)/nu,float(j)/nv,a);
            a.q=s.project(a.p);
        }});
        rows(nv+1,[&](int j){for(int i=0;i<=nu;i++){
            auto& a=g[j*(nu+1)+i];
            V du=g[j*(nu+1)+min(nu,i+1)].p-g[j*(nu+1)+max(0,i-1)].p;
            V dv=g[min(nv,j+1)*(nu+1)+i].p-g[max(0,j-1)*(nu+1)+i].p;
            a.facet=1-abs(dot(unit(cross(du,dv)),unit(s.eye-a.p)));
        }});
        rows(2,[&](int band){int lo=band*s.h/2,hi=(band+1)*s.h/2-1;
            for(int j=0;j<nv;j++)for(int i=0;i<nu;i++){
                int k=j*(nu+1)+i,n=k+nu+1;
                triangle(g[k],g[k+1],g[n],layer,lo,hi);
                triangle(g[n],g[k+1],g[n+1],layer,lo,hi);
            }
        });
    }
    void skin(const Flow& flow)const {
        float open=smooth(.12f,1.49f,flow.age);
        if(open<.001f)return;
        for(int h=0;h<3;h++)for(int chart=0;chart<5;chart++){
            mesh(37,91,h,[&](float x,float v,MembraneVertex& m){
                float a=PI*v,u=(chart+x)/5+splitWarp(a)/TAU,p=TAU*u;
                float braid=sin(3*p+8*a+.53f*s.clock+h)+.48f*sin(9*p-11*a+.41f*s.clock);
                float height=(.029f+.070f*h+.047f*(1+braid))*(1+.31f*sin(11*a+p+h));
                auto parcel=flow.eval(a,p,height*open,chart);
                m.p=parcel.pos;m.u=u;m.v=v;
                float arc=.5f+.5f*sin(2*p+7*a+.60f*braid+.42f*s.clock+h);
                m.front=open*(.26f+.74f*arc)*(.45f+.61f*parcel.strain);
            });
        }
    }
    void exhaust()const {
        float age=s.clock-s.contact;
        if(age<.26f)return;
        for(int pole=0;pole<2;pole++){
            float sign=pole==0?1.f:-1.f;
            mesh(146,100,3+pole,[&](float u,float v,MembraneVertex& m){
                float a=TAU*u;
                float len=pole==0?10.05f:7.85f;
                float corr=.39f*sin(3*a+4*v+sign)+.24f*sin(7*a-5*v)+.12f*sin(15*a+6*v);
                float ripple=.63f*sin(8*v+2*a+1.55f*sin(3*a+5*v))+.37f*sin(19*v-3*a+corr);
                float curl=sin(PI*v*.72f),lobe=pow(max(.0001f,curl),1.41f);
                float distance=.43f+len*v*(1+.084f*corr+.015f*ripple);
                float radius=.94f+(3.10f+1.14f*corr)*lobe+(.30f+.49f*v)*ripple;
                float wave=.65f+max(0.f,age)*s.speed;
                float d=sqrt(distance*distance+radius*radius);
                float arrival=wave*(.98f+.045f*corr)-d;
                float wake=smooth(-.13f,1.17f,arrival);
                float flare=gauss((arrival-.36f)/.85f);
                float after=max(0.f,arrival)/s.speed;
                radius+=wake*(.21f+.25f*ripple+.18f*after+.19f*sin(2.7f*after+4*v+3*a));
                if(s.variant==0 && s.clock>5.08f){
                    float arrive=5.26f-sign*v*(sign>0?.99f:1.18f)+.078f*sin(2*a+4*v);
                    float time=s.clock-arrive;
                    float engage=smooth(5.08f,5.42f,s.clock);
                    float pinch=gauss((time-.08f)/.23f);
                    float rebound=smooth(.04f,.61f,time);
                    float hinge=(.50f+.50f*cos(2*a-1.8f*v+sign));
                    radius+=engage*(1.10f*rebound*hinge*(1-.38f*v)
                              -(.70f+.76f*hinge)*pinch*(.32f+.68f*v));
                    distance+=engage*(.54f*rebound-.40f*pinch)*hinge;
                }
                float twist=a+.45f*sign*v+.092f*ripple+.06f*wake*sin(2*a+after);
                float lateral=.33f*distance+.66f*sin(v*4.4f+sign)*v;
                m.p=V(sign*lateral+radius*cos(twist),-.17f*distance*sign+radius*sin(twist)*(.87f+.10f*v),
                      -sign*distance+.25f*radius*cos(twist)) + V(-.3f,0,-.55f);
                float torn=smooth(1.015f,.83f,v+.052f*corr+.027f*ripple);
                float reheat=.46f+.54f*sq(.5f+.5f*cos(5*v+2*a-.85f*after));
                m.u=u;m.v=v;
                m.front=torn*smooth(.02f,.28f,v)*(.82f*flare+1.12f*wake*reheat)*
                          smooth(.28f,1.93f,age);
            });
        }
    }
};
