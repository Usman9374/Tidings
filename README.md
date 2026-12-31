# Tidings

A place to write letters to each other. Write by hand or on a typewriter, dress
the page with stars, wax seals and photographs, seal it in an envelope, and send
it to somebody — or post it for everyone to read.

It began as a React port of a single-file Claude Design export (the editor, now
`src/studio/`), and grew a social platform around it. `docs/Tidings.docx` is the
original product brief.

There is no server yet: accounts, letters and pictures live in the browser. See
"The stationery shop" for the site around the editor, and "The social platform" for how
the records are laid out and what Firebase replaces.

## Running it

```bash
npm install
npm run dev
```

`npm run build` emits a static `dist/`; `npm run preview` serves it. `npm test`
runs the data layer's tests on Node's own runner.

## Layout

```
OVERVIEW.md             the site in plain English
DOCUMENTATION.md        the complete user and developer guide
docs/                   the brief, the design canvas, the Word guide, screenshots
vercel.json             sends every address to the app, so links open directly
tests/                  the rules of the data layer and the wall (npm test)
tools/textures/         the scripts that made the dark textures and the painted scenes,
                        and cleaned up the cut-outs; not needed to build
src/
  main.jsx              mounts the app, pulls in the stylesheets and the chrome fonts
  app/                  App (routes, the clock), router, Shell (navigation),
                        ui (dialogs, toasts, "join to…"), desk (opening the editor on a letter)
  pages/                Explore (the front page), WayIn (the letter and typewriter at the
                        top of it), Letters, Profile, Drafts, Settings, Welcome, and Write (the editor's two pages)
  wall/                 the wall: Wall.jsx (which boards, the filters), boards.jsx (the
                        boards), parts.jsx (a letter on one, and turning it over)
  social/               LetterView + EnvelopeView, Held (a letter picked up off the page),
                        reader, tiles, pen pals, news, share, sign-up, small pieces (bits.jsx)
  ui/                   the shop's shared pieces: panels, pins, icons, drawn art
  studio/               the editor: Studio.jsx (all its state and styles), screens/,
                        FinishDialog, draft.js (the letter on the desk), editing.js
  letter/               format.js — what a letter is; styles.js — how one is drawn;
                        generic.js — a design with somebody's words taken out
  store/                db.js (the records), session, accounts, posts, mail, templates,
                        saves, drafts, activity, search, media (pictures), live (hooks),
                        wall (what is up this visit), uses, penpals, permits (who may write to whom)
  store/demo/           the demo's people, letters and replies
  components/           ImageSlot, Menu, Transformable, ColorWheel, Postmark, ErrorBoundary
  data.js               the design tables: papers, cut-outs, envelopes, machines, backdrops
  scenes.js             the list of painted backgrounds; add a picture here
  assets.js fonts.js fontFaces.js motion.js flourish.js
  styles/               tokens.css, app.css (the editor), shop.css (the look), frame.css,
                        pages.css, rooms.css, held.css; the boards' own is wall/wall.css
public/                 the picture library, served as-is; assets/avatars/ are crops of it,
                        assets/wall/ and assets/scenes/ are original art for the site
```

The picture library is served from `public/` rather than imported: ~230 files,
26 MB, that never enter the module graph. `vite build` stays under a second, the
browser fetches only the handful an open drawer shows, and the paths in `data.js`
are the design's own (`assets/paper/p-roses.jpg`) — adding art is dropping a file
in and naming it in the table. `R()` in `assets.js` resolves those paths against
`BASE_URL` and passes blob:/data: URLs straight through.

`Studio.jsx` holds the editor's state and computes every style; its screens are presentational
and read from the `v` object it passes down. That is the same split the export
had — its template consumed a values object — so screens can be moved or
restyled without touching the state machine. Components keep only short-lived
interaction state (a menu's open flag, a drag in progress, the wheel's hue).

### Screens

| # | State | Screen |
|---|-------|--------|
| 1 | `isS1` | letter or typewriter |
| 2 | `isS2` | diary, letter or postcard |
| 3 | `isS3` | write, decorate, choose paper |
| 4 | `isS4` | envelope, address, colour, seal, stamp (letters and postcards) |
| 5 | `isS5` | as your reader sees it |
| 6 | `isS6` | the typewriter |
| 7 | `isS7` | the typed page |

## Writing tools, stickers and the envelope (31 December 2026)

- **Looks on words.** `src/letter/rich.js` keeps them as marks beside the plain text
  (`[from, to, look]`), so old letters read as before. `src/studio/rich-field.js` is
  the field that edits them, `src/letter/Words.jsx` the one that shows them.
