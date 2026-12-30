# Tidings, in plain English

A short guide to what this website is, what it's made of, and how it fits
together. For every button and setting, see the full guide in
[DOCUMENTATION.md](DOCUMENTATION.md).

**Live site:** https://tidings-letters.vercel.app
**Code:** https://github.com/Usman9374/Tidings

---

## What it is

Tidings is a place to write letters to each other, on screen, the old-fashioned way.

You write on photographs of real paper, decorate the page with real cut-out
stickers, a polaroid and your signature, then seal it in a photographed envelope
with wax and a stamp. Then you **send it to somebody**, and they break the seal and
read it. Or you **post it**, and it can go up on the wall for everyone.

Around the letters is a stationery shop: a wall of beautiful letters to look at and
borrow from, and people to become pen pals with. There is no following, no follower
counts and no chat. If you want to say something to somebody, you write them a letter.

It's a **demo for now**. There's no server, so everything lives in your own
browser, and the people you meet in it are made up.

---

## The places in it

| Place | What it's for |
|---|---|
| **Explore** | The front page. It opens on **the wall**, with a letter and a typewriter above it to start writing, tabs for Templates, Pen pals and Tags, and a search box. |
| **Letters** | Envelopes to open, letter requests, and a ribbon-tied bundle for each person you write to. |
| **Profile** | Your picture, your letters on show, your activity, your pen pals, and what you saved. |
| **Write a letter** | The editor. |

![The wall](docs/screenshots/40-wall.jpg)

**The wall** is a few boards in one long scroll, and the letters on them are large enough to
look at. It is a different wall every time you open the site: other letters, other people,
other boards. Nothing appears on it twice. **All**, **Letters**, **Postcards** and
**Diary pages** choose what is up. The round button beside a letter turns it over where it
hangs, so you can read the back.

**Click any letter** and it lifts off the board into the middle of the screen. Close it
and it goes back exactly where it was. **Make this design yours** turns it over onto
your desk, with everything in place and plain words where theirs were.

**Pen pals** are two people who have each had a letter from the other. You can write to
anybody you find; if they ask strangers to ask first, your letter arrives as a request,
and they can reply, accept it or decline.

---

## Who can see what

| You choose | Who can read it |
|---|---|
| **Send it to somebody** | Only the two of you. It arrives now, tomorrow morning, or on a day you pick, and they aren't told until it does. |
| **Post it** | Everyone. |
| **Get a link** | Only people who have the link. |
| **Share it as a template** | Everyone gets the design. Your own words and photos are taken out first. |
| **Put it in Drafts** | Only you. |

You can look around and write without an account. You're asked to join only when you
do something that reaches other people, and your letter is still there afterwards.

---

## The editor: seven screens

| # | Screen | What you do there |
|---|---|---|
| 1 | **Start** | Pick *Write a letter* or *Use the typewriter*. |
| 2 | **Choose** | Pick a *Diary*, a *Letter* or a *Postcard*. |
| 3 | **Write** | Type on the paper. Open the drawers at the bottom to change the paper, font, stickers, photo and desk. Turn the sheet over, add more sheets, sign it. |
| 4 | **Envelope** | Letters and postcards only. Pick an envelope, write the address, choose a wax seal and a stamp. |
| 5 | **Send** | Choose who it's for. The letter is tucked in, sealed, stamped and posted, and you see it as your reader will. |
| 6 | **Typewriter** | Type on one of seven machines. The keys light up and the paper moves with the carriage. |
| 7 | **Typed page** | Download it as a text file, copy it, or turn it into a letter. |

The top bar always shows where you are, and **Back** takes you one step back.

---

## What it's built with

| Tool | What it does here, in one line |
|---|---|
| **React 18** | The library that draws the screens and updates them when something changes. |
| **Vite 8** | Runs the site on your computer while you work, and packs it into small files for the internet. |
| **JavaScript + JSX** | The language. JSX means writing HTML-like tags inside JavaScript. No TypeScript. |
| **CSS** | A handful of style files for the shop and the wall. The editor's styling is written right next to the code that uses it. |
| **Web Animations** | The browser's own animation engine. Every movement uses it; no animation library. |
| **Fontsource** | 40 Google Fonts stored with the site, so nothing is fetched from Google. |
| **localStorage and IndexedDB** | Storage in your browser: one for accounts and letters, one for pictures. |
| **Vercel** | The hosting. It serves the finished files to visitors from all over the world. |

