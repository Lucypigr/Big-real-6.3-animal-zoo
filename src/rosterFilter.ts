import { catalog, type Species } from "./fauna.ts";
import { plate } from "./fieldGuide.ts";
import { extinct } from "./institute.ts";
const special = new Map<string, Species>([
  ["示範園", "灣鱷"],
  ["草原試養園", "普氏野馬"],
  ["二疊紀園", "異齒龍"],
]);
export function entry(name: string) {
  if (special.has(name)) return special.get(name);
  const base = name.replace(/(繁育池|池|園)$/u, "");
  return Object.hasOwn(catalog, base) ? (base as Species) : undefined;
}
const simplify = (s: string) =>
  s.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
export function matchesSpecies(n: Species, query: string, filter: string) {
  const eligible =
    !filter ||
    (filter === "史前"
      ? extinct(n)
      : filter === "現代"
        ? !extinct(n)
        : catalog[n].domain === filter);
  return (
    eligible && simplify(n + " " + plate(n).latin).includes(simplify(query))
  );
}
// Keep the original actions and access checks. Search state lives only while
// this menu is open, including changes of age and sex within the menu.
export function rosterFilter(
  section: HTMLElement,
  state: { query: string; filter: string },
  domainOnly = false,
) {
  const box = document.createElement("div");
  box.className = "roster-search";
  const input = document.createElement("input");
  input.type = "search";
  input.placeholder = "中文名或學名";
  input.setAttribute("aria-label", "搜尋物種");
  input.value = state.query;
  const select = document.createElement("select");
  select.setAttribute("aria-label", "篩選物種");
  select.add(new Option("全部", ""));
  for (const label of [...(domainOnly ? [] : ["現代", "史前"]), "陸地", "飛行", "水生", "兩棲"])
    select.add(new Option(label, label));
  select.value = state.filter;
  const count = document.createElement("small");
  count.role = "status";
  const clear = document.createElement("button");
  clear.textContent = "清除篩選";
  box.append(input, select, count, clear);
  section.append(box);
  const items = new Map<HTMLButtonElement, Species>();
  function update() {
    state.query = input.value;
    state.filter = select.value;
    const found = new Set<Species>();
    for (const [button, n] of items) {
      button.hidden = !matchesSpecies(n, state.query, state.filter);
      if (!button.hidden) found.add(n);
    }
    count.textContent = found.size
      ? found.size + " 種符合"
      : "找不到物種，請清除篩選";
    clear.hidden = !state.filter && !state.query;
  }
  input.oninput = select.onchange = update;
  clear.onclick = () => {
    input.value = select.value = "";
    update();
  };
  return { items, update };
}
