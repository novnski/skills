#include "flow.hpp"
#include <iomanip>
#include <iostream>
#include <vector>

// Camera clearance against all source triangles, including those later
// perforated by the fuel mask. Distances are in opening stellar radii.
float edgeDistance2(V p,V q){
    V d=q-p;
    V nearest=p+d*sat(-dot(p,d)/max(1e-20f,dot(d,d)));
    return dot(nearest,nearest);
}
float triangleDistance2(V a,V b,V c){
    V ab=b-a,ac=c-a,n=cross(ab,ac);
    float n2=dot(n,n);
    if(n2>1e-16f && dot(cross(ab,-a),n)>=0 && dot(cross(c-b,-b),n)>=0 && dot(cross(a-c,-c),n)>=0)
        return sq(dot(n,a))/n2;
    return min({edgeDistance2(a,b),edgeDistance2(b,c),edgeDistance2(c,a)});
}
int main(int argc,char** argv){
    if(argc!=2)return 1;
    Scene cfg(argv[1]);
    const int columns=68,rows=160;
    int at=-1,crossFrame=-1;float best=1e20f,lastZ=0;
    std::vector<V> grid((columns+1)*(rows+1));
    for(int frame=0;frame<456;frame++){
        Shot s(cfg,1920,1080,frame,0,0);Flow flow(s);
        if(frame&&s.eye.z<0&&lastZ>=0)crossFrame=frame;
        lastZ=s.eye.z;
        for(int chart=0;chart<5;chart++){
            for(int j=0;j<=rows;j++){
                float a=PI*(float(j)/rows);
                for(int i=0;i<=columns;i++){
                    float u=(chart+float(i)/columns)/5+splitWarp(a)/TAU;
                    grid[j*(columns+1)+i]=flow.eval(a,TAU*u,0,chart).pos-s.eye;
                }
            }
            for(int j=0;j<rows;j++)for(int i=0;i<columns;i++){
                int k=j*(columns+1)+i,n=k+columns+1;
                float d=min(triangleDistance2(grid[k],grid[k+1],grid[n]),
                            triangleDistance2(grid[k+1],grid[n+1],grid[n]));
                if(d<best){best=d;at=frame;}
            }
        }
    }
    std::cout<<std::setprecision(8)<<"{\n  \"sampled_camera_positions\":456,"
        <<"\n  \"first_frame_past_stellar_midplane\":"<<crossFrame
        <<",\n  \"closest_frame_to_unmasked_skin\":"<<at
        <<",\n  \"closest_distance_opening_radii\":"<<sqrt(best)
        <<",\n  \"measurement\":\"Minimum eye-to-triangle distance over the five transported source charts including triangles subsequently perforated by the material mask. Transparent gas is excluded.\"\n}\n";
}
