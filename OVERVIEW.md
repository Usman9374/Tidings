# Tidings, in plain English

A short guide to what this website is, what it's made of, and how it fits
together. For every button and setting, see the full guide in
[DOCUMENTATION.md](DOCUMENTATION.md).

**Live site:** https://tidings-letters.vercel.app
**Code:** https://github.com/Usman9374/Tidings

---

## What it is

Tidings is a website for writing letters the old-fashioned way, on screen.

You write on photographs of real paper, like ruled star paper, an open
notebook or a postcard. You decorate the page with real cut-out stickers, a
polaroid and your signature. Then you fold it into a photographed envelope with
a wax seal and a stamp, and watch it get posted.

There is also a typewriter you can type on, with its keys lighting up as you go.

There are no accounts, no sign-up and no server. Everything happens inside your
browser.

---

## How you use it: the seven screens

| # | Screen | What you do there |
|---|---|---|
| 1 | **Start** | Pick *Write a letter* or *Use the typewriter*. |
| 2 | **Choose** | Pick a *Diary*, a *Letter* or a *Postcard*. |
| 3 | **Write** | Type on the paper. Open the drawers at the bottom to change the paper, font, stickers, photo and desk. Turn the sheet over, add more sheets, sign it. |
| 4 | **Envelope** | Letters and postcards only. Pick an envelope, write the address, choose a wax seal and a stamp. |
| 5 | **Send** | The letter is tucked in, sealed, stamped and posted. Then you see it as your reader would: click the envelope to open it. |
| 6 | **Typewriter** | Type on one of seven machines. The keys light up and the paper moves with the carriage. |
| 7 | **Typed page** | Download it as a text file, copy it, or turn it into a letter. |

The top bar always shows where you are, and **Back** takes you one step back.

---

## What it's built with

| Tool | What it does here, in one line |
|---|---|
| **React 18** | The library that draws the screens and updates them when something changes. |
| **Vite 5** | Runs the site on your computer while you work, and packs it into small files for the internet. |
| **JavaScript + JSX** | The language. JSX means writing HTML-like tags inside JavaScript. No TypeScript. |
| **CSS** | Two small style files. Most styling is written right next to the code that uses it. |
| **Web Animations** | The browser's own animation engine. Every movement uses it; no animation library. |
| **Fontsource** | 40 Google Fonts stored with the site, so nothing is fetched from Google. |
| **localStorage** | A small storage space in your browser. Your letter is kept there between visits. |
| **Vercel** | The hosting. It serves the finished files to visitors from all over the world. |

That is the whole list. There's no database, no login system and no tracking.

---

## The kind of code it is

It's a **single-page app**. One web page swaps between seven screens without
ever reloading.

The code is split into jobs:

- **One "brain" file, `src/App.jsx`.** It holds everything that can change: the
  text, the stickers, which screen you're on and so on. It also works out how
  every piece should look.
- **Screen files** in `src/screens/`. They only draw what the brain hands them.
  They make no decisions of their own.
- **A catalogue, `src/data.js`.** Every paper, envelope, sticker and typewriter,
  with measurements taken off its photograph. These are what make the writing
  sit exactly on the printed lines.
- **The movement, `src/motion.js` and `src/flourish.js`.** Every animation,
  in one place.
- **Saving, `src/draft.js`.** It keeps your letter in the browser and checks it
  carefully when reading it back.
- **Small reusable pieces** in `src/components/`. These are the drop-down menus,
  dragging and turning stickers, the colour wheel, the postmark, and the
  safety-net screen shown if something ever breaks.

---

## The look and feel

The style is **vintage and chic stationery**: a quiet desk, real paper, real
ink. It was designed in Claude Design and is treated as finished art.

**Colours**

| Colour | Hex | Used for |
|---|---|---|
| Desk | `#f3f2f2` | The background: soft paper-white |
| Ink | `#201e1d` | Writing and text: a warm near-black |
| Blue accent | `#0088b0` | The cursor, selected items, ticks |
| Magenta accent | `#d6006c` | Warnings, like reaching the word limit |

