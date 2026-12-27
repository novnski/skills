#pragma once

#include <algorithm>
#include <cmath>
#include <optional>

namespace creative::effects {

// Travel along a supplied path on the receiver. Use seconds, metres and m/s.
// Select the earliest valid contact per region in the host's recorded timeline.
inline std::optional<double> arrival_at(double start, double distance, double speed) {
    if (!std::isfinite(start) || !std::isfinite(distance) || distance < 0 ||
        !std::isfinite(speed) || speed <= 0) return std::nullopt;
    const double t = start + distance / speed;
    if (!std::isfinite(t)) return std::nullopt;
    return t;
}

struct Response {
    double opening, edge, residue; // Independent unit masks, no color or alpha convention.
};

// A stylized front passes once, then its aftermark settles. All times in seconds.
// Sample in either direction. No event dispatch or hidden playback history.
inline std::optional<Response> sample(double arrival, double now, double passage, double settle) {
    if (!std::isfinite(arrival) || !std::isfinite(now) || !std::isfinite(passage) ||
        passage <= 0 || !std::isfinite(settle) || settle <= 0) return std::nullopt;
    const double age = now - arrival;
    if (!std::isfinite(age)) return std::nullopt;
    if (age <= 0) return Response{};
    const double u = std::min(age, passage) / passage;
    const double v = std::clamp(age - passage, 0., settle) / settle;
    return Response{u * u * (3 - 2 * u), 4 * u * (1 - u), v * v * (3 - 2 * v)};
}

} // namespace creative::effects
