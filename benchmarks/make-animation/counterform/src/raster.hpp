struct Point {
    float x, y, z;
};
struct Project {
    Cam c;
    int w, h;
    bool ortho;
    Point operator()(V p) const {
        V e = p - c.eye;
        float z = dot(e, c.f), scale = ortho ? c.k * w : c.k * w / std::max(.01f, z);
        return {w * .5f + dot(e, c.r) * scale, h * .5f - dot(e, c.u) * scale, z};
    }
};
struct Pixel {
    V p, n;
    float u = 0, v = 0;
    int mat = -1, id = 0;
};
struct Buffer {
    int w, h;
    std::vector<float> z;
    std::vector<Pixel> frag;
    Buffer(int w, int h, bool shade) : w(w), h(h), z(w * h, 1e8f) {
        if (shade)
            frag.resize(w * h);
    }
};
void raster(const Mesh &m, const Project &proj, Buffer &out, bool mirrored = false) {
    std::vector<Point> pts;
    pts.reserve(m.verts.size());
    for (const auto &v : m.verts) {
        V p = v.p;
        if (mirrored)
            p.z = -p.z - .04f;
        pts.push_back(proj(p));
    }
    Mesh clipped;
    for (const Tri &t : m.tris) {
        Point p = pts[t.a], q = pts[t.b], r = pts[t.c];
        if (std::min({p.z, q.z, r.z}) < .045f) {
            if (std::max({p.z, q.z, r.z}) <= .046f)
                continue;
            // Clip crossing faces in world space. Long tails surround the traveling lens.
            const Vertex tri[3] = {m.verts[t.a], m.verts[t.b], m.verts[t.c]};
            const float depth[3] = {p.z, q.z, r.z};
            int base = clipped.verts.size();
            for (int i = 0; i < 3; i++) {
                int j = (i + 1) % 3;
                if (depth[i] >= .046f)
                    clipped.verts.push_back(tri[i]);
                if ((depth[i] >= .046f) != (depth[j] >= .046f)) {
                    float h = (.046f - depth[i]) / (depth[j] - depth[i]);
                    clipped.verts.push_back({mix(tri[i].p, tri[j].p, h), mix(tri[i].n, tri[j].n, h),
                                             mix(tri[i].u, tri[j].u, h), mix(tri[i].v, tri[j].v, h)});
                }
            }
            for (int j = base + 1; j + 1 < (int)clipped.verts.size(); j++)
                clipped.tris.push_back({base, j, j + 1, t.mat, t.id});
            continue;
        }
        int x0 = std::max(0, (int)std::ceil(std::min({p.x, q.x, r.x}) - .5f)),
            x1 = std::min(out.w - 1, (int)std::floor(std::max({p.x, q.x, r.x}) - .5f));
        int y0 = std::max(0, (int)std::ceil(std::min({p.y, q.y, r.y}) - .5f)),
            y1 = std::min(out.h - 1, (int)std::floor(std::max({p.y, q.y, r.y}) - .5f));
        if (x1 < x0 || y1 < y0)
            continue;
        float abx = q.x - p.x, aby = q.y - p.y, acx = r.x - p.x, acy = r.y - p.y;
        float det = abx * acy - aby * acx;
        if (std::abs(det) < 1e-9f)
            continue;
        float bdx = acy / det, bdy = -acx / det, cdx = -aby / det, cdy = abx / det;
        const auto &va = m.verts[t.a], &vb = m.verts[t.b], &vc = m.verts[t.c];
        for (int y = y0; y <= y1; y++) {
            float b = (x0 + .5f - p.x) * bdx + (y + .5f - p.y) * bdy,
                  c = (x0 + .5f - p.x) * cdx + (y + .5f - p.y) * cdy;
            for (int x = x0; x <= x1; x++, b += bdx, c += cdx) {
                float a = 1 - b - c;
                if (a < -.00001f || b < -.00001f || c < -.00001f)
                    continue;
                float ba = b, ca = c, depth;
                if (proj.ortho)
                    depth = a * p.z + b * q.z + c * r.z;
                else {
                    depth = 1 / (a / p.z + b / q.z + c / r.z);
                    a *= depth / p.z;
                    ba *= depth / q.z;
                    ca *= depth / r.z;
                }
                int index = y * out.w + x;
                if (depth >= out.z[index])
                    continue;
                out.z[index] = depth;
                if (out.frag.empty())
                    continue;
                auto &px = out.frag[index];
                px.p = va.p * a + vb.p * ba + vc.p * ca;
                px.n = unit(va.n * a + vb.n * ba + vc.n * ca);
                px.u = va.u * a + vb.u * ba + vc.u * ca;
                px.v = va.v * a + vb.v * ba + vc.v * ca;
                px.mat = t.mat;
                px.id = t.id;
            }
        }
    }
    if (!clipped.tris.empty())
        raster(clipped, proj, out);
}
struct KeyShadow {
    Project lens;
    Buffer depth;
    KeyShadow(Scene &s, int res, V center = {}, float span = 15.f)
        : lens{Cam(center + s.light * 29.f, center, 1.f / span), res, res, true}, depth(res, res, false) {
        raster(s.m, lens, depth);
    }
    float visibility(V p, V normal) const {
        auto pr = lens(p);
        int i = (int)pr.x, j = (int)pr.y;
        if (i < 12 || j < 12 || i >= depth.w - 12 || j >= depth.h - 12)
            return 1.f;
        float mid = depth.z[j * depth.w + i];
        float dz = std::max(0.f, pr.z - mid), footprint = std::min(10.f, 1.2f + depth.w * .0065f * dz);
        float bias = .017f + .013f * (1.f - std::abs(dot(lens.c.f, normal)));
        constexpr float offsets[][2] = {{0, 0},        {.86f, .23f},  {-.74f, -.51f},
                                        {.35f, -.82f}, {-.24f, .93f}, {.51f, .73f},
                                        {-.86f, .31f}, {.91f, -.38f}, {-.31f, -.95f}};
        float lit = 0;
        for (auto o : offsets) {
            int x = pr.x + o[0] * footprint, y = pr.y + o[1] * footprint;
            float sx = pr.x + o[0] * footprint - .5f, sy = pr.y + o[1] * footprint - .5f;
            x = (int)sx;
            y = (int)sy;
            float dx = sx - x, dy = sy - y, test = pr.z - bias;
            lit += mix(
                mix(float(test < depth.z[y * depth.w + x]), float(test < depth.z[y * depth.w + x + 1]), dx),
                mix(float(test < depth.z[(y + 1) * depth.w + x]),
                    float(test < depth.z[(y + 1) * depth.w + x + 1]), dx),
                dy);
        }
        return lit / 9.f;
    }
    float nearVisibility(V p, V norm, float wide) const {
        Point q = lens(p);
        float edge = std::min({q.x, q.y, depth.w - q.x, depth.h - q.y});
        float feather = smooth(20, depth.w * .13f, edge);
        if (feather <= 0)
            return wide;
        // Compare each depth texel against the tangent plane at that texel.
        // This removes self-shadow steps on the grazing curve next to the eye.
        float nz = dot(norm, lens.c.f);
        float denom = std::copysign(std::max(.12f, std::abs(nz)), nz);
        float pitch = 1.f / (depth.w * lens.c.k);
        float sx = -pitch * dot(norm, lens.c.r) / denom;
        float sy = pitch * dot(norm, lens.c.u) / denom;
        auto tap = [&](int x, int y) {
            float receiver = q.z + (x + .5f - q.x) * sx + (y + .5f - q.y) * sy;
            float bias = .006f + .002f * (1 - std::abs(nz));
            return smooth(-.006f, .006f, depth.z[y * depth.w + x] - receiver + bias);
        };
        auto bilinear = [&](float x, float y) {
            x -= .5f;
            y -= .5f;
            int i = int(x), j = int(y);
            return mix(mix(tap(i, j), tap(i + 1, j), x - i), mix(tap(i, j + 1), tap(i + 1, j + 1), x - i),
                       y - j);
        };
        float dz = std::max(0.f, q.z - depth.z[int(q.y) * depth.w + int(q.x)]);
        float radius = std::min(15.f, 1.15f + .032f * dz / pitch);
        constexpr float disc[][2] = {{-.62f, -.22f}, {-.21f, -.78f}, {.50f, -.58f}, {.84f, .13f},
                                     {.36f, .66f},   {-.25f, .83f},  {-.81f, .36f}, {.05f, -.04f}};
        float sum = 0;
        for (auto offset : disc)
            sum += bilinear(q.x + radius * offset[0], q.y + radius * offset[1]);
        return mix(wide, sum / 8.f, feather);
    }
};

