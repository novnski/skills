#include "medium.hpp"
#include "membranes.hpp"
#include "veil.hpp"
#include "plume.hpp"
#include "currents.hpp"
#include "cinders.hpp"
#include "eddies.hpp"
#include <chrono>
#include <filesystem>
#include <iostream>
#include <iomanip>
struct Glow {
    std::vector<Image> levels;
    Glow(const Plate& p){
        levels.reserve(7);levels.emplace_back(p.w/3,p.h/3);
        Image& a=levels.front();
        rows(a.h,[&](int y){for(int x=0;x<a.w;x++){
            V c;for(int j=0;j<3;j++)for(int i=0;i<3;i++){
                V q=p.light[(y*3+j)*p.w+x*3+i];c+=q*(.11111f*smooth(.16f,1.12f,q.x));
            }a.pix[y*a.w+x]=c;
        }});
        for(int k=0;k<7;k++){
            if(k){const Image& b=levels[k-1];levels.emplace_back(max(1,b.w/2),max(1,b.h/2));
                Image& dest=levels.back();rows(dest.h,[&](int y){for(int x=0;x<dest.w;x++)dest.pix[y*dest.w+x]=b.sample((x+.5f)*b.w/dest.w-.5f,(y+.5f)*b.h/dest.h-.5f);});}
            blur(levels[k]);
        }
        for(int k=5;k>=0;k--){
            Image& b=levels[k];const Image& prev=levels[k+1];
            rows(b.h,[&](int y){for(int x=0;x<b.w;x++)b.pix[y*b.w+x]+=prev.sample((x+.5f)*prev.w/b.w-.5f,(y+.5f)*prev.h/b.h-.5f)*1.11f;});
        }
    }
    V at(float x,float y,int w,int h)const{const auto& a=levels[0];return a.sample((x+.5f)*a.w/w-.5f,(y+.5f)*a.h/h-.5f)*.065f;}
};

void render(const Shot& s,const Atlas& atlas,const Lace& lace,const GasTexture& gas,const ConvectionCells& cells,const Magnetism& magnet,
            const Ejecta& matter,const Cinders& chips,const Eddies& fray,const Currents& currents,const Veil& veil,const Plume& plume,const std::string& path,const std::string& pass) {
    Plate plate(s.w,s.h);Flow flow(s);
    if(s.closeRepair()>0)plate.prepareVeil();
    bool isolated=pass=="source"||pass=="depth"||pass=="ejecta";
    if(!isolated){
        Medium medium(s,gas);
        rows(s.h,[&](int y){for(int x=0;x<s.w;x++){
            plate.light[y*s.w+x]=medium.sky.sample((x+.5f)*medium.w/s.w-.5f,(y+.5f)*medium.h/s.h-.5f);
        }});
        distantStars(plate,s);
        if(pass=="beauty")Surface(s,flow).paint(plate,s,atlas,lace,gas,cells);
        Membranes layers{s,plate,lace,gas}; layers.exhaust();
        currents.paint(s,plate);veil.paint(s,plate);
        if(pass=="beauty"){layers.skin(flow);fray.paint(s,flow,plate);magnet.paint(flow,plate);matter.paint(s,flow,plate);plume.paint(s,plate);chips.paint(s,plate);}
        medium.finish(plate);
    }else{
        Surface(s,flow).paint(plate,s,atlas,lace,gas,cells);
        if(pass=="source"){Membranes{s,plate,lace,gas}.skin(flow);fray.paint(s,flow,plate);magnet.paint(flow,plate);}
        if(pass=="ejecta"){
            std::fill(plate.light.begin(),plate.light.end(),V(0));
            matter.paint(s,flow,plate);plume.paint(s,plate);chips.paint(s,plate);
        }
    }
    Glow glow(plate);
    static std::array<float,65536> lut=[](){std::array<float,65536> values;for(int i=0;i<65536;i++)values[i]=255*display(i/4096.f);return values;}();
    std::vector<uint8_t> out(s.w*s.h*3);
    rows(s.h,[&](int j){for(int i=0;i<s.w;i++){
        int k=j*s.w+i;
        V c=(plate.light[k]+glow.at(i,j,s.w,s.h)*.83f)*(1-.073f*(sq((i+.5f)*2/s.w-1)+sq((j+.5f)*2/s.h-1)));
        float grain=(hash(index3(i,j,s.frame))-.5f)*1.18f;
        for(int l=0;l<3;l++){
            float val=l==0?c.x:(l==1?c.y:c.z);
            float byte=lut[std::clamp(int(val*4096+.5f),0,65535)]+grain;
            if(pass=="depth")byte=plate.depth[k]>=1e5?0:255/(1+.34f*plate.depth[k]);
            out[k*3+l]=uint8_t(std::clamp(int(byte+.5f),0,255));
        }
    }});
    pngFile(path,s.w,s.h,out);
}
int main(int argc,char** argv) {
    try{
        if(argc!=11)throw std::runtime_error("render scene.ini directory first last stride width height alternate_deg treatment beauty|source|field|depth|ejecta");
        Scene sc(argv[1]);std::filesystem::create_directories(argv[2]);
        int start=std::stoi(argv[3]),last=std::stoi(argv[4]),step=std::stoi(argv[5]);
        int w=std::stoi(argv[6]),h=std::stoi(argv[7]),v=std::stoi(argv[9]);float alt=std::stof(argv[8]);
        std::string pass=argv[10];
        if(step<1||last<start||w<24||h<24||v<0||v>2||(pass!="beauty"&&pass!="source"&&pass!="field"&&pass!="depth"&&pass!="ejecta"))
            throw std::runtime_error("Invalid frame, format, treatment or pass");
        Atlas atlas;Lace lace;GasTexture gas;ConvectionCells cells;Magnetism magnet(sc.get("seed"));
        Plume plume(Shot(sc,w,h,0,alt,v));Veil veil(sc.get("seed"),v);Ejecta ejecta(Shot(sc,w,h,0,alt,v));Cinders chips(Shot(sc,w,h,0,alt,v),ejecta);Eddies fray(sc.get("seed"));Currents currents(sc.get("seed"),v);
        for(int frame=start;frame<=last;frame+=step){
            auto begin=std::chrono::steady_clock::now();char name[64];std::snprintf(name,sizeof(name),"/f%04d.png",frame);
            Shot shot(sc,w,h,frame,alt,v);
            if(v==0&&alt==0)followDischarge(shot);
            render(shot,atlas,lace,gas,cells,magnet,ejecta,chips,fray,currents,veil,plume,std::string(argv[2])+name,pass);
            std::cout<<frame<<" "<<std::fixed<<std::setprecision(3)<<std::chrono::duration<double>(std::chrono::steady_clock::now()-begin).count()<<" s"<<std::endl;
        }
    }catch(const std::exception& e){std::cerr<<e.what()<<std::endl;return 1;}
}
