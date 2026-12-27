// Repeat the two-view sparse solve in reconstruct-3d/references/capture.md.
// A reflected basis, bad scale, skewed rotation, invalid lens or non-finite
// value must fail. A hidden point or missing observation must not disappear
// from the mean. Hold the side camera back from the front depth reconstruction.
// Verify metric baseline, camera centre, crop, independent pixels and a 5 px miss.
// Import a panel against the recovered edge. Reject bad indices and singular
// transforms, detect a thin or collapsed face, and flag a reflected instance.
// The round fitting must keep its silhouette at the near and far LOD switches.
#include "make-3d/scripts/geometry.hpp"
#include "reconstruct-3d/scripts/calibration.hpp"
#include <cmath>
#include <cstdio>
#include <limits>

using namespace creative::calibration;
namespace geo = creative::geometry;

int main() {
    // In this solve the front view defines a right/down/forward world.
    // Register it once into right/up/back. The DCC fixture preserves source axes.
    const Frame frame{2.0, {{{1,0,0}, {0,-1,0}, {0,0,-1}}}};
    const Intrinsics front_lens{800,600,400,400,390,310};
    const Intrinsics side_lens{800,600,300,300,400,300};
    const Pose front_rows{{{1,0,0,0}, {0,1,0,0}, {0,0,1,0}}};
    const Pose side_rows{{{0,0,-1,4}, {0,1,0,0}, {1,0,0,-0.5}}};
    const auto front = Camera::from_solve(frame, front_lens, front_rows);
    const auto side = Camera::from_solve(frame, side_lens, side_rows);
    if (!front || !side || side->centre_m() != Point{1,0,-8}) return 1;

    const auto a = front->unproject({590,310}, 8);
    const auto b = front->unproject({590,410}, 8);
    if (!a || !b || *a != Point{4,0,-8} || *b != Point{4,-2,-8} ||
        frame.world_m({2,1,4}) != b) return 2;
    const Observation held_out[]{{*a, {400,300}}, {*b, {400,500}}};
    const auto measured = side->residuals(held_out);
    const auto check = side->project(*b);
    if (!measured || measured->max_px > 0.05 || !check || check->depth_m != 3) return 3;

    // Off-axis rail end at 4 m axial depth. Anisotropic resize and crop.
    const auto crop = side->reframe(360,400,{0.5,0.75},{-20,-25});
    const auto rail = frame.world_m({2.5,0.5,4.5});
    if (!crop || !rail) return 4;
    const auto screen = crop->project(*rail);
    if (!screen || screen->pixel != Pixel{142.5,256.25} ||
        crop->unproject(screen->pixel, 4) != rail) return 5;

    const Observation shifted[]{{*a, {400,300}}, {*b, {400,505}}};
    const auto bad = side->residuals(shifted);
    const auto repeated = side->residuals(held_out);
    if (!bad || bad->worst != 1 || bad->mean_px != 2.5 || bad->max_px != 5 ||
        !repeated || repeated->max_px != measured->max_px) return 6;

    auto mirror = front_rows;
    mirror[0][0] = -1;
    auto skew = front_rows;
    skew[1][0] = 0.1;
    auto invalid_frame = frame;
    invalid_frame.world_from_solve[2][2] = 1;
    const double nan = std::numeric_limits<double>::quiet_NaN();
    auto invalid_lens = front_lens;
    invalid_lens.fx_px = nan;
    if (Camera::from_solve(frame,front_lens,mirror) ||
        Camera::from_solve(frame,front_lens,skew) ||
        Camera::from_solve(frame,invalid_lens,front_rows) ||
        Camera::from_solve(invalid_frame,front_lens,front_rows) ||
        Camera::from_solve(Frame{0,frame.world_from_solve},front_lens,front_rows) ||
        side->reframe(360,400,{0,1},{0,0})) return 7;

    const Observation behind[]{{*a,{590,310}}, {{4,0,8},{590,410}}};
    const Observation outside[]{{*a,{800,300}}};
    if (front->residuals(behind) || front->residuals({}) || side->residuals(outside) ||
        front->project({nan,0,-8}) || front->unproject({590,310},-8) ||
        front->unproject({590,nan},8)) return 8;
    // A local 1 x 1 panel scaled to two metres tall, facing the side camera.
    const Point corners[]{{0,0,0}, {0,-1,0}, {1,0,0}, {1,-1,0}};
    const geo::Triangle faces[]{{0,1,2}, {2,1,3}};
    const geo::Transform panel{{{0,0,-1,(*a)[0]}, {0,2,0,(*a)[1]}, {1,0,0,(*a)[2]}}};
    const auto mesh = geo::inspect(corners, faces, panel);
    if (!mesh || mesh->mirrored || mesh->collapsed != 0 || mesh->area_m2 != 2 ||
        mesh->min_m != *b || mesh->max_m != Point{4,0,-7} ||
        mesh->min_quality < 0.69 || mesh->min_quality > 0.70) return 9;
    // World +Z points right in the side view, so the 1 m width adds 100 px.
    const auto far_corner = side->project(mesh->max_m);
    if (!far_corner || far_corner->pixel != Pixel{500,300}) return 10;

    auto reflected = panel;
    reflected[0][2] = 1;
    const auto flipped = geo::inspect(corners, faces, reflected);
    const Point sliver[]{{0,0,0}, {0,-1,0}, {1,0,0}, {1,-0.000001,0}};
    const auto thin = geo::inspect(sliver, faces, panel);
    const geo::Triangle folded[]{{0,1,2}, {2,1,2}};
    const auto collapsed = geo::inspect(corners, folded, panel);
    if (!flipped || !flipped->mirrored || !thin || thin->min_quality >= 1e-5 ||
        !collapsed || collapsed->collapsed != 1 || collapsed->worst != 1) return 11;
    const geo::Triangle stale[]{{0,1,4}};
    auto invalid = panel;
    invalid[0][2] = 0;
    auto corrupt = panel;
    corrupt[1][3] = nan;
    if (geo::inspect(corners, stale, panel) || geo::inspect(corners, faces, invalid) ||
        geo::inspect(corners, faces, corrupt) || geo::inspect(corners, {}, panel)) return 12;

    // Duplicated decimal rows collapse one world axis even when the panel
    // retains visible area. Cancellation can leave a nonzero determinant.
    for (double x : {0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9}) {
        const geo::Transform duplicate{{{x,0.2,0.3,0}, {x,0.2,0.3,0}, {0.7,0.4,0.5,0}}};
        if (geo::inspect(corners, faces, duplicate)) return 14;
    }
    // A nonuniformly scaled instance has a tiny determinant but orthogonal
    // axes. The same panel must still hit the same two surveyed corners.
    const Point large_local[]{{0,0,0}, {0,-1e3,0}, {1e6,0,0}, {1e6,-1e3,0}};
    const geo::Transform scaled{{{0,0,-1e-9,4}, {0,2e-3,0,0}, {1e-6,0,0,-8}}};
    const auto restored = geo::inspect(large_local, faces, scaled);
    if (!restored || restored->mirrored || restored->min_m != mesh->min_m ||
        restored->max_m != mesh->max_m || restored->area_m2 != mesh->area_m2) return 15;

    const auto focal = side->intrinsics().fx_px;
    const auto near8 = geo::chord_error_px(0.1, 8, focal, check->depth_m);
    const auto near16 = geo::chord_error_px(0.1, 16, focal, check->depth_m);
    const auto far8 = geo::chord_error_px(0.1, 8, focal, 6);
    if (!near8 || !near16 || !far8 || *near8 <= 0.5 || *near16 >= 0.5 || *far8 >= 0.5 ||
        std::abs(*near8 - 2 * *far8) > 1e-9 || geo::chord_error_px(0.1, 2, focal, 3) ||
        geo::chord_error_px(0.1, 8, focal, 0)) return 13;
    std::printf("{\"eye_z_m\":%.9g,\"span_m\":%.9g,\"side_depth_m\":%.9g,"
                "\"crop_u_px\":%.9g,\"crop_v_px\":%.9g,\"max_px\":%.9g,\"offset_px\":%.9g,"
                "\"panel_m2\":%.9g,\"near16_px\":%.9g,\"far8_px\":%.9g}\n",
                side->centre_m()[2], (*a)[1]-(*b)[1], check->depth_m, screen->pixel[0],
                screen->pixel[1], measured->max_px, bad->max_px, mesh->area_m2, *near16, *far8);
}