- **Text boxes** are `letter.texts`, one entry per box, on a sheet and a side.
- **Sticker library.** `src/studio/library.js` searches Iconify's public API live
  (Fluent Emoji MIT, Noto Emoji Apache-2.0, With Icons MIT). Drawings are fetched in
  batches because the API refuses many single requests. A sticker that is added is
  saved as a PNG, so a sent letter never depends on the API.
- **Background removal** runs in the browser: `src/studio/cutout/`, a worker with
  U²-Netp (Apache-2.0, `public/assets/models/u2netp.onnx`, 4.6 MB) on
  `onnxruntime-web` (MIT). Neither is fetched until somebody uses it.
- **The app's own stickers** were cut again by `tools/textures/stickers.py`. The
  "Paper things" tray is gone from the library; its pictures stay in `OBJECTS`, for
  letters that already use them.
- **The envelope** has the desk to itself, as big as the page. The desk is shared
  with the typewriter.
- **The sidebar picture** is `public/assets/scenes/side.webp`, painted by
  `python3 tools/textures/scenes.py side`.

## The stationery shop (29 December 2026)

A redesign for a client, on top of the platform below. The editor, the letter format
and every stored record stay. What sits around them changed: Tidings is a place to
discover, make and exchange letters, and no longer has the parts of a social network
that worked against that.

**Gone from the site:** the Home feed, the right-hand column, following, follower
counts, "liked by", "more from", the separate Templates and Activity pages, and the
messages between letters. Old addresses still work: `/explore` goes to `/`,
`/templates` to its tab, `/activity` to the section on your profile.

**The way in** (`pages/WayIn.jsx`) is the top of the front page: a letter and a typewriter in a
painted scene, each a button into the editor. The scene also lies behind the editor until a
writer picks a desk of their own. `src/scenes.js` is the only list of scenes; one is chosen
per visit.

**The wall** (`src/wall/`) is below it: boards in one scroll, a cork board, a washing line, a
seabed, an album and a letter to flick through. Letters are laid in rows that fill the width, so
they are as large as the room allows and nothing lies over anything else at any width. Boards
fit the room they have (container queries), not the screen. Nothing on the wall moves because
the page is scrolling.

**Filters.** All, Letters, Postcards and Diary pages (`/?show=letters` and so on), on the wall
and on search results. A filtered wall uses every public post of that kind. The old tabs'
addresses, `/?tab=letters` and `/?tab=postcards`, open the wall with that filter on.

**Turning over.** Every letter on the wall has a button that turns it over where it hangs, and
the same one is under an opened letter. Stickers and photos belong to one side
(`side: 'back'`; none means the front, as in every letter stored before). A postcard's other
side is its address. A bare back says "Nothing on the back".

**The frame** is dark: bookcloth, marbled endpaper, oxblood and brass, with paper the only
light thing on the page. Colours are named in `shop.css` by what they are for (ground, panel,
well, ink, paper). The panel on the left closes and stays closed (`tidings.panel` in
localStorage); its sign and buttons then sit along the top and scroll away with the page.

**What is up** (`store/wall.js`). Once a day, at 00:00 UTC, designs are put in order. Making a
design yours counts most, then saves, comments and likes, each fading by half in a fortnight;
new and little-seen work has places kept for it. Then every visit draws a wall of its own from
that order and everything else public: other letters, other people, other boards. It holds still
until the site is opened again, and nothing appears on it twice. What the demo people did is not
counted as interest.

**Demo data** has a version (`tidings.demo`, now 2). A browser that already has the demo gets the
new letters and the written backs added; letters people made are never changed.

**Make it yours** (`letter/generic.js`). `asDesign()` copies a letter whole (paper, hand,
colours, cut-outs, envelope, seal, stamp, positions) and swaps each paragraph for plain words
of the same count and nearly the same length. Photographs become empty frames; captions,
signatures and addresses are cleared. `uses` records that it happened.

**Pen pals** (`store/penpals.js`) are two people who have each had a letter from the other.
Nothing else makes them so. A first letter to somebody who asks strangers to ask first
arrives as a request: they can reply, accept or decline. The writer may have one waiting at a
time, and is not told if it is declined; both people's copies are kept.

