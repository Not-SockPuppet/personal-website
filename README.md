# Personal website

A static personal site with three pages. There is no build step and nothing to install.
Open `index.html` in a browser and it works.

| Page | File | What is on it |
|---|---|---|
| Home | `index.html` | Who you are, then the proof: My work, Experience, Press, Speaking, Recognition |
| About | `about.html` | Profile, research and development goals, toolkit, life outside work, the bookshelf and the quote |
| Playground | `playground.html` | The interactive effects, each with a card that says how to try it |

The home page is kept quiet on purpose: the star background and the brackets that follow
the pointer, and nothing else that moves by itself. The other effects are on the
Playground page. Both choices are settings in `content.js` (`pages` and `effects`).

## What you edit

| To change | Edit |
|---|---|
| Any text, link, or list on the page | `content.js` |
| Which sections are on which page, and their order | `content.js` (`pages`) |
| Which effects run on which page | `content.js` (`effects`) |
| The colour palette | `content.js` (`theme`) |
| Photos | Add files to the `images/` folder |
| The text and picture shown in link previews (iMessage, LinkedIn, Slack) | The `<title>` and `<meta>` lines at the top of `index.html`, `about.html` and `playground.html`, and `og-image.png` |

You should not need to touch `css/style.css` or anything in the `js` folder.

### Text

Open `content.js` in any text editor. Change the words between the quotation marks,
keep the comma at the end of each line, save, and refresh the browser.

To add a job, project, or award, copy one `{ ... }` block in that list, paste it
below, and change the text.

If the page shows "content.js could not be read", there is a typing mistake in the
file, usually a missing comma or quotation mark. Undo the last change.

The top of the page is built from four settings:

| Setting | What it is |
|---|---|
| `intro` | One sentence in large type under your name that says who you are. Keep it to one sentence. |
| `expertise` | The points under that sentence: where, and what you did, starting with a verb. Each has a `title` and one line of `text`. Two to four read best. `[]` leaves them out. |
| `stats` | The four figures along the bottom of the first screen. |
| `profile.imageAtTop` | `true` puts the portrait beside the introduction at the top of the home page. `false` leaves it off the home page. The About page shows it either way. |

The résumé button prints the introduction and the expertise points as well.

### Results

Every entry in `experience` and `projects` has a `result`: one outcome, such as a number,
what came of the work, or a link. It is shown under the entry with the label "Result".

```js
result: "Released as open source on GitHub.",
```

Leave it `""` until you have one. While `showEmptyPhotoSlots` is `true` (your own copy),
an empty result shows the reminder "Add one in content.js", so you can see which are
missing. On the published copy an empty result shows nothing.

Each job and each project is described once: a role goes in `experience`, something you
built, won or wrote goes in `projects`, and nothing is in both.

### Photos

Save a photo in `images/` and write its file name in `content.js`, for example
`image: "portrait.jpg"`. Any of `.jpg`, `.jpeg`, `.png`, or `.webp` works. If the
ending in `content.js` does not match the file, or is left off, the page still finds
the photo by trying each ending in turn. Writing the exact file name avoids those
extra attempts, which show up as failed requests once the site is online.

| File name (before the ending) | Where it appears | Shape |
|---|---|---|
| `portrait` | Top of the home page, and the About page | Tall, 3:4 |
| `anakrisis` | Projects: Anakrisis | Wide, 4:3 |
| `hope-talk` | Speaking section, the photo from your talk | Any shape, shown whole |
| `rov` | Projects: underwater vehicle | Wide, 4:3 |
| `mission-discovery` | Projects: NASA Mission Discovery | Wide, 4:3 |
| `paper` | Projects: research paper | Wide, 4:3 |
| `press` | Press section, the newspaper clipping | Any shape, shown whole |
| `gallery-01`, `gallery-02`, ... | Gallery | Tall, 4:5 |

Photos are cropped to fill their frame, so the shape does not have to be exact.
Visitors can select any photo to view it at full size, uncropped. That is how the
newspaper clipping can be read.

Until a photo exists, its slot shows a frame with the file name it is waiting for.
A link with no `url` yet shows as an "add link" reminder in the same way.
When you have finished, set `showEmptyPhotoSlots: false` in `content.js` and the
remaining empty slots and reminders disappear. A Press section with no
photo and no text is hidden along with its menu link.

