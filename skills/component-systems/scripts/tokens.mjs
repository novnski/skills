// Trusted authoring data. Keys map directly to CSS custom property suffixes.
export function resolveTheme(base, overrides = {}) {
  const values = { ...base, ...overrides };
  const result = Object.create(null);
  const path = [];
  function resolve(key) {
    if (Object.hasOwn(result, key)) return result[key];
    if (!Object.hasOwn(values, key)) throw Error("Missing token " + [...path, key].join(" -> "));
    if (path.includes(key)) throw Error("Cyclic token " + [...path, key].join(" -> "));
    if (!/^[a-z][a-z0-9-]*$/.test(key)) throw Error("Invalid token name " + key);
    const value = values[key];
    if (!(typeof value === "string" && value.trim()) && !Number.isFinite(value)) {
      throw TypeError("Expected a string or finite number for " + key);
    }
    path.push(key);
    const alias = /^\{([^{}]+)\}$/.exec(String(value));
    result[key] = alias ? resolve(alias[1]) : value;
    path.pop();
    return result[key];
  }
  for (const key of Object.keys(values)) resolve(key);
  return Object.freeze(result);
}

export function variables(selector, theme) {
  const lines = Object.entries(theme).map(([key, value]) => "  --" + key + ": " + value + ";");
  return selector + " {\n" + lines.join("\n") + "\n}\n";
}
