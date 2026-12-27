import assert from "node:assert/strict";
import test from "node:test";
import { MAX_GLASSES, readParty, setGlasses, shoppingList, toDrink } from "../party.js";

const drink = (id, ...ingredients) => ({ id, name: id, ingredients: ingredients.map(([name, measure = ""]) => ({ name, measure })) });

test("reads the numbered fields of the API", () => {
  const result = toDrink({ idDrink: 1, strDrink: "Tea", strAlcoholic: "Non alcoholic", strIngredient1: " Tea ", strMeasure1: "1 bag ", strIngredient2: "Water", strMeasure2: null, strIngredient3: null });
  assert.deepEqual(result.ingredients, [{ name: "Tea", measure: "1 bag" }, { name: "Water", measure: "" }]);
  assert.equal(result.alcoholFree, true);
});

test("changes, limits and removes glasses", () => {
  const tea = drink("tea");
  let party = setGlasses([], tea, 1);
  party = setGlasses(party, tea, 4);
  assert.deepEqual(party.map((item) => item.glasses), [4]);
  assert.equal(setGlasses(party, tea, 5000)[0].glasses, MAX_GLASSES);
  for (const nothing of [0, -3, "", "abc"]) assert.deepEqual(setGlasses(party, tea, nothing), []);
});

test("joins the same ingredient but never adds different units", () => {
  const party = [
    { drink: drink("a", ["Lime", "1/2"], ["Sugar", "2 tsp"]), glasses: 3 },
    { drink: drink("b", ["lime", "1/2"], ["Sugar", "1 cube"], ["Ice"]), glasses: 2 },
  ];
  assert.deepEqual(shoppingList(party), [
    { name: "Ice", amount: "for 2" },
    { name: "Lime", amount: "5 × 1/2" },
    { name: "Sugar", amount: "3 × 2 tsp, 2 × 1 cube" },
  ]);
});

test("ignores broken saved data", () => {
  for (const text of ["", "null", "{}", '[{"drink":{}}]', '[{"drink":{"id":"1","name":"x","ingredients":[null]},"glasses":1}]']) assert.deepEqual(readParty(text), []);
  const good = [{ drink: drink("tea", ["Tea", "1 bag"]), glasses: 2 }];
  assert.deepEqual(readParty(JSON.stringify(good)), good);
});
