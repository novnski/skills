// A courier loses the direct crossing, changes detour and waits for a platform.
// Check each candidate against the confirmed stop, never move by consuming a plan.
#include "make-games/scripts/navigation.hpp"

#include <algorithm>
#include <array>
#include <cstdio>
#include <initializer_list>

using namespace creative::navigation;

namespace {
constexpr Id quay = 10, fork_node = 20, ledge = 30, stop = 40, dock = 50;
constexpr Id gangway = 210, jump = 310, ride = 410;
constexpr Id nodes[]{quay, fork_node, ledge, stop, dock};
constexpr Link links[]{
    {100, quay, fork_node, 10},
    {101, quay, dock, 100}, // A long one-link walk loses to the two-link shortcut.
    {gangway, fork_node, dock, 24},
    {240, fork_node, stop, 12},
    {ride, stop, dock, 18, Kind::ride},
    {420, stop, fork_node, 12},
    {232, fork_node, ledge, 12},
    {231, fork_node, ledge, 12},
    {jump, ledge, dock, 18, Kind::jump}
};

bool follows(const Route& path, Query request, std::initializer_list<Id> expected,
             std::uint64_t ticks) {
    if (path.query != request || path.status != Status::ready || path.ticks != ticks
        || path.links.size() != expected.size()) return false;
    Id at = request.start;
    auto id = expected.begin();
    for (const auto& link : path.links) {
        if (link.id != *id++ || link.from != at) return false;
        at = link.to;
    }
    return at == request.goal;
}

bool empty(const Route& path, Status reason) {
    return path.status == reason && path.links.empty() && path.ticks == 0;
}
} // namespace

int main() {
    const auto graph = Graph::build(nodes, links);
    auto shuffled = std::to_array(links);
    std::reverse(shuffled.begin(), shuffled.end());
    const auto reversed = Graph::build(nodes, shuffled);
    if (!graph || !reversed) return 1;

    const Query start{quay, dock, 1};
    const auto first = graph->plan(start);
    if (!follows(first, start, {100, gangway}, 34)) return 2;

    // The host reports the courier at the fork. Both detours cost 30 ticks.
    const Query reroute{fork_node, dock, 2};
    const Id raised[]{gangway};
    const auto leap = graph->plan(reroute, raised);
    if (first.query == reroute || !follows(leap, reroute, {231, jump}, 30)
        || leap.links.back().kind != Kind::jump || reversed->plan(reroute, raised) != leap)
        return 3;

    // The landing sweep fails before departure. A revision change alone invalidates the jump.
    const Query divert{fork_node, dock, 3};
    const Id unsafe[]{jump, gangway};
    const auto ferry = graph->plan(divert, unsafe);
    if (leap.query == divert || !follows(ferry, divert, {240, ride}, 30)
        || ferry.links.back().kind != Kind::ride) return 4;

    // The platform leaves before boarding. Walking back to the fork cannot help.
    const Query stranded{stop, dock, 4};
    const Id closed[]{gangway, jump, ride};
    const Id stale[]{gangway, 999};
    if (!empty(graph->plan(stranded, closed), Status::unreachable)
        || !empty(graph->plan(stranded, stale), Status::invalid)
        || !empty(graph->plan({999, dock, 4}), Status::invalid)) return 5;

    const Query board{stop, dock, 5};
    const auto resumed = graph->plan(board, unsafe);
    if (!follows(resumed, board, {ride}, 18) || resumed.links.front().kind != Kind::ride
        || !empty(graph->plan({dock, dock, 5}), Status::arrived)
        || !empty(graph->plan({dock, quay, 5}), Status::unreachable)) return 6;

    // A bad streamed replacement cannot change the still-owned graph.
    const auto saved = shuffled[0];
    shuffled[0].id = shuffled[1].id;
    if (Graph::build(nodes, shuffled)) return 7;
    shuffled[0] = saved;
    shuffled[0].ticks = 0;
    if (Graph::build(nodes, shuffled)) return 7;
    shuffled[0] = saved;
    shuffled[0].to = 999;
    if (Graph::build(nodes, shuffled)) return 7;
    const Query retry{quay, dock, 6};
    const auto reopened = graph->plan(retry);
    if (!follows(reopened, retry, {100, gangway}, 34)) return 8;

    std::printf("{\"direct_ticks\":%llu,\"detour_ticks\":%llu,\"tie_link\":%u,"
                "\"diversion_link\":%u,\"ride_ticks\":%llu,\"restored_ticks\":%llu}\n",
                static_cast<unsigned long long>(first.ticks),
                static_cast<unsigned long long>(leap.ticks),
                static_cast<unsigned>(leap.links.front().id),
                static_cast<unsigned>(ferry.links.front().id),
                static_cast<unsigned long long>(resumed.ticks),
                static_cast<unsigned long long>(reopened.ticks));
}
