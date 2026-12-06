#pragma once
#include <thread>
#include <png.h>
#include <cstdio>
#include "plate.hpp"
template<typename F> void rows(int height,F run){
    std::thread other([&]{for(int y=1;y<height;y+=2)run(y);});
    for(int y=0;y<height;y+=2)run(y);
    other.join();
}
struct Image{
    int w,h;std::vector<V> pix;
    Image(int width,int height):w(width),h(height),pix(w*h){}
    V read(int x,int y)const{return pix[std::clamp(y,0,h-1)*w+std::clamp(x,0,w-1)];}
    V sample(float x,float y)const{
        int i=std::floor(x),j=std::floor(y);
        return mix(mix(read(i,j),read(i+1,j),x-i),mix(read(i,j+1),read(i+1,j+1),x-i),y-j);
    }
};
void blur(Image& a){
    Image b(a.w,a.h);
    const std::array<float,5> g={.06136f,.24477f,.38774f,.24477f,.06136f};
    rows(a.h,[&](int y){for(int x=0;x<a.w;x++)for(int i=-2;i<=2;i++)b.pix[y*a.w+x]+=a.read(x+i,y)*g[i+2];});
    rows(a.h,[&](int y){for(int x=0;x<a.w;x++){V v;for(int i=-2;i<=2;i++)v+=b.read(x,y+i)*g[i+2];a.pix[y*a.w+x]=v;}});
}
void pngFile(const std::string& path,int w,int h,const std::vector<uint8_t>& pixels){
    FILE* f=std::fopen(path.c_str(),"wb");if(!f)throw std::runtime_error("Cannot write "+path);
    auto out=png_create_write_struct(PNG_LIBPNG_VER_STRING,nullptr,nullptr,nullptr);
    auto info=png_create_info_struct(out);
    if(setjmp(png_jmpbuf(out)))throw std::runtime_error("libpng failed");
    png_init_io(out,f);png_set_IHDR(out,info,w,h,8,PNG_COLOR_TYPE_RGB,0,0,0);
    png_set_sRGB(out,info,PNG_sRGB_INTENT_RELATIVE);png_set_compression_level(out,2);
    png_set_filter(out,PNG_FILTER_TYPE_BASE,PNG_FILTER_SUB);
    png_write_info(out,info);for(int y=0;y<h;y++)png_write_row(out,(png_bytep)&pixels[y*w*3]);
    png_write_end(out,info);png_destroy_write_struct(&out,&info);std::fclose(f);
}
float display(float v){
    v=pow(max(0.f,v),1.115f);v=sat(v*(1+v*.049f)/(1+v));
    return v<.0031308f?12.92f*v:1.055f*pow(v,1/2.4f)-.055f;
}
