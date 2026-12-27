// Pass a rotating handle from one hand to the other, then release it.
// Reject a pose jump, a steady off-centre grip, mid-hold slip or penetration,
// an invalid seat and a timing gap. The witnesses are independent world points.
#include "make-characters/scripts/contacts.hpp"

#include <array>
#include <cmath>
#include <cstdio>
#include <limits>

namespace c = creative::contacts;

static bool near(c::Vec3 a, c::Vec3 b) {
    return std::hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-10;
}

static bool same_pose(const c::Frame& a, const c::Frame& b) {
    return near(a.origin, b.origin) && near(a.x, b.x) && near(a.y, b.y) && near(a.z, b.z);
}

int main() {
    const c::Frame right{{1, 1, 0}};
    const c::Frame pickup{{1, 1, .125}, {0, 0, -1}, {0, 1, 0}, {1, 0, 0}};
    const auto grip = c::relative_to(right, pickup);
    if (!grip) return 1;
    const c::Frame turned{{2, 1, 0}, {0, 0, -1}, {0, 1, 0}, {1, 0, 0}};
    const auto carried = c::compose(turned, *grip);
    if (!carried || !same_pose(*carried, {{2.125, 1, 0}, {-1, 0, 0}, {0, 1, 0}, {0, 0, -1}}))
        return 2;

    const c::Frame left{{2, 1, .25}, {0, 0, 1}, {0, 1, 0}, {-1, 0, 0}};
    const auto transfer = c::relative_to(left, *carried);
    if (!transfer || !near(transfer->origin, {-.25, 0, -.125})) return 3;
    const auto catch_pose = c::compose(left, *transfer);
    if (!catch_pose || !same_pose(*carried, *catch_pose)) return 4;
    const c::Frame releasing{{2.5, 1, .25}};
    const auto released = c::compose(releasing, *transfer);
    if (!released || !same_pose(*released, {{2.25, 1, .125}, {0, 0, 1}, {0, 1, 0}, {-1, 0, 0}}))
        return 5;
    const auto velocity = c::point_velocity(releasing, released->origin, {.6, 0, 0}, {0, 2, 0});
    if (!velocity || !near(*velocity, {.35, 0, .5})) return 6;

    // Two independent pads. The second follows perfectly but misses its seat by 6 mm.
    const c::Window limits{40, 42, .003, .005, .002};
    const std::array seats{pickup, *catch_pose, *released};
    const std::array<c::Vec3, 3> pad{{{1, 1, .125}, {2.125, 1, 0}, {2.25, 1, .125}}};
    const std::array<c::Vec3, 3> shifted{{{1, 1, .119}, {2.119, 1, 0}, {2.25, 1, .131}}};
    std::array<c::Sample, 3> seated{}, misplaced{};
    for (int i = 0; i < 3; ++i) {
        const auto a = c::observe(40 + i, seats[i], pad[i]);
        const auto b = c::observe(40 + i, seats[i], shifted[i]);
        if (!a || !b || !near(b->localM, {.006, 0, 0})) return 7;
        seated[i] = *a;
        misplaced[i] = *b;
    }
    const auto good = c::measure(limits, seated);
    const auto off = c::measure(limits, misplaced);
    if (!good || !good->passed() || !off || off->passed() || !off->slip.pass || off->offset.pass ||
        !off->gap.pass || std::abs(off->offset.metres - .006) > 1e-10) return 8;

    auto disturbed = seated;
    const auto miss = c::observe(41, seats[1], {2.125, 1.008, .004});
    if (!miss) return 9;
    disturbed[1] = *miss;
    const auto bad = c::measure(limits, disturbed);
    if (!bad || bad->passed() || bad->slip.pass || bad->gap.pass || bad->slip.tick != 41 ||
        bad->gap.tick != 41 || std::abs(bad->slip.metres - .008) > 1e-10 ||
        std::abs(bad->gap.metres + .004) > 1e-10) return 10;

    auto invalid = seated;
    invalid[1].tick = 42;
    if (c::measure(limits, invalid) || c::measure(limits, std::span(seated).first(2))) return 11;
    invalid = seated;
    invalid[1].localM[0] = std::numeric_limits<double>::quiet_NaN();
    if (c::measure(limits, invalid) || c::measure({40, 42, .003, -.005, .002}, seated)) return 12;
    auto mirror = right;
    mirror.z[2] = -1;
    auto shear = left;
    shear.y[0] = .25;
    if (c::observe(41, mirror, pad[1]) || c::relative_to(shear, pickup) ||
        c::compose(right, mirror) || c::point_velocity(right, {}, {}, invalid[1].localM)) return 13;

    const auto replay = c::measure(limits, seated);
    if (!replay || !replay->passed() || replay->offset.metres != 0) return 14;
    std::printf("{\"releaseX\":%.12g,\"releaseVz\":%.12g,\"offsetM\":%.12g,"
                "\"slipM\":%.12g,\"gapM\":%.12g,\"worstTick\":%lld}\n",
                released->origin[0], (*velocity)[2], off->offset.metres,
                bad->slip.metres, bad->gap.metres, static_cast<long long>(bad->gap.tick));
}
