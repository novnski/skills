#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <string>
#include <vector>
constexpr float pi = 3.14159265358979323846f, tau = 2 * pi;
struct V {
    float x = 0, y = 0, z = 0;
};
inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
inline V operator*(V a, float s) { return {a.x * s, a.y * s, a.z * s}; }
inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
inline V unit(V a) { return a * (1.f / std::sqrt(std::max(1.e-26f, dot(a, a)))); }
inline float sat(float a) { return std::clamp(a, 0.f, 1.f); }
inline float mix(float a, float b, float t) { return a + (b - a) * t; }
inline V mix(V a, V b, float t) { return a + (b - a) * t; }
inline float smooth(float a, float b, float x) {
    float t = sat((x - a) / (b - a));
    return t * t * (3.f - 2.f * t);
}
inline float hash(int x, int y) {
    uint32_t a = uint32_t(x) * 0x9e3779b1u + uint32_t(y) * 0x85ebca77u + 0xc2b2ae3du;
    a ^= a >> 16;
    a *= 0x7feb352du;
    a ^= a >> 15;
    a *= 0x846ca68bu;
    a ^= a >> 16;
    return float(a >> 8) * (1.f / 16777216.f);
}
struct Vertex {
    V p, n;
    float u, v;
};
struct Tri {
    int a, b, c, mat, id;
};
struct Mesh {
    std::vector<Vertex> verts;
    std::vector<Tri> tris;
    void add(V p, float u, float v) { verts.push_back({p, {}, u, v}); }
    void face(int a, int b, int c, int material, int part) { tris.push_back({a, b, c, material, part}); }
    void quad(int a, int b, int c, int d, int mat, int part) {
        face(a, b, c, mat, part);
        face(a, c, d, mat, part);
    }
    void finish() {
        for (const auto &t : tris) {
            auto &a = verts[t.a], &b = verts[t.b], &c = verts[t.c];
            V n = cross(b.p - a.p, c.p - a.p);
            for (Vertex *p : {&a, &b, &c})
                p->n = p->n + n;
        }
        for (auto &p : verts)
            p.n = unit(p.n);
    }
};
struct Cam {
    V eye, at, f, r, u;
    float k;
    Cam(V eye = {0, -1, 1}, V at = {0, 0, 0}, float k = 1) : eye(eye), at(at), k(k) {
        f = unit(at - eye);
        r = unit(cross(f, {0, 0, 1}));
        u = cross(r, f);
    }
};
struct Scene {
    Mesh m;
    int frame = 0, study = 1;
    float floorZ = -3.89f;
    Cam cam;
    V light;
};
