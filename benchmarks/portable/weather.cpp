#include "world-dynamics/scripts/weather.hpp"

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <limits>

using namespace creative::weather;

namespace {
constexpr Vec3 pier{8, 3, -4};
bool close(double a, double b) { return std::abs(a - b) < 1e-9; }

struct Record {
    double peak{}, rain{}, overflow{}, evaporated{}, under_cover{}, final_mm{};
    double gust_sum{};
    bool operator==(const Record&) const = default;
};

// A shower crosses a pier, splashes under a canopy, then clears.
bool replay(Field field, int hz, bool extra_view, Record& out) {
    Receiver roof;
    roof.capacity_mm = 0.25;
    roof.drying_mm_h = 3.6;
    Film open, covered;
    for (int i = 0; i < 300 * hz; ++i) {
        const double time = double(i) / hz;
        if (i == 40 * hz) field.rain_mm_h = 0;
        if (extra_view && !sample(field, {15, 4, -9}, time)) return false;
        const auto here = sample(field, pier, time);
        const auto lee = sample(field, pier, time, {0.25, 0});
        if (!here || !lee || !close(lee->wind_mps[0], here->wind_mps[0] * 0.25)
            || lee->rain_mm_h != 0 || lee->extinction_per_m != 0.012) return false;
        const auto wet = advance(open, roof, *here, 1.0 / hz);
        const auto dry = advance(covered, roof, *lee, 1.0 / hz, i == 22 * hz ? 0.02 : 0);
        if (!wet || !dry || wet->wetness < 0 || wet->wetness > 1
            || !close(wet->wetness * roof.capacity_mm, open.water_mm)
            || (i < 22 * hz && covered.water_mm != 0)) return false;
        out.peak = std::max(out.peak, open.water_mm);
        out.under_cover = std::max(out.under_cover, covered.water_mm);
        out.rain += wet->caught_mm;
        out.overflow += wet->runoff_mm;
        out.evaporated += wet->evaporated_mm;
        out.gust_sum += here->wind_mps[0];
        if (i + 1 == 140 * hz && !close(open.water_mm, 0.15)) return false;
    }
    out.final_mm = open.water_mm;
    return close(out.peak, 0.25) && close(out.rain, 0.4) && close(out.overflow, 0.11)
        && close(out.evaporated, 0.29) && close(out.under_cover, 0.02 - 0.001 / hz)
        && open.water_mm == 0 && covered.water_mm == 0 && std::isfinite(out.gust_sum);
}
} // namespace

int main() {
    Field storm;
    storm.mean_mps = {4, 0, -3};
    storm.fall_mps = 8;
    storm.rain_mm_h = 36;
    storm.extinction_per_m = 0.012;
    storm.gust_fraction = 0.4;
    storm.band_fraction = 0.6;
    storm.seed = 73;
    const auto now = sample(storm, pier, 1);
    const auto downstream = sample(storm, {16, 3, -10}, 3);
    const auto later = sample(storm, pier, 3);
    Field other = storm;
    ++other.seed;
    const auto changed = sample(other, pier, 1);
    if (!now || !downstream || !later || !changed
        || !close(now->wind_mps[0], downstream->wind_mps[0])
        || !close(now->rain_mm_h, downstream->rain_mm_h)
        || close(now->wind_mps[0], later->wind_mps[0])
        || close(now->rain_mm_h, later->rain_mm_h)
        || close(now->wind_mps[0], changed->wind_mps[0])) return 1;

    // A steady 4 m/s crosswind with 8 m/s fall wets the facing wall at half rate.
    storm.band_fraction = 0;
    Field steady = storm;
    steady.gust_fraction = 0;
    const auto air = sample(steady, pier, 0);
    if (!air || air->wind_mps != steady.mean_mps) return 2;
    Receiver wall;
    Film film;
    wall.normal = {-1, 0, 0};
    const auto facing = advance(film, wall, *air, 1);
    wall.velocity_mps = steady.mean_mps;
    const auto moving = advance(film, wall, *air, 1);
    wall.velocity_mps = {};
    wall.normal = {1, 0, 0};
    const auto behind = advance(film, wall, *air, 1);
    steady.mean_mps = {};
    const auto calm = sample(steady, pier, 1);
    if (!facing || !moving || !behind || !close(facing->caught_mm, 0.005)
        || moving->caught_mm != 0 || behind->caught_mm != 0 || !calm
        || calm->drop_mps != Vec3{0, -8, 0}) return 3;

    // A malformed host update cannot corrupt a valid film or produce NaN outputs.
    constexpr double inf = std::numeric_limits<double>::infinity();
    const double before = film.water_mm;
    Field bad = storm;
    bad.scale_m = 0;
    if (sample(storm, pier, inf) || sample(storm, pier, 0, {1, -0.1})
        || sample(storm, {inf, 0, 0}, 0) || sample(bad, pier, 0)
        || sample(storm, pier, std::numeric_limits<double>::max())) return 4;
    bad = storm;
    bad.rain_mm_h = -1;
    Sample broken = *air;
    broken.drop_mps[1] = 0;
    if (sample(bad, pier, 0) || advance(film, wall, broken, 1)
        || advance(film, wall, *air, 0) || advance(film, wall, *air, 1, -1)) return 5;
    wall.normal = {};
    if (advance(film, wall, *air, 1)) return 6;
    wall.normal = {1, 0, 0};
    wall.velocity_mps[1] = inf;
    if (advance(film, wall, *air, 1)) return 7;
    wall.velocity_mps = {};
    wall.capacity_mm = 0;
    if (advance(film, wall, *air, 1)) return 8;
    wall.capacity_mm = before / 2;
    if (advance(film, wall, *air, 1) || film.water_mm != before) return 9;

    Record run, reset, finer;
    if (!replay(storm, 1, false, run) || !replay(storm, 1, true, reset)
        || !(run == reset) || !replay(storm, 4, true, finer)) return 10;
    std::printf("{\"gust_x_mps\":%.12g,\"band_mm_h\":%.12g,\"caught_mm\":%.12g,"
                "\"peak_mm\":%.12g,\"runoff_mm\":%.12g,\"evaporated_mm\":%.12g,"
                "\"splash_peak_mm\":%.12g,\"final_mm\":%.12g}\n",
                now->wind_mps[0], now->rain_mm_h, run.rain, run.peak, run.overflow,
                run.evaporated, run.under_cover, run.final_mm);
}
