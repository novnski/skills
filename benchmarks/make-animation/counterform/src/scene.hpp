#include "geometry.hpp"
#include "press.hpp"
#include "stock.hpp"
#include "dies.hpp"
#include "paper.hpp"

Cam takingLens(float f) {
    if (f < 63) {
        float t = smooth(2, 74, f);
        return Cam(mix(V{.45f, -2.11f, 9.08f}, V{1.54f, -6.15f, 5.92f}, t),
                   mix(V{.10f, -.04f, -.04f}, V{-.28f, -.18f, .18f}, t), 1.04f + .055f * t);
    }
    if (f < 128) {
        float drop = smooth(63, 89, f), run = smooth(60, 137, f), exit = smooth(105, 130, f);
        V eye{mix(-4.48f, -3.14f, drop) + .035f * exit, mix(-6.22f, 2.85f, run),
              mix(2.02f, .63f, drop) + .11f * exit};
        return Cam(
            eye, eye + V{mix(.94f, .09f, drop) + .36f * exit, 3.1f, mix(-.92f, -.06f, drop) + .09f * exit},
            mix(.94f, .63f, drop) + .09f * exit);
    }
    // Insert on the catch. Both gummed ends stay in frame as the indigo
    // finger takes the tabs down and sideways. The next cut lands on the seat.
    if (f >= 228 && f < 251) {
        float pull = smooth(228, 250, f);
        V at = mix(V{1.63f, -.81f, 1.03f}, V{.28f, -.65f, .27f}, pull);
        V eye = at + mix(V{.41f, -3.50f, 1.22f}, V{.45f, -3.34f, 2.06f}, pull);
        return Cam(eye, at, .93f);
    }
    float emerge = smooth(128, 159, f), toRegister = smooth(151, 193, f);
    V eye = mix(V{-.52f, -2.59f, 3.68f}, V{.23f, -4.57f, 6.02f}, emerge);
    V at = mix(V{-.17f, .09f, bedZ}, V{0, 0, .47f}, emerge);
    eye = mix(eye, registerEye, toRegister);
    at = mix(at, registerAt, toRegister);
    float shift = smooth(209, 231, f);
    eye = eye + V{2.86f, .83f, -.32f} * shift;
    at = at + V{.19f, .06f, -.16f} * shift;
    float reclaim = smooth(229, 260, f);
    eye = mix(eye, V{1.34f, -5.15f, 6.89f}, reclaim);
    at = mix(at, V{.20f, -.34f, .17f}, reclaim);
    float proof = smooth(251, 324, f);
    eye = mix(eye, V{.33f, -1.43f, 9.37f}, proof);
    at = mix(at, V{-.05f, .09f, .01f}, proof);
    return Cam(eye, at,
               mix(mix(.95f, .995f, toRegister), 1.07f, proof) + .023f * smooth(195, 209, f) -
                   .081f * shift * (1 - reclaim));
}
Scene makeScene(int branch, int frame) {
    Scene s;
    s.frame = frame;
    s.study = branch;
    s.light = unit({-4.65f, -3.32f, 6.75f});
    s.cam = takingLens(frame);
    std::vector<Latch> latches;
    stock(s, latches);
    blanket(s);
    returnSheet(s);
    slats(s);
    pullTabs(s, latches);
    return s;
}