To add a photo slot to something new, give it an `image:` name in `content.js`.
To add more gallery photos, raise `gallery.slots`.

The page looks for each photo by trying the file types in turn, so every slot
without a photo shows up as a few "file not found" lines in the browser's developer
console. They are harmless. To remove them, delete the `image:` line of any slot you
will not use and set `gallery.slots` to the number of gallery photos you have.

**Before publishing photos:**

- Phone photos usually record the location where they were taken. Remove it first.
  In the Photos app, use File > Export and untick "Location information".
- Phone photos are several megabytes each, which makes the page slow to load.
  Double-click `shrink-photos.command` to shrink every photo in `images/` that is
  larger than 2000 pixels on its longest side. Smaller photos are left alone. It
  changes the files in `images/`, so keep your originals somewhere else.

- iPhone `.heic` files do not display in most browsers. Export them as JPG.

### Pages and section order

`pages` in `content.js` says which sections are on each page, in order:

```js
pages: {
  home:       ["projects", "experience", "press", "speaking", "recognition"],
  about:      ["profile", "research", "toolkit", "beyond"],
  playground: [],
},
```

Move a name to move that section, within a page or to another page. Remove a name to
hide it. The section numbers, the menu, the solar system and the console all update to
match. `"projects"` is shown as "My work" and `"profile"` as "About".
`quote.after` sets which section the large quote follows; it appears on whichever page
that section is on.

The menu is the same on every page: the sections of the home page, then About and
Playground. The name in the top corner leads back to the home page.

The three `.html` files share the same body. If you change the menu bar, the footer or
a section's layout by hand in one of them, make the same change in the other two.

### Colours

`theme` in `content.js` picks the palette. Each one keeps the dark background and
uses three colours with fixed jobs: a resting colour for labels and your surname,
an active colour for hover and lock-on, and a quiet third colour for small labels.
The stars, the nebula and the planets are coloured from the same palette.

| `theme` | Looks like |
|---|---|
| `"chart"` | Blue-black with ice blue, sage green and coral. The default. |
| `"infrared"` | Warm black with vermilion, cold steel blue and a pale peach. |
| `"olive"` | Green-black with pale olive, olive drab and signal orange. |
| `"amber"` | The first version of the site: black, gold and orange. |

To compare them without saving anything, add `?theme=olive` (or another name) to
the page address. To change a colour, edit the palette at the top of
`css/style.css`. The background and the solar system read their colours from there too.

### Effects you control from `content.js`

- Wrap a phrase in `[[double square brackets]]` to cover it with a bar that wipes
  away when the reader scrolls to it.
- `quote` is the large line between sections. Set it to `null` to remove it.
- `effects` lists, for each effect, the pages it runs on: `"home"`, `"about"` and
  `"playground"`. `[]` turns an effect off everywhere.

  ```js
  effects: {
    hyperdrive:     ["playground"],   // the fly-through of stars when the page opens
    solarSystem:    ["playground"],   // the map of the site
    cursorBoosters: ["playground"],   // the flame behind the pointer, the speed bar and the mph figure
    clickAsteroids: ["playground"],   // asteroids thrown by a click or a tap
    targetPractice: ["playground"],   // targets that drift across for the asteroids
    constellations: ["home", "about", "playground"],
    movingText:     ["playground"],   // the two rows of large moving text ("fields" and the toolkit)
    roleLine:       [],               // "roles" cycling under your name on the home page
    commandConsole: ["home", "about", "playground"],
  },
  ```

  For example, `hyperdrive: ["home", "playground"]` plays the fly-through before your
  name on the home page as well.
- `playground` holds the Playground page's heading, its introduction and its cards. A card
  with `needs` is left out when that effect is not on for the Playground page.
- `visitorPanel: { show: false }` removes the "What this page can see about you" panel.
  Its heading and two paragraphs are in `visitorPanel` too.
- `resumeButton: false` removes the résumé button.
- In `research.areas`, a `status` of "Active" or "Ongoing" is shown in the active colour.

## Putting it online

The site is plain files, so any static host works and all of these are free:

