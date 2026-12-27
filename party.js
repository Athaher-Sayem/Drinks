// The rules of the party list. No page or network code, so Node can test it.

export const MAX_GLASSES = 99;

/** Turns an API record into the small part this page needs. */
export function toDrink(raw) {
  const ingredients = [];
  for (let i = 1; i <= 15; i += 1) {
    const name = raw[`strIngredient${i}`]?.trim();
    if (name) ingredients.push({ name, measure: raw[`strMeasure${i}`]?.trim() ?? "" });
  }
  return {
    id: String(raw.idDrink),
    name: raw.strDrink,
    photo: raw.strDrinkThumb,
    alcoholFree: raw.strAlcoholic === "Non alcoholic",
    glass: raw.strGlass ?? "",
    text: raw.strInstructions ?? "",
    ingredients,
  };
}

export function setGlasses(party, drink, glasses) {
  const count = Math.min(MAX_GLASSES, Math.max(0, Math.trunc(Number(glasses)) || 0));
  const exists = party.some((item) => item.drink.id === drink.id);
  if (count === 0) return party.filter((item) => item.drink.id !== drink.id);
  if (!exists) return [...party, { drink, glasses: count }];
  return party.map((item) => (item.drink.id === drink.id ? { ...item, glasses: count } : item));
}

/**
 * One line for each ingredient. Recipes mix units ("1 1/2 oz", "Juice of 1/2"),
 * so amounts are multiplied by glasses but never added together wrongly.
 */
export function shoppingList(party) {
  const lines = new Map();
  for (const { drink, glasses } of party) {
    for (const { name, measure } of drink.ingredients) {
      const key = name.toLowerCase();
      if (!lines.has(key)) lines.set(key, { name, amounts: new Map() });
      const { amounts } = lines.get(key);
      amounts.set(measure, (amounts.get(measure) ?? 0) + glasses);
    }
  }
  return [...lines.values()]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ name, amounts }) => ({
      name,
      amount: [...amounts].map(([measure, count]) => (measure ? `${count} × ${measure}` : `for ${count}`)).join(", "),
    }));
}

/** Saved data may be old or edited, so anything unexpected is dropped. */
export function readParty(text) {
  try {
    const saved = JSON.parse(text);
    if (!Array.isArray(saved)) return [];
    return saved.filter(
      (item) =>
        typeof item?.drink?.id === "string" &&
        typeof item.drink.name === "string" &&
        Array.isArray(item.drink.ingredients) &&
        item.drink.ingredients.every((part) => typeof part?.name === "string" && typeof part.measure === "string") &&
        Number.isInteger(item.glasses) && item.glasses > 0 && item.glasses <= MAX_GLASSES,
    );
  } catch {
    return [];
  }
}
