# Tidings — the complete guide

Tidings is a letter-writing app. You pick real paper, write on it, dress it with
stickers and a photograph, and seal it in an envelope for your reader to open.

**Live app:** https://tidings-letters.vercel.app
**Code:** https://github.com/Usman9374/Tidings

![The writing desk](docs/screenshots/00-hero.jpg)

### Before you start

| | |
|---|---|
| **Browser** | A current Chrome, Edge or Safari. Older Firefox cannot type on the paper. |
| **Window** | Any size. On a phone everything shrinks to fit the screen; on a laptop or desktop it looks as designed. |
| **Saving** | Everything saves itself in this browser as you go, pictures included — see [§13](#13-things-to-know-before-you-rely-on-it). |
| **Account** | None needed to look around and write. You make one, free, when you want to send or post something. |

---

## Contents

1. [What Tidings is](#1-what-tidings-is)
2. [Who it's for](#2-who-its-for)
3. [The two-minute tour](#3-the-two-minute-tour)
4. [The bar across the top](#4-the-bar-across-the-top)
5. [Screen 1 — where you start](#5-screen-1--where-you-start)
6. [Screen 2 — what you write on](#6-screen-2--what-you-write-on)
7. [Screen 3 — writing](#7-screen-3--writing)
8. [The drawers and the writing bar](#8-the-drawers-and-the-writing-bar)
9. [Moving things around](#9-moving-things-around)
10. [Screen 4 — the envelope](#10-screen-4--the-envelope)
11. [Screen 5 — as your reader sees it](#11-screen-5--as-your-reader-sees-it)
12. [Screens 6 and 7 — the typewriter](#12-screens-6-and-7--the-typewriter)
13. [Things to know before you rely on it](#13-things-to-know-before-you-rely-on-it)
14. [Everything in the drawers](#14-everything-in-the-drawers)
15. [Toolbar reference](#15-toolbar-reference)
16. [Mouse and keyboard](#16-mouse-and-keyboard)
17. [For developers](#17-for-developers)
18. [Adding new stationery](#18-adding-new-stationery)
19. [Building and deploying](#19-building-and-deploying)
20. [Troubleshooting](#20-troubleshooting)
21. [Everything around the editor](#21-everything-around-the-editor)

---

## 1. What Tidings is

Tidings is a place to write letters to each other. At its heart is an editor that
behaves like a stationery drawer; around it are a wall of letters, pen pals, and
everything else that gets a letter from one person to another (section 21).

Most writing apps give you a blank rectangle and a font menu. Tidings gives you
photographs of real things — a sheet of ruled star paper, an open green
notebook, a burgundy portable typewriter, a wax seal, a goldfish sticker — and
lets you write on them.

Three ideas hold it together:

**The paper is a real photograph, and the writing lands on its real lines.**
Every sheet in the app was measured: where its printed rules sit, how far in its
margins go, how big the writing should be. When you type on the school page, the
words sit on the rules that were photographed there. Change the font and the app
re-measures that font's shape and nudges the text so the baseline still lands on
the line.

**Everything you place is a real cut-out.** The stars, the wax seals, the
charms, the goldfish — all photographs cut out to a transparent edge, not drawn
icons. When one sits on your letter it casts its own shadow in its own
silhouette.

**It's one flowing letter, not a form.** You click anywhere on the paper and
start writing there. You turn the sheet over and write on the back. You add
another sheet. Nothing is a text box.

There are two ways in: write by hand, or use the typewriter. They join in one
direction — anything you type on a machine can be carried over and finished as a
letter.

---

## 2. Who it's for

**Someone writing to one person.** A birthday letter, a thank-you, a long
overdue catch-up, a note to someone who has moved away. The whole app is built
around one letter going to one reader.

**Someone who wants it to look like something.** The point of Tidings is that
the thing you make has been *chosen* — this paper, this hand, this seal — rather
than typed into a message box.

**Someone keeping a diary.** Most of the diary books are a full two-page spread
of a real notebook, and a diary doesn't go in an envelope.

**Someone who likes typewriters.** The typewriter path is its own small toy:
seven machines, and the key you press lights up on the one you picked.

It is **not** a word processor, not a mail client, and not a team tool.

---

## 3. The two-minute tour

**Tidings opens with a sample letter already in it** — a note to "Amal" signed
"Rae", with a P.S. on the back, three stickers and a polaroid. Nothing is blank
when you arrive, which is why the counter already reads `93 / 700`.
On a phone the sample is shorter, so that it fits its paper.

To start your own letter, click the paper, select it all with **Ctrl+A**
(**Cmd+A** on a Mac) and type over it. That clears the front. The back still has
the P.S. on it — **Turn over** and clear that too.

Then:

1. Open the app. Choose **Write a letter**.
2. Choose **Letter**.
3. Clear the sample and type your own.
4. Open **Paper** and pick a different sheet. The writing re-flows onto it.
5. Open **Stickers**, search for something, and press **Add to letter**. It lands
   on an empty bit of paper. Drag it where you want it.
6. Press **Done** and pick an envelope.
7. Press **Send it**, and choose what becomes of it: send it to somebody, post it,
   get a link, share it as a template, or put it in Drafts.

Your letter saves itself as you go, so a refresh or a closed tab doesn't lose it.
To start afresh, press **Start a new letter** on the first screen. The old one goes
to **Drafts**.

That's the editor. Sections 4 to 16 are its details; section 21 is everything around it.

---

## 4. The bar across the top

The same four things sit at the top of nearly every screen.

| Part | What it does |
|---|---|
| **Tidings** | The wordmark, top-left. Leaves the editor for the wall; your letter stays on the desk. |
| **‹ Back** | One step back. From the first screen it goes to the wall. |
| The step trail | `Choose › Write › Envelope › Send`, or `Type › Preview` on the typewriter. The current step is bold; finished steps are clickable; steps still ahead are dimmed and inert. |
| The status | Top-right. Reads **Front** or **Back** while you write and **As your reader sees it** on the send screen. When the letter was begun for somebody, it also says who it's for. |

Two things to know. The **Envelope** step only appears for a letter or a
postcard — a diary's trail reads `Choose › Write › Send`. And the step trail
hides itself entirely on windows 820 pixels wide or narrower; Back still works.
On a phone, when the sheet pager and the status don't fit beside Back, they drop
to a second line of their own.

Browser Back and Forward walk the screens too.

---

## 5. Screen 1 — where you start

![The start screen](docs/screenshots/01-start.jpg)

Two things rest on the desk.

| Choice | What it does |
|---|---|
| **Write a letter** | Goes to screen 2, where you pick what to write on |
| **Use the typewriter** | Goes straight to the typewriter (screen 6) |

---

## 6. Screen 2 — what you write on

![Choosing a diary, letter or postcard](docs/screenshots/02-choose.jpg)

Three objects, and each one is a picture of the paper you'll actually get.

| Choice | What you get | Goes in an envelope? |
|---|---|---|
| **Diary** | A notebook — six of its nine books are open two-page spreads, three are single pages | No |
| **Letter** | A single sheet, front and back | Yes |
| **Postcard** | A card with a writing half and an address half | Yes |

Pick one and you land straight on the writing screen, already set to that very
paper. You can change it at any time from the **Paper** menu.

Choosing a different one later doesn't wipe your writing — the words, stickers
and photograph carry across.

---

## 7. Screen 3 — writing

This is the screen you will spend your time on: the paper in the middle, six
drawers and a row of words along the bottom.

![Writing a letter](docs/screenshots/03-desk-letter.jpg)

### Clicking and typing

Click anywhere on the paper and type. If you click past the end of what you've
written, the app types in the line breaks and spaces needed to get there, so
your writing starts where you clicked and the letter stays one continuous piece
of text. One undo removes the padding. A small bead of ink lands where the pen
came down and soaks into the paper, so you can see where your writing will start.

### The word count

The counter in the bottom-right reads something like `93 / 700`. That's the
whole letter — every sheet, both sides — against a limit of 700 words. The limit
is hard: at 700, new words are refused as you type (the counter gives a small
shake to say so) and pasted text is trimmed to fit. Nothing you have already
written is deleted.

### Turning the sheet over

**Turn over** takes you to the back of the current sheet. The button reads
**Write on the back** until there is something there, then it reads **Turn
over**. (Because the sample letter has a P.S. on its back, it reads "Turn over"
from the moment you arrive.)

![The back of the sheet](docs/screenshots/03b-letter-back.jpg)

### More than one sheet

**Add a sheet** puts a fresh sheet on the stack and turns to it. Once there's
more than one, a pager appears in the top-right: `‹ Sheet 2 of 2 ›`. It stays
with you through the envelope and send screens, so your reader can turn the
pages too.

![Two sheets, with the pager in the header](docs/screenshots/19-two-sheets.jpg)

If your writing runs off the bottom of the sheet, a new button appears in the
toolbar: **Sheet full — add another**. It isn't triggered by the word count —
the app measures the actual writing against the actual paper after every
keystroke. On a tall sheet you can reach 700 words without ever seeing it; on a
small card it shows up much sooner.

> **Note:** all the sheets share the same 700-word budget. Adding a sheet gives
> you more paper, not more words. The writing that overflowed is hidden, not
> moved — **Add a sheet** gives you a blank one.

### The diary

![A diary spread](docs/screenshots/04-desk-diary.jpg)

Six of the nine books — dot grid, dot grid ruled, lined, cream ruled, vintage
and green book — are open notebooks, and your writing flows across both pages as
two columns. Because the writing runs in columns, a full page fills off the
right-hand edge rather than the bottom; the app watches both directions, so it
catches either. The other three — red spiral, spiral pad and clipboard — give
you one writing page in a single column.

One small thing changes for a diary: the **Paper** drawer is called **Book**.

### The postcard

![A postcard](docs/screenshots/05-desk-postcard.jpg)

A postcard is split down the middle: you write on the left, and the right has
three address lines you can click into and type on (60 characters each).
Clicking anywhere on the right-hand side jumps to the nearest address line
instead of typing on the card.

---

## 8. The drawers and the writing bar

Every drawer opens upward over the desk and closes when you pick something,
press Escape, or click away.

### Paper

![The Paper menu](docs/screenshots/06-menu-paper.jpg)

Every paper in the drawer is a photograph. Pick one and your writing re-flows
onto it at that paper's own size, on that paper's own rules.

The list changes with what you're writing: **18** letter papers, **9** diary
books, **11** postcards.

![The Book menu, for a diary](docs/screenshots/07-menu-book.jpg)

### The writing bar

The row above the drawers changes how the writing looks: **Font**, size, **Bold**,
**Italic**, **Underline**, **Colour** (inks, metallic foils and a colour wheel),
**Styles** (ready-made looks such as Gold cursive), **Effects** (shadow, outline,
glow, highlighter and more) and **Spacing** (alignment, space between letters and
between lines). **Clear** takes it all off again.

What it changes is written at the end of the row. Select some words and it changes
those. With nothing selected it changes the whole page, the whole text box, or, if
you are in the middle of typing, what you type next.

There are **40 fonts**: handwriting, script, serif, typewriter and sans.

### Text boxes

**+ Text box** puts a new box on an empty part of the paper. Type in it, drag it by
its handle, pull its side to make it wider, pull its corner to make it bigger, or
turn it. You can have as many as you like, and they stay where you put them in the
letter you send.

### Format

![The Format menu](docs/screenshots/09-menu-format.jpg)

Eight letter skeletons to start from:

love letter · holiday letter · resignation letter · reference letter ·
application letter · cover letter · job acceptance letter · get well letter

> **Warning:** picking a format **replaces all the writing on the current side**
> with the skeleton — and that includes picking the format already ticked, which
> starts it over. Ctrl/Cmd+Z undoes it.

### Stickers

![The sticker library](docs/screenshots/10-menu-stickers-foil.jpg)

**Stickers** opens the library. Search by word, or pick a kind along the top. Tap a
sticker to see it up close, then **Add to letter**. **Style** narrows the results to
one way of drawing.

- **Tidings** holds the app's own cut-outs: stars, confetti, wax seals, stamps,
  charms and bead flowers. These work without the internet.
- **Everything else** is searched live from open illustration sets, so it needs the
  internet.
- **Yours** holds the stickers you made from your own pictures, on this device.

**Use your own picture** takes a PNG, JPG or WEBP and removes its background. This
happens on your device and the picture is not uploaded anywhere. The first time, it
has to fetch the background remover, which takes a little longer. You can use the
whole picture instead, and take the background off later by selecting the sticker
and pressing **Remove background**.

**Soft shadow** and **White edge** change how every sticker sits on the letter.

### Photo

![The Photo menu](docs/screenshots/13-menu-photo.jpg)

Adds an empty polaroid frame in **Square**, **Portrait** or **Landscape**. Like
stickers, there is no limit — but every new frame lands in the same spot, so add
one, move it, then add the next.

![A polaroid on the paper](docs/screenshots/16-photo-added.jpg)

Click the empty frame to pick a picture, or drag one onto it from your desktop.
Type under it for a caption (30 characters). Once it holds a picture, clicking
no longer opens the picker — select the frame and use **Replace photo**, or drag
a new picture straight on top.

### Sign it

![The signature slot](docs/screenshots/17-signature.jpg)

**Sign it** puts a slot in the bottom-right corner of the sheet. Click it or
drop a picture on it. It sits on the paper in multiply blend, so a signature
photographed on white paper looks like ink rather than a pasted-on rectangle.

**Remove signature** hides the slot. Your picture is kept — turning it back on
brings the same signature back. The signature can't be moved, turned or resized.

### Desk

![The Desk menu](docs/screenshots/14-menu-desk.jpg)

Four ways to change what your paper is lying on:

1. **Desk colour** — nine flat tones
2. **Backdrops** — 47 pictures
3. **Your own** — a picture from your computer, at least 1280 × 720 on its long
   and short side. Anything smaller is refused, with a note in the drawer telling
   you the size you offered; a file that isn't a picture is refused the same way.
4. **Custom colour** — a colour wheel with a brightness slider

![A backdrop behind the sheet](docs/screenshots/18-backdrop.jpg)

![The colour wheel, at the bottom of the Desk drawer](docs/screenshots/20-colour-wheel.jpg)

The app works out how dark the picture is and switches its own text between dark
and light so it stays readable. Over a picture, the line of advice under the
paper gets a rounded panel behind it so it doesn't disappear into the
background.

The desk you choose is under the letter, the envelope and the typewriter alike. All
of them have the **Desk** drawer.

### Spell check

Turns the browser's own spell checking on and off for the letter, the postcard
address lines and the envelope address. It's one shared setting across the whole
app.

---

## 9. Moving things around

Click a sticker or a photograph on the paper to select it.

![A selected sticker](docs/screenshots/15-sticker-selected.jpg)

| Handle | What it does |
|---|---|
| The object itself | Drag to move it |
| The knob above it | Drag to turn it. Hold **Shift** to snap to 15° |
| The corner square | Drag to resize, between 0.3× and 6× |
| The **×** | Remove it |

Pressing **Delete** or **Backspace** also removes a selected object. **Escape**
deselects. Clicking anywhere else on the desk deselects too.

Selecting an object brings it to the front, and it stays there. Releasing the
turn knob within three degrees of upright snaps it exactly upright.

> **No undo here.** Ctrl/Cmd+Z undoes typing, not object changes. Removing a
> sticker or a photograph is final.

---

## 10. Screen 4 — the envelope

![The envelope screen](docs/screenshots/21-envelope.jpg)

Letters and postcards get this screen. Diaries skip it — a diary isn't posted.
Your letter slides into the envelope, which is then shown as big as the page. Go
back to **Keep writing** to see the letter again.

### Choosing an envelope

![The Envelope menu](docs/screenshots/22-menu-envelope.jpg)

Ten envelopes, plus **No envelope** at the top of the list.

| Envelope | What it is | Address block? |
|---|---|---|
| Plain | A coloured rectangle with a drawn flap — the only one you can recolour | Yes |
| Cream | An open cream envelope | Yes |
| Burgundy & gold | A deep burgundy envelope with gold edging | Yes |
| Monogram | A cream envelope with a monogram | No |
| White | A white card envelope | No |
| Red | A red card envelope | No |
| Red, open | A red envelope with the flap open | No |
| Red heart | A cream envelope with a red heart | No |
| Pink floral | A pink floral envelope | No |
| Pink | A pink envelope | No |

![The burgundy envelope](docs/screenshots/23-envelope-burgundy.jpg)

Picking **No envelope** leaves the letter without one: this screen shows just
the card, and the send screen shows the letter straight away with nothing to
open. The whole envelope row disappears and so does the Seal drawer.

![No envelope](docs/screenshots/27-no-envelope.jpg)

### Addressing it

![An addressed envelope](docs/screenshots/26-envelope-addressed.jpg)

Three of the ten — **Plain**, **Cream** and **Burgundy & gold** — have a **To**
block you can type in. Three lines, 40 characters each, written in the same hand
as your letter. You can only type on this screen; on the send screen it is
display-only.

The other seven are photographs with no clear space to write on, so they show no
address block. Anything you typed is kept — pick an envelope that has a block
and it's still there.

### The seal

![The Seal menu](docs/screenshots/25-menu-seal.jpg)

Eighteen wax seals — roses, a moon, a moth, a boot, a saturn, a crown — plus **No
seal** as the last tile.

### Colour, stamp and country

![The plain envelope, with its colour row](docs/screenshots/24-envelope-plain.jpg)

The row above the toolbar carries:

- **Six colour dots and a colour wheel** — only for the **Plain** envelope, which
  is the one drawn rather than photographed. There is nothing to recolour on the
  other nine.
- **Three stamps**, which change with the country
- **A country** — Japan, Malta, Pakistan or the United Kingdom

Each country offers two postage stamps and one postal mark. Switching country
resets the stamp to the first one. There is no way to send without a stamp.

---

## 11. Screen 5 — as your reader sees it

This is the letter as it arrives. Press **See it as your reader will** on the envelope
screen to look before you send. Sending it to somebody tucks the letter into its
envelope, presses the seal, cancels the stamp with a postmark and posts it off; it
drifts down as they will find it.

![The envelope, before you click it](docs/screenshots/28b-send-sealed-clean.jpg)

The envelope sits there with its stamp, its postmark and its wax seal, and a
line underneath says *Click the envelope to open it.* It leans gently toward
your pointer, as a letter held up to the light does. (A postal mark chosen in
place of a stamp — the ink postmark, airmail and the like — is not franked
again.)

![After clicking: the letter appears](docs/screenshots/29b-send-opened-clean.jpg)

The seal cracks in two and the letter is drawn up out of the envelope; the
writing inks itself in and the stickers are pressed back on. If you wrote on the
back, a line appears: *There is more on the back — click the sheet to turn it
over.*

![The back of the letter](docs/screenshots/30-send-back.jpg)

Along the bottom before sending: **Keep writing**, **Seal it again** (once it's open),
and **Finish**. After sending: **Write another letter** and **See it in your letters**.

---

## 12. Screens 6 and 7 — the typewriter

![The typewriter](docs/screenshots/31-typewriter.jpg)

A sheet is wound into the platen, and the machine covers the sheet's bottom
edge so the paper looks fed out of the roller. Type, and the words appear on the
paper.

### The keys light up

![A key lighting up](docs/screenshots/35-typewriter-key.jpg)

Every machine's keyboard was measured off its own photograph, so the key that
lights is the real key on that real machine.

Each machine only knows its own keys. On **the omont** only Q W E R T Y U I O P
A S and the space bar light up — its other keys weren't in the photograph.
**The olympia** and **the studio olympia** are German layouts, so Z and Y are
swapped. Keys that don't light still type perfectly normally.

### Machine

![The Machine menu](docs/screenshots/32-menu-machine.jpg)

Seven machines: the burgundy · the olympia · the studio olympia · the underwood ·
the portable · the antique · the omont

![The studio olympia](docs/screenshots/33-typewriter-studio.jpg)

### Sheet

![The Sheet menu](docs/screenshots/34-menu-sheet.jpg)

What's wound into the platen: **Cream**, **Ivory**, **Star paper** or **Kraft**.
The sheet is cropped to that machine's own paper shape, so the same cream page
is a tall portrait on six of the seven machines and a wider band on the
olympia.

### Open a text file

Loads a `.txt` or `.md` file onto the paper. It **replaces** whatever is there,
and only the first 4,000 characters are kept — with no warning if the file was
longer. If the file can't be read at all, the word says so for a moment.

### Screen 7 — the typed page

![The typed page](docs/screenshots/36-typed-page.jpg)

The page on its own, without the machine.

| Action | What it does |
|---|---|
| **Download as text** | Saves `tidings.txt` to your computer |
| **Copy the text** | Puts the text on your clipboard |
| **Send as a letter** | Carries the text to the writing screen, on cream letter paper |

> **Send as a letter** replaces the whole letter you have in progress — every
> sheet, both sides — with a single cream page holding the typed text. When there
> is a letter to lose it asks first: the word becomes **Replace your letter?**,
> and pressing it again goes ahead. Stickers, photos and the envelope are kept.
> Text over 700 words is trimmed, and the machine sheet you chose doesn't travel
> with it.

---

## 13. Things to know before you rely on it

Honest limits of this version.

**Everything is kept in this browser.** The letter on your desk saves itself as you
write, with its photographs, signature and backdrop. So do accounts, posts and
letters. They live in this one browser on this one device; clearing the browser's data
clears them. The browser asks before you leave only if it has refused to save something.

**Links only open here.** A link to a post is a real address, but the post is only in
your browser, so it won't open on somebody else's computer until there is a server.

**The wall only knows this browser.** It is drawn from the letters stored here, so nobody
else's new letters appear on it until there is a server.

**Logging in isn't real security.** Passwords are hashed, but everything is on your own
device. Don't use a password you use anywhere else.

**Overflowing writing is hidden, not moved.** Past the "Sheet full" point the
surplus text is simply invisible, and **Add a sheet** gives you a blank one — it
doesn't flow the overflow across.

**There's no undo for objects.** Ctrl/Cmd+Z undoes typing. Removing a sticker or
a photograph is final.

**Objects belong to the whole letter, not to a sheet.** Turn the sheet over, or
page to sheet 2, and the same stickers and the same photograph are still there.

**On a phone, the sheets are small.** Everything fits a phone screen: the
pictures on the first two screens, the sheet, the envelope and the typewriter all
shrink to the screen's width, and the step trail hides itself at 820 pixels wide
or narrower. Writing never gets smaller than 11 pixels, though, so a landscape
sheet on a phone holds fewer words — the sample letter's end is hidden there
until you write your own. A laptop or desktop window shows it all as designed.

![A short window, with the step trail hidden](docs/screenshots/37-short-window.jpg)

**Moving objects needs a mouse or a finger.** Everything else works from the
keyboard — including opening the reader's envelope, turning their sheet over,
the envelope colour dots and the stamps (Tab to it, then Enter or Space). The
handles on a selected sticker or photograph are mouse- and touch-only.

**Browser support.** The writing surface uses `contentEditable="plaintext-only"`,
which needs a current Chrome, Edge or Safari. Older Firefox won't let you type on
the paper.

---

## 14. Everything in the drawers

The full catalogue, in numbers.

| | How many |
|---|---|
| Letter papers | 18 |
| Diary books | 9 |
| Postcards | 11 |
| Envelopes | 10, plus "No envelope" |
| Wax seals for the envelope | 18, plus "No seal" |
| Sticker cut-outs | 115, in 7 trays |
| Typewriters | 7 |
| Sheets for the typewriter | 4 |
| Backdrops | 47 |
| Desk colours | 9, plus a colour wheel |
| Fonts | 40, in 5 groups |
| Letter templates | 8 |
| Photo shapes | 3 |
| Stamp countries | 4, three stamps each |

**The 18 letter papers:** cream · feint ruled · ivory · star paper · school page ·
kraft · roses · peanuts · ruled stars · crayon stars · pastel stars · gold stars ·
pink frame · gold border · bow card · thank you · yellow note · index card

**The 9 diary books:** dot grid · dot grid, ruled · lined · cream ruled · vintage ·
green book · red spiral · spiral pad · clipboard

**The 11 postcards:** cream · wide ruled · ivory · star paper · kraft · gold
border · gold stars · pastel stars · crayon stars · ruled stars · yellow

---

## 15. Toolbar reference

The bar along the bottom changes with the screen. Drawers on the left, words in
the middle, the count and the main button on the right.

### Screen 3 — writing

| Control | Type | What it does |
|---|---|---|
| Paper / Book | Drawer | The sheet you're writing on |
| Font | Drawer | The hand it's written in |
| Format | Drawer | Replace the text with a template |
| Stickers | Drawer | Seven trays of cut-outs |
| Photo | Drawer | Add a polaroid frame |
| Desk | Drawer | Colour, backdrop or your own picture |
| Turn over / Write on the back | Word | The other side of this sheet |
| Sheet full — add another | Word | Only when the writing overflows |
| Add a sheet | Word | A fresh sheet on the stack |
| Sign it / Remove signature | Word | The signature slot |
| Spell check | Word | Browser spell checking on or off |
| `93 / 700` | Counter | Words in the whole letter |
| **Done** | Button | To the envelope, or straight to Send for a diary |

### Screen 4 — the envelope

| Control | Type | What it does |
|---|---|---|
| Envelope | Drawer | Ten envelopes, or none |
| Seal | Drawer | Eighteen wax seals, or none — hidden when there's no envelope |
| Writing runs off this sheet — add another | Word | Only when the letter overflows. Goes back to writing, on a fresh sheet |
| Keep writing | Word | Back to the writing screen |
| See it as your reader will | Word | A look at the sealed envelope, before anything is sent |
| **Send it** / **Send to …** | Button | Asks what becomes of the letter |

### Screen 5 — send

| Control | What it does |
|---|---|
| Writing runs off this sheet — add another | Only when the letter overflows. Back to writing, on a fresh sheet |
| Keep writing | Back to the writing, before it is sent |
| Seal it again | Closes the envelope so you can watch it open again |
| **Finish** / **Send to …** | Asks what becomes of the letter |
| Write another letter · **See it in your letters** | After it has been sent |

### Screen 6 — the typewriter

| Control | Type | What it does |
|---|---|---|
| Machine | Drawer | Seven typewriters |
| Sheet | Drawer | Four papers for the platen |
| Format | Drawer | Replace the text with a template |
| Open a text file | Word | Load a `.txt` or `.md` |
| Spell check | Word | Browser spell checking |
| Send as a letter | Word | Carry the text to the writing screen |
| `11 words` | Counter | Words typed |
| **Done** | Button | To the typed page |

---

## 16. Mouse and keyboard

| Input | Where | What happens |
|---|---|---|
| Click the paper | Writing screen | Start writing at that spot |
| Double-click a word | Writing screen | Selects the word as usual |
| **Ctrl/Cmd + A** | Writing on the paper | Selects everything on that side, so you can type over it |
| **Ctrl/Cmd + Z** | Writing screen or typewriter | Undoes typing, including a template and click-and-type padding. Not objects |
| **Ctrl/Cmd + V** | Writing on the paper | Pastes, trimmed to fit the 700-word limit |
| Click an object | Writing screen | Selects it and shows its handles |
| Drag an object | Writing screen | Moves it |
| Drag the knob | Selected object | Turns it |
| **Shift** + drag the knob | Selected object | Turns in 15° steps |
| Drag the corner | Selected object | Resizes, 0.4× to 3× |
| **Delete** / **Backspace** | Object selected, not typing | Removes it |
| **Escape** | Object selected | Deselects |
| **Escape** | Drawer open | Closes the drawer |
| Drag a picture onto a frame | Photo or signature | Drops it in |
| Any letter key | Typewriter | Lights that key on the machine |
| Browser Back / Forward | Anywhere | Walks the screens |
| **Tab**, then **Enter** or **Space** | Send screen | Opens the envelope; on the open letter, turns the sheet over |
| **Tab**, then **Enter** or **Space** | Envelope screen | Picks a colour dot or a stamp |
| A double-click | Anywhere | Counts once: the second click is never passed on to the next screen's button |

> Pressing **Escape** with both a drawer open and an object selected closes the
> drawer only. Press it twice to do both.

---

## 17. For developers

### What it's built with

| | |
|---|---|
| Framework | React 18 |
| Build tool | Vite 8 |
| Language | Plain JavaScript with JSX — no TypeScript |
| Styling | Inline styles in the editor; `shop.css` and a file for each area around it; shared tokens |
| Fonts | 40 Google Fonts, self-hosted: 39 through `@fontsource`, and Courier Prime from woff2 files in `src/assets/fonts/` |
| State | The editor is one React class component. Everything else reads live records from `src/store/`. A small router of its own |
| Dependencies | 44 declared: 40 fonts, React, React DOM, Vite, the React plugin |

### Running it

```bash
git clone https://github.com/Usman9374/Tidings.git
cd Tidings
npm install
npm run dev
```

Then open http://localhost:5173.

| Script | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Static build into `dist/` |
| `npm run preview` | Serves the built `dist/` |
| `npm test` | The data layer's tests: accounts, privacy, delivery, requests, pen pals, the wall and its filters, designs, templates, search |

### How the code is laid out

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

### All the editor's state lives in Studio.jsx

`Studio.jsx` holds every piece of the editor's state and computes every style. One method,
`renderVals()`, returns a single object — called `v` everywhere — and each screen
component reads what it needs from it and renders.

```jsx
// Studio.jsx
render() {
  const v = this.renderVals();
  return <div style={v.rootStyle}>
    <Header v={v} />
    <Desk v={v} />
    <Toolbar v={v} />
  </div>;
}
```

So the screens are presentational and hold nothing but short-lived interaction
state — whether a drawer is open, whether a drag is in progress. If you want to
change *what* the editor does, you edit `Studio.jsx` or `data.js`. If you want to
change *how it looks*, you edit a screen.

### The knobs on `Studio`

Besides the props that connect it to the app (`mode`, `owner`, `letter`, `onFinish`
and the rest, passed by `pages/Write.jsx`), `Studio` takes these, each with a default:

| Prop | Default | What it does |
|---|---|---|
| `startScreen` | `1` | Which screen to open on — handy when working on screen 5. Without it, a kept letter opens on the screen it was left on |
| `wordLimit` | `700` | The word cap for the whole letter |
| `letterInk` | `#201e1d` | The colour the letter is written in |
| `motion` | `'Full'` | `'Calm'` makes every movement shorter and smaller and stops the idle loops and the tilt; `'Off'` stops all of it |
| `tilt` | `7` | How far, in degrees, things turn toward the pointer |
| `deskLight` | `true` | The lamp that follows the pointer over the desk |
| `carriage` | `true` | Whether the typewriter's sheet travels with the line |

```jsx
// src/pages/Write.jsx — a bigger cap
<Studio wordLimit={1200} … />
```

If the reader's system asks for reduced motion, the app runs at Calm whatever
`motion` says.

### How the motion works

Everything that moves is in two files. `motion.js` is the Claude Design motion
export, copied as it was designed; `flourish.js` is the app's own, on top of it
(the nib, the postmark, the signature, the platen, the detents, the ticks, the
word-cap shake, "shake it"). Both use the browser's Web Animations API and
nothing else. The later part of `motion.js` is the wall's and the shop's: arrivals, picking a
letter up and putting it back, and a design turning over onto the desk.

`Studio` calls them from three places: `enterScreen()` when the screen changes,
`reactTo()` for changes within a screen, and a handful of sequences —
`sendIt`, `envelopeClick`, `reseal`, `turnOver`, `turnTo`, `twDone`, `choose` —
that run their animation before (or around) the state change they stand for.
The elements are found by `data-m-*` attributes on the screens (`data-f-*` for
the app's own). A sequence that is still running when the reader moves to
another screen stands down, and every one of them completes even with motion off.

### How pictures are served

The picture library — about 260 files, 21 MB — lives in `public/` at the exact
paths `data.js` refers to:

```js
{ id: 'roses', label: 'roses', img: 'assets/paper/p-roses.jpg', ... }
```

Nothing enters the module graph. `vite build` finishes in about a second, the
browser fetches only the handful of pictures an open drawer shows, and a new
sheet of paper is a file plus a line in a table.

`R()` in `src/assets.js` turns a logical path into a served URL, and passes
already-formed URLs (a dropped-in photo's `blob:`, a `data:` URI) straight
through.

### The geometry, in short

Every paper carries measurements taken off its own photograph:

```js
{
  id: 'notebook',
  img: 'uploads/tidings/page1.jpeg',
  aspect: 1.3699,          // height ÷ width
  maxW: 620,               // never wider than this, in px
  pad: [6.26, 7, 6, 14.5], // top, right, bottom, left — in % of the sheet's WIDTH
  lh: 3.1613,              // line height, same units
  fs: 2.15,                // font size, same units
  margin: 11.473,          // where the red margin rule is printed
  fit: 'fill',
}
```

Everything is in `cqw` — percent of the sheet's own width — so the whole sheet
scales as one piece and the writing never drifts off the printed rules.

Type never sets below 11px, however small the sheet gets. The printed rules have
a matching floor of their own, worked out from the same numbers, so when the type
stops shrinking the rules stop with it and the writing stays on the line.

---

## 18. Adding new stationery

Adding to the drawers is deliberately boring.

**A new sheet of paper**

1. Put the picture in `public/assets/paper/`.
2. Add a row to the right list in `src/data.js`:

```js
{ id: 'linen', label: 'linen', img: P + 'p-linen.jpg', aspect: 1.294, maxW: 620,
  pad: [11, 12, 10, 12], lh: 3.1, fs: 2.05, rule: 'none', fit: 'cover' },
```

Measure `aspect` from the picture, then open the app and nudge `pad`, `lh` and
`fs` until the writing sits where it should.

**A new sticker**

1. Put the cut-out in `public/assets/st/`.
2. Add it to a tray:

```js
GROUPS.charms.push(add('charm32', S + 'charm-32.png', 11, 'die-cut charm', 'charms'));
```

`11` is its width as a percentage of the sheet.

**A new envelope**

```js
{ id: 'sage', label: 'sage', img: E + 'env-sage.png', aspect: 1.21,
  addr: [14, 72, 40],   // left %, top %, width % — leave null for no address block
  stamp: [10, 50, 16],  // right %, top %, width %
  seal: [50, 70, 15] }, // left %, top %, width %
```

**A new typewriter** needs its key grid measured off the photograph — the rows,
the starting x, the pitch between keys. Copy an existing entry in `MACHINES` and
adjust it against the picture.

---

## 19. Building and deploying

```bash
npm run build
```

Emits `dist/` — about 38 MB, almost all of it pictures. The first page's JavaScript is
about 140 KB gzipped; each other page, and the editor (34 KB), is a file of its own.

The app is deployed on Vercel:

```bash
vercel --prod
```

Vercel detects Vite on its own. `vercel.json` sends every address to the app, so a link
straight to a profile or a letter opens. The live app is
at https://tidings-letters.vercel.app.

Pushing to GitHub does not deploy on its own. To make it automatic, connect the
GitHub repository from the Vercel dashboard.

---

## 20. Troubleshooting

**The pictures don't load in development.**
They're served from `public/`. Make sure you're running `npm run dev` from the
project root, and check that `public/assets/` actually has files in it.

**A font doesn't change the writing.**
Fonts load on demand. Picking one loads its files first and then restyles, so
there's a beat before the letter changes. If it never changes, check the network
tab for a blocked font request.

**I can't type on the paper.**
The writing surface needs a browser that supports
`contentEditable="plaintext-only"` — current Chrome, Edge or Safari. Older
Firefox won't work.

**The typewriter keys light up but nothing is typed.**
Click the paper in the machine. It takes the keyboard on its own when you
arrive, but a click elsewhere — in a drawer, say — can take it away again.

**My backdrop picture didn't appear.**
It has to be at least 1280 × 720. The Desk drawer shows a note with the size you
offered when it refuses one.

**My letter disappeared.**
It's kept in the browser it was written in. A different browser, a private
window, or clearing the browser's data each start without it. If you started something
new since, look in **Drafts**.

**The page says "Something went wrong on the desk".**
Press **Reload**. If it comes back, press **Clear the letter on your
desk and start again** — that letter is the likeliest cause, and this clears it.

**The step trail is missing.**
It hides itself on windows 820 pixels wide or narrower. The Back button still
works.

---

## 21. Everything around the editor

![The wall](docs/screenshots/40-wall.jpg)

### Getting in

You can look around and write without an account. When you reach for something that
involves other people (sending, posting, liking, saving, commenting) you're asked to
join, and then the thing you were doing carries on. A letter you had started comes with you.

**Sign up** asks for a name, a username and a password, then a picture, then shows you a
few people you might like to write to. A username is 3 to 20 letters, numbers, dots or
underscores, and starts with a letter. A welcome letter arrives straight away.

![Signing up](docs/screenshots/49-signup.jpg)

**The demo accounts.** Click your name (or use the log-in page), then **Switch account**,
to step into any of sixteen made-up people. Each tab remembers who it is, so two tabs can
be two people writing to each other, live.

### The wall

The panel on the left can be closed with its cross, and stays closed until you press the three
lines at the top.

At the top are a letter and a typewriter. Click either one to start writing.

Below them is the wall: a few boards in one long scroll, with letters, postcards, diary pages
and notes. Every one of them is real and can be picked up.

![Letters on the line](docs/screenshots/41-wall-line.jpg)

It is a different wall every time you open the site: other letters, other people, other
boards. It holds still while you are on it. Designs people have made their own, saved or liked
have a better chance of being up, new letters always have places, and nothing appears twice.

**All**, **Letters**, **Postcards** and **Diary pages** choose what the wall shows.

**Turn a letter over** with the round button beside its name. It turns where it hangs: the back
of a letter shows its writing, or that there is nothing on it, and a postcard shows its address.

**Leave a note**, on the cork board, pins up a few handwritten lines of your own.

![Flick through](docs/screenshots/41b-wall-flick-through.jpg)

### Picking a letter up

![A letter in your hands](docs/screenshots/47-letter.jpg)

Click a letter and it lifts off the board into the middle of the screen, with its maker
above it. Turn it over, page through it, or read it as **Plain text**. Below are **like**,
**comment**, **save**, **share** and the caption. **Esc**, the browser's Back, the cross, or
a click outside puts it back where it was.

**Make this design yours** turns the letter over and lands it on your desk: the same paper,
hand, colours, cut-outs, envelope and seal, each where its maker put it. Plain words of the
same length stand where theirs were, and photographs become empty frames, ready for yours.
Whatever was on your desk goes to **Drafts**.

### Explore

The tabs along the top are **The wall**, **Templates**, **Pen pals** and **Tags**. Search as you type, across names, usernames, captions, the words
of public letters, kinds of paper, templates and #tags. Capitals and accents don't matter.
Press **/** anywhere to search.

**Templates** can be browsed by occasion, popular or new. Using one puts a copy on your
desk; the original never changes, and its maker sees that it was used.

![Templates](docs/screenshots/46-templates.jpg)

### Finishing a letter

![What becomes of it](docs/screenshots/44-finish.jpg)

| Choice | Who can read it |
|---|---|
| Send it to somebody | Only them, and you. Now, tomorrow at 8 in the morning, or on a day up to a year away |
| Post it | Everyone: your profile, search, and it's up for the wall |
| Get a link | Anyone with the link. It is never listed or found |
| Share it as a template | Everyone gets the design. Your words, photographs, signature and addresses are taken out, and you choose the starter words |
| Put it in Drafts | Only you |

A letter posted for later can be **called back** until it arrives. Its recipient is told
nothing before then.

### Pen pals

![Finding a pen pal](docs/screenshots/52-penpals.jpg)

**Pen pals** in Explore suggests people by what you have in common, with a few of their
letters to read. **Write a first letter** starts one to them.

Two people become pen pals when each has had a letter from the other. Nothing else does it.

**Under Settings you choose who can write to you:**

| Choice | What happens |
|---|---|
| Everyone | Letters from anybody come straight to you |
| Everyone, but strangers ask first | A first letter from somebody new arrives as a request |
| Only my pen pals | Your pen pals, and anybody you've let in. Nobody new |

**A request** can be opened and read before you decide. **Reply** or **Accept** and they can
write freely; **Decline** and it goes from your letters. They aren't told, their own copy
stays with them, and they can't ask again. Only one request can wait at a time.

**People you've let in**, also in Settings, lists everybody who may write to you without
asking, and **Remove** takes it back. Anybody you followed before the redesign is on that
list, because following used to let them in.

### Letters

![Letters](docs/screenshots/42-letters.jpg)

Sealed letters wait in **To open**, and requests have a tray of their own. Everybody you
write to has a bundle of envelopes tied with ribbon. Breaking the seal is the same one the
editor shows its writer. After that you can turn the letter over, **Keep it** on your shelf,
read its **Plain text**, or **Write back**, which opens the editor already addressed.

![Every letter between two people](docs/screenshots/43-history.jpg)

Open a bundle and every letter between you is laid out on a string, the latest on top, with
**New letter** above them and **Reply** on each of theirs.

### Profile, activity and saving

![A profile](docs/screenshots/45-profile.jpg)

A profile shows somebody's letters, postcards and templates, with their usual paper and hand
on a library card. Your own has three more tabs that nobody else can see: **Activity**,
**Pen pals** and **Saved**, which can be sorted into collections.

![Activity](docs/screenshots/48-activity.jpg)

Activity puts letters you haven't read first, then gathers alike things together ("Inês,
Lucía and 10 others liked your letter"). From a letter or profile's **⋯** menu you can report
or block; blocking hides each of you from the other everywhere.

### On a phone

![The wall on a phone](docs/screenshots/50-phone-wall.jpg)

The boards are laid out again for a narrow screen, not shrunk, and the places move to a bar
along the bottom. Letters on a phone are small; **Plain text** gives their words full size.