- **Netlify Drop**: go to https://app.netlify.com/drop and drag this folder in.
- **GitHub Pages**: create a repository, upload this folder, then Settings > Pages >
  deploy from branch.
- **Cloudflare Pages**: create a project and upload this folder.

All three let you attach your own domain.

File names are case-sensitive once the site is online, so keep photo names in
lower case, as listed above.

Upload all three `.html` files with the `css`, `js`, `fonts` and `images` folders,
`content.js` and `og-image.png`. The folder `images/not-used` holds pictures that no
page uses now (the NJOHSP seal and the medtech drawing); it does not need uploading.

**When you upload a changed version later:** open `index.html`, `about.html` and
`playground.html`, and in each one find the ten places that say `?v=2026-12-24a` (the
stylesheet line near the top and the script lines at the bottom), and change that text
to anything new, such as the date. Use the same text in all three files. Browsers keep a saved
copy of those files, and the new text makes them fetch the new ones. Without it, a
returning visitor can see the new page with the old design for a while.

**After it is online, do two things:**

1. In `content.js`, set `siteUrl` to the full address of the site, for example
   `"https://www.example.com/"`. The page then tells search engines that this is its
   official address.
2. In each of the three `.html` files, find the two lines with `og:image` and `twitter:image`, and change
   `og-image.png` to the full address, for example `https://your-address/og-image.png`.
   Services that show a preview of a link (messaging apps, LinkedIn) read these lines
   without running the page, and most only show the picture when the address is full.

The picture itself carries your name, so if your name or palette changes, ask for it
to be regenerated. Its source is kept at `../og-card-source.html`, outside this folder
so it is not uploaded.

## Getting found in a search for your name

What the site already does:

- Your name is in the page title, the description, the main heading and the picture
  shown in link previews. The heading is written in `index.html` itself, so it is there
  even for a reader that does not run scripts.
- The page describes you to search engines in the form they read (schema.org, as
  JSON-LD): your name, what you work on, the organisations you are with now, your
  recognition, your press and talks, and your other profiles. It is built from
  `content.js` when the page opens, so it stays in step with the text. It does not
  include your email address or your age.
- The links to your profiles are marked as yours (`rel="me"`).

What only you can do, in rough order of effect:

1. Put the site online and set `siteUrl` (above). An address with your name in it
   helps most, for example a domain such as `lextungkasiri.com`.
