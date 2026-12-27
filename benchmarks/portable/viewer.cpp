// Replay a hinged catch through a resize, changed depth convention and return.
// Reject doubled parent motion, stale/over-scaled picks, click-through, singular
// cameras, malformed evidence and late redraws. The observations are hand-set
// capture coordinates. This numeric fixture does not exercise a renderer.
#include "interactive-3d/scripts/viewer.hpp"
#include <array>
#include <cmath>
#include <cstdio>
#include <limits>
#include <numbers>

using namespace creative::viewer;

int main() {
    constexpr Mat4 assembly{0,0,-1,0, 0,1,0,0, 1,0,0,0, 1,0,0,1};
    constexpr Mat4 hinge{1,0,0,0, 0,1,0,0, 0,0,1,0, 0,.5,1,1};
    const auto tip = world_point(compose(assembly, hinge), {.5,0,0});
    if (!tip || *tip != Vec3{2,.5,-.5}) return 1;

    constexpr Vec3 bounds[]{{-4,-1,-1},{4,-1,-1},{-4,1,-1},{4,1,-1},
                            {-4,-1,1},{4,-1,1},{-4,1,1},{4,1,1}};
    constexpr double fov = std::numbers::pi / 2;
    constexpr Target latch{7,42}, other_instance{8,42};
    constexpr Rect wide{100,60,800,400}, tall{30,40,400,800};
    const double bad = std::numeric_limits<double>::quiet_NaN();
    if (fit({}, fov, wide, .8) || fit(bounds, bad, wide, .8) ||
        fit(bounds, fov, {}, .8) || View::make({}, wide) ||
        ndc({900,60}, wide) || ndc({100,460}, wide) || ndc({bad,80}, wide)) return 2;

    // A broken import can set two identical camera rows or make the third
    // a sum of the first two. Neither is a usable view, even after rounding.
    constexpr Mat4 dependent{1,3,4,0, 3,2,5,0, 10,1,11,0, 0,0,0,1};
    if (View::make(dependent,wide)) return 14;
    for (double a : {.1,.2,.3,.4,.5,.6,.7,.8,.9}) {
        const Mat4 duplicate{a,a,.7,0, .2,.2,.4,0, .3,.3,.5,0, 0,0,0,1};
        if (View::make(duplicate,wide)) return 15;
    }

    double distances[3]{}, errors[3]{};
    for (int frame = 0; frame < 3; ++frame) {
        const bool portrait = frame == 1;
        const Rect content = portrait ? tall : wide;
        const auto lens = fit(bounds, fov, content, .8);
        if (!lens || std::abs(lens->distance - (portrait ? 11.0 : 3.5)) > 1e-10) return 3;
        const auto [d,n,f] = *lens;
        distances[frame] = d;
        // Fixture P * V. The portrait projection uses reverse Z, infinite far.
        const double a = portrait ? 0 : -(f+n)/(f-n);
        const double b = portrait ? n : -2*f*n/(f-n);
        const Mat4 clip{content.height/content.width,0,0,0, 0,1,0,0,
                        0,0,a,-1, 0,0,b-a*d,d};
        const Depth depth = portrait ? Depth::reverse_zero_one : Depth::minus_one_one;
        const auto view = View::make(clip,content,depth);
        if (!view || view->project({0,0,d}) || view->project({0,0,d-n/2}) ||
            (!portrait && view->project({0,0,d-f-1}))) return 4;

        // 2x pixels in an inset capture, then 1.5x pixels in a cropped capture.
        const auto observed = portrait ? remap({404,574}, {0,0,600,1200}, content)
                                       : remap({1020,362}, {20,12,1600,800}, content);
        if (!observed || view->ray({0,0})) return 5;
        const auto ray = view->ray(*observed);
        if (!ray || ray->length.has_value() == portrait || !(ray->direction[2] < 0)) return 6;
        // Rescaling all homogeneous coefficients must preserve the same pick.
        for (double factor : {1e-20,1e20}) {
            auto scaled = clip;
            for (double& coefficient : scaled) coefficient *= factor;
            const auto other = View::make(scaled,content,depth);
            if (!other) return 16;
            const auto r = other->ray(*observed);
            if (!r || r->length.has_value() != ray->length.has_value()) return 17;
            for (int i = 0; i < 3; ++i)
                if (std::abs(r->origin[i]-ray->origin[i]) > 1e-10 ||
                    std::abs(r->direction[i]-ray->direction[i]) > 1e-10) return 18;
        }

        // Intersect an independent 2 cm catch proxy on a fixed world plane.
        const double t = (-.5-ray->origin[2])/ray->direction[2];
        const double miss = std::hypot(ray->origin[0]+t*ray->direction[0]-2,
                                       ray->origin[1]+t*ray->direction[1]-.5);
        if (!(miss < .02 && t > 0)) return 7;
        const Hit visible[]{{t+.25,other_instance},{t,latch}};
        const Hit covered[]{{t,latch},{t*.5,std::nullopt}};
        const Hit corrupt[]{{bad,latch}};
        const auto picked = closest(*ray, visible);
        const auto blocked = closest(*ray, covered);
        const auto blank = closest(*ray, {});
        if (!picked || picked->target != latch || !blocked || blocked->target ||
            !blank || blank->target || closest(*ray, corrupt)) return 8;
        const auto check = review(*view, *observed, latch, picked, tip, .25);
        if (check.status != Status::pass || !check.error ||
            review(*view,*observed,{},blocked,tip,.25).status != Status::pass ||
            review(*view,*observed,latch,blocked,tip,.25).status != Status::fail ||
            review(*view,{105,65},{},blank).status != Status::pass ||
            review(*view,*observed,latch,std::nullopt,tip,.25).status != Status::unverified ||
            review(*view,{105,65},latch,picked,tip,.25).status != Status::fail) return 9;
        errors[frame] = *check.error;
    }
    constexpr double draws[]{.02,.07,.15};
    if (idle(.15,.5,.02,draws) != Status::pass ||
        idle(.07,.5,.02,draws) != Status::fail ||
        idle(.15,.16,.02,draws) != Status::unverified ||
        distances[0] != distances[2] || errors[0] != errors[2]) return 10;

    // Orbit with an asymmetric projection. Each near-plane origin must map back
    // to its input. Distinguish unlimited rays from a distant finite far plane.
    struct Projection { Depth depth; double a, b; };
    constexpr Projection modes[]{{Depth::minus_one_one,-1,-.2}, {Depth::zero_one,-1,-.1},
                                 {Depth::reverse_minus_one_one,1,.2}, {Depth::reverse_zero_one,0,.1}};
    constexpr Rect orbit{0,0,1600,1000};
    constexpr Vec2 pointer{990,220};
    int rays = 0;
    for (int degree = 1; degree <= 360; ++degree) {
        const double theta = degree*std::numbers::pi/180, c = std::cos(theta), s = std::sin(theta);
        const Mat4 yaw{c,0,-s,0, 0,1,0,0, s,0,c,0, .35,-.413,-4.7,1};
        const Mat4 pitch{1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1};
        for (const auto [depth,a,b] : modes) {
            for (bool limited : {false,true}) {
                const double correction = limited ? b/(1e6-.1) : 0;
                const Mat4 projection{1.25,0,0,0, 0,2,0,0, .2,-.14,a+correction,-1,
                                      0,0,b+.1*correction,0};
                const auto view = View::make(compose(projection,compose(yaw,pitch)),orbit,depth);
                if (!view) return 11;
                const auto ray = view->ray(pointer);
                if (!ray || ray->length.has_value() != limited ||
                    (limited && !(*ray->length > 1e6 && *ray->length < 1.1e6))) return 12;
                const auto point = view->project(ray->origin);
                Vec3 before = ray->origin;
                for (int i = 0; i < 3; ++i) before[i] -= 1e-6*ray->direction[i];
                if (!point || std::hypot((*point)[0]-pointer[0],(*point)[1]-pointer[1]) > 1e-8 ||
                    view->project(before)) return 13;
                ++rays;
            }
        }
    }
    std::printf("{\"wide_m\":%.12g,\"portrait_m\":%.12g,\"portrait_error\":%.12g,"
                "\"return_error\":%.12g,\"node\":%u,\"frames\":3,\"depth_rays\":%d}\n",
                distances[0],distances[1],errors[1],errors[2],unsigned(latch.node),rays);
}