**Permissions** (`store/permits.js`). Following used to do two hidden jobs: it let a person
skip the request, and past "only people I follow". On first load `migrate()` copies each follow
into `permits`, and turns that setting into "only my pen pals", which also lets in anybody with
a permit. It only ever adds, is safe to run again, and writes the old setting down in
`migrations`. Follow rows and old messages stay in storage, unread. *Settings → People you've
let in* shows every permit and can take it back.

**Motion** (`motion.js`, from "picking a letter up" down). A letter is carried off the page and
back to the exact spot by CSS 3D and Web Animations; springs are sampled into keyframes, since
the older browsers in `build.target` have no `linear()`. Only `transform` and `opacity` move.
Reduced motion turns it all into fades, and a device that drops frames is calmed by itself.
Two things learnt the hard way: a `filter` on something tilted softens or drops its small
writing, so shadows sit on the paper and not on the letter; and a board must be
`overflow: clip`, since a hidden one can still be scrolled inside its own frame.

**Checked** in Chrome on 30 December 2026, except the rows marked with an earlier date:

| | |
|---|---|
| Data layer and wall | 29 tests pass |
| A browser used with the version before, then opened with this one (29 December) | all 1,023 records and the picture kept; who may write to whom the same for all 306 pairs; draft and session kept |
| Forty walls at ten widths, 320 to 1920 | no letter over another, nothing cut off or running off the side |
| Every letter's words | fit their paper, on both sides |
| Journeys, on a phone and a desktop | write and post, send, postcard, diary, typewriter, filters, old addresses, search, using a design, commenting, replying, drafts, joining, logging in |
| Other journeys (29 December) | request, accept, decline, pen pals only, dated letters, settings, keyboard, Back and Forward |
| Scrolling the wall, turning a letter over | 60 fps on a desktop, and at phone size with the processor slowed four times |
| Picking a letter up | 57–60 fps; the very first one drops a few frames |
| Layout shift | 0.0015 on a desktop, 0 on a phone |
| Memory (29 December) | level at 6 MB from the 15th letter opened to the 45th |
| 19 pages at ten widths | nothing overlapping, cut off or running off the side; no errors |

The wall, an opened letter, a profile and the editor were also looked at in Safari's engine
(WebKit on macOS). Not tested: Firefox, and a real phone.

## The social platform (27 December 2026)

(The feed, following and messages described in the first version of this are gone; see above.
The rest still holds.)

**One letter format.** `letter/format.js` is the single definition of a letter:
`packLetter()` takes one off the editor's state, `readLetter()` checks one read
from storage field by field. Posts, private letters, templates and drafts all hold
one, and always a copy, so using a template or receiving a letter can never change
the original.

**One drawing of a letter.** The paper, writing, cut-out and envelope styles moved
out of `renderVals()` into `letter/styles.js`. The editor and `LetterView` both use
them, so a letter on the wall is the letter that was written. The 11px minimum type
size is a parameter: the editor keeps it, a picture of a letter passes 0.

**The editor's two modes.** `<Studio mode="compose">` is the editor as it was.
`mode="read"` is its screen 5 alone, holding a letter somebody sent, so the seal,
the envelope and the opening are the original ones. Finishing calls `onFinish`,
which opens `FinishDialog`: send, post, link, template or draft.

**The records.** `store/db.js` is a small set of collections shaped like
Firestore's: rows with predictable ids (`postId_userId` for a like), live local
reads, simple writes. Screens never import it; they call the functions beside it,
which hold the rules. Reads go through `useLive()`. To move to Firebase:

| Here | Becomes |
|---|---|
| `store/db.js` | Firestore collections, with `onSnapshot` feeding the same local copy |
| `store/session.js`, and hashing in `accounts.js` | Firebase Auth |
| `store/media.js` | Storage uploads (`media:<id>` → a download URL) |
| the checks in `mail.js` / `posts.js` (`letterFor`, `canSee`, `need`) | the same rules again as security rules, because the browser's own can be bypassed |
| `deliverDue()`, and `rankWall()` in `wall.js` | scheduled functions, so everybody gets the same wall |
| `store/demo/` | deleted, with its three calls in `app/App.jsx` and `greet()` in `social/join.jsx` |

**Privacy.** Every way of reading a private letter goes through `letterFor()`: the
sender, or the recipient once it has arrived. A dated letter gives its recipient no
sign of itself before then. Unlisted posts open by address and are never listed.

**Two tabs, two people.** The session is per tab and the records are shared, so two
tabs can be two accounts writing to each other. The demo people never answer for an
account that is open somewhere.

