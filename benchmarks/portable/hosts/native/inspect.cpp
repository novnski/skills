#include "pose.h"
#define CGLTF_IMPLEMENTATION
#include <cgltf.h>

#include <algorithm>
#include <array>
#include <chrono>
#include <cmath>
#include <iomanip>
#include <iostream>
#include <limits>
#include <memory>
#include <span>
#include <stdexcept>
#include <string>
#include <vector>
#if defined(__APPLE__) || defined(__linux__)
#include <sys/resource.h>
#endif

extern "C" p3_player *replay(p3_asset *, uint32_t, double);

namespace {
void check(bool ok, const char *reason) {
    if (!ok) throw std::runtime_error(reason);
}

uint32_t count(size_t n) {
    check(n <= UINT32_MAX, "ABI count overflow");
    return static_cast<uint32_t>(n);
}

template<class T>
void compare(const std::vector<T> &actual, const char *field) {
    size_t length;
    check(std::cin >> length && length == actual.size(), field);
    for (const auto value : actual) {
        double expected;
        check(std::cin >> expected && value == expected, field);
    }
}

void dense(const cgltf_accessor &a, cgltf_type type) {
    check(a.buffer_view && !a.is_sparse && !a.normalized && a.type == type &&
          a.component_type == cgltf_component_type_r_32f && a.count, "expected dense FLOAT keys");
}

// The numeric sidecar is only a cross-check. All data passed to the ABI comes from cgltf.
p3_asset *load(const char *path, uint32_t &nodes, double &duration) {
    cgltf_options options{};
    options.type = cgltf_file_type_glb;
    cgltf_data *parsed = nullptr;
    check(cgltf_parse_file(&options, path, &parsed) == cgltf_result_success, "invalid GLB");
    std::unique_ptr<cgltf_data, decltype(&cgltf_free)> doc(parsed, cgltf_free);
    check(doc->bin && doc->buffers_count == 1 && !doc->buffers[0].uri &&
          !doc->images_count && !doc->extensions_required_count && !doc->skins_count &&
          doc->scenes_count == 1 && doc->scene && doc->scene->nodes_count == 1 &&
          doc->animations_count == 1 && doc->animations[0].channels_count, "unsupported GLB");
    check(cgltf_load_buffers(&options, parsed, nullptr) == cgltf_result_success &&
          cgltf_validate(parsed) == cgltf_result_success, "invalid GLB data");

    nodes = count(doc->nodes_count);
    uint32_t expected;
    check(std::cin >> expected && nodes == expected && nodes <= INT32_MAX, "node count");
    std::vector<int32_t> parents;
    std::vector<float> rest, values;
    std::vector<uint32_t> tracks;
    std::vector<double> times;
    for (const auto &node : std::span(doc->nodes, nodes)) {
        std::string name;
        check(std::cin >> std::quoted(name) && node.name && name == node.name, "node name");
        check(!node.has_matrix && !node.weights_count && !node.has_mesh_gpu_instancing, "expected TRS");
        check(node.parent || &node == doc->scene->nodes[0], "detached root");
        parents.push_back(node.parent ? static_cast<int32_t>(cgltf_node_index(parsed, node.parent)) : -1);
        for (const auto &v : node.translation) rest.push_back(v);
        for (const auto &v : node.rotation) rest.push_back(v);
        for (const auto &v : node.scale) rest.push_back(v);
    }
    compare(parents, "parents");
    compare(rest, "rest");
    const auto &clip = doc->animations[0];
    for (const auto &channel : std::span(clip.channels, clip.channels_count)) {
        check(channel.target_node && channel.sampler && channel.sampler->input &&
              channel.sampler->output, "missing channel data");
        const auto &input = *channel.sampler->input, &output = *channel.sampler->output;
        uint32_t pathKind, curve;
        switch (channel.target_path) {
        case cgltf_animation_path_type_translation: pathKind = P3_TRANSLATION; break;
        case cgltf_animation_path_type_rotation: pathKind = P3_ROTATION; break;
        case cgltf_animation_path_type_scale: pathKind = P3_SCALE; break;
        default: throw std::runtime_error("unsupported channel");
        }
        switch (channel.sampler->interpolation) {
        case cgltf_interpolation_type_step: curve = P3_STEP; break;
        case cgltf_interpolation_type_linear: curve = P3_LINEAR; break;
        case cgltf_interpolation_type_cubic_spline: curve = P3_CUBIC; break;
        default: throw std::runtime_error("unsupported curve");
        }
        dense(input, cgltf_type_scalar);
        dense(output, pathKind == P3_ROTATION ? cgltf_type_vec4 : cgltf_type_vec3);
        check(output.count == input.count * (curve == P3_CUBIC ? 3 : 1), "key count");
        tracks.insert(tracks.end(), {count(cgltf_node_index(parsed, channel.target_node)),
                                     pathKind, curve, count(input.count)});
        for (size_t i = 0; i < input.count; ++i) {
            float time;
            check(cgltf_accessor_read_float(&input, i, &time, 1), "key time");
            times.push_back(time);
            duration = std::max(duration, double(time));
        }
        const size_t width = pathKind == P3_ROTATION ? 4 : 3;
        for (size_t i = 0; i < output.count; ++i) {
            float v[4];
            check(cgltf_accessor_read_float(&output, i, v, width), "key value");
            values.insert(values.end(), v, v + width);
        }
    }
    compare(tracks, "tracks");
    compare(times, "times");
    compare(values, "values");
    p3_asset *asset = nullptr;
    check(p3_asset_create(parents.data(), nodes, rest.data(), count(rest.size()),
                          tracks.data(), count(tracks.size()), times.data(), count(times.size()),
                          values.data(), count(values.size()), &asset) == P3_OK && asset, "asset creation");
    return asset;
}

struct Sample { double seconds; uint32_t mode; };

int64_t peak_bytes() {
#if defined(__APPLE__) || defined(__linux__)
    rusage usage{};
    if (getrusage(RUSAGE_SELF, &usage) == 0) {
#if defined(__APPLE__)
        return usage.ru_maxrss;
#else
        return int64_t(usage.ru_maxrss) * 1024;
#endif
    }
#endif
    return -1;
}

void profile(p3_player *player, std::span<const Sample> clock) {
    using Timer = std::chrono::steady_clock;
    auto batch = [&]() {
        for (const auto &s : clock)
            check(p3_sample(player, s.seconds, s.mode) == P3_OK, "sample timing");
    };
    for (int i = 0; i < 16; ++i) batch();
    std::array<double, 200> ns{};
    const auto before = peak_bytes();
    for (double &duration : ns) {
        const auto start = Timer::now();
        batch();
        duration = std::chrono::duration<double, std::nano>(Timer::now() - start).count() / clock.size();
    }
    const auto after = peak_bytes();
    std::sort(ns.begin(), ns.end());
    auto rss = [](int64_t n) { return n < 0 ? std::string("null") : std::to_string(n); };
    std::cout << "{\"telemetry\":{\"batchSize\":" << clock.size() << ",\"batches\":" << ns.size()
              << ",\"sampleMedianNs\":" << (ns[99] + ns[100]) / 2 << ",\"sampleP95Ns\":" << ns[189]
              << ",\"peakRssBeforeBytes\":" << rss(before) << ",\"peakRssAfterBytes\":" << rss(after) << '}';
}

void matrices(const float *data, size_t elements) {
    for (size_t i = 0; i < elements; ++i) {
        check(std::isfinite(data[i]), "invalid matrix");
        std::cout << (i ? "," : "[") << data[i];
    }
    std::cout << ']';
}
} // namespace