That is the whole list. There's no real database yet (Firebase comes later) and no tracking.

---

## The kind of code it is

It's a **single-page app**: one web page that swaps its contents without reloading,
though every place has its own address you can link to.

- **Pages** (`src/pages/`): one file for each place in the table above.
- **The wall** (`src/wall/`): the boards, the filters, and turning a letter over.
- **The painted backgrounds** (`src/scenes.js`): one short list. A new picture goes there.
- **The editor** (`src/studio/`): one "brain" file, `Studio.jsx`, and the screens it draws.
- **What a letter is** (`src/letter/`): one description of a letter and how it's
  drawn. The editor, the wall and your letters all use it, so they always match.
- **The records** (`src/store/`): people, posts, letters, likes and the rules about
  who can see what. Firebase will replace the inside of this folder.
- **The demo** (`src/store/demo/`): the made-up people and what they say.
- **The catalogue** (`src/data.js`): every paper, envelope, sticker and typewriter.
- **The movement** (`src/motion.js`, `src/flourish.js`).

---

## The look and feel

It looks like a stationer's after dark: deep blue-green cloth, marbled paper, oxblood and
brass. The paper is the one light thing on the page, so the letters stand out. **The desk**,
where you write, is quiet: real paper and real ink in front of an original painted seabed.
Nothing overlaps anything else.

**Colours around the desk**

| Colour | Hex | Used for |
|---|---|---|
| Ground | `#11282f` | The dark cloth everything lies on |
| Panel | `#193a43` | Cards, dialogs and menus |
| Paper | `#f4ead6` | Letters, labels, and anything written on |
| Oxblood | `#a5323b` | Main buttons, title bars, the sign |
| Brass | `#dfae52` | Write a letter, and small highlights |

**Colours on the desk**

| Colour | Hex | Used for |
|---|---|---|
| Desk | a painted seabed | The background, until you pick a colour or picture of your own |
| Ink | `#201e1d` | Writing and text: a warm near-black |
| Blue accent | `#0088b0` | The cursor, selected items, ticks |
| Magenta accent | `#d6006c` | Warnings, like reaching the word limit |

**Typefaces**

| Font | Where |
|---|---|
| **Abril Fatface** | The "Tidings" logo and the shop's headings |
| **Libre Franklin** | Buttons, menus and the top bar |
| **Source Serif 4** | The small italic hints under the paper |
| **Courier Prime** | The letter's default handwriting, and the typewriter |
| 39 more | Letter fonts to choose from, in five groups: Handwriting, Script, Serif, Typewriter, Sans |

**Pictures.** On the desk everything is a real photograph or cut-out, never a drawn
icon. That covers 38 papers, about 150 stickers, 18 wax seals, 10 envelopes, 7
typewriters and 47 desk backdrops.

**Movement.** Paper drops onto the desk, ink writes itself in, the seal cracks
when the envelope is opened, and things tilt gently toward your mouse. On the wall,
letters swing from their pins and lift into your hands. If your
computer is set to "reduce motion", the app calms everything down.

---

## The layout

On a computer the places are listed down the left side, with **Write a letter** at the
top. The cross closes that panel and it stays closed; the three lines bring it back. On a phone they move to a bar along the bottom.

In the editor, every screen has the same three bands:

```
┌──────────────────────────────────────────────────────────┐
│ Tidings  ‹ Back      Choose › Write › Envelope › Send    │  ← top bar
├──────────────────────────────────────────────────────────┤
│                                                          │
│            the paper / envelope / typewriter             │  ← the desk
│             (always centred, scaled to fit)              │
│                                                          │
├──────────────────────────────────────────────────────────┤
│ Paper  Font  Stickers …   Turn over …    93/700  [Done]  │  ← toolbar
└──────────────────────────────────────────────────────────┘
```

