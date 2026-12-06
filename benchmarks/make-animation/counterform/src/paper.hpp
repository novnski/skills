// Deterministic stock-space pulp tile. Continuous fibers cross all of the cut lanes.
struct Pulp {
    static constexpr int size = 1024, mask = size - 1;
    std::vector<float> tile;
    Pulp() : tile(size * size) {
        for (int y = 0; y < size; y++)
            for (int x = 0; x < size; x++) {
                float cloud = 0;
                for (int cell : {8, 32, 128}) {
                    int ix = x / cell, iy = y / cell, period = size / cell;
                    float tx = smooth(0, cell, x % cell), ty = smooth(0, cell, y % cell);
                    auto n = [&](int a, int b) { return hash((a % period) + 17 * cell, b % period); };
                    cloud += (mix(mix(n(ix, iy), n(ix + 1, iy), tx),
                                  mix(n(ix, iy + 1), n(ix + 1, iy + 1), tx), ty) -
                              .5f);
                }
                tile[y * size + x] = .57f * (hash(x, y) - .5f) + .41f * cloud;
            }
        for (int i = 0; i < 58000; i++) {
            float x = size * hash(i, 1001), y = size * hash(i, 1002);
            float len = 2 + 18 * std::pow(hash(i, 1003), 3.f), a = (hash(i, 1004) - .5f) * 2.7f;
            float tone = (hash(i, 1005) - .54f) * 1.05f;
            for (int step = 0; step < len; step++) {
                float q = step / len, xx = x + step * std::cos(a), yy = y + step * std::sin(a) + 2 * q * q;
                tile[(int(yy + size) & mask) * size + (int(xx) & mask)] +=
                    tone * (1 - std::pow(2 * q - 1, 2));
            }
        }
    }
    float sample(float u, float v) const {
        float x = u * 222 + 8192, y = v * 222 + 8192;
        int ix = int(std::floor(x)), iy = int(std::floor(y));
        float tx = x - ix, ty = y - iy;
        auto tap = [&](int i, int j) { return tile[(j & mask) * size + (i & mask)]; };
        return mix(mix(tap(ix, iy), tap(ix + 1, iy), tx), mix(tap(ix, iy + 1), tap(ix + 1, iy + 1), tx),
                   ty);
    }
};
