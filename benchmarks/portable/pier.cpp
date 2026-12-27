// One weather clock for a planted bank, wind-driven water and a floating pier.
// See pier.md for the failure cases, controls and limits of these visual proxies.
#include "material-realism/scripts/materials.hpp"
#include "natural-environments/scripts/terrain.hpp"
#include "world-dynamics/scripts/cloth.hpp"
#include "world-dynamics/scripts/water.hpp"
#include "world-dynamics/scripts/weather.hpp"

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <optional>
#include <vector>

namespace {
using namespace creative;
constexpr int hz = 120;
constexpr double dt = 1.0 / hz;
constexpr water::Grid grid{12, 5, 0.5};
constexpr water::Vec2 mooring{5.25, 0.75};
constexpr double rail = 1.8;
constexpr weather::Field wind{.mean_mps = {4, 0, 0}, .gust_fraction = 0.5,
                              .scale_m = 8, .band_fraction = 0.2, .seed = 19};

struct Bank {
    std::array<double, grid.width * grid.height> depth{};
    std::vector<terrain::Root> reeds;
};

bool plant(Bank& bank) {
    // A straight bank rises towards +Z. Both triangles have the same slope in each row.
    constexpr double profile[]{-0.65, -0.65, -0.5, -0.3, 0.1, 0.25};
    constexpr terrain::Grid frame{grid.width + 1, grid.height + 1, grid.cell, 0, 0, 0};
    std::array<double, frame.cols * frame.rows> heights{};
    for (std::size_t i = 0; i < heights.size(); ++i) heights[i] = profile[i / frame.cols];
    terrain::Mesh mesh;
    const terrain::Window source{{0, 0, frame.cols, frame.rows}, heights};
    if (terrain::build_tile(frame, source, {0, 0, grid.width, grid.height}, mesh)
        != terrain::Status::ok) return false;
    for (std::size_t i = 0; i < bank.depth.size(); ++i) {
        const auto a = i + i / grid.width;
        const double bed = 0.5 * (mesh.points[a][1] + mesh.points[a + frame.cols][1]);
        bank.depth[i] = std::max(0.0, -bed);
    }
    return terrain::scatter(mesh, {}, {8, 17, 0.9, 0.12, 500}, bank.reeds) == terrain::Status::ok
        && !bank.reeds.empty();
}

// One shallow reservoir. The first half darkens timber, the excess covers the grain.
std::optional<double> deck_red(double wetness) {
    const materials::Porous wood{{0.5, 0.3, 0.15}, {0.2, 0.12, 0.06}, 0.8, 1.5, 0.25};
    const materials::Probe side{{0, 1, 0}, {0, 1, 0}, {0.8, 0.6, 0}, {1, 1, 1}};
    const auto patch = materials::sample_wetting(wood, {std::min(1.0, 2 * wetness),
                                                        std::max(0.0, 2 * wetness - 1)});
    if (!patch) return {};
    const auto light = materials::wet_body_direct(*patch, side.normal, side);
    if (!light) return {};
    return (*light)[0];
}

struct Tick {
    double heave_m, hem_x_m, reed_x_m, film_mm, red;
    bool operator==(const Tick&) const = default;
};
struct Run {
    std::vector<Tick> trace;
    double caught_mm{}, runoff_mm{}, evaporated_mm{}, max_drift_m3{}, final_red{};
};

bool replay(const Bank& bank, weather::Field air, weather::Exposure cover, int ticks_per_frame,
            Run& run) {
    auto basin = water::Basin::make(grid, bank.depth, {.drag = 0.9, .wind_coupling = 0.004});
    if (!basin || dt > basin->safe_step() || basin->sample({5.25, 2.25})) return false;
    for (const auto& reed : bank.reeds)
        if (basin->sample({reed.position[0], reed.position[2]})) return false;

    // A short canvas screen hanging across the wind. Both top corners ride the rail.
    const cloth::Mesh screen{
        .rest_m = {{5.25, rail, 0.5}, {5.25, rail, 1}, {5.25, rail - 0.6, 0.5}, {5.25, rail - 0.6, 1}},
        .triangles = {{0, 2, 1}, {1, 2, 3}},
        .links = {{0, 1, 2e-5}, {2, 3, 2e-5}, {0, 2, 1e-5},
                  {1, 3, 1e-5}, {0, 3, 2e-4}, {1, 2, 2e-4}},
        .pins = {0, 1}
    };
    auto panel = cloth::Panel::make(screen, {.gsm = 390, .dt_s = dt, .damping_per_s = 4});
    if (!panel) return false;
    weather::Film film;
    weather::Receiver deck{.capacity_mm = 0.024, .drying_mm_h = 3.6};
    std::vector<double> bend(bank.reeds.size());
    std::array<water::Vec2, grid.width * grid.height> forcing{};
    const double response = -std::expm1(-dt / 0.18);
    for (int frame = 0; frame < 12 * hz; frame += ticks_per_frame) {
        for (int k = 0; k < ticks_per_frame; ++k) {
            const int i = frame + k;
            const double t = i * dt;
            air.rain_mm_h = i >= 2 * hz && i < 5 * hz ? 36 : 0;
            if (i == 6 * hz) air.mean_mps = {};
            for (std::size_t j = 0; j < forcing.size(); ++j) {
                const double x = (j % grid.width + 0.5) * grid.cell;
                const double z = (j / grid.width + 0.5) * grid.cell;
                const auto local = weather::sample(air, {x, 0, z}, t);
                if (!local) return false;
                forcing[j] = {local->wind_mps[0], local->wind_mps[2]};
            }
            if (!basin->step(dt, forcing)) return false;
            const auto wave = basin->sample(mooring);
            const double drift = std::abs(basin->volume_change());
            if (!wave || !(drift < 1e-10)) return false;
            run.max_drift_m3 = std::max(run.max_drift_m3, drift);
            const double y = wave->surface.height;

            // A shallow bend responds to local air without translating the root.
            double tips = 0;
            for (std::size_t j = 0; j < bend.size(); ++j) {
                const auto& reed = bank.reeds[j];
                const auto local = weather::sample(air, reed.position, t);
                if (!local) return false;
                const double target = (0.02 + reed.variation * 0.01) * local->wind_mps[0];
                bend[j] += response * (target - bend[j]);
                tips += bend[j];
            }

            const auto gust = weather::sample(air, {mooring[0], rail + y, mooring[1]}, t, cover);
            const auto rain = weather::sample(air, {mooring[0], 0.3 + y, mooring[1]}, t, cover);
            if (!gust || !rain) return false;
            const cloth::Target pins[]{{0, {5.25, rail + y, 0.5}}, {1, {5.25, rail + y, 1}}};
            if (!panel->step(i + 1, {.wind_mps = gust->wind_mps, .targets = pins})) return false;
            const auto pose = panel->positions_m();
            for (auto pin : screen.pins) {
                const auto& rest = screen.rest_m[pin];
                if (pose[pin][0] != rest[0] || pose[pin][2] != rest[2]
                    || std::abs(pose[pin][1] - rest[1] - wave->surface.height) > 1e-12) return false;
            }
            const double hem = (pose[2][0] + pose[3][0]) * 0.5 - mooring[0];

            deck.velocity_mps[1] = wave->surface.vertical_rate;
            const auto transfer = weather::advance(film, deck, *rain, dt);
            if (!transfer) return false;
            run.caught_mm += transfer->caught_mm;
            run.runoff_mm += transfer->runoff_mm;
            run.evaporated_mm += transfer->evaporated_mm;
            const auto red = deck_red(transfer->wetness);
            if (!red || !std::isfinite(tips)) return false;
            run.trace.push_back({y, hem, tips / bend.size(), film.water_mm, *red});
        }
        if (ticks_per_frame == 2 && !basin->sample({1.25, 0.75})) return false;
    }

    // Fast-forward only the receiver under zero rain and constant drying demand.
    const auto clear = weather::sample(air, {5.25, 0.3, 0.75}, 12, cover);
    if (!clear) return false;
    const auto dry = weather::advance(film, deck, *clear, 60);
    if (!dry || film.water_mm != 0) return false;
    run.evaporated_mm += dry->evaporated_mm;
    const auto red = deck_red(dry->wetness);
    if (!red) return false;
    run.final_red = *red;
    return std::abs(run.caught_mm - run.evaporated_mm - run.runoff_mm) < 1e-10;
}
} // namespace

