#include "pose.h"

#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define CHECK(expr) do { if (!(expr)) { fprintf(stderr, "C replay failed at %s\n", #expr); goto fail; } } while (0)

static void save(float *snapshot, const p3_player *player, size_t bytes) {
    memcpy(snapshot, p3_local(player), bytes);
    memcpy(snapshot + bytes / sizeof(float), p3_world(player), bytes);
}

static int matches(const float *snapshot, const p3_player *player, size_t bytes) {
    return !memcmp(snapshot, p3_local(player), bytes) &&
           !memcmp(snapshot + bytes / sizeof(float), p3_world(player), bytes);
}

// Consumes the asset. Return one live player at rest to the native host.
p3_player *replay(p3_asset *asset, uint32_t nodes, double duration) {
    p3_player *first = NULL, *other = NULL;
    const size_t bytes = nodes * 16u * sizeof(float);
    float *rest = malloc(2 * bytes), *frame = malloc(2 * bytes);
    CHECK(rest && frame && duration > 0 && isfinite(duration));
    CHECK(p3_player_create(asset, &first) == P3_OK && first);
    CHECK(p3_player_create(asset, &other) == P3_OK && other);
    p3_asset_destroy(asset);
    asset = NULL;
    CHECK(p3_node_count(first) == nodes && p3_node_count(other) == nodes);
    CHECK(p3_local(first) && p3_world(first) && p3_local(other) && p3_world(other));
    save(rest, first, bytes);
    CHECK(p3_sample(first, -duration / 4, P3_LOOP) == P3_OK);
    save(frame, first, bytes);
    CHECK(matches(rest, other, bytes));
    CHECK(p3_sample(first, NAN, P3_CLAMP) != P3_OK && matches(frame, first, bytes));
    CHECK(p3_sample(first, 0, UINT32_MAX) != P3_OK && matches(frame, first, bytes));
    CHECK(p3_sample(other, 0.75 * duration, P3_CLAMP) == P3_OK && matches(frame, other, bytes));
    CHECK(p3_sample(first, 2 * duration, P3_CLAMP) == P3_OK);
    save(frame, first, bytes);
    CHECK(p3_sample(other, duration, P3_CLAMP) == P3_OK && matches(frame, other, bytes));
    CHECK(p3_sample(first, duration, P3_LOOP) == P3_OK);
    save(frame, first, bytes);
    CHECK(p3_sample(other, 0, P3_CLAMP) == P3_OK && matches(frame, other, bytes));
    CHECK(p3_sample(first, -1, P3_CLAMP) == P3_OK && matches(frame, first, bytes));
    CHECK(p3_reset(first) == P3_OK && matches(rest, first, bytes));
    p3_player_destroy(other);
    free(frame);
    free(rest);
    return first;

fail:
    if (first) p3_player_destroy(first);
    if (other) p3_player_destroy(other);
    if (asset) p3_asset_destroy(asset);
    free(frame);
    free(rest);
    return NULL;
}
