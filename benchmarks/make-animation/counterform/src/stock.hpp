// The split sheet has two finite-thickness arms per lane. +Z up, 24 frames/sec.
constexpr float radius = 1.88f, core = .34f, bedZ = -.11f;
const V ochre{.98f, .796f, .407f}, ivory{.994f, .927f, .775f}, red{1.f, .25f, .104f},
    carbon{.075f, .087f, .107f}, deep{.043f, .145f, .27f}, blue{.105f, .312f, .820f},
    periwinkle{.455f, .695f, .894f}, lime{.89f, .955f, .445f};
float length2(float x, float y) { return sqrt(x * x + y * y); }
float pulse(float a, float b, float c, float d, float f) { return smooth(a, b, f) * (1 - smooth(c, d, f)); }
float waveKey(float y) { return std::max(0.f, 1.f - std::abs(y + .63f) * 1.5f); }
struct Latch {
    float y;
    V tip;
};
float wave(float r, float center, float width) {
    float k = (r - center) / width;
    return std::abs(k) < 4 ? exp(-k * k) : 0;
}
float ripple(float x, float y, float f) {
    if (f < 242)
        return 0;
    float r = length2(x + .16f, y - .10f), t = f - 245;
    return (.59f * wave(r, .32f + t * .084f, .42f) + .27f * wave(r, -1.65f + t * .075f, .31f)) *
               smooth(242, 258, f) +
           .10f * wave(r, 1.94f, .19f) * smooth(255, 277, f);
}
float openingAngle(float age, float load, float seed) {
    float t = std::max(0.f, age) / (8.f + 3.2f * seed);
    return load * (1 - exp(-t * 1.27f) * (cos(1.7f * t) + .747f * sin(1.7f * t)));
}
void stock(Scene &s, std::vector<Latch> &latches) {
    float f = s.frame;
    auto &m = s.m;
    float y = -8.f;
    for (int row = 0; y < 8.4f; row++) {
        float seed = hash(row, 27), w = .225f + .12f * seed + (row % 7 == 2 ? .115f : 0), cy = y + w * .5f;
        for (int side : {1, -1}) {
            float temper = hash(row, 11 + side), cut = .18f + .26f * sin(cy * 1.3f + .33f) + .068f * cy;
            float start = 18.f + 3.35f * cy + 5.f * sin(cy * 1.48f) + 4.5f * temper + (side < 0 ? 6.5f : 0);
            if (cy > .15f && cy < .55f)
                start += 25;
            float bore = side == 1 ? smooth(-4.8f, -2.6f, cy) * (1 - smooth(1.3f, 4.8f, cy)) : 0;
            float rad = mix(.47f + .275f * seed + .13f * sin(1.58f * cy + .32f * side),
                            .76f + .05f * sin(cy * 2.3f), bore);
            float wind = mix(4.85f + .72f * sin(cy * 1.12f + .25f * side) + .65f * temper,
                             (cut + 3.17f) / rad, bore);
            float mouth = side == 1 ? 1 - smooth(-4.1f, -2.8f, cy) : 0.f;
            wind = mix(wind, 1.1f, mouth);
            rad = mix(rad, .74f, mouth);
            float shift = mouth * (-3.17f - (cut - rad * wind));
            float age = f - start, close = closure(cy, side, f);
            float strike =
                sin((f - 190 - 1.65f * cy) * .25f) * pulse(188 + cy, 199 + cy, 212 + cy, 238 + cy, f);
            float breathing = .31f * sin(.127f * f - .83f * cy + .38f * side) * pulse(42, 70, 153, 171, f);
            float theta = (openingAngle(age, wind, temper) + breathing + .4f * strike) * (1 - close),
                  memory = side < 0 ? wave(cy, .77f, .22f) : 0;
            theta += 1.85f * memory * pulse(265, 280, 293, 309, f);
            float extent = rad * theta;
            int last = -1;
            constexpr int tail = 78, roll = 78;
            for (int i = 0; i <= tail + roll; i++) {
                float d = i <= tail ? mix(-12.8f, 0.f, float(i) / tail) : extent * (i - tail) / roll;
                float q = std::max(0.f, d) / rad,
                      clearance = .038f + sqrt(std::max(0.f, .49f * .49f - (cy - .1f) * (cy - .1f)));
                float offset = close * (-.16f - side * clearance - cut + .11f * sin(cy * 1.8f));
                offset += .19f * memory * smooth(292, 311, f);
                float u = cut + side * (d - extent - .014f);
                float X = cut + offset + shift * smooth(0, 27, age) * (1 - close) +
                          side * ((d < 0 ? d : rad * sin(q)) - extent - .014f);
                float t = smooth(0, std::max(.001f, extent), d), spring = smooth(0, 20, age) * (1 - close);
                float flutter =
                    .11f * sin(cy * 2.8f + side) + .054f * sin(f * .18f - cy) * pulse(40, 65, 128, 157, f);
                float Y = cy + spring * t * flutter;
                float compression = pulse(-12, -3, 0, 12, age) * .135f * exp(-std::abs(d + .36f) * 1.9f);
                float Z = bedZ + .047f + compression + rad * (1 - cos(q)) +
                          .069f * pulse(-10, 0, 2, 12, age) * exp(-std::abs(d) * 2.f);
                V normal{-side * sin(q), 0, cos(q)};
                V across = unit(V{0, 1, 0} +
                                normal * (t * spring * (.26f * sin(cy * 1.77f + side) + .17f * strike)));
                float torn = .0028f * sin(u * 33 + cy * 28) + .0019f * sin(u * 73 - cy * 33);
                float half = w * .5f - .0035f + torn, thick = .043f + .0023f * sin(u * 87 + cy * 16);
                std::array<std::array<float, 2>, 8> section = {{{-half + .007f, 0},
                                                                {half - .007f, 0},
                                                                {half, -.005f},
                                                                {half, -thick + .005f},
                                                                {half - .005f, -thick},
                                                                {-half + .005f, -thick},
                                                                {-half, -thick + .005f},
                                                                {-half, -.005f}}};
                int here = m.verts.size();
                for (int face = 0; face < 8; ++face)
                    for (int end = 0; end < 2; ++end) {
                        auto h = section[(face + end) % 8];
                        V p = V{X, Y, Z} + across * h[0] + normal * h[1];
                        p.z += close * ripple(p.x, p.y, f);
                        m.add(p, u, cy + h[0]);
                    }
                if (last >= 0)
                    for (int j = 0; j < 8; j++) {
                        int v = 2 * j;
                        m.quad(last + v, here + v, here + v + 1, last + v + 1,
                               j == 0 ? 1 : (j == 4 ? 2 : 3), 2 * row + (side < 0));
                    }
                last = here;
            }
            if (side < 0 && cy > -.99f && cy < -.26f)
                latches.push_back({cy, (m.verts[last + 8].p + m.verts[last + 9].p) * .5f});
            for (int j = 1; j < 7; j++)
                m.face(last, last + 2 * j, last + 2 * (j + 1), 3, 2 * row + (side < 0));
        }
        y += w;
    }
}
