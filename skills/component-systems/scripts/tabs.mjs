// For a static, uncontrolled tablist with native button activation.
export function bindTabs(list, { manual = false } = {}) {
  const all = [...list.querySelectorAll('[role="tab"]')].filter(
    tab => tab.closest('[role="tablist"]') === list
  );
  const panels = all.map(tab => list.getRootNode().getElementById(tab.getAttribute("aria-controls")));
  if (panels.some(panel => !panel) || new Set(panels).size !== all.length) {
    throw Error("Each tab needs its own panel");
  }
  const available = () => all.filter(t => !t.hidden && !t.disabled && t.getAttribute("aria-disabled") !== "true");
  const initial = available();
  if (!initial.length) throw Error("At least one tab must be available");
  let selected;
  function rove(target) {
    for (const tab of all) tab.tabIndex = tab === target ? 0 : -1;
  }
  function activate(target) {
    if (!available().includes(target)) return;
    rove(target);
    if (selected === target) return;
    const prior = selected;
    selected = target;
    all.forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(tab === selected));
      panels[i].hidden = tab !== selected;
    });
    if (prior) list.dispatchEvent(new CustomEvent("tabchange", {
      bubbles: true, detail: { from: prior.id, to: selected.id }
    }));
  }
  activate(initial.find(tab => tab.getAttribute("aria-selected") === "true") || initial[0]);
  const controller = new AbortController();
  const listen = (type, fn) => list.addEventListener(type, fn, { signal: controller.signal });
  listen("click", event => activate(event.target.closest('[role="tab"]')));
  listen("focusout", event => {
    if (!list.contains(event.relatedTarget)) rove(selected);
  });
  listen("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const items = available();
    const i = items.indexOf(event.target);
    if (i < 0) return;
    const rtl = getComputedStyle(list).direction === "rtl";
    const vertical = list.getAttribute("aria-orientation") === "vertical";
    const forward = vertical ? "ArrowDown" : rtl ? "ArrowLeft" : "ArrowRight";
    const back = vertical ? "ArrowUp" : rtl ? "ArrowRight" : "ArrowLeft";
    const next = { Home: 0, End: items.length - 1, [forward]: i + 1, [back]: i - 1 };
    if (!Object.hasOwn(next, event.key)) return;
    event.preventDefault();
    const target = items[(next[event.key] + items.length) % items.length];
    rove(target);
    target.focus();
    if (!manual) activate(target);
  });
  return () => controller.abort();
}
