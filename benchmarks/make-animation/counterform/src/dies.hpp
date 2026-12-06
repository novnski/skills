// Carbon bed with a circular window, slatted counter-die and live paper tendons.
V flatRing(float r, float a) {
    float t = (radius - r) / (radius - core);
    return {r * cos(a) - .23f * t, r * sin(a) + .137f * t, bedZ};
}
void blanket(Scene &s) {
    auto &m = s.m;
    const int around = 192;
    for (int i = 0; i < around; i++) {
        float a = i * tau / around, b = (i + 1) * tau / around;
        int k = m.verts.size();
        for (V p : {flatRing(radius, a), flatRing(radius, b), V{46 * cos(b), 46 * sin(b), bedZ},
                    V{46 * cos(a), 46 * sin(a), bedZ}})
            m.add(p, p.x, p.y);
        m.quad(k, k + 1, k + 2, k + 3, 7, 200);
        k = m.verts.size();
        for (V p : {flatRing(radius, a), flatRing(radius, b), flatRing(radius, b) - V{0, 0, 3.9f},
                    flatRing(radius, a) - V{0, 0, 3.9f}})
            m.add(p, p.x, p.z);
        m.quad(k, k + 1, k + 2, k + 3, 9, 201);
    }
}
const V registerEye{.91f, -7.75f, 4.67f}, registerAt{0, 0, 2.01f};
V slatPoint(int j, float x, float y, float thick, float f) {
    const Cam reg(registerEye, registerAt, .99f);
    float age = f - 145.f - .61f * j, rise = smooth(0, 42, age);
    float squeeze = pulse(-9, 5, 8, 29, age);
    float fan = pulse(5, 21, 27, 45, age);
    float shut = downstroke(j, f);
    float stand = rise * (1 - shut);
    // Homothetic plates about the entrance pupil; all fifteen centers have
    // different physical depths even when the ink has a common image plane.
    float relief = .168f * std::cos(j * 1.42f) + .059f * std::sin(j * .79f);
    V flat{x, y, bedZ + .010f};
    V upright = registerAt + reg.r * x + reg.u * y;
    upright = registerEye + (upright - registerEye) * (1 + relief);
    float stored = 1 - rise;
    float mid = radius * ((2 * j + 1) / 15.f - 1);
    float cock = .89f + .24f * std::sin(j * 1.61f);
    flat.x += (x - mid) * (std::cos(cock) - 1) * stored;
    flat.y += stored * (.31f * std::sin(j * 1.132f));
    flat.z += stored * (-.24f - .58f * (.5f + .5f * std::cos(j * 1.43f)) + (x - mid) * std::sin(cock));
    V here = mix(flat, upright, stand);
    // The driving tongue swings under the curled bank before nesting in its bed.
    if (j == driver)
        here.x -= 1.06f * std::sin(pi * shut);
    here.y += fan * (.93f * std::sin(j * 1.32f) + y * .67f * std::cos(j * 1.74f));
    here.x += fan * (.39f * std::sin(j * 2.01f) + y * .26f * std::sin(j * 1.58f));
    here.z += fan * .76f * std::cos(j * 1.23f) - .31f * squeeze;
    // The descending die briefly flexes beyond its seat, then releases.
    here.z -= .19f * std::sin(pi * shut);
    return here + unit(mix(V{0, 0, 1}, reg.f * -1, stand)) * thick;
}
void slats(Scene &s) {
    auto &m = s.m;
    float f = s.frame;
    constexpr int count = 15, xs = 10;
    for (int j = 0; j < count; j++) {
        float left = mix(-radius, radius, float(j) / count) + .0029f,
              right = mix(-radius, radius, float(j + 1) / count) - .0029f;
        auto pose = [&](float x, float y, float thick) { return slatPoint(j, x, y, thick, f); };
        std::vector<float> cuts = {left, right};
        for (float edge : {-.23f - core, -.23f + core})
            if (edge > left && edge < right)
                cuts.push_back(edge);
        std::sort(cuts.begin(), cuts.end());
        for (size_t seg = 1; seg < cuts.size(); seg++) {
            float a = cuts[seg - 1], b = cuts[seg], mid = (a + b) * .5f;
            bool hole = std::abs(mid + .23f) < core;
            for (int half = 0; half < (hole ? 2 : 1); half++) {
                int first = m.verts.size();
                for (int k = 0; k <= xs; k++) {
                    float x = mix(a, b, k / float(xs)), out = sqrt(std::max(0.f, radius * radius - x * x));
                    float in = sqrt(std::max(0.f, core * core - (x + .23f) * (x + .23f)));
                    float lo = hole && half == 1 ? .137f + in : -out,
                          hi = hole && half == 0 ? .137f - in : out;
                    std::array<std::array<float, 2>, 4> profile = {
                        {{lo, 0}, {hi, 0}, {hi, -.049f}, {lo, -.049f}}};
                    for (int wall = 0; wall < 4; wall++)
                        for (int end = 0; end < 2; end++) {
                            auto v = profile[(wall + end) % 4];
                            m.add(pose(x, v[0], v[1]), x, v[0]);
                        }
                }
                for (int k = 0; k < xs; k++)
                    for (int face = 0; face < 4; face++) {
                        int p = first + k * 8 + 2 * face;
                        m.quad(p, p + 8, p + 9, p + 1, face == 0 ? 4 : (face == 2 ? 5 : 3), 230 + j);
                    }
                for (int edge : {0, xs}) {
                    int p = first + 8 * edge;
                    int cap = m.verts.size();
                    for (int i : {0, 2, 4, 6})
                        m.verts.push_back(m.verts[p + i]);
                    m.quad(cap, cap + 1, cap + 2, cap + 3, 3, 230 + j);
                }
            }
        }
    }
}

