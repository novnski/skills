// A second player opens a radio wheel in a letterboxed view. Change devices,
// reflow the list, preview a closed channel and send one valid request.
#include "make-game-ui/scripts/game_ui.hpp"

#include <array>
#include <cmath>
#include <cstdio>
#include <limits>

using namespace creative::game_ui;

int main() {
    const Rect player{960, 0, 1920, 1080};
    const auto safe = inset(player, {40, 24, 40, 24});
    if (!safe || inset(player, {480, 0, 480, 0})) return 1;
    const auto ui = fit(*safe, {1600, 900});
    if (!ui || fit(*safe, {0, 900})) return 2;
    const auto centre = ui->to_screen({800, 450});
    const auto picked = ui->to_local({1440, 540});
    if (!picked || std::abs(picked->x - 800) > 1e-9 || std::abs(picked->y - 450) > 1e-9 ||
        std::abs(centre.x - 1440) > 1e-9 || std::abs(centre.y - 540) > 1e-9 ||
        ui->to_local({1440, 100}) || ui->to_local({480, 540}) || ui->to_local({1880, 540})) return 3;

    // Try a label across the reticle, then under the subtitles, then near the top.
    const std::array avoid{Rect{1380, 480, 1500, 600}, Rect{1160, 690, 1720, 775}};
    const std::array labels{Rect{1370, 460, 1520, 530}, Rect{1240, 655, 1480, 735},
                            Rect{1050, 310, 1290, 390}};
    auto spot = first_clear(ui->pixels, labels, avoid);
    if (!spot || *spot != 2 || first_clear(ui->pixels, std::span(labels).first(2), avoid)) return 4;

    const std::array calls{Choice{11, true}, Choice{22, false}, Choice{33, true}, Choice{44, true}};
    const std::array edited{calls[3], calls[2], calls[1], calls[0]};
    const std::array broken{calls[0], calls[0]};
    if (restore(edited, 22, 44) != 22 || restore(edited, 99, 33) != 33 ||
        restore(edited, 99, 88) != 44 || restore(broken, 11) || restore({}, 11)) return 5;

    const Owner pad{2, 7, 91}, other{2, 8, 91}, changed{2, 7, 92};
    const Wheel tuning{0.55, 0.30, 0.08};
    int requests = 0;
    auto receive = [&](Reply r) {
        if (r.kind == Result::request) ++requests;
        return r;
    };
    // A held axis carried into this menu must first return to neutral.
    auto menu = open(pad, tuning);
    if (menu.move(pad, calls, {1, 0}) || menu.move(pad, calls, {0.03, 0.02}) ||
        menu.move(pad, calls, {0.52, 0}) || menu.move(pad, calls, {0.9, 0}) != 22) return 6;
    auto refusal = receive(menu.release(pad, calls));
    if (refusal.kind != Result::blocked || refusal.id != 22) return 7;
    menu = open(pad, tuning);
    menu.move(pad, calls, {});
    if (menu.move(pad, calls, {0, 1}) != 33 || menu.move(pad, calls, {0, 0.25}) ||
        receive(menu.release(pad, calls)).kind != Result::cancelled) return 8;
    auto preview = [&]() {
        auto m = open(pad, tuning);
        m.move(pad, calls, {});
        m.move(pad, calls, {0, -1});
        return m;
    };
    menu = preview();
    menu.cancel();
    if (receive(menu.release(pad, calls)).kind != Result::idle ||
        receive(preview().release(other, calls)).kind != Result::cancelled ||
        receive(preview().release(changed, edited)).kind != Result::cancelled ||
        receive(preview().release(pad, edited)).kind != Result::cancelled) return 9;
    menu = preview();
    menu.move(pad, calls, {std::numeric_limits<double>::quiet_NaN(), 0});
    if (receive(menu.release(pad, calls)).kind != Result::idle) return 10;

    // Cross twelve o'clock, then oscillate about 45 degrees and finally turn.
    menu = preview();
    if (menu.move(pad, calls, {-0.03, -0.99}) != 11 || menu.move(pad, calls, {0.03, -0.99}) != 11 ||
        menu.move(pad, calls, {0.70, -0.70}) != 11 || menu.move(pad, calls, {0.73, -0.69}) != 11 ||
        menu.move(pad, calls, {0.89, -0.42}) != 22 || menu.move(pad, calls, {-0.95, 0}) != 44 ||
        menu.move(pad, calls, {-0.4, 0}) != 44) return 11;
    auto accepted = receive(menu.release(pad, calls));
    auto duplicate = receive(menu.release(pad, calls));
    if (accepted.kind != Result::request || accepted.id != 44 ||
        duplicate.kind != Result::idle || requests != 1) return 12;
    if (open(pad, {0.4, 0.6, 0.05}).active() || preview().move(pad, broken, {1, 0})) return 13;

    std::printf("{\"centre_x\":%.12g,\"centre_y\":%.12g,\"scale\":%.12g,\"label\":%u,"
                "\"blocked\":%u,\"channel\":%u,\"requests\":%d}\n",
                centre.x, centre.y, ui->scale, unsigned(*spot), unsigned(refusal.id),
                unsigned(accepted.id), requests);
}
