# Drinks

Pick drinks for a party, choose how many glasses, and get one shopping list.

**Live:** https://athaher-sayem.github.io/Drinks/

- Search by name, or see every drink without alcohol.
- The shopping list joins the same ingredient from different recipes. It never adds different units: "3 × 2 tsp, 2 × 1 cube" stays separate.
- The party is saved in your browser.

It is plain HTML, CSS and JavaScript, with no build step and no libraries. Recipes come from [TheCocktailDB](https://www.thecocktaildb.com/).

## Run it

```bash
python -m http.server 8000    # then open http://localhost:8000
npm test                      # tests for the list, needs Node.js 22
```

## Licence

[MIT](LICENSE).
