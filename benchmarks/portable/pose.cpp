// Toolchain-only route. Prove the consumer can survive a bad reload and a failed
// evaluation, with the previous published pose intact and no engine linked.
#include "pose.h"
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <limits>
#include <memory>

extern "C" p3_player *replay(p3_asset *asset, uint32_t nodes, double duration);

namespace {
void require(bool ok, const char *why) {
    if (!ok) {
        std::fprintf(stderr, "pose replay: %s\n", why);
        std::exit(1);
    }
}
}

int main() {
    require(p3_version()==P3_ABI_VERSION, "ABI mismatch");
    int32_t parent[]{1,-1};
    float rest[]{2,0,0, 0,0,0,1, 1,1,1,  0,0,0, 0,0,0,1, 1,1,1};
    const uint32_t tracks[]{1,P3_TRANSLATION,P3_LINEAR,2, 0,P3_SCALE,P3_STEP,3};
    double times[]{0,2,0,1,2};
    float keys[]{0,0,0, 4,0,0, 1,1,1, 3,2,1, 4,3,2};
    auto load = [&](p3_asset **out) {
        return p3_asset_create(parent,2,rest,20,tracks,8,times,5,keys,15,out);
    };
    p3_asset *asset = nullptr;
    require(load(&asset)==P3_OK,"load");
    // Mutate the caller's arrays before a second consumer sees the first clip.
    parent[1]=0; keys[3]=90; rest[0]=45;
    std::unique_ptr<p3_player,decltype(&p3_player_destroy)> player(replay(asset,2,2),p3_player_destroy);
    asset = nullptr;
    auto *actor=player.get();
    require(actor && p3_world(actor)[12]==2,"independent C reader and copied rest");
    require(load(&asset)==P3_INVALID && !asset,"cycle published");
    parent[1]=-1; times[3]=0;
    require(load(&asset)==P3_INVALID && !asset,"zero key interval accepted");
    require(p3_sample(actor,0.5,P3_CLAMP)==P3_OK && p3_world(actor)[12]==3,"prior asset broken");
    const float anchor=p3_world(actor)[12];
    require(p3_sample(actor,1-1e-8,P3_CLAMP)==P3_OK && p3_local(actor)[0]==1,"lost STEP precision");
    require(p3_sample(actor,1,P3_CLAMP)==P3_OK && p3_local(actor)[0]==3,"wrong key boundary");
    require(p3_sample(actor,-0.5,P3_LOOP)==P3_OK && p3_world(actor)[12]==5,"negative loop");
    const float wrapped=p3_world(actor)[12];

    // Load a second authored path whose opposing cubic rotations cancel at t=1.
    const uint32_t qtrack[]{1,P3_ROTATION,P3_CUBIC,2};
    const float qkeys[]{0,0,0,0, 0,0,0,1, 0,0,0,0, 0,0,0,0, 0,0,0,-1, 0,0,0,0};
    require(p3_asset_create(parent,2,rest,20,qtrack,4,times,2,qkeys,24,&asset)==P3_OK,"cubic load");
    p3_player *b=nullptr;
    require(p3_player_create(asset,&b)==P3_OK,"second player");
    p3_asset_destroy(asset);
    require(p3_sample(b,0.25,P3_CLAMP)==P3_OK,"initial cubic pose");
    const float before=p3_world(b)[12];
    require(p3_sample(b,1,P3_CLAMP)==P3_RANGE && p3_world(b)[12]==before,"partial publish");
    require(p3_sample(b,2,P3_CLAMP)==P3_OK && p3_reset(b)==P3_OK,"failed recovery");
    p3_player_destroy(b);
    require(p3_world(actor)[12]==wrapped,"another player affected the live pose");
    std::printf("{\"anchor_m\":%.6f,\"wrapped_m\":%.6f,\"rejects\":3}\n",double(anchor),double(wrapped));
}
