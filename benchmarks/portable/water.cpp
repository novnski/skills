// Replay both shipped JavaScript fixtures in metres, then drive a small harbor
// with a gust, sample it at a moving blend and seek by reset and replay.
#include "world-dynamics/scripts/water.hpp"
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <limits>
#include <vector>

namespace {
using namespace creative::water;
constexpr double bad = std::numeric_limits<double>::quiet_NaN();
void require(bool pass, int line) {
    if (!pass) {
        std::fprintf(stderr, "water replay failed at line %d\n", line);
        std::exit(EXIT_FAILURE);
    }
}
#define CHECK(condition) require((condition), __LINE__)

struct Pulse {
    double arrival = -1, signal = 0, residue = 0, drift = 0;
};

Pulse inlet(bool wall) {
    constexpr Grid grid{96, 52, 0.2};
    std::vector<double> bed(grid.width * grid.height, 1);
    if (wall)
        for (std::size_t i = 52; i < bed.size(); i += grid.width) bed[i] = 0;
    auto field = Basin::make(grid, bed, {.drag = 0.54});
    CHECK(field && field->safe_step() >= 1.0 / 36);
    for (std::size_t i = 0; i < bed.size(); ++i) {
        const double h = 0.12 * std::max(0.0, 1 - std::abs(double(i % grid.width) - 18) / 3);
        if (h > 0) CHECK(field->seed(i, h));
    }
    const double initial = field->volume_change();
    CHECK(std::abs(initial - 0.7488) < 1e-10);
    Pulse p;
    for (int tick = 1; tick <= 432; ++tick) {
        CHECK(field->step(1.0 / 36));
        p.drift = std::max(p.drift, std::abs(field->volume_change() / initial - 1));
        const double h = std::abs(field->cells()[24 * grid.width + 68].level);
        if (h > 0.004 && p.arrival < 0) p.arrival = tick / 36.0;
        p.signal = std::max(p.signal, h);
        if (tick > 411)
            for (const auto& cell : field->cells()) p.residue = std::max(p.residue, std::abs(cell.level));
    }
    CHECK(p.drift < 1e-9 && p.residue < 0.02);
    return p;
}

double fade(int hz) {
    const std::array<double, 4> bed{1, 1, 1, 1};
    auto field = Basin::make({2, 2, 0.2}, bed, {.half_life = 0.5});
    CHECK(field.has_value());
    for (std::size_t i = 0; i < bed.size(); ++i) CHECK(field->seed(i, 0, 1));
    for (int i = 0; i < hz; ++i) CHECK(field->step(1.0 / hz));
    const auto cell = field->cells()[0];
    CHECK(cell.source == 0 && std::abs(cell.foam - 0.25) < 1e-10);
    return cell.foam;
}

struct Wake { double x1 = 0, x24 = 0, speed24 = 0, peak90 = 0; };

// Compare a brush leaving each wall against its reflection. A normal face
// reflects to the previous cell's face, while dye and tangential speed do not.
struct MirrorError { double dye = 0, speed = 0; };

MirrorError mirrored_strokes() {
    MirrorError worst;
    for (bool along_z : {false, true}) {
        const Grid grid = along_z ? Grid{8, 16, 0.1} : Grid{16, 8, 0.1};
        const auto stride = along_z ? grid.width : 1;
        const auto pair = [along_z](double n, double t) { return along_z ? Vec2{t,n} : Vec2{n,t}; };
        auto low = Flow::make(grid), high = Flow::make(grid);
        CHECK(low && high);
        for (double speed : {0.5, 1., 3., 8.}) {
            low->reset();
            high->reset();
            CHECK(low->impulse(pair(0.05, 0.35), pair(speed, 1), 0.3));
            CHECK(high->impulse(pair(1.55, 0.35), pair(-speed, 1), 0.3));
            for (int tick = 0; tick <= 30; ++tick) {
                if (tick) CHECK(low->step(1.0 / 60) && high->step(1.0 / 60));
                const auto a = low->cells(), b = high->cells();
                for (std::size_t i = 0; i < a.size(); ++i) {
                    const auto n = along_z ? i / grid.width : i % grid.width;
                    const auto j = i - n * stride + (15 - n) * stride;
                    const double tangent = along_z ? a[i].u - b[j].u : a[i].v - b[j].v;
                    const double opposite = n == 15 ? 0 : (along_z ? b[j-stride].v : b[j-stride].u);
                    const double normal = (along_z ? a[i].v : a[i].u) + opposite;
                    worst.dye = std::max(worst.dye, std::abs(a[i].dye - b[j].dye));
                    worst.speed = std::max({worst.speed, std::abs(tangent), std::abs(normal)});
                }
            }
        }
    }
    if (worst.dye > 1e-10 || worst.speed > 1e-10)
        std::fprintf(stderr, "mirrored strokes differed by %.12g dye and %.12g m/s\n",
                     worst.dye, worst.speed);
    CHECK(worst.dye <= 1e-10 && worst.speed <= 1e-10);
    return worst;
}

Wake stroke() {
    constexpr Grid grid{64, 36, 2.5};
    auto flow = Flow::make(grid, {.iterations = 24, .drag = 1.5, .fade = 1.25});
    CHECK(flow && !flow->step(0.1) && !flow->impulse({bad, 45}, {30, 0}, 12));
    CHECK(!flow->impulse({18, 45}, {30, 0}, 0));
    CHECK(flow->impulse({18, 45}, {30, 0}, 12, 0.7));
    Wake wake;
    double peak1 = 0;
    for (int tick = 1; tick <= 90; ++tick) {
        CHECK(flow->step(1.0 / 60));
        double mass = 0, weighted = 0, energy = 0, peak = 0;
        const auto cells = flow->cells();
        for (std::size_t i = 0; i < cells.size(); ++i) {
            const auto& c = cells[i];
            CHECK(c.dye >= 0 && c.dye <= 1);
            if (i % grid.width == grid.width - 1) CHECK(c.u == 0);
            if (i + grid.width >= cells.size()) CHECK(c.v == 0);
            if (i % grid.width >= 57) CHECK(c.dye <= 0.001);
            mass += c.dye;
            weighted += c.dye * (i % grid.width + 0.5) * grid.cell;
            energy += c.u * c.u + c.v * c.v;
            peak = std::max(peak, c.dye);
        }
        CHECK(mass > 0 && std::isfinite(energy));
        if (tick == 1) { wake.x1 = weighted / mass; peak1 = peak; }
        if (tick == 24) { wake.x24 = weighted / mass; wake.speed24 = std::sqrt(energy / cells.size()); }
        if (tick == 90) wake.peak90 = peak;
    }
    CHECK(wake.x24 > wake.x1 && wake.peak90 < 0.45 * peak1);
    // Mirror examples/stroke.json onto the JS solver's explicitly stored +X wall.
    CHECK(std::abs(wake.x24 - 20.470934) < 0.0001 && std::abs(wake.speed24 - 0.840706) < 0.0001);
    flow->reset();
    CHECK(flow->step(1.0 / 60));
    for (const auto& c : flow->cells()) CHECK(c.u == 0 && c.v == 0 && c.dye == 0);
    return wake;
}

double harbor() {
    const std::array<double, 4> diagonal{1, 0, 0, 1};
    auto pockets = Basin::make({2, 2, 1}, diagonal);
    CHECK(pockets && pockets->seed(0, 0.1, 1));
    const auto isolated = pockets->sample({1.01, 1.01});
    CHECK(isolated && isolated->surface.height == 0 && isolated->foam == 0);
    CHECK(!pockets->sample({bad, 0}) && !pockets->sample({2, 2}));
    const std::array<double, 4> flat{1, 1, 1, 1};
    auto inlet = Basin::make({2, 2, 1}, flat, {.wind_coupling = 1});
    CHECK(inlet && inlet->seed(0, 0.1) && inlet->seed(2, 0.1));
    const auto middle = inlet->sample({1, 1});
    CHECK(middle && std::abs(middle->surface.slope[0] + 0.1) < 1e-12);
    std::array<Vec2, 4> excessive;
    excessive.fill({1000, 0});
    CHECK(!inlet->step(0.1, excessive) && inlet->cells()[0].level == 0.1 && inlet->cells()[0].u == 0);
    constexpr Grid grid{7, 3, 0.5};
    std::array<double, 21> depth{};
    CHECK(!Basin::make(grid, depth));
    depth.fill(1);
    depth[0] = bad;
    CHECK(!Basin::make(grid, depth));
    depth[0] = 0.5;
    for (std::size_t i = 3; i < depth.size(); i += grid.width) depth[i] = 0;
    auto field = Basin::make(grid, depth, {.breaking = 0.01, .wind_coupling = 0.25});
    CHECK(field && !field->sample({1.75, 0.75}) && !field->sample({-1, 0}));
    CHECK(!field->seed(3, 0.1) && !field->seed(0, -0.5));
    CHECK(!field->step(field->safe_step() * 1.01) && !field->step(bad));
    std::array<Vec2, 21> air{};
    constexpr double dt = 1.0 / 60;
    auto gust = [&](double sign) {
        field->reset();
        for (std::size_t i = 0; i < air.size(); ++i)
            air[i] = {i % grid.width < 3 ? 8 * sign : 0, 0};
        for (int tick = 0; tick < 12; ++tick) CHECK(field->step(dt, air));
        const auto lee = field->sample({2.25, 0.75});
        const auto pier = field->sample({1.25, 0.75});
        CHECK(lee && lee->surface.height == 0 && lee->foam == 0);
        CHECK(pier && sign * pier->surface.height > 0.005 && std::abs(field->volume_change()) < 1e-12);
        if (sign > 0) CHECK(pier->foam > 0 && pier->foam <= 1);
        return pier->surface.height;
    };
    const double peak = gust(1);
    air.back()[1] = bad;
    CHECK(!field->step(dt, air) && !field->step(dt, std::span<const Vec2>(air).first(3)));
    CHECK(field->cells()[9].level == peak);
    CHECK(std::abs(gust(-1) + peak) < 1e-12 && gust(1) == peak);
    CHECK(field->step(dt) && field->cells()[9].level != peak);
    return peak;
}

double offshore() {
    const std::array<Swell, 1> waves{{{0.25, 8, {2, 0}, 2, 0}}};
    const auto crest = swell(waves, {2, 0}, 0);
    const auto trough = swell(waves, {2, 0}, 2);
    CHECK(crest && trough && std::abs(crest->height - 0.25) < 1e-12 && std::abs(trough->height + 0.25) < 1e-12);
    CHECK(!swell(waves, {0, bad}, 0) && !blend(*crest, *trough, 1.1));
    const auto mixed = [&](double x, double t) {
        const auto wave = swell(waves, {x, 0}, t);
        CHECK(wave.has_value());
        const auto result = blend(*wave, Surface{}, 0.5 + 0.1 * x + 0.2 * t, {0.1, 0}, 0.2);
        CHECK(result.has_value());
        return *result;
    };
    const auto s = mixed(1, 0);
    constexpr double d = 1e-5;
    const double slope = (mixed(1 + d, 0).height - mixed(1 - d, 0).height) / (2 * d);
    const double rate = (mixed(1, d).height - mixed(1, -d).height) / (2 * d);
    CHECK(std::abs(s.slope[0] - slope) < 1e-9 && std::abs(s.vertical_rate - rate) < 1e-9);
    CHECK(s.normal()[1] > 0 && std::abs(s.normal()[0] + slope * s.normal()[1]) < 1e-9);
    return rate;
}
} // namespace