int main(int argc, char **argv) try {
    check(argc == 2 && p3_version() >> 16 == P3_ABI_VERSION >> 16, "arguments or ABI");
    uint32_t nodes = 0;
    double duration = 0;
    auto *asset = load(argv[1], nodes, duration);
    std::unique_ptr<p3_player, decltype(&p3_player_destroy)> player(
        replay(asset, nodes, duration), p3_player_destroy);
    check(bool(player), "C replay");
    uint32_t samples;
    check(std::cin >> samples && samples, "empty schedule");
    std::vector<Sample> clock(samples);
    for (auto &s : clock)
        check(std::cin >> s.seconds >> s.mode && std::isfinite(s.seconds) && s.mode <= P3_LOOP, "bad clock");

    std::cout << std::setprecision(std::numeric_limits<double>::max_digits10);
    profile(player.get(), clock);
    check(p3_reset(player.get()) == P3_OK, "reset");
    std::cout << ",\"abi\":" << p3_version() << ",\"samples\":[";
    for (size_t i = 0; i < clock.size(); ++i) {
        check(p3_sample(player.get(), clock[i].seconds, clock[i].mode) == P3_OK, "sample");
        if (i) std::cout << ',';
        std::cout << "{\"local\":";
        matrices(p3_local(player.get()), size_t(nodes) * 16);
        std::cout << ",\"world\":";
        matrices(p3_world(player.get()), size_t(nodes) * 16);
        std::cout << '}';
    }
    std::cout << "]}\n";
} catch (const std::exception &error) {
    std::cerr << error.what() << '\n';
    return 1;
}
