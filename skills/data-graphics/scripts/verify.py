#!/usr/bin/env python3
"""Compare independent source facts with observations from a rendered chart and its related views."""
import argparse
import csv
from decimal import Decimal, InvalidOperation
import json
from pathlib import Path
import sys


def require(ok, why):
    if not ok:
        raise ValueError(why)


def number(value):
    require(type(value) in (int, float, Decimal, str) and str(value).strip(), "Expected numeric data")
    n = Decimal(str(value))
    require(n.is_finite(), "Non-finite measurement")
    return n


def unique(values, title):
    require(isinstance(values, list) and values and
            all(isinstance(v, str) and v.strip() for v in values) and len(values) == len(set(values)),
            "Supply unique nonempty " + title)
    return values


def parse_object(items):
    obj = {}
    for key, value in items:
        require(key not in obj, "Duplicate field " + key)
        obj[key] = value
    return obj


def read(path):
    if path.suffix.lower() == ".csv":
        with path.open(encoding="utf-8-sig", newline="") as f:
            rows = csv.DictReader(f)
            unique(rows.fieldnames, "CSV columns")
            result = []
            for row in rows:
                require(None not in row and None not in row.values(), "Inconsistent CSV columns")
                for key in ("value", "joinFrom"):
                    if row.get(key) == "":
                        row[key] = None
                if "marker" in row:
                    require(row["marker"] in ("true", "false", ""), "Marker must be true or false")
                    if not row["marker"]:
                        del row["marker"]
                    else:
                        row["marker"] = row["marker"] == "true"
                result.append(row)
            return result
    return json.loads(path.read_text(encoding="utf-8"), parse_float=Decimal, object_pairs_hook=parse_object)


def aggregate(rows, op, factor, nulls):
    if not rows:
        return None
    values = []
    for row in rows:
        fields = [row["numerator"], row["denominator"]] if op == "ratio" else [row["value"]]
        if any(value is None for value in fields):
            if nulls == "propagate":
                return None
            continue
        values.append([number(v) for v in fields])
    if not values:
        return None
    result = sum(pair[0] for pair in values)
    if op == "ratio":
        denominator = sum(pair[1] for pair in values)
        return None if denominator == 0 else factor * result / denominator
    if op == "mean":
        result /= len(values)
    return result * factor