**Also changed in the editor.** The letter that was on the desk goes to Drafts
instead of being replaced; photographs, signatures and backdrops of your own survive
a refresh (IndexedDB, shrunk to 1600px); the browser only asks before leaving if it
has refused to save. The plain and burgundy envelopes' address lines moved up, since
the third fell off the bottom edge. Fourteen wax seals lost the slivers of their
neighbours left by the original cut-out.

**Checked** in Chrome. The editor was compared with the previous build at 1440, 1024
and 375 wide: every element of the start, choosing, writing and envelope screens and
the typewriter has the same box and style. On the reader's screen only the postmark's
random angle differs, and on a phone its toolbar is a row shorter. Twelve end-to-end
journeys were run — joining, sending between two tabs, dated letters, templates,
drafts, photographs, blocking, a phone, the keyboard with reduced motion — and three
of them again under React's strict development mode. Scrolling held 60 fps.

## Vite 8 (4 November 2026)

(8.4 since 27 December, for a dev-server advisory.) `vite` 5.4 → 8.3 and `@vitejs/plugin-react` 4.7 → 6.2, and `npm audit` is
clean. Every advisory was in Vite 5's dev server or the esbuild it carried: path
traversal in optimized deps, `server.fs.allow`/`deny` bypasses, cross-origin
script execution through custom middleware, launch-editor's open-in-editor
handling (mostly on Windows), and esbuild's dev-server CORS. The static build was
never affected. Vite 8 bundles with Rolldown and minifies with Oxc and Lightning
CSS, so esbuild, Rollup and Babel have left the dependency tree. It needs Node
20.19+ or 22.12+.

`build.target` names the browsers Vite 5 built for. Vite 8's default starts at
Safari 16.4, and Lightning CSS then writes the phone breakpoint as
`(width<=820px)`, which earlier Safari ignores, so phones there would get the
desktop layout. It would also drop the `-webkit-appearance` on the select and the
sliders. With the old target, both come out as before.

Lightning CSS does fold every `color-mix()` of two fixed colours into a hex
colour, which rounds its alpha to the nearest 1/255. That covers the shadow and
divider tokens, the drawer rows' hover and the slider's ring. No setting turns
this off; only esbuild's CSS minifier keeps them as written, and that would mean
installing esbuild again. On screen it changes nothing. Browsers too old for
`color-mix()` now draw those shadows instead of dropping them.

Checked in headless Chromium: all seven screens under `npm run dev` and
`npm run preview`, at 1440 × 900 and 390 × 844, with every drawer opened, no
console errors or warnings, and no failed requests. Every resting view was
compared with the Vite 5 build: thirteen on desktop and eleven on a phone, with
drawers open and a hovered row among them. The pixels match, give or take a few
anti-aliased ones that vary as much between two runs of the same build. The
computed style matches on every element, apart from how the folded colours are
written out. `dist/` keeps its shape: 501 files, the fonts and the picture library
byte for byte.

## Polish pass (4 November 2026)

An audit against the failure modes AI-built apps usually ship with — no error
boundary, success reported without checking, races and stale state, desktop-only
layout, lost work, keyboard gaps — then a click-through of every screen in
headless Chromium. The build was already clean (no console errors or React
warnings anywhere, no long tasks while typing or animating, 34 stickers drag at
60 fps); what follows is what it found. Each item was reproduced first and is
asserted by the run afterwards.

**Stale screens and races**

- A double-click on **Done** posted the letter: the primary button is the same
  DOM node on the next screen, and the second click landed on "Send it". A
  click-capture on the root drops, for a moment after a real screen change, any
  press in the first 300 ms, the second press of a double-click (`detail >= 2`)
  for a second, and keyboard presses for 350 ms; auto-repeated Enter/Space on a
  button is ignored. Programmatic clicks (`isTrusted` false) pass.
- A double-click on **Back** went back two screens — `history.go()` lands later,
  on popstate. `popPending` holds further Backs until it does (1 s safety clear),
  and `leaveTo()` checks it too, so the envelope never fades for nothing.
- Two-press confirms ("Replace your letter?", "Clear your letter?") need 400 ms
  between presses, and an armed confirm no longer carries to the next screen.
- An accent or IME composition cut off by leaving the screen left `composing`
  true for good, and every later keystroke was ignored. Reset whenever the editor
  is absent or re-synced.
- The reader's screen opened on whichever side the writer left up, under a hint
  offering "more on the back"; paging there kept `flipped`. It starts at the
  front, and paging resets it.
- A chooser pick called off mid-step (the wordmark) left the other pictures
  faded (`fill: forwards`). They are reset.