2. Add the site to Google Search Console (https://search.google.com/search-console),
   then use "URL inspection" and "Request indexing". Bing has the same at
   https://www.bing.com/webmasters. Without this, a new site can take weeks to appear.
3. Link to the site from every profile you have: the website field on LinkedIn and
   GitHub, TryHackMe, and conference speaker pages. Ask the outlets that wrote about
   you whether they can add a link. Links from other sites are the main thing search
   engines use to decide that a page is the one about you.
4. Use the same name everywhere. The site says "Lex Tungkasiri"; a profile under a
   different name or a handle is harder for a search engine to connect to it. Putting
   the full name in the name field of each profile is enough.
5. Check the structured data once with https://search.google.com/test/rich-results
   after the site is online.

## Why this is a static site and not a CMS

A content management system adds a login page, a database, a server, and regular
security updates. That is worth it when several people publish often. This site has
one author and changes a few times a year, so those parts would only add cost and
attack surface.

A static site has no login and no database, loads fast, and is free to host.
`content.js` gives the main convenience of a CMS: all the text is in one place,
separate from the code.

If you later want to publish articles regularly, link to a writing platform from
the `links` list, or add a Git-based CMS such as Decap. Neither needs a rebuild.

## How it behaves

- **Background**: space. A WebGL shader draws three layers of stars at different
  depths and a faint nebula. Scrolling moves the layers at different speeds, a fast
  scroll draws the stars out into short lines, the stars brighten around the pointer,
  and a click sends out a ring. The stars do not flicker. Its resolution drops
  automatically on slow devices, it draws only a few frames a second when nothing is
  moving, and it stops while the tab is hidden. To keep it cheap, the nebula is drawn
  separately at a third of the size and at most ten times a second, since it is soft
  and changes slowly; the stars are drawn over it at full sharpness. On very large
  screens the drawing is capped at about 3.4 million pixels.
- **Fly-through**: when the Playground page opens, the stars rush past for about two
  seconds and then the page appears. Any key, click, tap or scroll ends it early, and there
  is a "Skip intro" button. Refreshing the page plays it again and returns to the top,
  wherever the page was. It does not play on a first visit to a section link, when
  coming back with the Back button, when motion is paused or reduced, or without
  WebGL. Turn it off with `hyperdrive: []` under `effects` in `content.js`.
- **Solar system**: on the Playground page, a map of the site. The star is your profile
  and each planet is one section, in the order of `pages`. Selecting one shows a
  short summary in the panel beside it and a link to that section; the arrows step
  through them in order. The summaries are taken from what is already in `content.js`
  (your lead sentence and roles, the research statement, the names of your projects,
  employers, awards and tools), so there is nothing extra to write and nothing to
  keep in step. The planets hold still while the mouse is over them, and while motion
  is paused or reduced. Hide it with `solarSystem: []` under `effects`.
- **Tracking reticle**: on a mouse or trackpad, four corner brackets follow the
  pointer with a position readout. Over a link or a button they move out to frame it
  and the readout names it. They only lock onto things that respond to a click, and a
  click makes them close in and flash. The normal cursor stays visible. It is off on
  touch screens and with reduced motion.
- **Cursor booster**: on a mouse or trackpad, a rocket flame trails behind the pointer
  while it moves and follows the path it took. The faster the pointer moves, the wider
  and longer the flame gets. It passes through five stages on the way up, and at each
  one there is a ring and a burst of sparks. A slow, careful movement shows none.
  - **Speed bar**: under the reticle's readout is a bar of ten segments that fills
    from red through orange and yellow to green as the pointer speeds up. The highest
    segment reached stays lit for a moment before it drops back.
  - **Speed figure**: the readout shows the speed as `128 MPH`. This is a made-up
    scale (ten pixels a second is one "mph"), not a real measurement. When the
    pointer speeds up, the gain pops up beside it, for example `+170 MPH`, and when it
    stops after beating the fastest speed so far it shows `TOP 172 MPH`.
  - **Saved record**: the fastest speed is kept in the visitor's own browser, so it is
    still there on the next visit. Beating a record from an earlier visit shows
    `RECORD 240 MPH` instead of `TOP`.
  - All of it is off on touch screens, with reduced motion, and while motion is
    paused. Turn it off with `cursorBoosters: []` under `effects`. The numbers to adjust are at
    the top of `js/boost.js`: `STEPS` (the speed of each stage; the flame lights at
    the first), `FULL` (the speed that fills the bar and gives the largest flame),
    `GAIN` (the smallest gain that pops up) and `RECORD` (the lowest speed that
    counts as a top speed).
- **Click asteroids**: a click on an empty part of the page throws an asteroid at
  that spot. It takes half a second to fly in, breaks into pieces, and leaves cracks
  across the screen that fade away after about three seconds. The background jolts
  slightly at the hit.
  - On a phone or tablet a short tap does the same. A swipe to scroll throws nothing,
    and neither does a tap that is held or that moves. The three rocks and the wait
    are shown in the bottom left corner, and only while there is something to show.
  - There are three asteroids, shown as three small rocks under the reticle's
    readout. Once all three are thrown there is a four-second wait: the rocks refill
    from left to right and the seconds left are shown beside them (`RELOAD 2.4S`). A
    click during the wait throws nothing and the rocks flash. If only one or two were
    thrown, they come back by themselves four seconds after the last throw.
  - A click on a link or a button does what it always did and throws nothing, and
    the rocks are hidden while the reticle is locked on one. Dragging to select text
    throws nothing either.
  - It is off with reduced motion and while motion is paused. Turn it off with
    `clickAsteroids: []` under `effects`. The numbers to adjust are at the top of `js/impact.js`:
    `MAXA` (how many), `COOL` (the wait in seconds), `FLY` (how long an asteroid takes
    to arrive; raise it to slow them down), `HOLD` and `FADE` (how long the cracks stay
    and how long they take to fade).
- **Target practice**: every so often a small diamond-shaped target drifts across the
  screen. An asteroid that lands on it breaks it apart and counts as a hit. Because an
  asteroid takes half a second to arrive, the target has moved on by then: a small
  cross ahead of the target marks where it will be, and that is the place to click.
  - While a target is up, each throw counts as a shot. The readout shows the count and
    the accuracy, for example `HITS 3/5  60%`. The totals are kept in the visitor's
    browser, so they carry on from one visit to the next.
  - One target is up at a time. The first comes about nine seconds after the page
    opens. After a hit the next comes in 6 to 11 seconds; after a miss, 16 to 28
    seconds. None appear while a panel or the menu is open, or while motion is paused
    or reduced.
  - **Ranks**: the total number of hits earns four ranks, each marked with a larger
    display than the one before, with the name of the rank shown across the screen.

    | Hits | Rank | What plays |
    |---|---|---|
    | 5 | Marksman | rings spreading from the hit and a burst of sparks |
    | 10 | Sharpshooter | the same, plus rays out to the edges of the screen, and every constellation lights up |
    | 15 | Expert | the same, plus a meteor shower |
    | 25 | Distinguished | all of it, with a longer meteor shower and a run of bursts across the sky |

    25 is the last. After a hit, the note beside the target says how many hits the
    next rank needs. The names are the United States Army's marksmanship grades. In the
    console, `stats` shows the rank, and `rank 3` (any number from 1 to 4) plays that
    rank's display without changing the score, which is the quick way to see them.
  - Turn it off with `targetPractice: []` under `effects`. The numbers are at the top of
    `js/impact.js`: `TGT_FIRST`, `TGT_GAP` and `TGT_NEXT` (the waits between targets),
    `TGT_R` (how close a hit has to be, in pixels) and `RANKS` (the hits each rank
    needs, and its name).
- **Constellations**: seven constellations are drawn among the background stars and
  spread down the length of the page, so different ones are in view as you scroll:
  Ursa Major, Cassiopeia, Orion, Cygnus, Leo, Scorpius and Lyra. Their lines are
  faint. Pointing at one (or tapping it on a touch screen) brightens it and shows its
  name underneath. The shapes are simplified drawings, not a star chart, and they are
  placed to suit the page, not where they sit in the real sky.
  - **The hidden one**: near the end of the page, on the right, is one more group of
    stars with no lines. Pointing at it or tapping it draws the lines in, and they
    spell your initials; the name underneath is your full name. Once found it stays
    drawn on later visits in that browser. The initials come from `name` in
    `content.js`.
  - They are part of the same drawing as the stars, so they add no measurable work.
    Remove them with `constellations: []` under `effects`. The shapes are the `SKY` list near the
    top of `js/field.js`.
- **What this page can see about you**: the eye button in the menu bar (and a link at
  the foot of the page, and a button in the phone menu) opens a panel that lists what
  any website can read from a visitor's browser without asking: the browser and
  system, screen size, time zone, languages, processor threads, graphics chip, display
  settings, and so on. A second list says what a page cannot see by itself (the IP
  address, exact location, camera and microphone). The details are read by the
  visitor's own browser when the panel opens and are shown only to them. Nothing is
  stored or sent. Browsers report different things, so the list is shorter in Safari
  and Firefox than in Chrome. The heading and the two paragraphs are in `visitorPanel`
  in `content.js`; `visitorPanel: { show: false }` removes the panel.
- **Command console**: pressing `/` or the backtick key, or the `>_` button in the menu
  bar, opens a small command line at the bottom of the screen. Esc closes it. Tab
  completes a command and the up arrow brings back the last one. The commands:

  | Command | What it does |
  |---|---|
  | `help` | lists the commands |
  | `ls` | lists the sections of the page |
  | `goto <section>` | scrolls to a section, for example `goto research` (the first letters are enough) |
  | `whoami` | one line of what the page can see about the visitor |
  | `scan` | opens the "What this page can see about you" panel |
  | `theme <name>` | switches palette: `chart`, `infrared`, `olive` or `amber` |
  | `pause`, `play` | stops and restarts the motion |
  | `stats` | top speed, target hits and constellations found |
  | `sky` | lists the constellations |
  | `fire` | throws an asteroid at the middle of the screen |
  | `warp` | plays the fly-through again |
  | `resume` | opens the print window with the one-page résumé |
  | `contact`, `about` | the email address and links; a short description of the site |
  | `reset` | clears the saved top speed, target count (and rank) and hidden constellation |
  | `rank <1 to 4>` | not listed by `help`: plays the display for that rank |
  | `clear`, `exit` | empties the console; closes it |

  Remove it with `commandConsole: []` under `effects`. The commands are the `COMMANDS` list in
  `js/console.js`.
- **Résumé (PDF)**: the button beside the email address opens the browser's print
  window with a one-page résumé in place of the page. Choosing "Save as PDF" as the
  printer saves it as a file. The résumé is put together from `content.js` at that
  moment (name, tagline, contact details, introduction, experience, projects,
  recognition, press and speaking, tools and areas), so it never falls out of step
  with the site. The type shrinks a little, if needed, to keep it to one page; with a
  lot more content it will run onto a second. Adding `?print=resume` to the page
  address opens the print window straight away, which makes a link to the résumé.
  Remove the button with `resumeButton: false`.
- **What is saved in the browser**: three things, in the visitor's own browser storage
  and nowhere else: the top speed (`pw.topSpeed`), the target hits and shots
  (`pw.targets`, which also decides the rank) and whether the hidden constellation was found (`pw.sky`). They are
  not cookies, they are never sent anywhere, and the console's `reset` clears them.
- **Click actions**: an interest in the profile jumps to the part of the page that
  covers it (`interestLinks`), a tool or an area shows a short note (`toolkit.notes`),
  a book opens with its cover and a line from it (`books`, see Bookshelf below), an industry shows what
  you want to build for it and one figure with its source (`research.sectors`), and a
  recognition row with a `url` opens that page. Leave the note, link or url out and the item is plain
  text that the reticle ignores. These all work by tap and by keyboard too.
- **Bookshelf**: each book on the shelf opens a panel with a picture of its cover, its
  author, a line from the book with where it is from, and a link to look the book up.
  Previous and Next (or the left and right arrow keys) step through the shelf, and
  Esc closes the panel.
  - To show that the books can be opened, the books rise one after another when the
    shelf first comes into view, a pointer rests on one of them until a book has been
    opened, and the line under the shelf says "Click a book to open it" ("Tap" on a
    touch screen).
  - Each book in `books` in `content.js` has a `cover`, a `quote` and a `source`.
    `cover` is either a picture you put in the `images` folder, written as
    `"images/scythe.jpg"`, or the number of a cover on openlibrary.org. With a number,
    the picture is loaded from Open Library at the moment the book is opened, so the
    visitor's browser contacts openlibrary.org; with a file in `images` it does not.
    Without a cover, or if the picture fails to load, a plain cover in the spine's
    colour is shown with the title and author.
    The six covers that come with the site are saved in `images` as
    `book-meditations.jpg`, `book-scythe.jpg` and so on, so nothing is loaded from
    Open Library unless you add a book by number.
  - To find a cover number: search for the book on openlibrary.org, open the edition
    you want, and select its cover. The address of the picture ends in a number
    followed by `-L.jpg`; that number is the one to use.
  - The four older books are quoted from translations that are out of copyright
    (George Long, Constance Garnett, Louise and Aylmer Maude, W. K. Marriott), and each
    line was checked against the text on Project Gutenberg. The two recent books each
    have one short line. Check a quote against your own copy before changing it:
    many of the lines passed around online as quotes are not in the books.
- **Projects**: on a desktop, scrolling down moves the project cards sideways. On
  touch screens the row is swiped instead.
- **Side ruler**: a scale down the right edge of every screen size. The small ticks
  are the scale, the longer ones mark where each section starts, and a bright marker
  with a 0 to 100 reading follows the scroll; the ticks next to it lengthen as it
  passes. On a wide screen with a mouse or trackpad, select a section tick to jump
  there. On phones and tablets it is narrower and cannot be touched, so it never gets
  in the way of a swipe. It replaces the thin bar that used to run across the top.
- **Pause button**: the two-bar button in the menu bar stops everything that moves by
  itself: the background, the planets, the moving text, and the role line under your name.
  It also turns off the flame behind the pointer, the click asteroids and the targets.
  Accessibility rules require this for motion that starts on its own and keeps going.
  The choice lasts for the visit.
- **Palette button**: the three-circle button next to it steps through the four
  palettes. Set `showPaletteSwitch: false` in `content.js` to remove it.
- **Keyboard**: pressing Tab moves the tracking brackets onto whatever has focus, so
  the focused control is always obvious.
- **Date-time group**: the code next to "Portfolio" at the top is the current time
  written the military way: day, time in UTC, month, year. `280109Z NOV 26` is the
  28th, 01:09 UTC, November 2026.
- **Photos**: a scan line passes down each photo once when it first appears.
- **Printing**: printing the page, or saving it as a PDF, switches to dark text on
  white and lays everything out for paper. (The résumé button prints a separate
  one-page version.)
- **Reduced motion**: visitors who have "reduce motion" switched on in their
  system settings get a still background and still planets, no fly-through, no flame
  behind the pointer, no click asteroids or targets, a plain grid of projects, and no
  moving text. The constellations, the panel, the console and the résumé button still work. Add `?motion=reduce` to the address to see that version.
- **No WebGL**: the page falls back to a plain dark background with no fly-through.
  Everything else works, including the solar system.
- **Fonts** are kept in the `fonts/` folder, so the page does not contact Google or any
  other site for them. With the covers saved in `images/`, the page loads nothing from
  another site. (A book cover given as a number is the one exception: it is loaded from
  Open Library when that book is opened.) There is no analytics and there are no cookies.

### Fonts and licences

The site uses three typefaces. All three are published under the SIL Open Font
License 1.1, which allows use on any website, personal or commercial, with no fee and
no credit line required.

| Typeface | Used for | Licence |
|---|---|---|
| Source Serif 4 (Adobe) | Your name, headings, the figures | SIL Open Font License 1.1 |
| Geist (Vercel) | Body text | SIL Open Font License 1.1 |
| Geist Mono (Vercel) | Small labels | SIL Open Font License 1.1 |

The font files are in `fonts/` (eight `.woff2` files, about 550 KB together), set up at
the top of `css/style.css`. Each typeface has a "latin" file, which covers English and
Western European text, and a "latin-ext" file that a browser fetches only if a character
outside that set appears. The three `LICENSE-*.txt` files in that folder are the licence
texts. The licence asks that they stay with the font files, so upload the whole folder.

The other font names in `css/style.css` (Georgia, Menlo and so on) are only fallbacks:
the page asks for a font already on the visitor's device and never sends those files.

Type rules the site follows, so text stays readable:

- No text is smaller than 13px, and body text is 17px.
- No weight is lighter than regular (400). Body text is 450 and headings are 500 or more.
- All text has a contrast of at least 4.5 to 1 against the background (3 to 1 for large headings).

The pictures are a separate matter from the fonts. Your own photos are yours. The six
book covers in `images/book-*.jpg` and any press clipping are other people's artwork.
Showing a cover to identify a book is common practice, but it is not covered by an open
licence. To remove a cover, delete its `cover:` line in `content.js`; the book then shows
a plain cover with the title.

## Files

```
index.html        the home page
sitemap.xml       the list of pages for search engines; it has the site address in it
robots.txt        tells search engines they may read the site and where the sitemap is
googlec6327516a926a63e.html   proves to Google Search Console that the site is yours; upload it beside index.html and do not rename or edit it
about.html        the About page (same body as index.html)
playground.html   the Playground page (same body as index.html)
content.js        all text, links, and photo names   <- edit this
images/           your photos                        <- add files here
css/style.css     design
fonts/            the three typefaces and their licence texts
js/page.js        works out which page this is and applies its sections and effects
js/site.js        builds the page, the résumé, and runs the effects
js/field.js       the background: stars, nebula, constellations and the fly-through
js/system.js      draws the solar system
js/boost.js       the flame behind the pointer and the speed figures
js/impact.js      the asteroids thrown by a click or tap, the cracks, and target practice
js/seen.js        the "What this page can see about you" panel
js/console.js     the command console
og-image.png      the picture shown in link previews
shrink-photos.command   double-click to shrink large photos
```

The previous version of the site is kept in `../personal-website-old/`.
