// Compile against either the supplied or revised scene. Use the beauty
// renderer's tracking correction before measuring the final camera basis.
#include <plume.hpp>
#include <iomanip>
#include <iostream>
int main(int argc,char** argv){
    if(argc!=2)return 1;
    Scene scene(argv[1]);
    std::cout<<std::hexfloat;
    for(int i=0;i<456;i++){
        Shot shot(scene,1920,1080,i,0,0);
        followDischarge(shot);
        std::cout<<i<<" "<<shot.clock<<" "<<shot.focal;
        for(V v:{shot.eye,shot.forward,shot.right,shot.up})
            std::cout<<" "<<v.x<<" "<<v.y<<" "<<v.z;
        std::cout<<"\n";
    }
}