def expected(plan, rows):
    entities, periods, metric = plan["entities"], unique(plan["periods"], "periods"), plan["metric"]
    require(isinstance(entities, dict) and entities and "@total" not in entities, "Invalid entity map")
    unique(list(entities), "entity IDs")
    for style in entities.values():
        require(style is None or (isinstance(style, str) and style), "Use encoding keys or null")
    require(isinstance(metric, dict) and set(metric) <= {"operation", "unit", "factor", "nulls"},
            "Unknown metric settings")
    op = metric["operation"]
    require(op in ("sum", "mean", "ratio"), "Unknown aggregation")
    factor = number(metric.get("factor", 1))
    nulls = metric.get("nulls", "propagate")
    require(nulls in ("ignore", "propagate") and factor != 0, "Invalid metric settings")
    require(isinstance(metric["unit"], str) and metric["unit"].strip(), "Specify a unit")
    require(isinstance(rows, list), "Expected a source row array")
    unique([r["id"] for r in rows], "source row IDs")
    buckets = {}
    for row in rows:
        key = row["entity"], row["period"]
        require(key[0] in entities and key[1] in periods, "Unknown entity or period in source")
        for field in (("numerator", "denominator") if op == "ratio" else ("value",)):
            if row[field] is not None:
                v = number(row[field])
                if field == "denominator":
                    require(v >= 0, "Negative denominator")
        buckets.setdefault(key, []).append(row)
    states = plan["states"]
    require(isinstance(states, list), "Expected states")
    unique([s["id"] for s in states], "state IDs")
    scale = plan.get("scale")
    if scale is not None:
        require(isinstance(scale, dict) and scale.get("kind") in ("linear", "log") and
                number(scale["min"]) < number(scale["max"]), "Invalid axis range")
        if scale["kind"] == "log":
            require(number(scale["min"]) > 0, "Log domain must be positive")
    result = {}
    for state in states:
        require(set(state) <= {"id", "include", "views", "total"}, "Unknown state setting")
        group = unique(state.get("include", list(entities)), "included entities")
        require(set(group) <= entities.keys(), "Unknown filter entity")
        views = unique(state["views"], "view names")
        require(type(state.get("total", False)) is bool, "Total must be boolean")
        for entity in group + (["@total"] if state.get("total") else []):
            series = []
            for period in periods:
                members = group if entity == "@total" else [entity]
                subset = [r for key in members for r in buckets.get((key, period), [])]
                series.append(aggregate(subset, op, factor, nulls))
            for i, (period, value) in enumerate(zip(periods, series)):
                prev = i > 0 and series[i-1] is not None
                following = i + 1 < len(periods) and series[i+1] is not None
                for view in views:
                    spec = {"value": value, "unit": metric["unit"]}
                    if view == "marks" and entity != "@total":
                        if scale is not None:
                            spec.update(scale=scale["kind"], domainMin=number(scale["min"]),
                                        domainMax=number(scale["max"]))
                            if value is not None:
                                require(spec["domainMin"] <= value <= spec["domainMax"],
                                        "A source value lies outside the declared domain")
                        if value is not None and entities[entity] is not None:
                            spec["encoding"] = entities[entity]
                        if plan.get("line"):
                            spec["joinFrom"] = periods[i-1] if value is not None and prev else None
                            if value is None or (not prev and not following):
                                spec["marker"] = value is not None
                    result[(state["id"], view, entity, period)] = spec
    return result


def verify(plan, rows, readings):
    checks = expected(plan, rows)
    tolerance = number(plan.get("tolerance", 0))
    require(tolerance >= 0 and type(plan.get("line", False)) is bool, "Invalid tolerance or line flag")
    require(isinstance(readings, list), "Expected observation rows")
    seen, issues = set(), []

    def issue(key, status, field, want=None, got=None):
        issues.append(dict(zip(("state", "view", "entity", "period"), key),
                           status=status, field=field, expected=want, observed=got))

    for row in readings:
        key = tuple(row[n] for n in ("state", "view", "entity", "period"))
        require(all(isinstance(k, str) and k for k in key), "Incomplete observation identity")
        if key not in checks:
            issue(key, "FAIL", "unexpected observation")
            continue
        if key in seen:
            issue(key, "FAIL", "duplicate observation")
            continue
        seen.add(key)
        for field, want in checks[key].items():
            if field not in row:
                issue(key, "UNVERIFIED", field, want, "missing")
                continue
            got = row[field]
            if field in ("domainMin", "domainMax") and got is not None:
                matches = number(got) == want
            elif field == "value" and want is not None and got is not None:
                matches = abs(number(got) - want) <= tolerance
            else:
                matches = type(got) is type(want) and got == want
            if not matches:
                issue(key, "FAIL", field, want, got)
    for key in sorted(checks.keys() - seen):
        issue(key, "UNVERIFIED", "missing observation")
    return {"required": len(checks), "seen": len(seen), "issues": issues}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("plan", "source", "observations"):
        parser.add_argument(name, type=Path)
    try:
        args = parser.parse_args()
        data = verify(read(args.plan), read(args.source), read(args.observations))
        statuses = {item["status"] for item in data["issues"]}
        data["status"] = "UNVERIFIED" if "UNVERIFIED" in statuses else "FAIL" if statuses else "PASS"
        print(json.dumps(data, indent=2, default=str, allow_nan=False))
        sys.exit({"PASS": 0, "FAIL": 1, "UNVERIFIED": 2}[data["status"]])
    except (KeyError, ValueError, TypeError, InvalidOperation, OSError, csv.Error, ArithmeticError, AttributeError) as exc:
        print("Unverified:", exc, file=sys.stderr)
        sys.exit(2)