int main() {
    const Pulse open = inlet(false), wall = inlet(true);
    CHECK(wall.signal == 0 && wall.arrival < 0 && std::abs(wall.residue - 0.00907435) < 1e-6);
    CHECK(std::abs(open.arrival - 109.0 / 36) < 1e-10 && std::abs(open.signal - 0.01992139) < 1e-6);
    const auto mirror = mirrored_strokes();
    const Wake wake = stroke();
    const double slow = fade(36), fast = fade(72), wind = harbor(), rate = offshore();
    std::printf("{\"arrival_s\":%.15g,\"signal_m\":%.15g,\"wall_m\":%.15g,\"residue_m\":%.15g,"
                "\"wall_residue_m\":%.15g,\"volume_drift\":%.15g,\"foam36\":%.15g,\"foam72\":%.15g,"
                "\"x1_m\":%.15g,\"x24_m\":%.15g,\"speed24_mps\":%.15g,\"peak90\":%.15g,"
                "\"wind_m\":%.15g,\"blend_mps\":%.15g,\"mirror_dye_error\":%.15g,\"mirror_mps_error\":%.15g}\n",
                open.arrival, open.signal, wall.signal, open.residue, wall.residue,
                std::max(open.drift, wall.drift), slow, fast, wake.x1, wake.x24, wake.speed24,
                wake.peak90, wind, rate, mirror.dye, mirror.speed);
}