- Rapid Turn over / pager / Add a sheet / paper swaps stacked animations on the
  sheet. `sheetMove()` runs one at a time.
- A slower font, or a backdrop still loading, could land after a newer pick and
  win. `fontWant` and a `bgSeq` token keep the latest choice; a backdrop that
  fails to load now says so and gives the desk its colour back.
- "Sheet full" was only measured on state changes, so a resize — or a stamp
  picture arriving and growing its toolbar row — left it stale (at 1024×768 the
  envelope screen never showed it). A ResizeObserver on the field re-measures,
  and re-places the step underline, which also stayed hidden after widening past
  820 px.
- The untouched sample letter no longer sets off the overflow nudge where a
  sheet is smaller than the one it was written for (the envelope screen's
  half-height sheet, a phone).
- The typewriter's paper took the keyboard with the caret at position 0, so
  typing went in front of the page. It goes to the end.

**Honesty**

- The copy words said "Copied" whatever the clipboard did. They wait for it,
  fall back to `execCommand('copy')`, and say "Couldn't copy" if both refuse.
- `download()` clicked a detached link, which Firefox ignores.

**Safety net and saving**

- `ErrorBoundary` replaces a blank page with "Something went wrong on the desk",
  **Reload**, and **Clear the saved letter and start again**.
- Autosave (`draft.js`): an allowlist of fields to localStorage, debounced 400 ms,
  flushed on `pagehide`/hidden only when dirty (so an idle second tab can't
  overwrite a newer letter). On load every field is validated against the
  `data.js` tables; anything malformed is dropped field by field, `blob:` URLs
  are never kept, and ids/z-order are recomputed. The app reopens on the screen
  it was left on (transient flags reset), adopting `history.state.td`.
- **Start a new letter** on the start screen's (previously empty) bar, two-press.
- `beforeunload` is attached only while there is writing or a picture of the
  writer's own on the desk.

**Phones, keyboard, speed, hygiene**

- Phones: chooser pictures capped at their share of `100cqw` (shares from the
  design's own minimum widths, so a cap only binds below where the row stopped
  fitting); `100%` added to the sheet's `minWidth`; the masthead wraps instead of
  overlapping at ≤ 820 px; a larger invisible touch target on the knob and grip.
  At 1440/1280/1024/900/800/768 px every element measures as before, apart from
  the overflow nudge above.
- Keyboard: the reader's envelope and sheet, the envelope colour dots and the
  stamps are buttons (Tab, Enter/Space); the country select is labelled; toolbar
  words are keyed by what they do, so a label change no longer drops focus.
- The next screen's pictures are fetched in idle time (the 1 MB default
  envelope used to start loading on arrival).
- Favicon and apple-touch-icon from the sun wax seal; `theme-color`; a meta
  description. `npm audit fix` (source-map-js). The remaining advisories are
  Vite 5's dev server only and need a major upgrade.

## Motion (4 November 2026)

The app was still. It now moves, in two layers.

**The Claude Design motion export, ported as it was designed.** `src/motion.js`
is the export's `lib/motion.js` copied verbatim — every duration, curve and
keyframe is the design's — and App calls it from the places the export did:
`enterScreen()` when the screen changes, `reactTo()` for changes within one,
and a handful of sequences in place of plain `setState`. Elements are found by
`data-m-*` attributes, so the screens carry those and nothing else of it.

- The masthead presses in letter by letter and ripples under the pointer; the
  step trail's underline slides between steps; the toolbar rises in on each
  screen; toolbar words draw an underline in; the primary action fills from below.
- The chooser's objects drop onto the desk and rest there breathing; they turn
  toward the pointer with a glare and lift; the burgundy types T-I-D-I-N-G-S on
  its own keys. The one picked flies, as that very picture, into the next screen.
- The writing inks itself in; cut-outs are pressed on in turn, peeled off the
  tray when added, lift and swing when dragged, pop off when removed; handles
  spring in; photographs develop. Turn over is a turn in depth; pages slide in
  depth; a new paper dips back and comes forward; a new font re-inks.
- The envelope rises in, swaps in 3D, takes its seal with a ripple and its stamp
  with a drop. Send it tucks the letter in, presses the seal and posts it off; it
  drifts down onto the reader's desk. There everything leans to the light, the
  stickers float above the paper, the wax glints; a click cracks the seal in two
  and draws the letter up out of the envelope. Seal it again reverses it.
- The typewriter's keys light on its own photograph, the sheet jolts on each
  strike and travels with the carriage, sheets wind in in ratchet steps, Done
  pulls the page out.
