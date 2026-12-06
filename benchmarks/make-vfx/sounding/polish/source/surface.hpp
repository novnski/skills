#pragma once
#include "atlas.hpp"
#include "lace.hpp"
#include "gas.hpp"
#include "cut.hpp"

// Primitive corners carry the original fuel coordinate even across newly exposed
// rims. A single perspective-correct resolve shades the nearest opaque sample.
struct Vertex {V pos,n,screen;float u,v,strain,ember,impact,sky=1; V material;float section=0;};
struct GBuffer {V n,pos;float u,v,strain,ember,impact,sky=1; V material;float section=0;};
Vertex blendVertex(Vertex a,Vertex b,float f,const Shot& s){
    Vertex c{mix(a.pos,b.pos,f),mix(a.n,b.n,f),{},lerp(a.u,b.u,f),lerp(a.v,b.v,f),
             lerp(a.strain,b.strain,f),lerp(a.ember,b.ember,f),lerp(a.impact,b.impact,f),lerp(a.sky,b.sky,f)};
    c.material=mix(a.material,b.material,f); c.section=lerp(a.section,b.section,f);
    c.screen=s.project(c.pos);return c;
}
struct Surface {
    std::vector<std::vector<Vertex>> charts;
    std::vector<std::vector<Vertex>> undersides;
    int columns,rowsPerChart;
    Surface(const Shot& s,const Flow& flow) {
        int count=s.variant==0?5:(s.variant==1?2:1);
        columns=s.variant==0?68:300; rowsPerChart=s.variant==1?84:160;
        for(int chart=0;chart<count;chart++){
            auto& grid=charts.emplace_back((columns+1)*(rowsPerChart+1));
            rows(rowsPerChart+1,[&](int j){for(int i=0;i<=columns;i++){
                float u=float(i)/columns,v=float(j)/rowsPerChart;
                if(s.closeRepair()>0){
                    float rimNoise=fbm(V(u*16,chart*3.7f,v*12));
                    float bite=.036f*smooth(.36f,.70f,rimNoise)*s.closeRepair();
                    v+=bite*(smooth(.085f,0,v)-smooth(.915f,1,v));
                    u+=bite*.65f*(smooth(.09f,0,u)-smooth(.91f,1,u));
                }
                if(s.variant==0)u=(chart+u)/5;
                float a=PI*v;
                if(s.variant==0)u+=splitWarp(a)/TAU;
                float p=TAU*u;
                if(s.variant==1)a=chart==0?v*boundary(p):lerp(boundary(p),PI,v);
                auto f=flow.eval(a,p,0,chart);
                grid[j*(columns+1)+i]={f.pos,{},s.project(f.pos),u,a/PI,f.strain,f.ember,f.impact};
                if(s.closeRepair()>0)grid[j*(columns+1)+i].material=Flow(s,1.81f).eval(a,p,0,chart).pos;
            }});
            rows(rowsPerChart+1,[&](int j){for(int i=0;i<=columns;i++){
                int jj=std::clamp(j,1,rowsPerChart-1);
                V du=grid[jj*(columns+1)+min(i+1,columns)].pos-grid[jj*(columns+1)+max(0,i-1)].pos;
                V dv=grid[min(j+1,rowsPerChart)*(columns+1)+i].pos-grid[max(0,j-1)*(columns+1)+i].pos;
                grid[j*(columns+1)+i].n=unit(cross(dv,du));
            }});
        }

        // The folds see one another across the opening. Approximate diffuse
        // visibility from a sparse quadrature of oriented world-space patches.
        if(flow.age>-.35f){
            struct Patch{V pos,n;float area;};
            std::vector<Patch> patches;
            int deltaU=s.variant==0?7:14,deltaV=10;
            for(auto& grid:charts)for(int j=deltaV/2;j<rowsPerChart-deltaV/2;j+=deltaV)
            for(int i=deltaU/2;i<columns-deltaU/2;i+=deltaU){
                int k=j*(columns+1)+i;
                V e=grid[k+deltaU/2].pos-grid[k-deltaU/2].pos;
                V f=grid[k+deltaV/2*(columns+1)].pos-grid[k-deltaV/2*(columns+1)].pos;
                patches.push_back({grid[k].pos,grid[k].n,len(cross(e,f))});
            }
            for(auto& grid:charts)rows(rowsPerChart+1,[&](int j){for(int i=0;i<=columns;i++){
                auto& v=grid[j*(columns+1)+i];
                V n=dot(v.n,s.eye-v.pos)>0?v.n:-v.n;
                float coverage=0;
                for(const auto& b:patches){
                    V d=b.pos-v.pos;
                    float d2=dot(d,d)+.0012f;
                    coverage+=b.area*max(0.f,dot(n,d))*abs(dot(b.n,d))/(d2*(d2+.73f*b.area));
                }
                v.sky=exp(-.86f*coverage*smooth(-.35f,.26f,flow.age));
            }});
        }
        // Skin, a mottled insulating core and four cut faces per petal.
        // The inner face and the front share the original pore map.
        float strength=s.closeRepair();
        if(strength>0)for(const auto& face:charts){
            auto& inside=undersides.emplace_back(face);
            for(auto& v:inside){
                V p=v.material;
                float fold=.5f+.5f*sin(5.2f*p.x+3.7f*p.y+2.6f*sin(2.8f*p.z));
                float pocket=fbm(p*6.5f+V(4,2,8));
                float thick=.012f+.025f*fold+.040f*smooth(.32f,.66f,pocket);
                v.pos=v.pos-v.n*(thick*strength);
                v.screen=s.project(v.pos);v.section=1;
            }
        }
    }
    void paint(Plate& plate,const Shot& s,const Atlas& atlas,const Lace& lace,const GasTexture& gas,const ConvectionCells& cells)const{
        std::vector<GBuffer> g(s.w*s.h);
        auto band=[&](int bandIndex) {
            int lower=bandIndex*s.h/2,upper=(bandIndex+1)*s.h/2-1;
            auto draw=[&](const Vertex& a,const Vertex& b,const Vertex& c){
                V e=b.screen-a.screen,f=c.screen-a.screen;
                float det=e.x*f.y-e.y*f.x;if(abs(det)<.00001f)return;
                int x0=max(0,(int)std::ceil(min({a.screen.x,b.screen.x,c.screen.x})-.5f));
                int x1=min(s.w-1,(int)std::floor(max({a.screen.x,b.screen.x,c.screen.x})-.5f));
                int y0=max(lower,(int)std::ceil(min({a.screen.y,b.screen.y,c.screen.y})-.5f));
                int y1=min(upper,(int)std::floor(max({a.screen.y,b.screen.y,c.screen.y})-.5f));
                float az=1/a.screen.z,bz=1/b.screen.z,cz=1/c.screen.z;
                for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
                    float dx=x+.5f-a.screen.x,dy=y+.5f-a.screen.y;
                    float B=(dx*f.y-dy*f.x)/det,C=(e.x*dy-e.y*dx)/det,A=1-B-C;
                    if(min({A,B,C})<-.00001f)continue;
                    float z=1/(az*A+bz*B+cz*C);int k=y*s.w+x;
                    if(z>=plate.depth[k])continue;
                    A*=az*z;B*=bz*z;C*=cz*z;
                    float u=a.u*A+b.u*B+c.u*C,v=a.v*A+b.v*B+c.v*C;
                    float strain=a.strain*A+b.strain*B+c.strain*C;
                    float ember=a.ember*A+b.ember*B+c.ember*C;
                    if(ember>.067f) {
                        const auto skin=atlas.sample(u,v);
                        float lat=PI*v,lon=TAU*u;
                        float seam=0;
                        if(s.variant==0){
                            float side=frac((lon-splitWarp(lat))*5/TAU);
                            seam=exp(-6*min(side,1-side))+.50f*pow(abs(cos(lat)),6.f);
                        }else if(s.variant==1)seam=gauss((lat-boundary(lon))/.32f)+.28f*pow(abs(cos(lat)),4.f);
                        else seam=.27f+.54f*pow(abs(cos(lat)),2.5f);
                        // Heat burns holes through low-density patches first. The atlas
                        // is shared by both faces so parallax through a pore is real.
                        float thin=skin.slag+.24f*(skin.grit-.5f)-.049f*skin.fault;
                        if(thin> .79f-ember*(.17f+.31f*seam+.047f*strain))continue;
                    }
                    g[k]={a.n*A+b.n*B+c.n*C,a.pos*A+b.pos*B+c.pos*C,
                        a.u*A+b.u*B+c.u*C,a.v*A+b.v*B+c.v*C,
                        a.strain*A+b.strain*B+c.strain*C,a.ember*A+b.ember*B+c.ember*C,a.impact*A+b.impact*B+c.impact*C,a.sky*A+b.sky*B+c.sky*C,a.material*A+b.material*B+c.material*C,
                        a.section*A+b.section*B+c.section*C};
                    plate.depth[k]=z;
                }
            };
            const float clip=.065f;
            auto tri=[&](const Vertex& a,const Vertex& b,const Vertex& c){
                if(min({a.screen.z,b.screen.z,c.screen.z})>=clip){draw(a,b,c);return;}
                if(max({a.screen.z,b.screen.z,c.screen.z})<=clip)return;
                Vertex clipPoly[4]; const Vertex* corners[]={&a,&b,&c};int n=0;
                for(int i=0;i<3;i++){
                    const Vertex& p=*corners[i],&q=*corners[(i+1)%3];
                    if(p.screen.z>=clip)clipPoly[n++]=p;
                    if((p.screen.z>=clip)!=(q.screen.z>=clip))
                        clipPoly[n++]=blendVertex(p,q,(clip-p.screen.z)/(q.screen.z-p.screen.z),s);
                }
                for(int i=1;i<n-1;i++)draw(clipPoly[0],clipPoly[i],clipPoly[i+1]);
            };
            auto sheet=[&](const std::vector<Vertex>& grid){
                for(int j=0;j<rowsPerChart;j++)for(int i=0;i<columns;i++){
                    int k=j*(columns+1)+i;
                    tri(grid[k],grid[k+1],grid[k+columns+1]);tri(grid[k+1],grid[k+columns+2],grid[k+columns+1]);
                }
            };
            for(size_t chart=0;chart<charts.size();chart++){
                const auto& skin=charts[chart];sheet(skin);
                if(undersides.empty())continue;
                const auto& core=undersides[chart];sheet(core);
                auto cut=[&](int i,int j){
                    tri(skin[i],core[i],skin[j]);tri(skin[j],core[i],core[j]);
                };
                for(int j=0;j<rowsPerChart;j++)for(int end:{0,columns}){
                    int k=j*(columns+1)+end;cut(k,k+columns+1);
                }
                for(int i=0;i<columns;i++)for(int end:{0,rowsPerChart}){
                    int k=end*(columns+1)+i;cut(k,k+1);
                }
            }
        };
        std::thread worker([&]{band(1);});band(0);worker.join();
        rows(s.h,[&](int y){for(int x=0;x<s.w;x++){
            int k=y*s.w+x;if(plate.depth[k]>99999)continue;
            auto v=g[k];
            float a=v.v*PI,p=v.u*TAU;
            auto tex=atlas.sample(v.u+.003f*s.clock*sin(a)+.0035f*sin(7*p+10*a-.83f*s.clock),
                                  v.v+.004f*sin(3*p+6*a-.71f*s.clock)*sin(a));
            V n=unit(v.n),eye=unit(s.eye-v.pos);
            float face=abs(dot(n,eye)),limb=pow(1-sat(face),2.6f);
            V lightDir=unit(V(-.62f,.72f,.40f));
            float rake=sat(.29f+.76f*dot(n,lightDir));
            float spot=min(sq((a-.72f)/.16f)+sq(angleDiff(p,2.59f)/.39f),
                           sq((a-.87f)/.11f)+sq(angleDiff(p,2.98f)/.25f));
            spot+=.51f*(tex.grit-.5f);
            float shadow=1-.87f*(1-smooth(.10f,1.23f,spot));
            V fire=tex.fire*V(1.26f,.81f,.69f)*shadow*(.25f+.75f*sqrt(face))*(.28f+1.18f*rake);
            fire+=V(1.6f,.30f,.037f)*gauss((spot-1.05f)/.26f)*tex.fault;
            float ore=smooth(.33f,.64f,tex.slag),age=v.ember;
            float cold=sat(age*(.51f+1.61f*ore));
            float groove=.5f+.5f*sin(42*a+11*tex.slag+3*sin(4*p+5*a));
            V refl=n*(2*dot(eye,n))-eye;
            float lobe=gauss((refl.y+.23f*refl.x-.52f+.23f*(tex.grit-.5f))/.28f);
            V basalt=mix(V(.010f,.004f,.009f),V(.032f,.042f,.066f),ore)
                     *(.26f+.87f*rake)*(.67f+.50f*groove);
            basalt+=V(.10f,.22f,.29f)*(lobe*(.18f+.80f*tex.grit)+limb*.45f);
            V fuel=mix(fire,basalt,cold);
            float crust=smooth(.32f,.63f,tex.grit)*(.19f+1.33f*smooth(.36f,.64f,tex.slag));
            float ridge=pow(tex.fault,1.65f)*(.12f+.48f*ore+.61f*tex.grit)*crust;
            float ripple=sin(232*tex.slag+18*tex.grit+5*sin(5*p+9*a));
            fuel+=V(.47f,.105f,.053f)*pow(.5f+.5f*ripple,3.f)*age*(.17f+.76f*crust);
            fuel+=V(.068f,.098f,.108f)*age*tex.grit*tex.grit*(.21f+.79f*lobe);

            float fault=gauss((tex.slag+.058f*sin(3*p+5*a)-.50f)/.052f);
            float fissure=(.16f+.87f*ridge)*fault;
            fuel+=V(2.33f,.58f,.128f)*ridge*(.10f+v.strain*.67f+1.37f*v.impact);
            fuel+=V(1.05f,.25f,.052f)*fissure*(v.strain*.38f+.84f*v.impact);
            fuel+=V(1.28f,.29f,.060f)*limb*(.31f+.66f*v.impact);
            float retained=.11f+.89f*v.sky;
            float depression=.5f+.5f*cos(2.6f*p-2.2f*a+.53f*s.clock);
            fuel=fuel*(retained*(1-.37f*age*depression))+
                V(.044f,.088f,.125f)*(age*ore*(.21f+.79f*lobe)*(1-.66f*v.sky));
            // Fuel is exposed under the insulating crust as the fault passes.
            // The moving ridges continue into the lifted strata.
            V silk=lace.at(v.u+.018f*sin(a*4+.66f*s.clock)+.005f*s.clock,
                           v.v+.013f*sin(p*5-s.clock*.49f)*sin(a));
            float burn=smooth(.10f,.54f,age);
            float islands=smooth(.27f,.74f,silk.x+.18f*(tex.grit-.5f));
            fuel=fuel*(1-burn*(.17f+.36f*(1-islands)));
            fuel+=V(.89f,.084f,.033f)*(burn*silk.x*silk.x*.65f);
            V hotGlass=mix(V(1.8f,.17f,.044f),V(6.9f,2.96f,.78f),silk.z*islands);
            fuel+=hotGlass*(burn*silk.y*(.035f+1.22f*islands)*(.38f+.85f*v.strain+.60f*limb));
            float crossing=smooth(1.40f,1.93f,s.clock)*smooth(4.35f,3.67f,s.clock);
            if(crossing>0){
                V c=convection(gas,v.pos,v.u,v.v,s.clock,0);
                float fireline=c.y*(.17f+1.18f*c.x)+.21f*c.z*c.x;
                fuel=fuel*(1-.49f*crossing*(1-c.x));
                fuel+=mix(V(1.7f,.076f,.018f),V(5.5f,2.05f,.42f),c.x*c.x)*
                      (crossing*burn*fireline*(.37f+.65f*islands));
            }
            float repair=s.closeRepair();
            if(repair>0){
                // The cooled underside absorbs overlapping light. The seam
                // exposes an intermittently white-hot middle beneath a dark rind.
                float section=sat(v.section);
                V cell=cells.at(v.material,n,s.clock);
                float islet=smooth(.23f,.79f,cell.x);
                float soot=smooth(.28f,.85f,islet-.23f*cell.z);

                int piece=min(4,int(5*frac(v.u-splitWarp(a)/TAU)));
                float mantle=piece==0||piece==3?.63f:.93f;
                auto cloud=gas.at(v.material*87.f+V(23,61,8));
                auto fines=gas.at(v.material*313.f+V(17*cloud.dust,21,46));
                float furnace=smooth(.36f,.64f,.65f*cloud.dust+.35f*cell.x);
                float crumb=smooth(.35f,.68f,fines.dust+.12f*(cell.z-.2f));
                float scar=cell.y*(.27f+.73f*crumb)+.15f*fines.ridge;
                // The broad temperature basins give individual hot fronts
                // room to read. Deep material keeps its original light model.
                auto basin=gas.at(v.material*29.f+V(46,37,12));
                float basinHeat=smooth(.39f,.625f,basin.dust+.056f*(cell.x-.5f));
                float pocket=smooth(.38f,.63f,cloud.dust+.14f*(cell.x-.5f));
                float active=(.16f+.84f*basinHeat)*(.24f+.76f*pocket);
                float power=.040f+.19f*islet+.27f*furnace+.31f*scar;
                float incident=sqrt(min(1.6f,.06f+.72f*fuel.x));
                V body=fuel*(.22f+.18f*soot)+mix(V(.47f,.044f,.028f),V(1.24f,.232f,.067f),basinHeat)*
                        (power*incident*(.46f+.54f*rake)*(.67f+.33f*cell.z));
                float flame=smooth(.18f,.71f,scar)*(.19f+.81f*furnace);
                float upwell=pow(smooth(.28f,.79f,cell.y),1.55f)*active;
                body+=V(2.30f,.64f,.13f)*(upwell*(.34f+incident));
                body+=mix(V(.80f,.061f,.012f),V(3.42f,1.18f,.27f),flame)*
                      (flame*(.23f+incident)*mantle*active);
                body=body*((.72f+.28f*mantle)*(1-section*(.52f+.13f*(1-islet))));
                float bandMid=.48f+.17f*(2*cell.x-1)+.06f*sin(31*v.material.y);
                float core=gauss((section-bandMid)/(.12f+.15f*cloud.dust));
                body+=V(2.35f,.49f,.071f)*(core*(.08f+.82f*furnace+.64f*flame));
                float nearest=smooth(3.15f,1.48f,plate.depth[k]);
                float faceWeight=.20f+.80f*nearest;
                float inCut=4*section*(1-section);
                repair*=max(faceWeight,inCut);
                fuel=mix(fuel,body,repair);
            }
            plate.light[k]=fuel;
        }});
    }
};
