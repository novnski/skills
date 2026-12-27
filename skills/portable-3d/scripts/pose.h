#ifndef CREATIVE_POSE_H
#define CREATIVE_POSE_H

#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

#define P3_ABI_VERSION 0x00010000u
enum { P3_OK = 0, P3_INVALID = 1, P3_RANGE = 2, P3_MEMORY = 3 };
enum { P3_TRANSLATION = 0, P3_ROTATION = 1, P3_SCALE = 2 };
enum { P3_STEP = 0, P3_LINEAR = 1, P3_CUBIC = 2 };
enum { P3_CLAMP = 0, P3_LOOP = 1 };
typedef struct p3_asset p3_asset;
typedef struct p3_player p3_player;

uint32_t p3_version(void);
/* Array counts are scalar elements. Parents use -1 for roots. Rest is 10
 * floats per node, TRS in glTF order. Each 4-u32 track describes node,
 * channel, interpolation and key count. Times and values are concatenated
 * in track order. Cubic keys carry in tangent, value and out tangent.
 * On success the asset owns a copy. Pass an empty output slot. */
int32_t p3_asset_create(const int32_t *parents, uint32_t node_count,
                        const float *rest, uint32_t rest_count,
                        const uint32_t *tracks, uint32_t track_words,
                        const double *times, uint32_t time_count,
                        const float *values, uint32_t value_count,
                        p3_asset **out);
void p3_asset_destroy(p3_asset *asset);
int32_t p3_player_create(const p3_asset *asset, p3_player **out);
void p3_player_destroy(p3_player *player);

/* Players retain their asset. Clamp holds endpoints, loop wraps to [0,D).
 * All matrix views are borrowed, column-major, 16 floats per source node.
 * A successful sample replaces both views. Failure preserves the last pose.
 * A player starts at the authored rest pose. Use one thread per player. */
int32_t p3_sample(p3_player *player, double seconds, uint32_t mode);
int32_t p3_reset(p3_player *player);
uint32_t p3_node_count(const p3_player *player);
const float *p3_local(const p3_player *player);
const float *p3_world(const p3_player *player);

#ifdef __cplusplus
}
#endif
#endif