- A lamp follows the pointer over the desk; backdrops cross-fade and drift; the
  desk colour eases.

Three engine-only edits to the copy, each marked `port:` — the depth loop sleeps
once it has settled instead of running every frame forever; `release()` leaves
the typewriter carriage alone; a sheet's swap can refuse when the reader has
already left the screen. No visual value changed.

The port also needed what React and browser history bring and the canvas never
met: a sequence still running when the reader presses Back stands down rather
than pulling them forward again; a click on a sheet still flying in is ignored
rather than padding the letter from a tilted box; the opened envelope's drop
rides on `top` so the envelope's own motion never fights it; the desk and
typewriter columns clip what flies past their edges, so a letter being posted
never adds a scrollbar that would resize everything mid-flight; side and paper
changes commit while the sheet is edge-on. Every resting layout measures the
same as before to the pixel, apart from the stickers on the envelope and send
screens, which float a few pixels against the pointer as designed.

**Nine of the app's own** (`src/flourish.js`), built on the same metaphor:

- **The nib.** Click blank paper and, where the caret lands, a bead of ink comes
  down and soaks into the paper.
- **The postmark.** On Send it, between the seal and the posting, the stamp is
  cancelled — a date ring with the stamp's country, the date as a post office
  writes it (`4·XI·26`) and wavy bars, struck in uneven blue-black ink with its
  own grain and angle for every letter. It stays on the reader's envelope. A
  postal mark chosen in place of a stamp is not franked.
- **The signature** writes itself in, left to right, when one is added — and on
  the reader's side, just after the writing has inked in.
- **The platen.** Return on the typewriter clicks the sheet up a line.
- **Detents.** A turning cut-out that drops into upright, or a 15° step with
  Shift, ticks its knob.
- **Ticks** by the current choice are drawn in as a menu opens.
- **The word cap** shakes the count when a word is turned away, instead of
  refusing it in silence.
- **Shake it.** Shake a polaroid while its photograph develops and it develops
  faster, the way people shake instant photographs.
- **The ink tide.** The chrome's ink eases with the desk colour instead of
  flipping ahead of it.

**Levels.** `motion` is `'Full'` (default), `'Calm'` (shorter, smaller, no idle
loops or tilt) or `'Off'` (nothing moves; every sequence still completes).
`prefers-reduced-motion` caps it at Calm. `tilt` (7°), `deskLight` and
`carriage` are the export's other dials.

## Bug fixes (12 September 2026)

Defects found by reading the code against what it claims to do, each reproduced
before it was changed and checked in a browser afterwards.

- **A diary arrived sealed in an envelope it was never offered.** `showEnvelope`
  never consulted the table that decides which media get the envelope step, so a
  diary — which skips that step — still reached the send screen inside the
  default envelope.
- **A letter of more than one sheet reached the reader as a single sheet.** The
  pager was gated on the writing screen, so the envelope and send screens showed
  whichever sheet happened to be selected and gave no way to turn the page.
- **"Send as a letter" destroyed the letter in progress without asking.** When
  there is a letter to lose the word now becomes "Replace your letter?" and a
  second press goes ahead.
- **The app opened in an error state.** The sample letter was 133 words and the
  paper the Letter button lands on could not hold it, so "Sheet full — add
  another" was showing before the writer had done anything. The sample is now 68
  words and fits the paper every entry point opens on; the seeded photograph
  moved clear of the writing on all three.
- **The typewriter had no keyboard on arrival** — the keys lit up and nothing
  typed. The paper takes focus on entry, and again after a file is opened.
- **An addressed envelope could not be opened.** The address block stopped the
  click that opens it; it now does that only while it can be typed in.
- **The flip animation never played.** On the send screen the arrival animation
  unconditionally won, so turning the sheet over just blanked the text. The flip
  now outranks it, and the arrival no longer replays on every turn.
- **One shared flag meant the wrong word reported a copy** — pressing WhatsApp
  made "Copy the link" claim it. Each word now reports its own.
- **The typewriter could not be scrolled to in a short window**, so the keyboard
  — the whole point of the screen — was unreachable.
- **A font that lost its loading race stayed unfitted for the session**, because
  a failed measurement was cached as if it had succeeded.
- **A file that could not be read did nothing at all**, and a backdrop that was
  not a picture was refused silently. Both say so now.
- **Multiply was dimming the empty signature slot's own outline and prompt.**
- **Every new photograph landed on exactly the same spot**; they scatter now, as
  stickers already did.