void pullTabs(Scene &s, const std::vector<Latch> &latches) {
    for (size_t n = 0; n < latches.size(); n++) {
        const auto &l = latches[n];
        float f = s.frame;
        float x = mix(.97f, 1.11f, float(n) / std::max(1.f, float(latches.size() - 1)));
        int blade = int((x + radius) / (2 * radius) * 15);
        V start = slatPoint(blade, x, l.y, .017f, f);
        start.z += .012f;
        V end = l.tip, axis = unit(end - start);
        V flat = unit(cross(V{0, 0, 1}, axis));
        V roll = unit(cross(axis, flat));
        int last = -1;
        for (int i = 0; i <= 44; i++) {
            float t = i / 44.f;
            V p = mix(start, end, t);
            // The carbon-sheet ties gather on the bed. Tension removes their slack at the stroke.
            float slack = (1 - smooth(.05f, 1.25f, std::abs(start.z - bedZ))) * sin(pi * t);
            p.y += .28f * slack * sin(t * 7.9f + n);
            p.z -= .48f * sin(pi * t) * (1 - smooth(.18f, 1.2f, start.z));
            float outside = smooth(radius - .035f, radius + .04f, length2(p.x, p.y));
            p.z = mix(p.z, std::max(p.z, bedZ + .02f), outside);
            float tension = 1 - downstroke(driver, f);
            float twist = (.62f + .61f * std::sin(pi * t)) * (.48f + .52f * tension);
            V across = flat * std::cos(twist) + roll * std::sin(twist);
            V normal = unit(cross(axis, across));
            float hw = (n == 0 ? .122f : .074f) * (.88f + .24f * std::abs(2 * t - 1));
            int here = s.m.verts.size();
            for (auto cr : {std::array<float, 2>{-hw, 0}, {hw, 0}, {hw, -.016f}, {-hw, -.016f}})
                s.m.add(p + across * cr[0] + normal * cr[1], t * 2.4f, cr[0]);
            if (last >= 0)
                for (int k = 0; k < 4; k++)
                    s.m.quad(last + k, here + k, here + (k + 1) % 4, last + (k + 1) % 4,
                             k == 0 ? 11 : (k == 2 ? 5 : 3), 250 + n);
            last = here;
        }
    }
}
void returnSheet(Scene &s) {
    // The far end of the same printing blanket bends back above the last strip.
    int base = s.m.verts.size();
    const int sections = 42;
    for (int j = 0; j <= sections; j++) {
        float t = j / float(sections), angle = std::min(t * 8.f, pi * .5f),
              length = std::max(0.f, t * 8.f - pi * .5f);
        for (float x : {-19.f, 19.f}) {
            V p{x, 8.21f + sin(angle), bedZ + .006f + 1 - cos(angle) + length};
            s.m.add(p, x, t * 8);
        }
    }
    for (int j = 0; j < sections; j++) {
        int k = base + 2 * j;
        s.m.quad(k, k + 1, k + 3, k + 2, 12, 204);
    }
}
