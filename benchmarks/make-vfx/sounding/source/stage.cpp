#include "plume.hpp"
#include "cinders.hpp"
#include <iomanip>
#include <iostream>
// Pan the discharge and returning pressure wave from their projected world
// positions. Save moving fragment positions to pick near misses for the mix.
int main(int argc,char**argv){
    if(argc!=3)return 1;
    Scene sc(argv[1]);std::ofstream fragments(argv[2]);
    Shot start(sc,1920,1080,0,0,0);Ejecta e(start);Cinders chips(start,e);
    std::cout<<"frame,time,plume_pan,plume_distance,echo_pan\n";
    fragments<<"frame,id,pan,screen_y,depth,distance\n";
    for(int n=0;n<456;n++){
        Shot s(sc,1920,1080,n,0,0);followDischarge(s);
        float birth=s.contact+.34f;
        V p=Flow(s,birth).eval(.77f,2.65f,.04f).pos;
        V velocity=(p-Flow(s,birth-.013f).eval(.77f,2.65f,.04f).pos)/.013f;
        V parcel=passageStream(p,velocity,max(0.f,s.clock-birth));
        V delta=parcel-s.eye;
        float v=std::clamp((5.26f-s.clock)/(s.clock<5.26f?.99f:1.18f),-1.f,1.f);
        float axial=v*(v>=0?10.05f:7.85f);
        V echo=V(.33f*axial,-.17f*axial,-axial-.55f);
        std::cout<<n<<","<<s.clock<<","<<dot(unit(delta),s.right)<<","<<len(delta)<<","<<dot(unit(echo-s.eye),s.right)<<"\n";
        for(int i=0;i<(int)chips.flakes.size();i+=3){
            const auto& f=chips.flakes[i];if(s.clock<f.path.birth)continue;
            V world=f.path.at(s.clock),q=s.project(world);
            if(q.z>.10f&&q.z<6&&q.x>0&&q.x<1920&&q.y>0&&q.y<1080)
                fragments<<n<<","<<i<<","<<q.x/960-1<<","<<q.y/1080<<","<<q.z<<","<<len(world-s.eye)<<"\n";
        }
    }
}