Also removed at Usman's request: **the night machine**, its photograph and its
key grid. Seven machines remain.

## Copy and conduct (12 September 2026)

A pass for register and for things that only half worked. The rule everywhere is
sentence case, plain nouns, no questions put to the writer.

- **The envelope is chosen, not asked about.** "Shall it travel in an envelope?
  Yes / No, just send it" is gone. Screen 4 simply shows the Envelope menu, whose
  first entry is **No envelope** — there is no separate state to get out of step,
  since `envOn` is now just "is an envelope chosen".
- **A letter gets the envelope step too.** Before, only a postcard did, which is
  backwards: a letter is the thing that goes in an envelope. A diary, not being
  posted, still goes straight to Send.
- **The envelope can be addressed.** Its "to" block was three decorative rules at
  34% ink — invisible at envelope size, and untypeable. It is now a proper **To**
  label and three real lines, written in the same hand as the letter, sized off
  the envelope so they hold up however small it gets.
- **Menu labels are one shape.** Paper · Book · Font · Format · Stickers · Photo ·
  Desk · Envelope · Seal · Machine · Sheet. No more mixing "Paper type" with
  "The desk", and **Stickers** is called Stickers.
- **The desk stays on the desk.** A chosen colour or backdrop is the surface the
  letter sits on, so it now shows only on screens 3–5. Picking one no longer
  follows you back to the chooser or over to the typewriter. Over a photograph
  the hint line takes a quiet plate of its own rather than fighting the picture.
- **The chooser shows the papers themselves** — ruled stars for the letter, gold
  stars for the postcard — and picking one starts you on that very paper.
- **Paging moved to the header**: `‹ Sheet 2 of 3 ›` sits with the status it
  reports on, so the toolbar stays a list of things you can do.
- Smaller: "Unsign" → "Remove signature"; "Add a page" → "Add a sheet"; "Open a
  file" → "Open a text file"; "Download the file" → "Download as text"; hints are
  sentence case and end in a full stop; "post card" is one word throughout; the
  Seal menu hides itself when there is no envelope to press it into.

## What changed (12 September 2026)

Bringing over the *Tidings Interactive Letter Prototype* canvas from Claude
Design. The design's tables were lifted verbatim into `data.js`; the app's own
machinery — history, the 40 fonts, click-and-type, Transformable, ImageSlot —
was kept and extended to carry them.

- **The picture library moved to `public/`** at the design's own paths, and
  `assets.js` shrank from 60 hand-written imports to a five-line resolver. See
  the note under Layout for why.
- **Paper.** 18 letter papers, 9 books and 11 post cards, up from 5 / 3 / 3 —
  kraft, roses, peanuts, four star papers, gold border, bow card, thank-you,
  yellow note, index card; cream-ruled, vintage, green book, red spiral, spiral
  pad, clipboard.
- **Things.** One tray with seven drawers — foil stars, confetti, paper stars,
  wax seals, stamps & marks, charms, paper things — about 150 real cut-outs,
  up from 12. Only the open drawer is in the DOM and its thumbnails load lazily.
- **Envelopes.** Nine photographed envelopes plus the plain one, each with its
  own aspect and its own places for the address, the stamp and the wax; the card
  and the envelope now size off their own aspects when they share the field.
  The burgundy carries a light ink, since dark ink on it was invisible.
- **Seals.** Eighteen, in their own menu, where there used to be three in the bar.
- **Machines.** Eight, each with its own key grid, platen geometry and paper
  feed, and four sheets to wind into them. The key that lights when you type is
  read off the chosen machine.
- **Backdrops.** The 47 from the design, their thumbnails cut from four sprite
  strips (188 KB for the whole grid) so opening the drawer costs four small
  requests and the photograph itself is fetched only when one is picked. Its
  average colour then decides whether the chrome goes light, as an upload's does.
- **Pages are back.** A letter is a stack of sheets again: "Add a page", ‹ Page /
  Page ›, and a nudge when the writing runs off the sheet — measured on both
  axes, since a full diary spread overflows sideways, not down. Each sheet keeps
  its own two sides and its own post card address. "Open a file" is back too, on
  the typewriter. Both had been removed earlier at Usman's request and are in the
  new design; say the word and they go again.
- **Type has a floor.** 11px, with the printed rules taking the same floor by the
  same factor, so a short window shrinks the sheet without making it unreadable
  and without pulling the writing off its rules.
- **The chooser** rests on the design's objects: the burgundy portable, the green
  notebook and the airmail card.

