#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
using std::abs; using std::cos; using std::exp; using std::max; using std::min;
using std::pow; using std::sin; using std::sqrt;
constexpr float PI = 3.1415926535898f, TAU = 2*PI;
struct V{
    float x,y,z;
    V(float a=0):x(a),y(a),z(a){}
    V(float a,float b,float c):x(a),y(b),z(c){}
    V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
    V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
    V operator-()const{return {-x,-y,-z};}
    V operator*(float v)const{return {x*v,y*v,z*v};}
    V operator/(float v)const{return *this*(1.f/v);}
    V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
    void operator+=(V v){*this=*this+v;}
};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
float len(V a){return sqrt(dot(a,a));}
V unit(V a){return a/max(.0000001f,len(a));}
float sat(float x){return std::clamp(x,0.f,1.f);}
float lerp(float a,float b,float x){return a+(b-a)*x;}
V mix(V a,V b,float t){return a+(b-a)*t;}
float smooth(float a,float b,float x){float t=sat((x-a)/(b-a));return t*t*(3-2*t);}
float sq(float x){return x*x;}
float gauss(float x){return exp(-x*x);}
float frac(float x){return x-std::floor(x);}
V ry(V a,float b){return {a.x*cos(b)+a.z*sin(b),a.y,-a.x*sin(b)+a.z*cos(b)};}
V rx(V a,float b){return {a.x,a.y*cos(b)-a.z*sin(b),a.y*sin(b)+a.z*cos(b)};}
V rz(V a,float b,float c=0){return {a.x*cos(b)-a.y*sin(b),a.x*sin(b)+a.y*cos(b),a.z+c};}
uint32_t bits(uint32_t a){a^=a>>16;a*=0x7feb352du;a^=a>>15;a*=0x846ca68bu;return a^(a>>16);}
float hash(uint32_t a){return (bits(a)>>8)*(1.f/16777216.f);}
uint32_t index3(int x,int y,int z){return uint32_t(x)*1597334677u ^ uint32_t(y)*3812015801u ^ uint32_t(z)*2798796415u;}
float noise(V p){
    int x=std::floor(p.x),y=std::floor(p.y),z=std::floor(p.z);
    float a=p.x-x,b=p.y-y,c=p.z-z;
    a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
    auto h=[&](int i,int j,int k){return hash(index3(x+i,y+j,z+k));};
    return lerp(lerp(lerp(h(0,0,0),h(1,0,0),a),lerp(h(0,1,0),h(1,1,0),a),b),
                lerp(lerp(h(0,0,1),h(1,0,1),a),lerp(h(0,1,1),h(1,1,1),a),b),c);
}
float fbm(V p){
    float v=.52f*noise(p);p=V(p.y,p.z,p.x)*2.03f+V(1.4,5.6,2.1);
    v+=.27f*noise(p);p=V(p.z,p.x,p.y)*2.06f+V(6.1,2.4,8);
    v+=.14f*noise(p);return v+.07f*noise(p*2.04f);
}
float curlBands(V p){
    V q=p+V(noise(p*.69f),noise(p*.69f+V(14)),noise(p*.69f-V(11)))*2.8f;
    return fbm(q);
}
struct Rand{
    uint32_t i;
    float next(){return hash(i++);}
    float signed1(){return 2*next()-1;}
    float normal(){return sqrt(-2*std::log(max(.00001f,next())))*cos(TAU*next());}
    V dir(){float y=signed1(),a=TAU*next(),r=sqrt(1-y*y);return {r*cos(a),y,r*sin(a)};}
};