// Finite-radius visibility of the surrounding paper from the blanket. Ortho
// heights are generated from the deformed meshes each exposure; the shadow
// shrinks to the narrow line below the rim as each lane seats.
struct SkyContact {
    Project lens;
    Buffer height;
    SkyContact(Scene &s, int res)
        : lens{Cam({0, -.001f, 18}, {0, 0, 0}, 1.f / 15), res, res, true}, height(res, res, false) {
        raster(s.m, lens, height);
    }
    float visibility(V p, bool close = false) const {
        Point pr = lens(p);
        constexpr int taps[6][2] = {{1, 2}, {-2, 0}, {1, -2}, {4, 1}, {-3, 3}, {-2, -4}};
        int x = int(pr.x), y = int(pr.y);
        if (x < 7 || x >= height.w - 7 || y < 7 || y >= height.h - 7)
            return 1;
        auto coverage = [&](int x, int y) {
            float block = pr.z - height.z[y * height.w + x];
            return smooth(.031f, .13f, block) * (1 - smooth(.28f, 1.35f, block));
        };
        float cover = 0;
        for (auto &d : taps) {
            if (close) {
                float fx = pr.x + d[0] - .5f, fy = pr.y + d[1] - .5f;
                int i = int(fx), j = int(fy);
                cover += mix(mix(coverage(i, j), coverage(i + 1, j), fx - i),
                             mix(coverage(i, j + 1), coverage(i + 1, j + 1), fx - i), fy - j);
            } else
                cover += coverage(x + d[0], y + d[1]);
        }
        return 1.f - .225f * cover / 6.f;
    }
};