## What changed (September 2026)

Asked for by Usman after reviewing the port.

- **Toolbar.** The bottom bar is dropdown menus — Paper type, Font, Format,
  Stickers, Polaroid, Backdrop — then Turn over, Sign it and Spell check, with
  the word count and the screen's primary action (Done, Send it, Send as a
  letter) always right-most. The always-on sticker tray, "add a page", "open a
  file", "my backdrop", "the night machine" and the one-word-per-paper row are gone.
- **Stickers** are the ten stars and the two wax seals, added from the menu.
  Click a placed sticker or polaroid to select it: drag to move, the knob turns
  it (Shift snaps to 15°), the corner resizes it, × or Delete removes it.
- **Polaroids** come from the Polaroid menu as square, portrait or landscape. The
  photo well opens a picker; a selected polaroid can replace its photo. Nothing is
  pinned to the letter any more, and pictures survive moving between screens.
- **Stars.** Nine of the star cut-outs had a near-black ring baked into their
  colour at full opacity (the knock-out edge). Those edge pixels were recoloured
  from a smoothed sample of the star's own interior, and the silhouette's jaggies
  softened on the edge only.
- **Write anywhere.** A click on blank paper pads the letter with real line breaks
  and spaces up to that point (click-and-type), so the letter stays one flowing
  text and one undo removes the padding. The postcard's address lines take text.
- **Formats** apply on click, as one undoable step. (Before, the uncontrolled
  editor never re-synced, so choosing a format appeared to do nothing.)
- **Fonts.** 40 Google Fonts through @fontsource, in five groups, loaded on
  demand. Each is fitted to Courier Prime at runtime — a size factor from the
  x-height and a vertical shift from ascent and descent — so the baseline stays
  on the photographed rules.
- **Backdrop** menu: swatches, a colour wheel, and a + for your own HD picture
  (at least 1280 × 720). On a dark backdrop the chrome's ink turns light while
  the paper and envelope keep dark ink. The envelope's "any colour" uses the same wheel.
- **Envelope** is exactly the postcard's size; the two share the field's height.
- **Navigation.** Back with an arrow on every screen, a step trail whose finished
  steps are clickable, and browser Back/Forward between screens. Fixed on the way:
  flipping the card on S5 no longer leaves the writer on the back, going from S4
  back to S3 asks about the envelope again, and "send as a letter" respects the
  word limit.
- **Type.** Abril Fatface for the wordmark and Libre Franklin for navigation,
  toolbar and menus (`--font-display`, `--font-ui`). The letter and body type are
  unchanged.

Not built from the brief: own-sticker upload with background removal and AI
moderation.

## What changed in the port

Only the vertical positioning, which was the reported problem. Everything
else — colours, type, paper geometry, cut-outs, animations, copy — was carried
over as-is.

1. **The picker screens sat at the bottom of the window.** Their row was
   `height: 100%` with `align-items: flex-end`, so the objects were pinned to
   the foot of the field with a large void above and the captions against the
   bottom edge. The row is now auto-height and the field centres it. The
   `flex-end` stays: it is what gives the objects a shared ground line so they
   read as resting on a desk.

2. **The letter had to be scrolled to.** The sheet carried a `min-width` floor
   (585px for a letter) that outranked the rule meant to fit it to the field's
   height, so it rendered 757px tall inside a 631px field. The floor is now
   `min(readability floor, height-derived width)`, so it yields when the window
   is short. On a window with room the sheet still renders at its designed
   size — 581×752 with ~12px type at 1280×1000, matching the export.

3. **The sheet was measured against the whole field.** It shares that space with
   the column's padding, a 20px gap and the hint line, so `deskChrome` now
   reserves them. Without it the sheet overshot the field by ~16px and the
   scrollbar came back.

4. **Short windows clipped the picker objects.** They now carry a `max-width`
   derived from the leftover height, which shrinks them proportionally rather
   than cropping. It never binds at ordinary window sizes.

## Notes

- `sc-if` / `sc-for` / `{{ }}` became JSX; `style-hover` became the `.td-*`
  classes in `app.css`, which need `!important` to outrank inline styles.
- `<image-slot>` was a design-tool element; `components/ImageSlot.jsx` replaces it.
- `src/assets/` holds only the 18 woff2 subsets; every picture lives in `public/`.
- `App` accepts `startScreen`, `wordLimit` and `letterInk` as props, the same
  three the export exposed, and the motion export's `motion` (Full / Calm /
  Off), `tilt`, `deskLight` and `carriage`.
