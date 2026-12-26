# Spec: Language learning app — V1, page 1

## Objective

Build a browser app where people start from A1 and study six languages to C2: Russian, English, Chinese, German, French, and Spanish.

Page 1 lets the learner choose the app language from more than 210 languages.

Success for page 1:
- The list contains at least 211 languages
- Search finds a language by native name, English name, code, or Tajik alias
- Choosing a language updates the page language when a translation exists
- Continue saves the chosen app language
- The page works with keyboard and on a phone

## Tech Stack

- Static HTML, CSS, and JavaScript
- No framework and no package install for the page itself
- Local server for testing: `python -m http.server 8765`

## Commands

- Serve: `python -m http.server 8765`
- Open: `http://127.0.0.1:8765/index.html`
- Static tests: `python tests/test_page1_static.py`
- Browser tests: `python tests/test_page1_browser.py`

## Project Structure

- `index.html` — page 1
- `styles.css` — page 1 styles
- `app.js` — page 1 behavior
- `languages.js` — language list
- `font.css`, `OFL.txt` — Figtree font
- `tests/` — checks for page 1
- `docs/adr/` — architecture decisions
- `SPEC.md`, `CONSTRAINTS.md`, `GLOSSARY.md`

## Code Style

Use plain functions, `textContent` for language names, and `localStorage` only after the code is a known language.

```js
button.querySelector(".native").textContent = item.native;
```

## Testing Strategy

- Static checks for language count and required page elements
- Browser checks for search, selection, save, empty results, and keyboard movement
- Manual check of the live page after each page-1 change

## Boundaries

- Always: keep 211+ languages, keep keyboard access, keep the saved language code valid
- Ask first: add a framework, add a server, change the six study languages
- Never: store secrets, invent C2 lesson content as if it were complete

## Success Criteria

- Page 1 lists 224 languages
- Search for `хито` shows Chinese
- Continue writes `appLanguage` to local storage
- Arrow keys move through the language list

## Out of Scope (Deferred)

- Pages after language choice
- Full lesson content for A1–C2
- Full interface translation for all 224 languages
- Accounts and a remote server

## Open Questions

- Which page comes after Continue: choose a study language, or start A1?
- Should page 1 stay in Tajik until a language is chosen?
