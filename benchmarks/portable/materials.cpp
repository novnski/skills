// A rain shower passes over a timber deck, a metal fitting and a cloth sail.
// Catch a moving cut, shared gloss, duplicate N.L, reversed cloth, lost dampness,
// a film that replaces the body, stale state on replay and malformed host values.
#include "material-realism/scripts/materials.hpp"

#include <cmath>
#include <cstdio>
#include <limits>
#include <numbers>

using namespace creative::materials;

int main() {
    constexpr double pi = std::numbers::pi;
    const auto near = [](double a, double b) {
        return std::isfinite(a) && std::abs(a - b) < 1e-9;
    };
    const Vec3 up{0, 1, 0}, white{1, 1, 1};
    const Probe key{up, up, up, white};
    const Probe side{up, up, {0.8, 0.6, 0}, white};
    const Probe back{up, up, {0, -1, 0}, white};

    // Two cuts along the same radial mark. The second cut keeps its original stock frame.
    const Stock log{up, {1, 0, 0}, 0.003};
    const auto end = timber_coordinates(log, {0.009, 0, -0.012});
    const auto cut = timber_coordinates(log, {0.009, 1.2, -0.012});
    const auto pith = timber_coordinates(log, {0, 1.2, 0});
    if (!end || !cut || !pith || !near(end->rings, 5) || !near(cut->rings, end->rings)
        || !near(cut->axial_m, 1.2) || !near(cut->angle_rad, std::atan2(4.0, 3.0))
        || !near(pith->angle_rad, 0)) return 1;

    // Normal incidence at roughness one gives visibility 1/4, D = 1/pi.
    const Opaque deck{{0.5, 0.3, 0.1}, 1, 0, 1.5};
    const Opaque fitting{{0.8, 0.4, 0.2}, 1, 1, 1.5};
    const auto dry = opaque_direct(deck, key);
    const auto metal = opaque_direct(fitting, key);
    const auto shade = opaque_direct(deck, back);
    const auto matte = opaque_direct({white, 1, 0, 1}, side);
    // Schlick retains a small grazing term even at IOR 1. Visibility is 0.5 / (1 + 0.6).
    const double side_f = std::pow(1 - std::sqrt(0.8), 5);
    if (!dry || !metal || !shade || !matte || !near((*dry)[0], 0.49 / pi)
        || !near((*metal)[1], 0.1 / pi) || *shade != Vec3{}
        || !near((*matte)[2], 0.6 * (1 - side_f + side_f * 0.5 / 1.6) / pi)) return 2;

    const Woven sail{{0.5, 0.3, 0.25}, 0.8, 0.2};
    const auto lit = woven_direct(sail, key);
    const auto through = woven_direct(sail, back);
    const auto reverse = woven_direct(sail, {{0, -1, 0}, up, up, white});
    const auto edge = woven_direct(sail, {up, {1, 0, 0}, up, white});
    if (!lit || !through || !reverse || !edge || *lit != *reverse
        || !near((*lit)[2], 0.2 / pi) || !near((*through)[2], 0.05 / pi)
        || !near((*edge)[2], 0.36 / pi)) return 3;

    // One retained swatch, six snapshots. The host owns the weather clock.
    const Porous wood{deck.base, {0.2, 0.12, 0.04}, deck.roughness, deck.ior, 0.35};
    const Moisture states[]{{0, 0}, {0.5, 0.5}, {0.5, 1}, {0.5, 0}, {0, 0}, {0.5, 0.5}};
    double red[6]{};
    for (int i = 0; i < 6; ++i) {
        const auto surface = sample_wetting(wood, states[i]);
        if (!surface || !near(surface->body[0], 0.5 - 0.3 * states[i].absorption)) return 4;
        const auto color = wet_body_direct(*surface, up, key);
        if (!color) return 5;
        red[i] = (*color)[0];
    }
    const auto covered = sample_wetting(wood, {0.5, 1});
    if (!covered) return 6;
    const auto tilted = wet_body_direct(*covered, {0.8, 0.6, 0}, key);
    const double water = 1.333;
    const double film_f0 = std::pow((water - 1) / (water + 1), 2);
    const double body_f0 = std::pow((deck.ior - water) / (deck.ior + water), 2);
    const double full = film_f0 / (4 * std::pow(wood.film_roughness, 4))
        + std::pow(1 - film_f0, 2) * ((1 - body_f0) * 0.35 + body_f0 / 4);
    if (!tilted || !near(red[0], (*dry)[0]) || !near(red[2], full / pi)
        || !near(red[1], (red[2] + red[3]) / 2) || !(red[3] < red[0])
        || !((*tilted)[0] < red[2]) || red[4] != red[0] || red[5] != red[1]) return 7;

    // A corrupt import must never look like a valid black sample.
    const double nan = std::numeric_limits<double>::quiet_NaN();
    const double huge = std::numeric_limits<double>::max();
    if (opaque_direct(deck, {up, {}, up, white}) || opaque_direct({white, 1, 0, 0}, key)
        || opaque_direct({white, 0, 1, 1.5}, {up, up, up, {huge, 0, 0}})
        || woven_direct(sail, {up, up, up, {-1, 0, 0}}) || woven_direct({white, nan, 0}, key)
        || sample_wetting(wood, {-1, 0}) || sample_wetting(wood, {0, 1.1})
        || wet_body_direct(*covered, {0, nan, 0}, key)
        || timber_coordinates({up, up, 1}, {}) || timber_coordinates({up, {1, 0, 0}, 0}, {})
        || timber_coordinates(log, {huge, 0, 0})) return 8;

    std::printf("{\"rings\":%.12g,\"metal_g\":%.12g,\"sail_back_b\":%.12g,"
                "\"dry_r\":%.12g,\"patchy_r\":%.12g,\"covered_r\":%.12g,\"drained_r\":%.12g}\n",
                cut->rings, (*metal)[1], (*through)[2], red[0], red[1], red[2], red[3]);
}
