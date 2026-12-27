#pragma once

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <limits>
#include <numbers>
#include <optional>
#include <span>
#include <utility>

namespace creative::viewer {

using Vec2 = std::array<double, 2>;
using Vec3 = std::array<double, 3>;
using Vec4 = std::array<double, 4>;
using Mat4 = std::array<double, 16>;  // column-major, applied to column vectors

struct Rect { double left, top, width, height; };
struct Fit { double distance, near_plane, far_plane; };  // metres
enum class Depth { minus_one_one, zero_one, reverse_minus_one_one, reverse_zero_one };

namespace detail {
inline bool finite(std::span<const double> v) {
    return std::all_of(v.begin(), v.end(), [](double x) { return std::isfinite(x); });
}

inline bool valid(Rect r) {
    return r.width > 0 && r.height > 0 && std::isfinite(r.left) && std::isfinite(r.top)
        && std::isfinite(r.left+r.width) && std::isfinite(r.top+r.height)
        && r.left+r.width > r.left && r.top+r.height > r.top;
}

inline bool contains(Rect r, Vec2 p) {
    return p[0] >= r.left && p[0] < r.left+r.width && p[1] >= r.top && p[1] < r.top+r.height;
}

inline Vec4 transform(const Mat4& m, Vec4 p) {
    Vec4 out{};
    for (int i = 0; i < 4; ++i)
        for (int j = 0; j < 4; ++j) out[i] += m[j*4+i]*p[j];
    return out;
}

inline std::optional<Vec3> divide(Vec4 p) {
    if (!(p[3] > 0) || !finite(p)) return std::nullopt;
    Vec3 out{p[0]/p[3], p[1]/p[3], p[2]/p[3]};
    if (!finite(out)) return std::nullopt;
    return out;
}

// Invert once per view so rays cannot accidentally use a prior frame's inverse.
inline std::optional<Mat4> inverse(const Mat4& m) {
    if (!finite(m)) return std::nullopt;
    double rows[4][8]{};
    for (int i = 0; i < 4; ++i) {
        for (int j = 0; j < 4; ++j) rows[i][j] = m[j*4+i];
        rows[i][4+i] = 1;
    }
    for (int i = 0; i < 4; ++i) {
        int pivot = i;
        for (int k = i+1; k < 4; ++k)
            if (std::abs(rows[k][i]) > std::abs(rows[pivot][i])) pivot = k;
        if (pivot != i) std::swap(rows[i], rows[pivot]);
        const double scale = rows[i][i];
        // Cancellation can leave a tiny nonzero pivot for dependent rows.
        // Compare against the original column so homogeneous scaling is safe.
        double magnitude = 0;
        for (int k = 0; k < 4; ++k) magnitude = std::max(magnitude,std::abs(m[4*i+k]));
        if (!std::isfinite(scale) || std::abs(scale) <= 32*std::numeric_limits<double>::epsilon()*magnitude)
            return std::nullopt;
        for (double& x : rows[i]) x /= scale;
        for (int k = 0; k < 4; ++k) {
            if (k == i) continue;
            const double weight = rows[k][i];
            for (int j = 0; j < 8; ++j) rows[k][j] -= weight*rows[i][j];
        }
    }
    Mat4 out{};
    for (int i = 0; i < 4; ++i)
        for (int j = 0; j < 4; ++j) out[j*4+i] = rows[i][4+j];
    if (!finite(out)) return std::nullopt;
    // Reject unstable inverses before a point can be projected and then
    // picked from a different position. Each column must recover a basis vector.
    const double tolerance = std::sqrt(std::numeric_limits<double>::epsilon());
    for (int j = 0; j < 4; ++j) {
        const auto column = transform(m,{out[4*j],out[4*j+1],out[4*j+2],out[4*j+3]});
        if (!finite(column)) return std::nullopt;
        for (int i = 0; i < 4; ++i)
            if (std::abs(column[i]-(i == j ? 1.0 : 0.0)) > tolerance) return std::nullopt;
    }
    return out;
}
}  // namespace detail

// Plain matrix product. Validate the complete chain at world_point or View::make.
inline Mat4 compose(const Mat4& parent, const Mat4& local) {
    Mat4 result{};
    for (int col = 0; col < 4; ++col)
        for (int row = 0; row < 4; ++row)
            for (int k = 0; k < 4; ++k) result[col*4+row] += parent[k*4+row]*local[col*4+k];
    return result;
}

inline std::optional<Vec3> world_point(const Mat4& world, Vec3 local) {
    if (!detail::finite(world) || !detail::finite(local) ||
        world[3] != 0 || world[7] != 0 || world[11] != 0 || world[15] != 1) return std::nullopt;
    return detail::divide(detail::transform(world, {local[0],local[1],local[2],1}));
}

// Bounds use camera axes about the target, +Z toward the eye.
inline std::optional<Fit> fit(std::span<const Vec3> bounds, double vertical_radians,
                              Rect content, double occupancy = 1) {
    if (bounds.empty() || !detail::valid(content) || !(occupancy > 0 && occupancy <= 1)
        || !(vertical_radians > 0 && vertical_radians < std::numbers::pi)) return std::nullopt;
    const double aspect = content.width/content.height;
    const double slope = std::tan(vertical_radians*.5)*occupancy;
    if (!(aspect > 0 && slope > 0 && std::isfinite(aspect) && std::isfinite(slope))) return std::nullopt;
    double front = bounds.front()[2], back = front, distance = 0, scale = 0;
    for (const auto& p : bounds) {
        if (!detail::finite(p)) return std::nullopt;
        const auto [x,y,z] = p;
        front = std::max(front,z);
        back = std::min(back,z);
        scale = std::max({scale,std::abs(x),std::abs(y),std::abs(z)});
        distance = std::max(distance,z+std::max(std::abs(x)/aspect,std::abs(y))/slope);
    }
    const double gap = scale*.01;
    distance = std::max({distance,front+gap,gap});
    const double near_plane = (distance-front)*.8, far_plane = (distance-back)*1.2;
    if (!(near_plane > 0 && far_plane > near_plane && std::isfinite(far_plane))) return std::nullopt;
    return Fit{distance,near_plane,far_plane};
}

// Top-left origin. Exclude the right and bottom edges in every coordinate space.
inline std::optional<Vec2> remap(Vec2 p, Rect from, Rect to) {
    if (!detail::valid(from) || !detail::valid(to) || !detail::contains(from,p)) return std::nullopt;
    const Vec2 out{to.left+(p[0]-from.left)/from.width*to.width,
                   to.top+(p[1]-from.top)/from.height*to.height};
    if (!detail::contains(to,out)) return std::nullopt;
    return out;
}

inline std::optional<Vec2> ndc(Vec2 p, Rect content) {
    auto uv = remap(p,content,{0,0,1,1});
    if (!uv) return std::nullopt;
    return Vec2{2*(*uv)[0]-1,1-2*(*uv)[1]};
}

struct Ray {
    Vec3 origin, direction;         // near-plane point and unit vector in world space
    std::optional<double> length;   // metres to the far plane, absent for infinite far
};

class View {
    Mat4 clip_, inverse_;
    Rect content_;
    double near_z_, far_z_;
    bool infinite_far_;