- **Top bar:** the logo (click it to go to the wall), Back, the steps, who it's for, and a
  page counter when the letter has more than one sheet.
- **Desk:** the thing you're working on. It grows and shrinks with the window.
- **Toolbar:** the drawers on the left, quick actions in the middle, and the
  word count and main button on the right.

**On phones** everything shrinks to fit the screen width. The top bar wraps onto
a second line when it needs to, and the toolbar wraps onto more rows. On a
laptop or desktop it looks exactly as designed.

---

## Where everything lives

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

---

## Running it yourself

```bash
npm install        # once: downloads the tools
npm run dev        # opens it at http://localhost:5173 while you work
npm test           # checks the rules about accounts, privacy and sending
npm run build      # makes the finished site in dist/
vercel --prod      # puts it live
```

---

## Speed

- The first page's code is about **140 KB** compressed. The rest is fetched quietly
  afterwards, so opening the editor feels instant.
- The pictures (about 21 MB in total) are **only downloaded when needed**. A
  drawer fetches its pictures when you open it, and a backdrop when you pick it.
- While you're busy writing, the app quietly fetches the **next screen's
  pictures** ahead of time, so the envelope never arrives empty.
- Tested smooth at 60 frames a second, scrolling the whole wall and with more than 30
  stickers on one page. A board you can't see isn't drawn.

---

## Saving

- Everything is kept **in this browser**: accounts, letters, pictures.
- The letter you're writing **saves itself** as you go, photos included.
- Starting something new never loses the old letter. It goes to **Drafts**.
- **Settings → Start the demo again** erases everything.

---

## Honest limits

- **It's all in one browser.** Two people on two computers can't reach each other
  yet, and a link you copy only opens on the same device. That needs Firebase.
- **Logging in is pretend.** Passwords are scrambled, but it isn't real security. Don't
  use a password you use anywhere else.
- **The people are made up.** They answer from a small set of prepared letters.
- **Today's wall only knows this browser.** Until there's a server it can't count what
  other people did elsewhere, so two people can see different walls.
- **It needs a modern browser** (Chrome, Edge, Safari, or a recent Firefox).
- **On a phone the letters are small.** *Plain text* shows any letter's words full size.

**Try it as two people:** open Tidings in two tabs, pick a different demo account in
each (click your name, then *Switch account*), and write to each other.

---

## What the 4 November 2026 check found and fixed

We checked the site against the problems AI-built ("vibe-coded") apps usually
have: crashes with no fallback, buttons that pretend to work, screens that go
stale, slow loading, broken phone layouts, lost work and keyboard gaps. Then we
tested every screen in a real browser.

| Problem | Now |
|---|---|
| Double-clicking **Done** skipped the envelope and posted the letter | Each screen ignores the leftover second click |
| Double-clicking **Back** jumped back two screens | One step per Back |
| A double-click could answer "Replace your letter?" by itself | It needs a real second press |
| **Copied** showed even when copying failed | It now says *Couldn't copy* when that happens |
| Typing an accent, then leaving the page, could freeze typing | Fixed |
| The reader's view could open on the back of the sheet | It always starts at the front |
| Quick repeat clicks made the sheet jolt mid-turn | One turn at a time |
| A slow font or backdrop could override a newer choice | The latest choice always wins |
| "Sheet full" warnings went stale after resizing | Re-checked whenever the page changes size |
| On the typewriter, typing started in front of the page | It carries on at the end |
| A crash would leave a blank white page | A friendly "Something went wrong" screen with Reload |
| Phones cut off the pictures and the paper | Everything fits a phone screen |
| Refreshing lost the whole letter | It autosaves, and asks before you leave |
| The envelope and the turn-over could only be used with a mouse | They work from the keyboard too |
| No icon in the browser tab | The sun wax seal |

On a laptop or desktop the site looks exactly as before. That was checked
screen by screen against the old version at six window sizes. The one difference
is on purpose: the untouched sample letter no longer sets off a "runs off this
sheet" warning on the envelope and reader screens at smaller window sizes.
