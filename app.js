import { MAX_GLASSES, readParty, setGlasses, shoppingList, toDrink } from "./party.js";

const API = "https://www.thecocktaildb.com/api/json/v1/1";
const SAVED = "drinks:party";
const $ = (id) => document.getElementById(id);

let shown = [];
let request = 0;
let party = readParty(read());

function read() {
  try { return localStorage.getItem(SAVED) ?? "[]"; } catch { return "[]"; }
}

function save() {
  try { localStorage.setItem(SAVED, JSON.stringify(party)); } catch { /* private mode: the list still works until the page closes */ }
}

/** Builds an element. Text is always set as text, never as HTML. */
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

async function get(path) {
  const response = await fetch(`${API}/${path}`, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(String(response.status));
  const { drinks } = await response.json();
  return Array.isArray(drinks) ? drinks : [];
}

/** Loads the recipe of a drink that came from the list without recipes. */
async function withRecipe(drink, use) {
  try {
    use(drink.partial ? toDrink((await get(`lookup.php?i=${encodeURIComponent(drink.id)}`))[0]) : drink);
  } catch {
    $("status").textContent = `The recipe for ${drink.name} could not be loaded. Please try again.`;
  }
}

async function search(query) {
  const id = ++request;
  $("status").textContent = "Looking for drinks…";
  $("results").setAttribute("aria-busy", "true");
  try {
    // Without a name, "no alcohol" shows the full list. It has names and photos only.
    const everything = !query && $("alcohol-free").checked;
    const drinks = await get(everything ? "filter.php?a=Non_Alcoholic" : `search.php?s=${encodeURIComponent(query || "mojito")}`);
    if (id !== request) return; // a newer search is already running
    shown = drinks.map(toDrink).map((drink) => (everything ? { ...drink, alcoholFree: true, partial: true } : drink));
    showDrinks(query);
  } catch {
    if (id !== request) return;
    shown = [];
    $("drinks").replaceChildren();
    $("status").replaceChildren("The drinks could not be loaded. ", el("button", { type: "button", textContent: "Try again", onclick: () => search(query) }));
  } finally {
    if (id === request) $("results").removeAttribute("aria-busy");
  }
}

function showDrinks(query) {
  const list = $("alcohol-free").checked ? shown.filter((drink) => drink.alcoholFree) : shown;
  const what = $("alcohol-free").checked ? "drinks without alcohol" : "drinks";
  $("status").textContent = list.length === 0
    ? `No ${what} found for “${query}”. Try a shorter word${$("alcohol-free").checked ? ", or clear the box to see them all" : ""}.`
    : `${list.length} ${list.length === 1 ? what.replace("drinks", "drink") : what}`;
  $("drinks").replaceChildren(...list.map((drink) =>
    el("li", {},
      el("img", { src: `${drink.photo}/small`, alt: "", loading: "lazy", width: 200, height: 200 }),
      el("h3", { textContent: drink.name }),
      el("div", { className: "row" },
        el("button", { type: "button", className: "primary", textContent: "Add", ariaLabel: `Add ${drink.name}`, onclick: () => withRecipe(drink, add) }),
        el("button", { type: "button", textContent: "Recipe", ariaLabel: `Recipe for ${drink.name}`, onclick: () => withRecipe(drink, showDetails) }))),
  ));
}

function add(drink) {
  const current = party.find((item) => item.drink.id === drink.id)?.glasses ?? 0;
  change(drink, current + 1);
  $("status").textContent = `${drink.name}: ${Math.min(current + 1, MAX_GLASSES)} in your party`;
}

function change(drink, glasses) {
  party = setGlasses(party, drink, glasses);
  save();
  showParty();
}

function showParty() {
  $("empty").hidden = party.length > 0;
  $("shopping").hidden = party.length === 0;
  $("copied").textContent = "";
  $("party").replaceChildren(...party.map(({ drink, glasses }) =>
    el("li", {},
      el("span", { textContent: drink.name }),
      el("input", {
        type: "number", min: 0, max: MAX_GLASSES, value: glasses, ariaLabel: `Glasses of ${drink.name}`,
        onchange: (event) => change(drink, event.target.value),
      }),
      el("button", {
        type: "button", textContent: "Remove", ariaLabel: `Remove ${drink.name}`,
        onclick: () => { change(drink, 0); $("party-title").focus(); },
      })),
  ));
  $("ingredients").replaceChildren(...shoppingList(party).map(({ name, amount }) =>
    el("li", {}, el("strong", { textContent: name }), el("span", { textContent: amount }))));
}

function showDetails(drink) {
  $("details-title").textContent = drink.name;
  $("details-facts").textContent = [drink.alcoholFree ? "No alcohol" : "Contains alcohol", drink.glass].filter(Boolean).join(", ");
  $("details-ingredients").replaceChildren(...drink.ingredients.map(({ name, measure }) => el("li", { textContent: `${measure} ${name}`.trim() })));
  $("details-text").textContent = drink.text;
  $("details").showModal();
}

$("search").addEventListener("submit", (event) => {
  event.preventDefault();
  search($("query").value.trim());
});
$("alcohol-free").addEventListener("change", () => search($("query").value.trim()));
$("details").addEventListener("click", (event) => { if (event.target === $("details")) $("details").close(); });
$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(shoppingList(party).map(({ name, amount }) => `${name}: ${amount}`).join("\n"));
    $("copied").textContent = "Copied";
  } catch {
    $("copied").textContent = "Your browser blocked copying. Select the list instead.";
  }
});
$("party-title").tabIndex = -1;

showParty();
search("");
