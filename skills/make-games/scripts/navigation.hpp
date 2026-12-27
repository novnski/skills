#pragma once

// A small graph of directed crossings. The host owns geometry, availability and movement.
#include <algorithm>
#include <cstdint>
#include <functional>
#include <map>
#include <optional>
#include <queue>
#include <set>
#include <span>
#include <utility>
#include <vector>

namespace creative::navigation {

using Id = std::uint32_t;
enum class Kind { walk, jump, ride };

struct Link {
    Id id, from, to;
    std::uint32_t ticks; // Positive traversal cost in one common clock.
    Kind kind = Kind::walk;
    bool operator==(const Link&) const = default;
};

struct Query {
    Id start, goal;
    std::uint64_t revision; // Host changes this whenever the routing snapshot changes.
    bool operator==(const Query&) const = default;
};

enum class Status { invalid, unreachable, arrived, ready };

struct Route {
    Query query;
    Status status;
    std::uint64_t ticks;
    std::vector<Link> links;
    bool operator==(const Route&) const = default;
};

class Graph {
    std::map<Id, std::vector<Link>> outgoing_;
    std::set<Id> link_ids_;

    Graph() = default;

public:
    // Copy once. Endpoints can have several distinct links, including one-way transitions.
    [[nodiscard]] static std::optional<Graph> build(std::span<const Id> nodes,
                                                    std::span<const Link> links) {
        if (nodes.empty()) return {};
        Graph graph;
        for (Id node : nodes)
            if (!graph.outgoing_.try_emplace(node).second) return {};
        for (const auto& link : links) {
            const auto from = graph.outgoing_.find(link.from);
            if (from == graph.outgoing_.end() || !graph.outgoing_.contains(link.to)
                || !link.ticks || !graph.link_ids_.insert(link.id).second) return {};
            if (link.kind != Kind::walk && link.kind != Kind::jump && link.kind != Kind::ride)
                return {};
            from->second.push_back(link);
        }
        for (auto& entry : graph.outgoing_)
            std::sort(entry.second.begin(), entry.second.end(),
                      [](const Link& a, const Link& b) { return a.id < b.id; });
        return graph;
    }

    // Dijkstra search. Settle by (cost, node ID), try links by ID and retain the
    // first equal-cost predecessor. All search state belongs to this request.
    [[nodiscard]] Route plan(Query query, std::span<const Id> closed = {}) const {
        const Route invalid{query, Status::invalid, 0, {}};
        if (!outgoing_.contains(query.start) || !outgoing_.contains(query.goal)) return invalid;
        std::set<Id> blocked;
        for (Id id : closed) {
            if (!link_ids_.contains(id)) return invalid;
            blocked.insert(id);
        }
        if (query.start == query.goal) return {query, Status::arrived, 0, {}};

        using Visit = std::pair<std::uint64_t, Id>;
        struct Label { std::uint64_t cost; Link via; };
        std::priority_queue<Visit, std::vector<Visit>, std::greater<>> queue;
        std::map<Id, Label> best;
        best.emplace(query.start, Label{0, {}});
        queue.emplace(0, query.start);
        while (!queue.empty()) {
            const auto [cost, node] = queue.top();
            queue.pop();
            if (cost != best.at(node).cost) continue;
            if (node == query.goal) {
                Route path{query, Status::ready, cost, {}};
                for (Id at = node; at != query.start; ) {
                    const auto& link = best.at(at).via;
                    path.links.push_back(link);
                    at = link.from;
                }
                std::reverse(path.links.begin(), path.links.end());
                return path;
            }
            for (const auto& link : outgoing_.at(node)) {
                if (blocked.contains(link.id)) continue;
                // A simple path plus one edge has at most 2^32 positive uint32 costs.
                const auto next = cost + link.ticks;
                const auto old = best.find(link.to);
                if (old != best.end() && old->second.cost <= next) continue;
                best.insert_or_assign(link.to, Label{next, link});
                queue.emplace(next, link.to);
            }
        }
        return {query, Status::unreachable, 0, {}};
    }
};
} // namespace creative::navigation
