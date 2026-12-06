// CPU only. Reference rasterizer extended with near clipping and filtered shadows.
#include "scene.hpp"
#include "ink.hpp"
#include "raster.hpp"
#include <optional>
void writeMesh(int id, int frame) {
    Scene s = makeScene(id, frame);
    auto &m = s.m;
    int root = m.verts.size();
    for (V v : {V{-11, -11, s.floorZ}, V{11, -11, s.floorZ}, V{11, 11, s.floorZ}, V{-11, 11, s.floorZ}})
        m.add(v, v.x, v.y);
    m.quad(root, root + 1, root + 2, root + 3, 10, 202);
    m.finish();
    uint32_t counts[] = {uint32_t(m.verts.size()), uint32_t(m.tris.size())};
    fwrite(counts, sizeof(uint32_t), 2, stdout);
    float camera[] = {s.cam.eye.x, s.cam.eye.y, s.cam.eye.z, s.cam.at.x, s.cam.at.y, s.cam.at.z, s.cam.k};
    fwrite(camera, sizeof(float), 7, stdout);
    static_assert(sizeof(Vertex) == 8 * sizeof(float));
    static_assert(sizeof(Tri) == 5 * sizeof(int32_t));
    fwrite(m.verts.data(), sizeof(Vertex), m.verts.size(), stdout);
    fwrite(m.tris.data(), sizeof(Tri), m.tris.size(), stdout);
}

void picture(int branch, int frame, int w, int h, bool depth) {
    Scene s = makeScene(branch, frame);
    s.m.finish();
    Buffer main(w, h, !depth);
    raster(s.m, {s.cam, w, h, false}, main);
    if (depth) {
        for (int i = 0; i < w * h; i++) {
            V ray = s.cam.f + s.cam.r * ((i % w + .5f - w * .5f) / (w * s.cam.k)) +
                    s.cam.u * ((h * .5f - i / w - .5f) / (w * s.cam.k));
            float z = (s.floorZ - s.cam.eye.z) / ray.z;
            main.z[i] = std::min(main.z[i], z > 0 ? z : 36.f);
            main.z[i] = std::min(main.z[i], 36.f);
        }
        fwrite(main.z.data(), sizeof(float), main.z.size(), stdout);
        return;
    }
    static const Pulp pulp;
    KeyShadow shadows(s, std::clamp(w * 2, 768, 2400));
    SkyContact ambient(s, std::clamp(w, 512, 1200));
    std::optional<KeyShadow> nearKey;
    if (frame >= 63 && frame < 128)
        nearKey.emplace(s, std::clamp(w, 768, 2048), s.cam.eye + s.cam.f * 1.22f, 4.15f);
    std::vector<unsigned char> rgb(w * h * 3);
    for (int i = 0; i < w * h; i++) {
        auto px = main.frag[i];
        int x = i % w, y = i / w;
        V ray = s.cam.f + s.cam.r * ((x + .5f - w * .5f) / (w * s.cam.k)) +
                s.cam.u * ((h * .5f - y - .5f) / (w * s.cam.k));
        bool sky = false;
        if (px.mat < 0) {
            float z = (s.floorZ - s.cam.eye.z) / ray.z;
            sky = z < 0 || z > 36;
            px.p = s.cam.eye + ray * std::clamp(z, .1f, 36.f);
            px.n = {0, 0, 1};
            px.mat = 10;
            px.u = px.p.x;
            px.v = px.p.y;
        }
        V view = unit(s.cam.eye - px.p), n = px.n;
        if (dot(n, view) < 0)
            n = n * -1.f;
        V color = ink(s, px.mat, px.id, px.u, px.v, pulp);
        float vis = shadows.visibility(px.p + n * .005f, n);
        if (nearKey)
            vis = nearKey->nearVisibility(px.p + n * .003f, n, vis);
        float incidence = std::max(0.f, dot(n, s.light));
        float bounce = .83f + .17f * std::abs(n.z);
        float contact = ambient.visibility(px.p, nearKey.has_value());
        float fill = (.54f + .12f * std::max(0.f, n.z)) * bounce * contact;
        float direct = vis * (.076f + .304f * incidence);
        float sheen = std::pow(std::max(0.f, dot(n, unit(view + s.light))), 27.f) * .027f * vis;
        // Weighted studio key, sky and pigment bounce, in display-referred ink space.
        color = {color.x * (fill * .982f + direct * 1.082f) + sheen,
                 color.y * (fill + direct * 1.048f) + sheen * .87f,
                 color.z * (fill * 1.028f + direct * .997f) + sheen * .72f};
        if (sky)
            color = mix(V{.163, .220, .255}, V{.094, .135, .17}, smooth(-.05f, .66f, ray.z));
        float patina = (hash(x + 18, y + 47) - .5f) * .56f;
        for (int k = 0; k < 3; k++)
            rgb[3 * i + k] = std::clamp(
                int(255 * (k == 0 ? color.x : (k == 1 ? color.y : color.z)) + .5f + patina), 0, 255);
    }
    fwrite(rgb.data(), 1, rgb.size(), stdout);
}
int main(int argc, char **argv) {
    if (argc < 4)
        return 2;
    std::string op = argv[1];
    int branch = atoi(argv[2]), frame = atoi(argv[3]);
    if (op == "mesh") {
        writeMesh(branch, frame);
        return 0;
    }
    if (op == "plate" && argc == 6) {
        int mat = atoi(argv[4]), w = atoi(argv[5]);
        Pulp pulp;
        Scene s;
        s.frame = frame;
        s.study = branch;
        std::vector<unsigned char> row(w * 3);
        for (int y = 0; y < w; y++) {
            for (int x = 0; x < w; x++) {
                V c = ink(s, mat == 13 ? 1 : mat, mat == 13 ? 1 : 0, 16 * ((x + .5f) / w - .5f),
                          16 * (.5f - (y + .5f) / w), pulp);
                for (int k = 0; k < 3; k++)
                    row[3 * x + k] = int(255 * sat(k == 0 ? c.x : (k == 1 ? c.y : c.z)) + .5f);
            }
            fwrite(row.data(), 1, row.size(), stdout);
        }
        return 0;
    }
    if (argc != 7 || (op != "rgb" && op != "depth"))
        return 2;
    int last = atoi(argv[4]), w = atoi(argv[5]), h = atoi(argv[6]);
    for (int f = frame; f <= last; f++)
        picture(branch, f, w, h, op == "depth");
}