int main() {
    Bank bank;
    if (!plant(bank)) return 1;
    const auto first = weather::sample(wind, {1.25, rail, 0.75}, 2);
    const auto early = weather::sample(wind, {5.25, rail, 0.75}, 2);
    const auto later = weather::sample(wind, {5.25, rail, 0.75}, 3);
    if (!first || !early || !later || first->wind_mps != later->wind_mps
        || first->wind_mps == early->wind_mps) return 2;

    auto calm = wind;
    calm.mean_mps = {};
    Run open, roof, still, again;
    if (!replay(bank, wind, {}, 4, open) || !replay(bank, wind, {0.2, 0}, 4, roof)
        || !replay(bank, calm, {}, 4, still) || !replay(bank, wind, {}, 2, again)) return 3;
    if (open.trace != again.trace || open.final_red != again.final_red
        || open.caught_mm != again.caught_mm || open.runoff_mm != again.runoff_mm) return 4;
    double rise = 0, reed = 0, hem = 0, lee = 0;
    const double dry = open.trace.front().red;
    for (std::size_t i = 0; i < open.trace.size(); ++i) {
        const auto& a = open.trace[i];
        const auto& b = roof.trace[i];
        const auto& c = still.trace[i];
        if (a.heave_m != b.heave_m || a.reed_x_m != b.reed_x_m || b.film_mm != 0
            || b.red != dry || c.heave_m != 0 || c.reed_x_m != 0 || c.hem_x_m != 0) return 5;
        rise = std::max(rise, a.heave_m);
        reed = std::max(reed, a.reed_x_m);
        hem = std::max(hem, a.hem_x_m);
        lee = std::max(lee, b.hem_x_m);
    }
    if (!(rise > 0 && reed > 0 && hem > lee && lee > 0)) return 6;
    const auto& wet = open.trace[5 * hz - 1];
    const auto& fading = open.trace.back();
    if (!(open.runoff_mm > 0 && wet.film_mm > fading.film_mm && fading.film_mm > 0
          && wet.red < dry && fading.red < dry && still.trace.back().red < dry
          && open.final_red == dry && roof.caught_mm == 0)) return 7;

    std::printf("{\"reeds\":%zu,\"peak_tip_m\":%.12g,\"peak_heave_m\":%.12g,"
                "\"open_hem_m\":%.12g,\"covered_hem_m\":%.12g,\"max_drift_m3\":%.12g,"
                "\"caught_mm\":%.12g,\"runoff_mm\":%.12g,\"retained_mm\":%.12g,"
                "\"dry_r\":%.12g,\"wet_r\":%.12g,\"restored_r\":%.12g}\n",
                bank.reeds.size(), reed, rise, hem, lee, open.max_drift_m3,
                open.caught_mm, open.runoff_mm, fading.film_mm, dry, wet.red, open.final_red);
}
