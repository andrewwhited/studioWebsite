---
name: crit
description: Visual design critique of the studio site (or the UX site) from real screenshots, judged against Andrew's written principles. Produces a dated report in critique/ with a Ship / Ship with fixes / Hold verdict per page. Use only when Andrew runs /crit.
disable-model-invocation: true
argument-hint: <pages...> | ux   e.g. "studio home", "art image", "ux"
---

# /crit

A crit answers one question per page: **is this ready to ship, and if not, what are the fewest changes that get it there?** Everything below serves that.

## Rules (each with its reason)

1. **Look before you read code.** Screenshot first, write your read of each page, then open source only to locate and size a finding. *Why: the failures Andrew cares about ("piecemeal", "not considered") live in the picture. The April skill graded CSS against tokens and never saw them.*
2. **Judge against his documents, not your taste.** Every finding names the principle it serves, by section, from `briefs/designSystem/design_principles.md` (highest priority) or `design_language.md`. If you can't name one, it's an opinion: put it under Design conversations or drop it. *Why: he weighs proposals by whether they fit decisions he made.*
3. **At most 3 fix-now items per page.** Rank by visual impact. The rest go to Post-launch. *Why: the site sat at 80% for months. A crit that produces 20 items produces a stall.*
4. **Every fix-now item is Before / After / Why,** with exact values and `file → selector`. "Increase spacing" is not a finding; "`.about` gap `--sp-xl` → `--sp-section`, so the reading list reads as its own band" is. Banned words in findings: *tasteful, elegant, refined, feels off, a bit, consider, perhaps, more polished.* *Why: vague words don't change what gets built.*
5. **Never re-raise a settled decision** (list below). If a settled decision is causing a visible problem, say so once under Design conversations, quoting the decision. *Why: earlier sessions reopened finished designs and he had to revert them.*
6. **Change nothing.** No edits to site code, Sanity, or Notion. The output is the report. Offer tasks at the end; create them only on his yes.
7. **Don't cite Claude-written code or comments as his convention.** Check `git log` before calling something "the existing pattern."

## Settled decisions (do not re-raise)

- **Scope (11/28–11/29):** MVP = Home, Studio, Art, Image, minimal Objects. Store is out of the MVP and the nav. Changes to built pages are polish, not rework.
- **Art and Image tiles are 6:7** (he shoots a Mamiya RZ67). Covers crop to 6:7 on the hotspot; the lightbox shows every frame at native ratio.
- **Image grid is his finished design:** covers only, 4 columns, 4px gap, no captions, no titles. The People/Places filter exists so someone booking him can see only people.
- **Italic** is for inline titles of books, films, essays. Never a heading or display style.
- **No baseline-grid overlay or snapping.** Tried and dropped.
- **Copy is voice-reviewed and locked** (Home, Image intro). Critique layout, not wording. Copy questions go to the Voice Guide in Notion ("Register — Site copy (studio)"). The site never claims "a single practice" across mediums.
- **Studio structure** (from `briefs/Structure/site_ia.md`, 7/26): one About block, no services section, workshop photo, reading list, Spotify column. Critique how it's laid out, not whether those parts exist.
- **Art's straight-on photos sit on pure white (#FFFFFF), on purpose** (11/29): the archival look. The white rectangle against the cream page is intended. Don't propose transparent backgrounds or blending.
- **Home's type is understated on purpose** (11/29): a small statement in a large field "feels designed and not AI slop default." Don't propose scaling the Home headline up, at any width.
- **Content lives in Sanity only.** Never propose hardcoded fallback copy.
- **UX site only:** all text at medium weight (500), light 300 for display only; essays render on a light surface inside the dark site.

## Procedure

1. **Targets.** Map the arguments to paths: `home=/ studio=/studio art=/art image=/image objects=/objects`. `ux` means `home=/ ` plus the case-study and essay slugs listed on the UX home page, served at `http://ux.localhost:3000`. No argument: ask which pages.
2. **Server.** The dev server must be running from `site/` (`npm run dev`, via preview_start if available). Main site: `http://localhost:3000`. Check the page returns 200 before screenshotting.
3. **Screenshots.** Run
   `node .claude/skills/crit/screenshot.mjs critique/<YYYY-MM-DD>-<pages>/shots <baseUrl> home=/ studio=/studio ...`
   It writes a first-screen and a full-page PNG at 1440 and 390 wide for each page.
4. **First read, before any code.** Open every screenshot. For each page write two sentences: what the page does well, and the one thing most wrong with it. Then look at all the pages together and answer: **what rule do these pages share, and where does each page break it?** Candidates: the grid columns text and images start on, the type sizes in use, how an image meets text, the vertical interval between sections. This cross-page answer leads the report.
5. **Locate.** For each finding, open the page's `.tsx` and `.module.css` and `site/src/styles/globals.css` to get the selector and current values. Measure from the screenshot where code is ambiguous.
6. **Check the anti-principles** in `design_principles.md` explicitly. Name any the page drifts toward (for example "Squarespace template minimalism").
7. **References.** Pick 2–3 from `critique/reference_pool.md` matched to the weakest finding, each with a one-line lesson specific to this site. Not a market survey.
8. **Previous crit.** If an earlier `critique/<date>/` exists, say what changed since and whether its fix-now items were done.

## Report

Write `critique/<YYYY-MM-DD>-<pages>/index.html` (e.g. `2026-11-29-art-image`), with screenshots in `shots/` beside it: a single self-contained page (inline CSS, the site's own tokens are a good start: `#F6F6F2` background, `#111110` text, system grotesk). Screenshots are linked from `shots/`. Structure:

1. **The shared rule.** One paragraph: the rule these pages share, or should, and where each breaks it.
2. **Per page:**
   - Verdict: **Ship**, **Ship with fixes**, or **Hold**. Hold only if the page would embarrass him live.
   - The one thing wrong, one sentence.
   - The first-screen screenshot at 1440 and 390.
   - Fix now (≤3): Before / After / Why, `file → selector`, principle named.
   - Post-launch: one line each.
   - Design conversations: open questions only he can answer.
3. **References** (2–3, one line each).

No letter grades. *Why: grades invited score-chasing across eight categories. The verdict is the decision he needs.*

Older reports (`critique/index.html`, `critique/ux/index.html`, March–April) stay as an archive. Don't edit them.

## In the conversation afterwards

Keep it short: the shared rule in two sentences, each page's verdict and its fix-now items as one line each, and the report path. Then ask whether to turn the fix-now items into Notion tasks under the Main Website project.
