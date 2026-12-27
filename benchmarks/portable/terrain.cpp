// One coastal crossing, first as a whole, then streamed in both orders.
#include "natural-environments/scripts/terrain.hpp"

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <limits>
#include <vector>

int main() {
    using namespace creative::terrain;
    constexpr Grid frame{5, 3, 2, -4, 3, 100};
    constexpr std::array<double, 15> heights{
        102, 102, 102, 103, 104, 101, 101.5, 102, 101, 103, 99, 100, 100, 99, 101};
    constexpr std::array<double, 15> soil{1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1};
    constexpr Planting dense{3, 843, 0.65, 0.4, 500};
    const Window source{{0, 0, 5, 3}, heights};
    constexpr Rect all{0, 0, 4, 2}, west{0, 0, 2, 2}, east{2, 0, 2, 2};
    Mesh master;
    std::vector<Root> full, reduced;
    auto sparse = dense;
    sparse.density = 1;
    if (build_tile(frame, source, all, master) != Status::ok ||
        master.points.size() != 15 || master.faces.size() != 16 ||
        master.points.front() != Point{-4, 2, -3} || master.points.back() != Point{4, 1, 1} ||
        scatter(master, soil, dense, full) != Status::ok ||
        scatter(master, soil, sparse, reduced) != Status::ok) return 1;

    // Independent single-mesh reliefGrid + rootSites results, including both diagonals.
    if (full.size() != 64 || reduced.size() != 21 ||
        std::abs(full.front().position[0] + 3.2422849387284693) > 1e-10 ||
        std::abs(full.front().yaw_rad - 3.1333166275800908) > 1e-10) return 2;
    double sum_y = 0, max_error = 0;
    for (const auto& root : full) {
        if (root.face >= master.faces.size() || root.position[1] < dense.min_height_m ||
            root.normal[1] < dense.min_up) return 3;
        const auto& face = master.faces[root.face];
        sum_y += root.position[1];
        for (unsigned axis = 0; axis < 3; ++axis) {
            double center = 0;
            for (unsigned k = 0; k < 3; ++k)
                center += root.weights[k] * master.points[face.vertex[k]][axis];
            const double error = std::abs(center - root.position[axis]);
            if (!std::isfinite(error) || error > 1e-12) return 4;
            max_error = std::max(max_error, error);
        }
    }
    if (!std::isfinite(sum_y) || std::abs(sum_y - 111.55848603156122) > 1e-9) return 5;
    for (const auto& root : reduced)
        if (std::find(full.begin(), full.end(), root) == full.end()) return 6;

    // Read only a tile and one column of its neighbor. Inputs expire after loading.
    auto load = [&](Rect cells, Mesh& mesh, std::vector<Root>& roots) {
        std::array<double, 12> border{};
        std::array<double, 9> cover{};
        const unsigned start = cells.col == 0 ? 0 : cells.col - 1;
        for (unsigned row = 0; row < 3; ++row) {
            std::copy_n(heights.begin() + 5 * row + start, 4, border.begin() + 4 * row);
            std::copy_n(soil.begin() + 5 * row + cells.col, 3, cover.begin() + 3 * row);
        }
        const Window window{{start, 0, 4, 3}, border};
        return build_tile(frame, window, cells, mesh) == Status::ok &&
               scatter(mesh, cover, dense, roots) == Status::ok;
    };
    const auto by_key = [](const Root& x, const Root& y) {
        return x.face == y.face ? x.slot < y.slot : x.face < y.face;
    };
    Mesh left, right;
    std::vector<Root> a, b;
    for (int trip = 0; trip < 2; ++trip) {
        if (trip == 0) {
            if (!load(west, left, a) || !load(east, right, b)) return 7;
        } else {
            if (!load(east, right, b) || !load(west, left, a)) return 8;
        }
        for (unsigned row = 0; row < 3; ++row) {
            const auto i = row * 3 + 2, j = row * 3;
            if (left.points[i] != right.points[j] || left.normals[i] != right.normals[j] ||
                left.normals[i] != master.normals[row * 5 + 2]) return 9;
        }
        auto joined = a;
        joined.insert(joined.end(), b.begin(), b.end());
        std::sort(joined.begin(), joined.end(), by_key);
        if (joined != full) return 10;
        if (trip == 0) {
            left = {};
            right = {};
            a.clear();
            b.clear();
        }
    }

    const auto saved = right;
    const auto saved_roots = b;
    auto bad = heights;
    bad[6] = -9999; // Missing halo, outside the eastern tile itself.
    if (build_tile(frame, {{0, 0, 5, 3}, bad, -9999}, east, right) == Status::ok) return 11;
    bad[6] = std::numeric_limits<double>::quiet_NaN();
    if (build_tile(frame, {{0, 0, 5, 3}, bad}, east, right) == Status::ok) return 12;
    auto distant = frame;
    distant.west_m = 1e10;
    if (build_tile(distant, source, east, right) == Status::ok || right != saved) return 13;
    auto limited = dense;
    limited.max_candidates = 2;
    if (scatter(right, {}, limited, b) != Status::budget || b != saved_roots) return 14;

    // A streamed replacement may reorder faces but cannot reuse a planting key.
    auto update = master;
    std::reverse(update.faces.begin(), update.faces.end());
    std::vector<Root> live;
    if (scatter(update, soil, dense, live) != Status::ok) return 15;
    std::sort(live.begin(), live.end(), by_key);
    if (live != full) return 16;
    const auto first = full.front().face, last = full.back().face;
    if (first == last) return 17;
    for (auto& f : update.faces)
        if (f.id == last) f.id = first;
    if (scatter(update, soil, dense, live) != Status::invalid_mesh || live != full) return 18;
    update = master;
    update.faces[1].id = update.faces[0].id;
    auto dormant = dense;
    dormant.density = 0;
    if (scatter(update, soil, dormant, live) != Status::invalid_mesh || live != full) return 19;
    std::printf("{\"faces\":%zu,\"roots\":%zu,\"sparse_roots\":%zu,\"seam_samples\":3,"
                "\"sum_height_m\":%.12g,\"max_anchor_error_m\":%.12g}\n",
                master.faces.size(), full.size(), reduced.size(), sum_y, max_error);
}