**Typefaces**

| Font | Where |
|---|---|
| **Abril Fatface** | The "Tidings" logo |
| **Libre Franklin** | Buttons, menus and the top bar |
| **Source Serif 4** | The small italic hints under the paper |
| **Courier Prime** | The letter's default handwriting, and the typewriter |
| 39 more | Letter fonts to choose from, in five groups: Handwriting, Script, Serif, Typewriter, Sans |

**Pictures.** Everything is a real photograph or cut-out, never a drawn icon.
That covers 38 papers, about 150 stickers, 18 wax seals, 10 envelopes, 7
typewriters and 47 desk backdrops.

**Movement.** Paper drops onto the desk, ink writes itself in, the seal cracks
when the envelope is opened, and things tilt gently toward your mouse. If your
computer is set to "reduce motion", the app calms everything down.

---

## The layout

Every screen has the same three bands:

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

- **Top bar:** the logo (click it to go home), Back, the steps, and a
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
tidings/
├── index.html            the one web page (title, icon, description)
├── package.json          the list of tools the project uses
├── vite.config.js        Vite's settings
├── OVERVIEW.md           this guide
├── DOCUMENTATION.md      the complete user and developer guide
├── README.md             engineering notes and the change log
├── public/               the picture library, served as-is (~26 MB)
│   ├── assets/           papers, envelopes, typewriters, stickers, seals
│   ├── uploads/          photographed papers and the 47 backdrops
│   └── favicon.png       the browser-tab icon (the sun wax seal)
├── docs/                 screenshots, the original brief, the Word guide
└── src/                  the code
    ├── main.jsx          starts the app (wrapped in the safety net)
    ├── App.jsx           the brain: all state, all styles
    ├── data.js           the catalogue and its measurements
    ├── draft.js          keeping your letter between visits
    ├── motion.js         the designed animations
    ├── flourish.js       the app's own small animations
    ├── fonts.js          the 40 letter fonts, loaded only when needed
    ├── editing.js        click-anywhere-and-type on the paper
    ├── assets.js         turns picture names into web addresses
    ├── screens/          Header, Chooser, Desk, Typewriter, Toolbar, Menus
    ├── components/       Menu, stickers, picture slot, colour wheel, postmark, safety net
    └── styles/           colours, fonts and hover effects
```

---

## Running it yourself

```bash
npm install        # once: downloads the tools
npm run dev        # opens it at http://localhost:5173 while you work
npm run build      # makes the finished site in dist/
vercel --prod      # puts it live
```

---

## Speed

- The code is small: about **92 KB** once compressed. It loads in a blink.
- The pictures (about 26 MB in total) are **only downloaded when needed**. A
  drawer fetches its pictures when you open it, and a backdrop when you pick it.
- While you're busy writing, the app quietly fetches the **next screen's
  pictures** ahead of time, so the envelope never arrives empty.
- Tested smooth at 60 frames a second with more than 30 stickers on one page.

---

## Saving

- Your letter **saves itself in this browser** as you write: the text, the
  paper, the font, the stickers, the envelope and which screen you were on.
  Refresh or come back later and it's all there.
- **Photos, a signature image or your own backdrop** that you added yourself are
  *not* kept. They're too big to store this way.
- **Start a new letter** on the first screen clears the saved letter (press it
  twice).
- If you've written something, the browser **asks before you leave or
  refresh**.

---

## Honest limits

- **Sending is pretend.** There's no server, so a letter can't actually reach
  anyone. *Copy the link*, *WhatsApp*, *Mail* and *Messages* all copy the same
  placeholder address.
- **Your letter lives in one browser.** It isn't synced between devices, and
  clearing your browser data clears it.
- **It needs a modern browser** (Chrome, Edge, Safari, or a recent Firefox).
- **On a phone the sheets are small.** The sample letter is longer than a
  phone-sized sheet, so its end is hidden until you write your own.
- **A security notice in the dev tools.** `npm audit` flags Vite 5. It only
  affects the preview server on your own computer, not the live site. Fixing it
  means moving to a newer major version of Vite.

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
