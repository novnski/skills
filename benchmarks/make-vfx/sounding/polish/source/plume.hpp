#pragma once
#include "flow.hpp"
#include "plate.hpp"
// A prominence becomes unbound in a finite train of parcels. Dates and source
// positions are baked at emission, then a coherent roll-up is evaluated at age.
// Render the cool envelope far to near, including matter behind the hot folds.
struct PlumeParcel {V origin,inherited;float birth,u,v,w,r,heat,density,phase;};
struct Splat {V q,c;float width,alpha,dx,dy;int kernel;};
V passageStream(V origin,V inherited,float age){
    float flight=age/(1+.055f*age);
    return origin+inherited*(.12f*flight)+V(.65f,-.075f,-2.58f)*flight+
        V(.112f,.065f,-.014f)*(flight*flight)+
        V(.26f*sin(1.85f*age),.39f*sin(2.21f*age),0)*smooth(0,.56f,age);
}
// Follow the same parcel that crosses the polar sightline. This constrains
// the eyeline during the turn even when the nearest wall goes behind the lens.
void followDischarge(Shot& shot){
    float follow=smooth(1.93f,2.63f,shot.clock)*(1-.89f*smooth(3.30f,4.44f,shot.clock));
    if(follow==0)return;
    float birth=shot.contact+.34f;
    V source=Flow(shot,birth).eval(.77f,2.65f,.04f).pos;
    V inherited=(source-Flow(shot,birth-.013f).eval(.77f,2.65f,.04f).pos)/.013f;
    V aim=passageStream(source,inherited,shot.clock-birth);
    V oldForward=shot.forward;
    V horizon=unit(cross(oldForward,V(0,1,0)));
    float roll=std::atan2(dot(shot.right,cross(horizon,oldForward)),dot(shot.right,horizon));
    shot.forward=unit(mix(oldForward,unit(aim-shot.eye),follow));
    horizon=unit(cross(shot.forward,V(0,1,0)));V up=cross(horizon,shot.forward);
    shot.right=horizon*cos(roll)+up*sin(roll);shot.up=cross(shot.right,shot.forward);
}
struct Plume {
    std::vector<PlumeParcel> parcels;
    Plume(const Shot& shot) {
        Rand rng{uint32_t(shot.seed+92827)};
        for(int stream=0;stream<385;stream++){
            int branch=stream%7;
            float off=rng.normal()*.54f,side=rng.normal()*.47f;
            float fiber=TAU*rng.next(),date=rng.next()*.15f,calibre=rng.next(),glow=rng.next();
            float phase=.55f*branch;
            for(int i=0;i<=131;i++){
                float u=sat((i+.86f*rng.signed1())/131.f);
                float age=.035f+date+(shot.variant==0?.93f:1.32f)*u;
                float k=sin(PI*u),roll=sin(6*u+phase)+.41f*sin(13*u+2*phase);
                float turb=fbm(V(u*11+phase,off+1.66f*roll,side*1.2f+4));
                float roar=fbm(V(u*27+2*roll,off*3+2*turb,side*2-.6f*roll));
                float v=off+.20f*(roar-.50f)+.31f*roll+.21f*sin(9*u+1.95f*off+phase)+.068f*sin(19*u+fiber);
                float w=side+.26f*cos(7*u+phase)+.30f*(roar-.5f);
                float a=.66f+.14f*v+.33f*u+.07f*sin(phase);
                float p=2.52f+.13f*w+.22f*u+.13f*sin(4*u+phase);
                if(shot.variant==1){p=.64f+.58f*phase+.23f*w+.29f*u;a=boundary(p)+.09f*v+.065f*sin(roll);}
                if(shot.variant==2){a=(branch<4?.49f:2.55f)+.21f*v+.26f*(u-.5f);p=1.18f+.72f*phase+.24f*w;}
                float birth=shot.contact+age;
                Flow source(shot,birth);
                float h=.018f+.041f*sq(sin(PI*u))+.012f*abs(v);
                V point=source.eval(a,p,h).pos;
                V vel=(point-Flow(shot,birth-.013f).eval(a,p,h).pos)/.013f;
                float pinch=pow(max(0.f,k),.39f);
                float density=pinch*(.14f+.86f*exp(-.83f*(v*v+w*w)))*(.28f+1.25f*roar);
                float heat=sat(.15f+.62f*glow+1.32f*(turb-.46f)+.80f*(roar-.48f));
                float size=.004f+.012f*pow(calibre,2.f)+.015f*(1-heat);
                parcels.push_back({point,vel,birth,u,v,w,size,heat,density,phase});
            }
        }
    }
    void paint(const Shot& shot,Plate& img)const {
        std::vector<Splat> splats;splats.reserve(parcels.size());
        float res=shot.h/720.f;
        int index=0;
        V previous;bool connected=false;
        for(const auto& p:parcels){
            if(index++%132==0)connected=false;
            float age=shot.clock-p.birth;if(age<=0){connected=false;continue;}
            float flight=age/(1+.055f*age),k=smooth(0,.56f,age);
            float roll=1.9f*age+.91f*p.phase+.78f*sin(p.u*6+p.phase)+1.66f*p.v;
            float swell=(.061f+.12f*flight)*k;
            V vortex=V(p.v*cos(roll)-p.w*sin(roll),p.v*sin(roll)+p.w*cos(roll),.55f*sin(roll+3*p.u))*swell;
            V q;
            if(shot.variant==0){
                // The front-pole arch emerges into the lee cavity. The camera
                // overtakes the tail before drawing level with its rolling head.
                q=passageStream(p.origin,p.inherited,age)+vortex;
            }else if(shot.variant==1){
                q=p.origin+p.inherited*(.46f*flight)+V(.87f,.085f,-.085f)*flight+
                    V(.26f,-.075f,.08f)*(flight*flight)+vortex*1.41f;
                q.y+=k*.42f*sin(1.57f*age+p.phase*.81f);
            }else{
                V dir=unit(V(p.origin.z,.12f*p.v,-p.origin.x));
                q=ry(p.origin+p.inherited*(.78f*flight)+dir*(.73f*flight),.38f*flight)+vortex;
                q.y+=k*(.17f+.17f*flight)*sin(2.17f*age+p.phase);
            }
            V screen=shot.project(q);if(screen.z<.12f){connected=false;continue;}
            float width=std::clamp(p.r*(.57f+.23f*flight)*shot.focal/screen.z,.44f*res,11.f*res);
            if(screen.x<-3*width||screen.y<-3*width||screen.x>img.w+3*width||screen.y>img.h+3*width){connected=false;continue;}
            float ignite=smooth(0,.19f,age),cycle=.5f+.5f*sin(7*p.u-1.6f*age+1.22f*p.phase);
            float thermal=p.heat+.17f*cycle-.046f*flight+.12f*sin(p.phase+4*p.v+7*p.u);
            V warm=mix(V(.012f,.003f,.009f),V(.71f,.071f,.026f),smooth(.27f,.66f,thermal));
            warm+=V(4.46f,1.96f,.82f)*pow(smooth(.55f,.99f,thermal),2.4f);
            V scatter=V(.053f,.069f,.110f)*(.53f+.48f*p.w);
            float density=(.065f+.28f*p.heat)*p.density*ignite*(.66f+.45f*cycle);
            // In the hotter interior a persistent fine core survives the
            // turbulent mixing. It bends through the same moving samples.
            if(connected && p.heat>.55f){
                float filament=smooth(.55f,.93f,p.heat)*p.density*ignite;
                img.strand(previous,screen,min(2.15f*res,max(.38f*res,width*.22f)),
                    V(1.84f,.48f,.14f)*(filament*(.15f+.59f*cycle)));
            }
            V tangent=connected?unit(V(screen.x-previous.x,screen.y-previous.y,0)):V(1,0,0);
            connected=true;previous=screen;
            splats.push_back({screen,warm+scatter,width,density,tangent.x,tangent.y,int(frac(p.phase*.37f+p.w*1.55f)*16)});
        }
        std::sort(splats.begin(),splats.end(),[](const Splat& a,const Splat& b){return a.q.z>b.q.z;});
        static std::array<float,1024> profile=[](){
            std::array<float,1024> a;for(int i=0;i<1024;i++)a[i]=exp(-float(i)/1023*4.5f);return a;
        }();
        // A textured anisotropic footprint for the close passage. The kernel
        // rotates with the projected stream and retains its local density knots.
        static auto kernels=[](){
            std::array<std::array<float,48*48>,16> k{};
            for(int v=0;v<16;v++)for(int y=0;y<48;y++)for(int x=0;x<48;x++){
                float u=(x+0.5f)/24-1,w=(y+0.5f)/24-1;
                float n=fbm(V(u*4.8f+v*3,w*2.7f+9,v+u+1.4f*w*w));
                float channel=exp(-sq((w+.24f*sin(3.6f*u+v)+1.2f*(n-.5f))/.32f));
                k[v][y*48+x]=exp(-3.9f*(u*u+w*w))*(.24f+1.6f*channel)*(.32f+.98f*n);
            }
            return k;
        }();
        for(auto& s:splats){
            float reach=(shot.variant==0?3.05f:2.9f)*s.width,inv=1023/(9*s.width*s.width);
            int top=max(0,int(s.q.y-reach)),bottom=min(img.h-1,int(s.q.y+reach));
            int left=max(0,int(s.q.x-reach)),right=min(img.w-1,int(s.q.x+reach));
            for(int y=top;y<=bottom;y++)for(int x=left;x<=right;x++){
                int k=y*img.w+x;if(img.depth[k]+.003f<s.q.z)continue;
                int d=int((sq(x+.5f-s.q.x)+sq(y+.5f-s.q.y))*inv);if(d>1023)continue;
                float density=profile[d];
                if(shot.variant==0){
                    float dx=(x+.5f-s.q.x)/reach,dy=(y+.5f-s.q.y)/reach;
                    float u=s.dx*dx+s.dy*dy,v=(-s.dy*dx+s.dx*dy)*2.2f;
                    if(abs(u)>=1||abs(v)>=1)continue;
                    density=kernels[s.kernel][min(47,int((v+1)*24))*48+min(47,int((u+1)*24))];
                }
                img.light[k]=mix(img.light[k],s.c,min(.95f,s.alpha*density*img.transmission(k,s.q.z)));
            }
        }
    }
};
