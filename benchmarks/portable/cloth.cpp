// One cloth asset, two playback rates, independent instances and reset/replay.
// Reference checkpoints use panel.mjs with the same indices, link order and inputs.
#include "world-dynamics/scripts/cloth.hpp"

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <limits>
#include <span>
#include <vector>

using namespace creative::cloth;

int main() {
    Mesh mesh{
        .rest_m = {{0, 1, 0}, {1, 1, 0}, {0, 0, 0}, {1, 0, 0}},
        .triangles = {{0, 2, 1}, {1, 2, 3}},
        .links = {{0, 1, 2e-5}, {2, 3, 2e-5}, {0, 2, 1e-5},
                  {1, 3, 1e-5}, {0, 3, 2e-4}, {1, 2, 2e-4}},
        .pins = {0, 1}
    };
    const Config config{.gsm = 310, .dt_s = 1.0 / 240, .iterations = 14, .damping_per_s = 3.4};
    const auto initial = Panel::make(mesh, config);
    if (!initial || std::abs(initial->mass_kg() - 0.31) > 1e-12) return 1;
    auto invalid = mesh;
    invalid.links.push_back({1, 0, 0}); // Double stitching the same constraint.
    if (Panel::make(invalid, config)) return 2;
    invalid = mesh;
    invalid.triangles[0][1] = 4;
    if (Panel::make(invalid, config) || Panel::make(mesh, {.gsm = 0})) return 3;

    // Under partial shelter the exposed half carries the load. Reversing
    // triangle winding cannot change two-sided incident pressure.
    const Vec3 face_air[] = {{0, 0, 3}, {0, 0, 0}};
    auto control = *initial;
    const auto half = control.step(1, {.face_wind_mps = face_air});
    for (auto& f : mesh.triangles) std::swap(f[1], f[2]);
    auto reversed = Panel::make(mesh, config);
    if (!half || !reversed || std::abs(half.pressure_n[2] - 2.7) > 1e-12) return 4;
    const auto back = reversed->step(1, {.face_wind_mps = face_air});
    if (!back || half.pressure_n != back.pressure_n) return 5;

    // Move a restrained sample with the air and deliberately conflict with
    // a collider. All corners clear the sphere, but a face intersects it.
    mesh.pins = {0, 1, 2, 3};
    auto rigid = Panel::make(mesh, config);
    const double z = 3 * config.dt_s;
    const Target carry[] = {{0, {0, 1, z}}, {1, {1, 1, z}}, {2, {0, 0, z}}, {3, {1, 0, z}}};
    const Sphere elbow[] = {{{0.25, 0.50, -0.099}, 0.1}};
    if (!rigid || rigid->step(1, {.spheres = elbow}).error != Error::contact || rigid->tick() != 0)
        return 6;
    const auto moving = rigid->step(1, {.wind_mps = {5, 0, 3}, .targets = carry});
    if (!moving || std::abs(moving.pressure_n[2]) > 1e-12) return 7;

    auto panel = *initial;
    std::vector<std::array<Vec3, 4>> history;
    double first_n = 0, reverse_n = 0, clearance_m = 0, peak_strain = 0, loaded_m = 0;
    for (const int per_frame : {4, 10}) {
        panel.reset();
        if (panel.tick() != 0 || panel.positions_m()[2] != mesh.rest_m[2]) return 8;
        for (int frame = 0; frame < 720 / per_frame; ++frame) {
            for (int sub = 1; sub <= per_frame; ++sub) {
                const int t = frame * per_frame + sub;
                if (t == 61 && per_frame == 10) {
                    // Failed calls must leave both visible and hidden state replayable.
                    const Target bad[] = {{3, {0, 0, 0}}};
                    const auto nan = std::numeric_limits<double>::quiet_NaN();
                    if (panel.step(t + 1) || panel.step(t, {.wind_mps = {0, 0, nan}}) ||
                        panel.step(t, {.targets = bad}) ||
                        panel.step(t, {.face_wind_mps = std::span(face_air).first(1)}) ||
                        panel.step(t, {.wind_mps = {0, 0, 1e200}}) || panel.tick() != 60 ||
                        panel.positions_m()[2] != history[59][2]) return 9;
                }
                const double dz = t > 120 && t < 180 ? 0.001 * std::min(t - 120, 180 - t) : 0;
                const Target targets[] = {{0, {0, 1, dz}}, {1, {1, 1, dz}}};
                Input in{.wind_mps = {0, 0, t <= 60 ? 3.0 : t <= 120 ? -3.0 : 0.0}};
                if (dz > 0) in.targets = targets;
                if (t == 1) in.spheres = elbow;
                const auto result = panel.step(t, in);
                if (!result || panel.tick() != static_cast<std::uint64_t>(t)) return 10;
                const auto x = panel.positions_m();
                if (x[0] != targets[0].position_m || x[1] != targets[1].position_m) return 11;
                const std::array pose{x[0], x[1], x[2], x[3]};
                if (per_frame == 4) history.push_back(pose);
                else if (pose != history[t - 1]) return 12;
                peak_strain = std::max(peak_strain, result.max_abs_strain);
                if (t == 1) {
                    first_n = result.pressure_n[2];
                    if (!result.min_clearance_m) return 13;
                    clearance_m = *result.min_clearance_m;
                    if (clearance_m < -1e-9 || std::abs(x[2][2] - 0.00200041677164) > 1e-9)
                        return 14;
                }
                if (t == 60) loaded_m = x[2][2];
                if (t == 61) reverse_n = result.pressure_n[2];
                if (t == 150 && std::abs(x[2][2] + 0.06119510269915) > 1e-8) return 15;
            }
        }
    }
    const double settled_m = panel.positions_m()[2][2];
    if (initial->tick() || std::abs(first_n - 5.4) > 1e-12 ||
        std::abs(loaded_m - 0.32220139500719) > 1e-8 ||
        std::abs(reverse_n + 7.65239276481693) > 1e-8 ||
        std::abs(peak_strain - 0.00049713656802) > 1e-8 ||
        std::abs(settled_m + 0.00029272579946) > 1e-8) return 16;

    // A light fabric released into a gust must reject a coarse step before
    // explicit drag reverses the relative velocity and accelerates it away.
    const Input gust{.wind_mps = {0, 0, 10}};
    auto held = Panel::make(mesh, {.gsm = 20});
    if (!held || !held->step(1, gust)) return 17;
    mesh.pins.clear();
    auto released = Panel::make(mesh, {.gsm = 20});
    if (!released || released->step(1, gust).error != Error::unstable ||
        released->tick() || !std::ranges::equal(released->positions_m(), mesh.rest_m)) return 18;
    const auto parallel = released->step(1, {.wind_mps = {10, 0, 0}});
    if (!parallel || parallel.pressure_n != Vec3{} || released->positions_m()[2][2] != 0)
        return 19;

    constexpr int hz = 480;
    auto fine = Panel::make(mesh, {.gsm = 20, .dt_s = 1.0 / hz});
    if (!fine) return 20;
    double travel = 0;
    for (int i = 1; i <= hz; ++i) {
        const auto step = fine->step(i, gust);
        const auto next = fine->positions_m()[2][2];
        if (!step || (i == 1 && std::abs(step.pressure_n[2] - 60.0) > 1e-10) ||
            next <= travel || (next - travel) * hz > 10.000001 || step.max_abs_strain > 1e-8)
            return 21;
        travel = next;
    }
    if (travel < 9 || travel > 10) return 22;

    // Each face contributes only 0.625 at the free center. Check the sum,
    // then retry the same tick with one exposed face and three sheltered.
    mesh.rest_m.push_back({0.5, 0.5, 0});
    mesh.triangles = {{0, 2, 4}, {2, 3, 4}, {3, 1, 4}, {1, 0, 4}};
    mesh.links = {{0, 4, 1e-5}, {1, 4, 1e-5}, {2, 4, 1e-5}, {3, 4, 1e-5}};
    mesh.pins = {0, 1, 2, 3};
    auto stretched = Panel::make(mesh, {.gsm = 20});
    if (!stretched || stretched->step(1, gust).error != Error::unstable) return 23;
    const Vec3 partial[] = {{0, 0, 10}, {}, {}, {}};
    const auto retry = stretched->step(1, {.face_wind_mps = partial});
    if (!retry || std::abs(retry.pressure_n[2] - 15.0) > 1e-10 ||
        stretched->positions_m()[4][2] <= 0) return 24;

    std::printf("{\"ticks\":720,\"mass_kg\":%.15g,\"first_n\":%.15g,\"reverse_n\":%.15g,"
                "\"loaded_m\":%.15g,\"settled_m\":%.15g,\"peak_strain\":%.15g,"
                "\"clearance_m\":%.15g,\"sheltered_n\":%.15g,\"light_travel_m\":%.15g}\n",
                panel.mass_kg(), first_n, reverse_n, loaded_m, settled_m, peak_strain,
                clearance_m, half.pressure_n[2], travel);
}
