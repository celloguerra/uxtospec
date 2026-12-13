# uxtospec.org

The UXtoSpec website: a short, visual story of the project, one pixel-art scene per scroll step.
Plain HTML, CSS and JavaScript, no dependencies. It is not part of the npm package.

## Build and preview

```
node website/build.mjs                  # writes website/dist/
cd website/dist && python3 -m http.server 8000
```

Open http://localhost:8000. The page uses JavaScript modules, so open it through a server, not as a file.

## Where things are

| Path | What |
| --- | --- |
| `content/en.json` | All copy: statement, menu, social links, and one entry per step (heading, text, links, scene) |
| `src/index.html` | Page template, filled by `build.mjs` |
| `src/style.css` | Layout: three columns on desktop, one on mobile; the sky (top) holds the text |
| `src/draw.js` | Pixel engine: palette, primitives, sky, 3×5 font, the rig for people |
| `src/scenes.js` | Scene registry: one `draw(t, pan)` function per scene |
| `src/main.js` | Scroll steps, dither dissolve, the Play / Pause button, reduced motion |
| `src/consent.js` | The cookie banner and Google Consent Mode |
| `assets/logo.svg` | The official logo, inlined with `currentColor` |
| `static/llms.txt` | Summary for agents |

The page loads Google Tag Manager (`GTM-WTB7PN6V`) at the top of `<head>` in `src/index.html`: tags, Google Analytics included, are set up in the GTM container, not here. Consent comes first (Google Consent Mode v2): `analytics_storage` starts denied, and `src/consent.js` shows the cookie banner, stores the choice in `localStorage` (`uxtospec-consent`) and updates GTM. "Cookie settings", at the bottom left once a choice is made, reopens it.

`build.mjs` also writes `robots.txt`, `sitemap.xml`, `CNAME` and `.nojekyll`, and refuses content with an unknown scene, a missing heading or link, or text over about 50 words.

## Adding a step

1. Write a scene function in `src/scenes.js` and add it to `SCENES`. Draw people with `person()`; keep the scene below `S.top` (anything above it is clamped to a light gray, so text stays legible).
2. Add an entry to `content/en.json` with an `id` (it becomes the URL hash), the `scene` name, a `heading`, the `text` and one link.

## Languages

English only for now. A `/pt` version needs a `content/pt-BR.json` and a build loop over languages; the layout does not change.

## Publishing (one-time setup by the owner)

Every push to `main` that touches `website/` runs `.github/workflows/pages.yml`, which builds the site and deploys it with GitHub Pages.

1. **Repository › Settings › Pages:** set **Source** to **GitHub Actions**. Set **Custom domain** to `uxtospec.org`. After the DNS check passes, tick **Enforce HTTPS**.
2. **DNS provider**, for `uxtospec.org`:
   - Four `A` records for the root domain (`@`): `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`.
   - A `CNAME` record for `www` pointing to `celloguerra.github.io`.
3. **GitHub account › Settings › Pages:** add and verify `uxtospec.org`, so no other account can claim it.
4. Run the workflow once (Actions › pages › Run workflow), or push a change under `website/`.

The personal site (celoguerra.com.br) is a separate Pages repository and is not affected.

`.github/CODEOWNERS` lists the owner for `website/`. For it to require a review, turn on **Require review from Code Owners** in the branch protection rule for `main`.

## Open questions

- The final menu items and social icons (YouTube and LinkedIn have no URL yet: they show dimmed).
- The final scene list and order.
- Where each step's link goes (today: sections of the GitHub README and docs).
- The final copy for each step (only "Why it exists" has text).
- An Open Graph image.
