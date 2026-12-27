// Portable glTF-style TRS evaluation. No loader, engine, clock or callbacks.
// See references/contract.md for the wire layout and supported subset.
#include "pose.h"

#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <limits>
#include <memory>
#include <new>
#include <vector>

namespace {
static_assert(sizeof(float) == 4 && std::numeric_limits<float>::is_iec559);
static_assert(sizeof(double) == 8 && std::numeric_limits<double>::is_iec559);

using Trs = std::array<double, 10>;
using Matrix = std::array<double, 16>;

struct Track {
    uint32_t node, path, interpolation, count;
    size_t time, value;
};

struct Clip {
    std::vector<int32_t> parents;
    std::vector<uint32_t> order;
    std::vector<Trs> rest;
    std::vector<Track> tracks;
    std::vector<double> times;
    std::vector<float> values;
    double duration = 0;
};

bool normalize(double *q) {
    double n = 0;
    for (int i = 0; i < 4; ++i) n += q[i] * q[i];
    if (!(n > 1e-24) || !std::isfinite(n)) return false;
    const double inv = 1 / std::sqrt(n);
    for (int i = 0; i < 4; ++i) q[i] *= inv;
    return true;
}

// Loaded rotations must already be unit length within export rounding.
template <class T>
bool unit(const T *q) {
    double n = 0;
    for (int i = 0; i < 4; ++i) n += double(q[i]) * q[i];
    return std::abs(n - 1.0) <= 0.0002;
}

bool hierarchy(Clip &c) {
    // Follow parent links iteratively. A chain may be deeper than a host stack.
    std::vector<uint8_t> state(c.parents.size());
    std::vector<uint32_t> path;
    for (uint32_t i = 0; i < c.parents.size(); ++i) {
        int32_t current = static_cast<int32_t>(i);
        while (current != -1) {
            if (current < 0 || static_cast<size_t>(current) >= state.size()) return false;
            if (state[current] == 2) break;
            if (state[current] == 1) return false;
            state[current] = 1;
            path.push_back(static_cast<uint32_t>(current));
            current = c.parents[current];
        }
        while (!path.empty()) {
            const auto node = path.back();
            c.order.push_back(node);
            state[node] = 2;
            path.pop_back();
        }
    }
    return true;
}

bool prepare(Clip &c, const float *rest, const uint32_t *words, size_t word_count) {
    if (!hierarchy(c)) return false;
    c.rest.resize(c.parents.size());
    for (size_t i = 0; i < c.rest.size(); ++i) {
        auto &r = c.rest[i];
        std::copy_n(rest + i*10, 10, r.begin());
        for (double x : r) if (!std::isfinite(x)) return false;
        if (!unit(r.data()+3) || !normalize(r.data()+3)) return false;
    }
    for (float x : c.values) if (!std::isfinite(x)) return false;
    std::vector<uint8_t> used(c.parents.size());
    size_t t = 0, v = 0;
    for (size_t i = 0; i < word_count; i += 4) {
        Track k{words[i], words[i+1], words[i+2], words[i+3], t, v};
        if (k.node >= used.size() || k.path > P3_SCALE || k.interpolation > P3_CUBIC ||
            !k.count || (used[k.node] & (1u << k.path))) return false;
        used[k.node] |= static_cast<uint8_t>(1u << k.path);
        const int width = k.path == P3_ROTATION ? 4 : 3;
        const bool cubic = k.interpolation == P3_CUBIC;
        const int stride = width * (cubic ? 3 : 1);
        if (k.count > c.times.size()-t || k.count > (c.values.size()-v)/stride) return false;
        for (uint32_t j = 0; j < k.count; ++j) {
            const double stamp = c.times[t];
            if (!std::isfinite(stamp) || stamp < 0 || (j && stamp <= c.times[t-1])) return false;
            if (k.path == P3_ROTATION && !unit(c.values.data()+v+(cubic ? width : 0))) return false;
            c.duration = std::max(c.duration, stamp);
            ++t;
            v += stride;
        }
        c.tracks.push_back(k);
    }
    return t == c.times.size() && v == c.values.size();
}

bool sample_track(const Clip &c, const Track &k, double time, Trs &pose) {
    const double *begin = c.times.data()+k.time;
    const double *end = begin + k.count;
    const double *next = std::upper_bound(begin, end, time);
    const bool rotation = k.path == P3_ROTATION;
    const bool cubic = k.interpolation == P3_CUBIC;
    const int n = rotation ? 4 : 3;
    const int stride = cubic ? 3*n : n;
    double *out = pose.data() + (k.path == P3_SCALE ? 7 : rotation ? 3 : 0);
    const size_t left = next == begin ? 0 : size_t(next-begin-1);
    const float *a = c.values.data() + k.value + left*stride + (cubic ? n : 0);
    if (next == begin || next == end || k.interpolation == P3_STEP || time == begin[left]) {
        std::copy_n(a, n, out);
    } else {
        const float *b = a + stride;
        const double dt = *next - begin[left], u = (time-begin[left])/dt;
        if (cubic) {
            // glTF Hermite tangents are derivatives per second. Do not flip
            // a cubic quaternion independently of its authored tangents.
            const double s = u*u*(3-2*u);
            for (int i = 0; i < n; ++i)
                out[i] = (1-s)*a[i] + s*b[i] + dt*(u*(1-u)*(1-u)*a[n+i] + u*u*(u-1)*b[i-n]);
        } else if (rotation) {
            double qa[4], qb[4];
            std::copy_n(a, 4, qa);
            std::copy_n(b, 4, qb);
            if (!normalize(qa) || !normalize(qb)) return false;
            double dot = 0;
            for (int i = 0; i < 4; ++i) dot += qa[i]*qb[i];
            if (dot < 0) {
                for (double &value : qb) value = -value;
                dot = -dot;
            }
            double wa = 1-u, wb = u;
            if (dot < 0.999999) {
                const double angle = std::acos(dot), divisor = std::sin(angle);
                wa = std::sin(wa * angle) / divisor;
                wb = std::sin(wb * angle) / divisor;
            }
            for (int i = 0; i < 4; ++i) out[i] = wa*qa[i] + wb*qb[i];
        } else {
            for (int i = 0; i < n; ++i) out[i] = (1-u)*a[i] + u*b[i];
        }
    }
    return !rotation || normalize(out);
}

Matrix local_matrix(const Trs &r) {
    const double x=r[3], y=r[4], z=r[5], w=r[6], sx=r[7], sy=r[8], sz=r[9];
    return {
        (1-2*(y*y+z*z))*sx, 2*(x*y+w*z)*sx, 2*(x*z-w*y)*sx, 0,
        2*(x*y-w*z)*sy, (1-2*(x*x+z*z))*sy, 2*(y*z+w*x)*sy, 0,
        2*(x*z+w*y)*sz, 2*(y*z-w*x)*sz, (1-2*(x*x+y*y))*sz, 0,
        r[0], r[1], r[2], 1
    };
}

Matrix compose(const Matrix &parent, const Matrix &local) {
    Matrix product{};
    for (int col = 0; col < 4; ++col)
        for (int row = 0; row < 4; ++row)
            for (int k = 0; k < 4; ++k)
                product[4*col+row] += parent[4*k+row]*local[4*col+k];
    return product;
}

bool representable(const Matrix &m) {
    for (double v : m) if (!(std::abs(v) <= std::numeric_limits<float>::max())) return false;
    return true;
}
}  // namespace