    // The far plane z - f*w = 0 has no spatial normal at infinity. Check
    // the source rows before inverse roundoff can invent a finite distance.
    View(Mat4 clip, Mat4 inv, Rect r, double n, double f)
        : clip_(clip), inverse_(inv), content_(r), near_z_(n), far_z_(f),
          infinite_far_(clip[2] == f*clip[3] && clip[6] == f*clip[7] && clip[10] == f*clip[11]) {}

public:
    static std::optional<View> make(const Mat4& clip_from_world, Rect content,
                                    Depth depth = Depth::minus_one_one) {
        if (!detail::valid(content)) return std::nullopt;
        const auto inv = detail::inverse(clip_from_world);
        if (!inv) return std::nullopt;
        double n, f;
        switch (depth) {
            case Depth::minus_one_one: n = -1; f = 1; break;
            case Depth::zero_one: n = 0; f = 1; break;
            case Depth::reverse_minus_one_one: n = 1; f = -1; break;
            case Depth::reverse_zero_one: n = 1; f = 0; break;
            default: return std::nullopt;
        }
        return View(clip_from_world,*inv,content,n,f);
    }

    bool contains(Vec2 p) const { return detail::contains(content_,p); }

    std::optional<Vec2> project(Vec3 world) const {
        const auto p = detail::transform(clip_,{world[0],world[1],world[2],1});
        const auto v = detail::divide(p);
        if (!v) return std::nullopt;
        // Both depth planes are inclusive. Allow for roundoff in the inverse
        // and forward transforms, including cancellation at a translated eye.
        double scale = std::max(std::abs(clip_[14]),std::abs(clip_[15]));
        for (int i = 0; i < 3; ++i)
            scale = std::max({scale,std::abs(clip_[4*i+2]*world[i]),std::abs(clip_[4*i+3]*world[i])});
        const double slack = 32*std::numeric_limits<double>::epsilon()*scale;
        if (p[2] < std::min(near_z_,far_z_)*p[3]-slack ||
            p[2] > std::max(near_z_,far_z_)*p[3]+slack) return std::nullopt;
        return remap({(*v)[0],-(*v)[1]},{-1,-1,2,2},content_);
    }

