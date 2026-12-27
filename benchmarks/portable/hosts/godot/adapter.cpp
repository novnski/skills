#include "pose.h"
#include <godot_cpp/classes/ref.hpp>
#include <godot_cpp/classes/node3d.hpp>
#include <godot_cpp/classes/ref_counted.hpp>
#include <godot_cpp/core/class_db.hpp>
#include <godot_cpp/godot.hpp>
#include <vector>

using namespace godot;

// A fixture clip can be released as soon as every actor has a player.
class PoseClip : public RefCounted {
    GDCLASS(PoseClip, RefCounted)

    friend class PoseActor;
    p3_asset *asset = nullptr;
    PackedInt32Array parents;
    PackedStringArray names;

protected:
    static void _bind_methods() {
        ClassDB::bind_method(D_METHOD("load_clip", "spec"), &PoseClip::load_clip);
    }

public:
    ~PoseClip() override { if (asset) p3_asset_destroy(asset); }

    bool load_clip(const Dictionary &spec) try {
        if (asset || p3_version() != P3_ABI_VERSION) return false;
        for (auto key : {"parents", "names", "rest", "tracks", "times", "values"}) {
            if (!spec.has(key) || spec[key].get_type() != Variant::ARRAY ||
                Array(spec[key]).size() > UINT32_MAX) return false;
        }
        parents = PackedInt32Array(spec["parents"]);
        names = PackedStringArray(spec["names"]);
        if (names.size() != parents.size()) return false;
        for (int64_t i = 0; i < names.size(); ++i) {
            if (names[i].is_empty() || names.find(names[i]) != i) return false;
        }
        const PackedFloat32Array rest = spec["rest"], values = spec["values"];
        const PackedFloat64Array times = spec["times"];
        const PackedInt32Array words = spec["tracks"];
        std::vector<uint32_t> tracks;
        for (int64_t i = 0; i < words.size(); ++i) {
            if (words[i] < 0) return false;
            tracks.push_back(static_cast<uint32_t>(words[i]));
        }
        return p3_asset_create(parents.ptr(), parents.size(), rest.ptr(), rest.size(),
                               tracks.data(), tracks.size(), times.ptr(), times.size(),
                               values.ptr(), values.size(), &asset) == P3_OK;
    } catch (...) {
        return false;
    }
};

class PoseActor : public RefCounted {
    GDCLASS(PoseActor, RefCounted)

    struct Target {
        uint64_t id, parent;
        StringName name;
        Node3D *resolved; // Scratch for one uninterrupted main-thread application only.
    };
    std::vector<Target> targets;
    p3_player *player = nullptr;

    bool resolve_all() {
        for (auto &target : targets) {
            auto *node = Object::cast_to<Node3D>(ObjectDB::get_instance(target.id));
            if (!node || !node->is_inside_tree() || node->is_queued_for_deletion() ||
                node->is_set_as_top_level() || node->is_scale_disabled() ||
                node->get_name() != target.name || !node->get_parent() ||
                node->get_parent()->get_instance_id() != target.parent) return false;
            target.resolved = node;
        }
        return true;
    }

    bool apply(int32_t status) {
        if (status != P3_OK) return false;
        const float *m = p3_local(player);
        for (auto &target : targets) {
            const Basis basis({m[0], m[1], m[2]}, {m[4], m[5], m[6]}, {m[8], m[9], m[10]});
            target.resolved->set_transform(Transform3D(basis, {m[12], m[13], m[14]}));
            m += 16;
        }
        return true;
    }

protected:
    static void _bind_methods() {
        ClassDB::bind_method(D_METHOD("attach", "clip", "nodes", "parent"), &PoseActor::attach);
        ClassDB::bind_method(D_METHOD("sample", "seconds", "loop"), &PoseActor::sample);
        ClassDB::bind_method(D_METHOD("reset"), &PoseActor::reset);
    }

public:
    ~PoseActor() override { if (player) p3_player_destroy(player); }

    bool attach(const Ref<PoseClip> &clip, const Array &nodes, Node *parent) try {
        if (player || clip.is_null() || !clip->asset || !parent ||
            nodes.size() != clip->parents.size()) return false;
        targets.clear();
        for (int64_t i = 0; i < nodes.size(); ++i) {
            auto *node = Object::cast_to<Node3D>(nodes[i]);
            if (!node || node->get_name() != StringName(clip->names[i])) return false;
            targets.push_back({node->get_instance_id(), 0, node->get_name(), nullptr});
        }
        // Parent indices may point forwards. The clip validated the complete hierarchy.
        for (size_t i = 0; i < targets.size(); ++i) {
            auto p = clip->parents[i];
            targets[i].parent = p < 0 ? parent->get_instance_id() : targets[p].id;
        }
        return resolve_all() && p3_player_create(clip->asset, &player) == P3_OK;
    } catch (...) {
        return false;
    }

    bool sample(double seconds, bool loop) {
        return player && resolve_all() && apply(p3_sample(player, seconds, loop ? P3_LOOP : P3_CLAMP));
    }

    bool reset() { return player && resolve_all() && apply(p3_reset(player)); }
};

static void initialize(ModuleInitializationLevel level) {
    if (level == MODULE_INITIALIZATION_LEVEL_SCENE) {
        GDREGISTER_CLASS(PoseClip);
        GDREGISTER_CLASS(PoseActor);
    }
}

extern "C" GDExtensionBool GDE_EXPORT pose_init(GDExtensionInterfaceGetProcAddress get_proc,
                                               GDExtensionClassLibraryPtr library,
                                               GDExtensionInitialization *init) {
    GDExtensionBinding::InitObject extension(get_proc, library, init);
    extension.register_initializer(initialize);
    extension.set_minimum_library_initialization_level(MODULE_INITIALIZATION_LEVEL_SCENE);
    return extension.init();
}