struct p3_asset {
    std::shared_ptr<const Clip> clip;
};

struct p3_player {
    std::shared_ptr<const Clip> clip;
    std::vector<Trs> pose;
    std::vector<Matrix> local, world;
    std::vector<float> published_local, published_world;

    explicit p3_player(const p3_asset &asset)
        : clip(asset.clip), pose(clip->rest), local(pose.size()), world(pose.size()),
          published_local(pose.size()*16), published_world(pose.size()*16) {}

    int32_t evaluate(double time, bool rest) {
        std::copy(clip->rest.begin(), clip->rest.end(), pose.begin());
        if (!rest) {
            for (const auto &k : clip->tracks)
                if (!sample_track(*clip, k, time, pose[k.node])) return P3_RANGE;
        }
        for (auto i : clip->order) {
            const int32_t parent = clip->parents[i];
            local[i] = local_matrix(pose[i]);
            world[i] = parent < 0 ? local[i] : compose(world[parent], local[i]);
            if (!representable(local[i]) || !representable(world[i])) return P3_RANGE;
        }
        // Commit only after the complete pose is finite. No allocations or
        // pointers into a caller's input remain on the frame path.
        for (size_t i = 0; i < pose.size(); ++i) {
            std::copy_n(local[i].begin(), 16, published_local.data()+16*i);
            std::copy_n(world[i].begin(), 16, published_world.data()+16*i);
        }
        return P3_OK;
    }
};

