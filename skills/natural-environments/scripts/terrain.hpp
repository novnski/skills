#pragma once

#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <limits>
#include <numbers>
#include <optional>
#include <span>
#include <utility>
#include <vector>

namespace creative::terrain {

using Index = std::uint32_t;
using Point = std::array<double, 3>;

// One north-first master. West and north locate the northwest sample center
// in a local east/north frame. Positions use east, up, south in metres.
struct Grid {
    Index cols, rows;
    double cell_m, west_m, north_m, datum_m;
};

struct Rect {
    Index col, row, cols, rows;
};

struct Window {
    Rect samples;
    std::span<const double> heights_m; // Row-major, borrowed only during build_tile.
    std::optional<double> no_data = {};
};

struct Face {
    Index id; // Unique master triangle ID, independent of tile boundaries.
    std::array<Index, 3> vertex; // Tile-local vertex indices.
    bool operator==(const Face&) const = default;
};

struct Mesh {
    std::vector<Point> points, normals;
    std::vector<Face> faces;
    bool operator==(const Mesh&) const = default;
};

struct Planting {
    double density; // Candidates per square metre of actual surface.
    Index seed;
    double min_up, min_height_m;
    std::size_t max_candidates; // Includes candidates rejected by habitat filters.
};

struct Root {
    Index face, slot;
    Point position, normal, weights;
    double variation, yaw_rad;
    bool operator==(const Root&) const = default;
};

enum class Status { ok, invalid_grid, invalid_window, missing_height, precision,
                    invalid_mesh, invalid_planting, budget };

namespace detail {
inline bool fits(Rect r, Index cols, Index rows) {
    return r.cols && r.rows && r.col < cols && r.row < rows &&
           r.cols <= cols - r.col && r.rows <= rows - r.row;
}

inline bool representable(double value) {
    return std::isfinite(value) && std::abs(value) <= std::numeric_limits<float>::max();
}

// Tiles are already in ascending master order. Imported faces may be reordered.
// Sort only their IDs so vertex bindings and the caller's face order stay intact.
inline bool unique_face_ids(std::span<const Face> faces) {
    for (std::size_t i = 1; i < faces.size(); ++i) {
        if (faces[i - 1].id < faces[i].id) continue;
        if (faces[i - 1].id == faces[i].id) return false;
        std::vector<Index> ids;
        ids.reserve(faces.size());
        for (const auto& face : faces) ids.push_back(face.id);
        std::sort(ids.begin(), ids.end());
        return std::adjacent_find(ids.begin(), ids.end()) == ids.end();
    }
    return true;
}

// Same unsigned 32-bit mixing and [0,1) scaling as root-sites.mjs.
inline double noise(Index i, Index seed) {
    Index v = i ^ seed;
    v = (v ^ (v >> 16)) * 0x7feb352du;
    v = (v ^ (v >> 15)) * 0x846ca68bu;
    return static_cast<double>(v ^ (v >> 16)) / 4294967296.0;
}
} // namespace detail

// Own the half-open rectangle of cells. Share edge samples and use a one-sample
// halo for central differences. Only the outer master edge is one-sided.
[[nodiscard]] inline Status build_tile(const Grid& grid, Window window, Rect cells, Mesh& out) {
    if (grid.cols < 2 || grid.rows < 2 || !std::isfinite(grid.cell_m) || grid.cell_m <= 0 ||
        !std::isfinite(grid.west_m) || !std::isfinite(grid.north_m) || !std::isfinite(grid.datum_m))
        return Status::invalid_grid;
    const Index last_col = grid.cols - 1, last_row = grid.rows - 1;
    if (std::uint64_t(last_col) * last_row > std::numeric_limits<Index>::max() / 2u)
        return Status::budget;
    const Rect w = window.samples;
    if (!detail::fits(cells, last_col, last_row) || !detail::fits(w, grid.cols, grid.rows) ||
        std::uint64_t(w.cols) * w.rows != window.heights_m.size() ||
        (window.no_data && !std::isfinite(*window.no_data))) return Status::invalid_window;

    const Index end_col = cells.col + cells.cols, end_row = cells.row + cells.rows;
    if (w.col > cells.col - (cells.col > 0) || w.row > cells.row - (cells.row > 0) ||
        w.col + w.cols <= end_col + (end_col < last_col) ||
        w.row + w.rows <= end_row + (end_row < last_row)) return Status::invalid_window;

    const Index stride = cells.cols + 1;
    const auto count = std::uint64_t(stride) * (cells.rows + 1);
    if (count > 4'000'000) return Status::budget;

    // Round the published positions before choosing diagonals, like relief-grid.mjs.
    auto read = [&](Index col, Index row, Point& p) {
        const double raw = window.heights_m[std::size_t(row - w.row) * w.cols + col - w.col];
        if (!std::isfinite(raw) || window.no_data == raw) return Status::missing_height;
        p = {grid.west_m + col * grid.cell_m, raw - grid.datum_m,
             -grid.north_m + row * grid.cell_m};
        for (double& component : p) {
            if (!detail::representable(component)) return Status::precision;
            component = static_cast<float>(component);
        }
        return Status::ok;
    };
    Mesh next;
    next.points.reserve(static_cast<std::size_t>(count));
    next.normals.reserve(static_cast<std::size_t>(count));
    next.faces.reserve(2u * cells.cols * cells.rows);
    for (Index row = cells.row; row <= end_row; ++row) {
        for (Index col = cells.col; col <= end_col; ++col) {
            Point p, left, right, north, south;
            if (auto s = read(col, row, p); s != Status::ok) return s;
            if (auto s = read(col - (col > 0), row, left); s != Status::ok) return s;
            if (auto s = read(col + (col < last_col), row, right); s != Status::ok) return s;
            if (auto s = read(col, row - (row > 0), north); s != Status::ok) return s;
            if (auto s = read(col, row + (row < last_row), south); s != Status::ok) return s;
            if ((col && left[0] >= p[0]) || (col < last_col && right[0] <= p[0]) ||
                (row && north[2] >= p[2]) || (row < last_row && south[2] <= p[2]))
                return Status::precision;
            const double dx = (right[1] - left[1]) / (right[0] - left[0]);
            const double dz = (south[1] - north[1]) / (south[2] - north[2]);
            const double inv = 1.0 / std::sqrt(dx * dx + 1.0 + dz * dz);
            next.normals.push_back({-dx * inv, inv, -dz * inv});
            const auto d = static_cast<Index>(next.points.size());
            next.points.push_back(p);
            if (row == cells.row || col == cells.col) continue;
            const Index a = d - stride - 1, b = d - stride, c = d - 1;
            const bool bc = std::abs(next.points[b][1] - next.points[c][1]) <=
                            std::abs(next.points[a][1] - p[1]);
            const Index id = 2u * ((row - 1) * last_col + (col - 1));
            next.faces.push_back({id, {a, c, bc ? b : d}});
            next.faces.push_back({id + 1, {bc ? c : a, d, b}});
        }
    }
    out = std::move(next);
    return Status::ok;
}

// Use geometric normals for eligibility, never the tile's smooth shading normals.
// Empty soil means full coverage. Otherwise supply one probability per vertex.
[[nodiscard]] inline Status scatter(const Mesh& mesh, std::span<const double> soil,
                                    Planting rules, std::vector<Root>& out) {
    if (mesh.faces.empty() || mesh.points.empty() || !detail::unique_face_ids(mesh.faces))
        return Status::invalid_mesh;
    if (!std::isfinite(rules.density) || rules.density < 0 || !std::isfinite(rules.min_up) ||
        std::abs(rules.min_up) > 1 || !std::isfinite(rules.min_height_m) ||
        (!soil.empty() && soil.size() != mesh.points.size())) return Status::invalid_planting;
    for (double v : soil)
        if (!std::isfinite(v) || v < 0 || v > 1) return Status::invalid_planting;
    std::vector<Root> next;
    std::size_t remaining = rules.max_candidates;
    for (const auto& face : mesh.faces) {
        for (Index i : face.vertex) {
            if (i >= mesh.points.size()) return Status::invalid_mesh;
            for (double value : mesh.points[i])
                if (!detail::representable(value)) return Status::invalid_mesh;
        }
        const auto [a, b, c] = face.vertex;
        const auto& origin = mesh.points[a];
        Point u, v;
        for (unsigned k = 0; k < 3; ++k) {
            u[k] = mesh.points[b][k] - origin[k];
            v[k] = mesh.points[c][k] - origin[k];
        }
        Point normal{u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2],
                     u[0] * v[1] - u[1] * v[0]};
        const double area2 = std::sqrt(normal[0] * normal[0] + normal[1] * normal[1] +
                                       normal[2] * normal[2]);
        if (area2 == 0) continue;
        const double expected = 0.5 * area2 * rules.density;
        if (!std::isfinite(expected) || expected > 1'000'000) return Status::budget;
        const auto count = static_cast<Index>(std::floor(expected + detail::noise(face.id, rules.seed)));
        if (count > remaining) return Status::budget;
        remaining -= count;
        for (double& axis : normal) axis /= area2;
        if (normal[1] < rules.min_up) continue;
        for (Index slot = 0; slot < count; ++slot) {
            const Index key = ((face.id + 1u) * 0x9e3779b1u) ^ ((slot + 1u) * 0x5bd1e995u) ^ rules.seed;
            const double r = std::sqrt(detail::noise(key, 201)), t = r * detail::noise(key, 818);
            const Point weights{1.0 - r, r - t, t};
            Point p;
            for (unsigned k = 0; k < 3; ++k)
                p[k] = origin[k] + u[k] * weights[1] + v[k] * weights[2];
            if (p[1] < rules.min_height_m) continue;
            if (!soil.empty()) {
                const double chance = weights[0] * soil[a] + weights[1] * soil[b] + weights[2] * soil[c];
                if (detail::noise(key, 2347) >= std::clamp(chance, 0.0, 1.0)) continue;
            }
            next.push_back({face.id, slot, p, normal, weights, detail::noise(key, 70),
                            detail::noise(key, 710) * std::numbers::pi * 2});
        }
    }
    out = std::move(next);
    return Status::ok;
}
} // namespace creative::terrain