    std::optional<Ray> ray(Vec2 pointer) const {
        const auto xy = ndc(pointer,content_);
        if (!xy) return std::nullopt;
        const auto [x,y] = *xy;
        const auto start = detail::divide(detail::transform(inverse_,{x,y,near_z_,1}));
        auto end = detail::transform(inverse_,{x,y,far_z_,1});
        if (!start || !detail::finite(end)) return std::nullopt;
        if (infinite_far_) end[3] = 0;
        if (end[3] < 0) return std::nullopt;
        // An infinite far plane returns a direction (homogeneous w = 0).
        Vec3 delta{};
        for (int i = 0; i < 3; ++i) delta[i] = end[i]-(*start)[i]*end[3];
        const double size = std::hypot(delta[0],delta[1],delta[2]);
        if (!(size > 0 && std::isfinite(size))) return std::nullopt;
        for (double& component : delta) component /= size;
        Ray out{*start,delta,std::nullopt};
        if (end[3] > 0) {
            const double length = size/end[3];
            if (!(length > 0 && std::isfinite(length))) return std::nullopt;
            out.length = length;
        }
        return out;
    }
};

// A target identifies one instance and its semantic source node. A hit with
// no target blocks selection. The host supplies only participating surfaces.
struct Target {
    std::uint32_t instance, node;
    bool operator==(const Target&) const = default;
};
struct Hit { double distance; std::optional<Target> target; };
struct Selection { std::optional<Target> target; };

// Distances start at ray.origin. For equal distances the host order wins.
// Missing Selection means invalid evidence. Selection{} records no selection.
inline std::optional<Selection> closest(const Ray& ray, std::span<const Hit> hits) {
    if (!detail::finite(ray.origin) || !detail::finite(ray.direction) ||
        (ray.length && (!std::isfinite(*ray.length) || *ray.length <= 0))) return std::nullopt;
    const auto [x,y,z] = ray.direction;
    if (std::abs(std::hypot(x,y,z)-1) > 1e-9) return std::nullopt;
    const Hit* first = nullptr;
    for (const auto& h : hits) {
        if (!std::isfinite(h.distance)) return std::nullopt;
        if (h.distance < 0 || (ray.length && h.distance > *ray.length)) continue;
        if (!first || h.distance < first->distance) first = &h;
    }
    return first ? Selection{first->target} : Selection{};
}

enum class Status { pass, fail, unverified };
struct Report { Status status; std::optional<double> error; };

inline Report review(const View& view, Vec2 observed, std::optional<Target> expected,
                     std::optional<Selection> actual, std::optional<Vec3> landmark = {},
                     double tolerance = 0) {
    if (!detail::finite(observed) || !actual || (!landmark && expected) ||
        (landmark && (!detail::finite(*landmark) || !std::isfinite(tolerance) || tolerance < 0)))
        return {Status::unverified,{}};
    const bool match = view.contains(observed) && expected == actual->target;
    if (!landmark) return {match ? Status::pass : Status::fail,{}};
    const auto point = view.project(*landmark);
    if (!point) return {Status::fail,{}};
    const double error = std::hypot((*point)[0]-observed[0],(*point)[1]-observed[1]);
    if (!std::isfinite(error)) return {Status::unverified,{}};
    return {match && error <= tolerance ? Status::pass : Status::fail,error};
}

// All timestamps and the grace interval use seconds from a shared host clock.
inline Status idle(double settled, double observed_until, double grace,
                   std::span<const double> draws) {
    if (!(settled >= 0 && grace >= 0 && std::isfinite(observed_until) &&
          observed_until > settled+grace)) return Status::unverified;
    bool late = false;
    for (double t : draws) {
        if (!(t >= 0 && t <= observed_until)) return Status::unverified;
        if (t > settled+grace) late = true;
    }
    return late ? Status::fail : Status::pass;
}

}  // namespace creative::viewer