extern "C" {
uint32_t p3_version(void) { return P3_ABI_VERSION; }

int32_t p3_asset_create(const int32_t *parents, uint32_t node_count,
                        const float *rest, uint32_t rest_count,
                        const uint32_t *tracks, uint32_t track_words,
                        const double *times, uint32_t time_count,
                        const float *values, uint32_t value_count,
                        p3_asset **out) {
    if (!out || *out || !parents || !rest || !node_count ||
        node_count > UINT32_MAX / 16 || rest_count != 10*node_count ||
        track_words % 4 || track_words / 4 > 3*node_count ||
        (track_words && !tracks) || (time_count && !times) || (value_count && !values))
        return P3_INVALID;
    try {
        auto clip = std::make_shared<Clip>();
        clip->parents.assign(parents, parents + node_count);
        if (time_count) clip->times.assign(times, times + time_count);
        if (value_count) clip->values.assign(values, values + value_count);
        if (!prepare(*clip, rest, tracks, track_words)) return P3_INVALID;
        *out = new p3_asset{clip};
        return P3_OK;
    } catch (const std::bad_alloc &) { return P3_MEMORY; }
      catch (...) { return P3_RANGE; }
}

void p3_asset_destroy(p3_asset *a) { delete a; }

int32_t p3_player_create(const p3_asset *a, p3_player **out) {
    if (!a || !out || *out) return P3_INVALID;
    try {
        auto p = std::make_unique<p3_player>(*a);
        const int32_t status = p->evaluate(0, true);
        if (status == P3_OK) *out = p.release();
        return status;
    } catch (const std::bad_alloc &) { return P3_MEMORY; }
      catch (...) { return P3_RANGE; }
}

void p3_player_destroy(p3_player *p) { delete p; }

int32_t p3_sample(p3_player *p, double seconds, uint32_t mode) {
    if (!p || !std::isfinite(seconds) || mode > P3_LOOP) return P3_INVALID;
    const double duration = p->clip->duration;
    if (mode == P3_LOOP && duration > 0) {
        seconds = std::fmod(seconds, duration);
        if (seconds < 0) seconds += duration;
        if (seconds >= duration) seconds = std::nextafter(duration, 0.0);
    } else {
        seconds = std::clamp(seconds, 0.0, duration);
    }
    return p->evaluate(seconds, false);
}
int32_t p3_reset(p3_player *p) { return p ? p->evaluate(0, true) : P3_INVALID; }
uint32_t p3_node_count(const p3_player *p) { return p ? static_cast<uint32_t>(p->pose.size()) : 0; }
const float *p3_local(const p3_player *p) { return p ? p->published_local.data() : nullptr; }
const float *p3_world(const p3_player *p) { return p ? p->published_world.data() : nullptr; }
} // extern "C"
