# Replan a crossing when the route changes

A courier reaches a fork just as a gangway lifts. One detour needs a jump. The other boards a platform. Use [navigation.hpp](../scripts/navigation.hpp) for a small directed graph of authored crossings, rooms or navigation regions. Keep the game's existing navigation mesh for finding walkable ground and following a corridor.

## Replay the failure first

1. Plan a trip from the quay through the fork to the far dock. Close the direct link after the courier reaches the fork. A late response for the original trip must be discarded.
2. Give the detours equal travel time. Reverse the order of the imported links. The same route and the same individual link IDs must win. Close only the jump landing. The plan must keep the platform option.
3. Reach the platform stop, then remove the platform before boarding. Both detours are blocked. Reject the previous boarding instruction and show that no route is available. An unknown closure introduced by a mismatched graph must produce a separate error.
4. Restore the platform, replan from the stop and verify the directed ride. Only confirmed arrival can finish the trip. Try the reverse trip, then restore the gangway and retry from the quay. A malformed replacement must leave the known good graph available.

Capture request and world revisions, blocked link IDs, ordered route IDs, total ticks, accepted positions and actual arrival or failure. Play the crossing from both approaches in a packaged build. A correct graph alone cannot prove clearance or a successful landing.

## Try a closed crossing

From the installed skill root, run this in a POSIX shell with a C++20 compiler.

```sh
work=$(mktemp -d) || exit 1
c++ -std=c++20 -O2 -Wall -Wextra -Wpedantic -I scripts -x c++ - -o "$work/crossing" <<'CPP'
#include "navigation.hpp"
#include <cstdio>

int main() {
    using namespace creative::navigation;
    constexpr Id fork_node = 20, platform = 40, dock = 50;
    const Id nodes[]{fork_node, platform, dock};
    const Link links[]{{210, fork_node, dock, 24}, {240, fork_node, platform, 12},
                       {410, platform, dock, 18, Kind::ride}};
    const auto graph = Graph::build(nodes, links);
    if (!graph) return 1;
    const Id closed[]{210};
    const Query request{fork_node, dock, 2};
    const auto path = graph->plan(request, closed);
    if (path.status != Status::ready || path.links.size() != 2) return 2;
    for (const auto& link : path.links)
        std::printf("%u\n", static_cast<unsigned>(link.id));
}
CPP
"$work/crossing"
```

Expect 240 then 410. The walk and ride cost 30 ticks together. Add 410 to the closed list and the example should exit with code 2.

## Supply one coherent snapshot

- Give each stop and directed link a stable unsigned 32-bit ID within its own collection. A link contains its ID, origin, destination, positive tick cost and optional kind, either `walk`, `jump` or `ride`. Add a distinct reverse link only when legal. Validate costs before narrowing to integers. Build copies of the data once. A rejected build returns an empty optional. Keep the previous graph until its replacement and host mappings are ready.
- Supply `Query{start, goal, revision}` and the complete set of closed link IDs for this actor. Include unavailable capabilities and invalid landings. Change the revision on graph, cost or availability changes. The planner returns the query unchanged. Compare it with the current request and actor identity before applying a result. Discard late work after retry, unload or a changed destination.
- `ready` contains ordered link copies and a 64-bit tick total. `arrived` means the supplied nodes match. Confirm physical arrival separately. `unreachable` means no directed path exists in this snapshot. Stop or wait for a change. `invalid` means an unknown stop or closure. Repair the input before retrying. All three empty outcomes have zero cost.
- Dijkstra search visits equal-cost stops by ascending ID, tries outgoing links by ascending ID and keeps the first equal-cost predecessor. Duplicate closures are harmless. Replan from a confirmed stop when conditions change. The model has no timetable, queue capacity or prediction. For scheduled departures, include time in the planning state or let the host handle waiting.

## Follow the chosen link

**Walk.** Ask the host for a walkable corridor to the next entrance. Project the direction onto the support plane, normalize only above a small length threshold and limit speed to the lesser of cruise speed and remaining distance divided by the positive tick duration. Apply acceleration limits and local avoidance, then let the [movement controller](locomotion.md) sweep the body once. Only accepted travel drives [footfalls](footfalls.md). If the agent stops making progress, inspect the actual obstruction before closing a link.

**Jump or ride.** Check approach, occupancy, swept clearance and landing again before committing. For a rectangular level deck, transform the candidate foot center into its current rigid frame. Require both horizontal coordinates to fit within the matching half-extents reduced by the actor radius and edge margin. Test just inside and outside the limit while the deck turns. Check height, headroom and support separately. On departure mid-action, recover through the controller's supported or airborne state. Resume planning at the next confirmed anchor.

In Godot, wait for navigation map synchronization and advance an active NavigationAgent path during physics updates. Local avoidance does not guarantee collision clearance. Game code supplies special movement over a NavigationLink. Keep those decisions in the host adapter. [Godot NavigationAgents](https://docs.godotengine.org/en/stable/tutorials/navigation/navigation_using_navigationagents.html) [Godot NavigationLinks](https://docs.godotengine.org/en/stable/tutorials/navigation/navigation_using_navigationlinks.html)
