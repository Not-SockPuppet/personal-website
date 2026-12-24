/* =====================================================================
   CONTENT — this is the only file you need to edit.

   - Change text between the "quotes".
   - Keep the commas at the end of each line.
   - Photos go in the images/ folder. See "PHOTOS" below.
   - Save the file and refresh the page to see your change.

   PHOTOS
   Each photo slot names a file in the images/ folder, for example
       image: "portrait.jpg"      is the file      images/portrait.jpg
   To change a photo, save the new one in images/ and write its file name
   here (.jpg, .jpeg, .png and .webp all work). If the ending written here
   does not match the file, or is left off, the page still finds the photo
   by trying each ending in turn, which is a little slower once the site is
   online. Until a photo exists, the slot shows a frame with the file name
   it is waiting for.

   SPECIAL EFFECT
   Wrap a phrase in [[double square brackets]] to cover it with a
   redaction bar that wipes away as the reader scrolls to it.
   ===================================================================== */

window.SITE = {

  /* ---------- Basics ---------- */

  // Your name. The first word is shown upright and the rest in italic.
  name: "Lex Tungkasiri",

  // Shown in the browser tab after your name on the home page, and on the résumé.
  tagline: "Cybersecurity research and development, OSINT, AI and quantum",

  // The full address of this site once it is online, for example "https://www.example.com/".
  // Search engines are told this is the official address. Leave it "" until then.
  siteUrl: "https://lex.tungkasiri.com",

  // Colour palette. One of: "chart", "infrared", "olive", "amber".
  // To preview one without saving, add ?theme=olive to the page address.
  theme: "chart",

  // true = visitors get a small button in the menu bar that steps through the palettes.
  showPaletteSwitch: true,

  /* ---------- Pages ---------- */

  // The site has three pages. Each one lists its sections in the order they appear.
  // Move a name to move the section, or remove it to hide it. The numbers and the
  // menu follow these lists. The section names are:
  //   "projects" (shown as "My work"), "experience", "press", "speaking", "recognition",
  //   "profile" (shown as "About"), "research", "toolkit", "beyond".
  pages: {
    home:       ["projects", "experience", "press", "speaking", "recognition"],   // index.html
    about:      ["profile", "research", "toolkit", "beyond"],                     // about.html
    playground: [],                                                               // playground.html: the effects below
  },

  // The interactive effects, and the pages each one runs on: "home", "about" and
  // "playground". The home page is kept quiet so that the work is what a visitor
  // sees first, and the rest are collected on the Playground page. To move one,
  // change its list. [] turns it off everywhere. The star background and the
  // brackets that follow the pointer are on every page.
  effects: {
    // The fly-through of stars that plays for about two seconds when the page opens.
    hyperdrive:     ["playground"],

    // The solar system: a map of the site. The star is your profile and each planet is
    // one section. Selecting one shows a short summary taken from that section, so
    // there is nothing extra to write.
    solarSystem:    ["playground"],

    // On a mouse or trackpad, a rocket flame trails behind the pointer. The faster the
    // pointer moves, the larger the flame, a bar under the pointer fills from red to
    // green, and a speed figure in "mph" pops up.
    cursorBoosters: ["playground"],

    // A click on an empty part of the page (or a tap, on a phone) throws an asteroid at
    // that spot, which cracks the screen for a few seconds. There are three, then a
    // four-second wait. Clicks on links and buttons are not affected.
    clickAsteroids: ["playground"],

    // Now and then a target drifts across the screen, and hitting it with an asteroid
    // is counted. (Needs clickAsteroids on the same page.)
    targetPractice: ["playground"],

    // Constellations in the background: seven real ones spread down the page, and one
    // hidden one made from your initials that appears when the pointer finds it.
    constellations: ["home", "about", "playground"],

    // The two rows of large moving text ("fields" and the toolkit, below).
    movingText:     ["playground"],

    // The line under your name on the home page that cycles through "roles" below.
    // Use ["home"] to bring it back.
    roleLine:       [],

    // The command console that opens with the / key or the button in the menu bar.
    commandConsole: ["home", "about", "playground"],
  },

  // The "Résumé (PDF)" button in the Contact section. It opens the print window with a
  // one-page résumé put together from this file. false = no button.
  resumeButton: true,

  // The panel behind the eye button in the menu bar. It lists what any website can read
  // from a visitor's browser, read on their own device and sent nowhere. The list
  // itself is filled in automatically; these are the words around it.
  visitorPanel: {
    show: true,
    title: "What this page can see about you",
    intro: "Any website can read the details below from a browser without asking. Each one " +
           "is ordinary, but together they are often enough to tell one browser apart from " +
           "millions of others. That is called browser fingerprinting, and it is one of the " +
           "ways sites recognize a visitor without cookies.",
    note:  "This was read by your own browser when you opened this panel. None of it is " +
           "stored or sent anywhere: this site has no analytics, no cookies, and no server " +
           "code of its own.",
  },

  // Your roles. They are listed in the solar system on the Playground page, and cycle
  // under your name on the home page when roleLine (above) is on.
  roles: [
    "Research and Development",
    "OSINT Investigator",
    "AI and Quantum Research",
    "Conference Speaker",
    "Co-Instructor",
  ],

  // The large moving text on the Playground page.
  fields: [
    "Research and development",
    "Cybersecurity",
    "Open-source intelligence",
    "Artificial intelligence",
    "Quantum computing",
    "Research",
    "Technical education",
  ],

  // The first thing a visitor reads: one sentence that says who you are.
  intro:
    "I’m a high school student working in cybersecurity and open\u2011source intelligence.",   // \u2011 is a hyphen that will not break across lines

  // What you do, as points under that sentence. Each one names where and says what you
  // did, starting with a verb. Two to four read best. Set to [] to leave them out.
  expertise: [
    { title: "Trace Labs",
      text:  "I review what investigators submit on missing-person cases before it goes to law enforcement." },
    { title: "New Jersey Office of Homeland Security and Preparedness",
      text:  "I study deepfakes and social engineering as a cybersecurity intern." },
    { title: "Anakrisis",
      text:  "I built a free, open-source tool for running investigations." },
    { title: "Quantum computing",
      text:  "I wrote quantum algorithms for predicting rare blood cancers as a paid researcher." },
  ],

  status: "Open to research and internship opportunities",

  email: "lex.tungkasiri404@gmail.com",

  // Shown under your name and again in the Contact section.
  // Leave a url as "" until you have it. Remove a line to drop that link.
  links: [
    { label: "GitHub",   url: "https://github.com/Not-SockPuppet" },
    { label: "LinkedIn", url: "https://www.linkedin.com/in/alexander-t-9a2452365/" },
  ],

  // true  = empty photo slots show a frame with the file name they need, and
  //         links without a url show as "add link" reminders.
  // false = empty photo slots and unfinished links are hidden. Switch to false when you are done.
  showEmptyPhotoSlots: false,


  /* ---------- Numbers under your name ---------- */

  stats: [
    { value: "15",        label: "Age when I earned the GIAC GOSI certification" },
    { value: "Top 1%",    label: "Of about 1.8 million active TryHackMe users" },
    { value: "Top 10",    label: "NetWars, Washington, D.C." },
    { value: "HOPE 26",   label: "Conference speaker, New York City, 2026" },
  ],


  /* ---------- Profile ---------- */

  profile: {
    image: "portrait.jpg",             // images/portrait.jpg  (tall photo, 3:4)
    // true  = the portrait sits at the top of the home page, beside the introduction.
    // false = it is left off the home page. The About page shows it either way.
    imageAtTop: true,
    imageCaption: "Portrait",
    // Which part of the photo stays in view when it is cropped to the frame:
    // "left", "center", "right", or percentages such as "80% 40%" (across, down).
    imageFocus: "88% 50%",

    lead:
      "I work in cybersecurity, open-source intelligence, artificial intelligence, " +
      "and quantum computing, and I teach what I learn.",

    paragraphs: [
      "At 15 I earned the [[GIAC Open Source Intelligence (GOSI)]] certification. Today I work on " +
      "[[missing-person cases]] with Trace Labs and on [[cyber threat intelligence]] with the " +
      "New Jersey Office of Homeland Security and Preparedness.",

      "I follow technology that is still at the research stage, and I want to apply it to security.",
    ],

    interests: ["Cybersecurity", "Reading", "Stoicism", "Philosophy", "Emerging technology"],

    // Selecting an interest goes to the part of the site that covers it. Use a section
    // name from "pages" above, or "quote" or "books". Leave one out and it is plain text.
    interestLinks: {
      "Cybersecurity":       "experience",
      "Reading":             "books",
      "Stoicism":            "quote",
      "Philosophy":          "beyond",
      "Emerging technology": "research",
    },
  },


  /* ---------- Experience ---------- */
  // Jobs and roles. Each one is described here and nowhere else on the site.
  // To add one: copy a { ... } block, paste it, and change the text.
  //   text     one sentence on what the role is.
  //   points   what you did, each starting with a verb.
  //   result   one outcome: a number, something that came of it, or where it led.
  //            Leave it "" until you have one. On your own copy an empty result shows a
  //            reminder; on the published site it shows nothing.

  experience: [
    {
      org:  "Trace Labs",
      role: "OSINT Investigator and Intelligence Validation Coach",
      when: "Current",
      text: "Trace Labs is a nonprofit whose volunteers use public information to help find " +
            "missing people. I work on its Global Search Party events.",
      points: [
        "I check what other investigators submit before it goes to law enforcement.",
        "I coach investigators on how to verify a source and what counts as evidence.",
      ],
      result: "",                      // for example: how many submissions or cases you have reviewed
    },
    {
      org:  "New Jersey Office of Homeland Security and Preparedness",
      role: "Advanced Cybersecurity Intern",
      when: "Current",
      text: "I intern with the state\u2019s cybersecurity center, the NJ Cybersecurity and " +
            "Communications Integration Cell.",
      points: [
        "I analyze reports of cyber threats and help with defensive work.",
        "I research how people are tricked online, including experiments with livestreamers and AI-made deepfakes.",
      ],
      result: "",                      // for example: what the deepfake experiments showed, or a report you contributed to
    },
    {
      org:  "Private medtech company",
      role: "Paid Summer Researcher, AI and Quantum",
      when: "",
      text: "I wrote quantum algorithms for predicting long-term rare blood cancers such as " +
            "t\u2011MDS/AML.",          // \u2011 is a hyphen that will not break across lines
      points: [
        "I also researched quantum machine learning, language processing, the types of quantum computer, and patent trends.",
      ],
      result: "",                      // for example: what the research found, or what the company did with it
    },
    {
      org:  "The Pennington School",
      role: "Information Technology Assistant",
      when: "2024 to present",
      text: "I help run the school\u2019s technology.",
      points: [
        "I set up and manage devices and systems.",
        "I look for security weaknesses and test hardware.",
      ],
      result: "",                      // for example: a weakness you found that was fixed
    },
    {
      org:  "High School Cybersecurity Course",
      role: "Co-Instructor",
      when: "",
      text: "I co-taught a cybersecurity course for high school students.",
      points: [
        "I helped write the curriculum.",
        "I ran hands-on labs in penetration testing, open-source intelligence, and packet analysis.",
        "I mentored students in defensive techniques.",
      ],
      result: "",                      // for example: how many students took the course
    },
  ],


  /* ---------- My work ---------- */
  // Things you built, won or wrote. Each one is described here and nowhere else.
  // Each has one photo slot. Leave url as "" for no link.
  //   result   one outcome, as in Experience above.

  projects: [
    {
      title: "Anakrisis",
      kind:  "Open-source OSINT tool",
      text:  "I built and released Anakrisis, a free tool for running open-source investigations. " +
             "It takes an investigation from the mission brief and rules of engagement through " +
             "analysis to a redacted report, and runs on the Model Context Protocol.",
      result: "Released as open source on GitHub.",
      image: "anakrisis.webp",         // images/anakrisis.webp
      url:   "https://github.com/Not-SockPuppet/anakrisis",
      linkText: "See the code",        // the words on the link; leave out for "Open"
    },
    {
      title: "Underwater robot",
      kind:  "Naval Undersea Warfare Center",
      text:  "In the Undersea Technology Apprentice Program, my team built a remotely operated " +
             "underwater vehicle. I wrote the Raspberry Pi code that runs its sensors, motors, " +
             "and cameras.",
      result: "Pictured on the Naval Sea Systems Command website.",
      image: "rov.webp",               // images/rov.webp
      imageFocus: "50% 24%",           // which part of the photo stays in view: across, then down
      image2: "rov-diagram.jpg",       // images/rov-diagram.jpg, the labelled diagram of the vehicle
      image2Alt: "Labelled diagram of the underwater vehicle",
      url:   "https://www.navsea.navy.mil/Media/Images/igphoto/2003789145/",
      linkText: "See it on NAVSEA",
    },
    {
      title: "GIAC challenge coin",
      kind:  "SANS and GIAC, age 15",
      text:  "At 15, my team and I competed in a live investigation: real people, a real company, " +
             "and a real objective. The team photo was taken at the end with our faces blurred, " +
             "which is normal practice in this field.",
      result: "We won, and each of us received a GIAC challenge coin.",
      image: "challenge-coin.webp",    // images/challenge-coin.webp
      imageFocus: "50% 62%",           // keeps both my face and the coin in the frame
      image2: "challenge-coin-team.webp", // a second, smaller photo set into the corner of the first
      image2Alt: "My team holding our challenge coins, faces blurred",
      url:   "",
    },
    {
      title: "Digestive enzymes in microgravity",
      kind:  "NASA Mission Discovery, freshman year",
      text:  "In my freshman year I flew to London for Mission Discovery, a NASA program run with " +
             "ISSET Space. With an international student team, I helped design an experiment on " +
             "how well digestive enzymes work in microgravity, for potential use aboard the " +
             "International Space Station.",
      result: "",                      // for example: how the experiment placed, or who it was presented to
      image: "mission-discovery.jpg",  // images/mission-discovery.jpg
      url:   "",
    },
    {
      title: "Quantum, classical, and hybrid computing",
      kind:  "Research paper",
      text:  "My paper compares quantum computing with current classical computing and with " +
             "hybrid approaches.",
      result: "In the process of being published.",
      image: "paper.svg",              // a drawn illustration; replace with the paper's first page later
      imageAlt: "Illustration: classical, quantum and hybrid computing side by side",
      url:   "",                       // add the link here once it is out
    },
  ],


  /* ---------- Research and development ---------- */
  // Shown on the About page: what you study and where the work is heading.
  // "areas" can hold cards: { title, where, status, text }. It is empty because each
  // piece of work is described once, in My work or Experience.

  research: {
    lead:
      "I study how attacks work, build and test tools, and examine what artificial " +
      "intelligence and quantum computing change about security.",

    areas: [],

    // Where the work is heading.
    directionLead:
      "My goal is to do cybersecurity research and development where emerging " +
      "technology, national security, and data protection meet.",

    pillars: [
      {
        title: "Build new tools",
        text:  "Apply artificial intelligence and quantum computing to build new security tools " +
               "that protect people, organizations, and critical systems from evolving threats.",
      },
      {
        title: "Responsible implementation",
        text:  "Make sure new defensive capabilities are deployed responsibly and securely, " +
               "especially where compromised data has serious real-world consequences.",
      },
      {
        title: "Policy",
        text:  "Work on cybersecurity policy and advocate for stronger data rights, privacy " +
               "protections, and security standards.",
      },
    ],

    // Selecting an industry shows "goal" and one figure with its source. Keep each figure
    // matched to its source, and update both together. An industry written as just
    // "Name" is plain text.
    sectors: [
      {
        name:   "Healthcare",
        goal:   "I want to build tools that help hospitals and clinics protect patient data " +
                "and keep care running during an attack.",
        figure: "$6.64 million",
        stat:   "The average cost of a healthcare data breach in 2026, the highest of any industry.",
        source: "IBM, Cost of a Data Breach Report 2026",
        url:    "https://www.ibm.com/reports/data-breach",
      },
      {
        name:   "Education",
        goal:   "I want to build tools that help schools and universities defend their " +
                "students and staff against attackers.",
        figure: "4,696",
        stat:   "Cyberattacks a week on the average education organization from January to " +
                "July 2026, more than any other sector.",
        source: "Check Point Research, August 2026",
        url:    "https://blog.checkpoint.com/research/back-to-school-cyber-risks-surge-as-education-remains-the-worlds-most-attacked-sector/",
      },
      {
        name:   "Finance",
        goal:   "I want to build tools that help banks and other financial firms protect " +
                "accounts and the systems that move money.",
        figure: "Nearly 1 in 5",
        stat:   "Reported cyber incidents over the past two decades that affected financial firms.",
        source: "International Monetary Fund, Global Financial Stability Report, April 2024",
        url:    "https://www.imf.org/en/Blogs/Articles/2024/04/09/rising-cyber-threats-pose-serious-concerns-for-financial-stability",
      },
      {
        name:   "Defense",
        goal:   "I want to build tools that help the military and the companies that supply " +
                "it keep sensitive information away from attackers.",
        figure: "About 200,000",
        stat:   "Private companies the U.S. Department of Defense relies on, many of which " +
                "store sensitive information on their own systems.",
        source: "U.S. Government Accountability Office, GAO-26-107955, March 2026",
        url:    "https://files.gao.gov/reports/GAO-26-107955/index.html",
      },
    ],
  },

  // A line you like, shown large between sections. Set to null to remove it.
  // "after" is the section it follows, on whichever page that section is.
  quote: {
    text:   "The universe is transformation: life is opinion.",
    source: "Marcus Aurelius, Meditations, Book IV. Translated by George Long.",
    after:  "beyond",
  },


  /* ---------- Recognition ---------- */

  // A row with a "url" opens that page when selected. These go to each organisation's own
  // page; swap in your own profile or badge link where you have one. A row with no url
  // is plain text.
  recognition: [
    { tag: "Certification", title: "GIAC Open Source Intelligence (GOSI)", detail: "Earned at age 15",
      url: "https://www.giac.org/certifications/open-source-intelligence-gosi" },
    { tag: "Competition",   title: "NetWars, Washington, D.C.",            detail: "Top 10 finish",
      url: "https://www.sans.org/cyber-ranges" },
    { tag: "Ranking",       title: "TryHackMe",                            detail: "Top 1% of about 1.8 million active users",
      url: "https://tryhackme.com/" },
    { tag: "Writing",       title: "John Locke Essay Competition",         detail: "Commendation",
      url: "https://www.johnlockeinstitute.com/essay-competition" },
    { tag: "Certification", title: "CompTIA AI Prompt Engineering",        detail: "" },
    { tag: "Certification", title: "CompTIA AI Essentials",                detail: "",
      url: "https://www.comptia.org/en-us/certifications/ai-essentials/" },
    { tag: "Language",      title: "Virtual NSLI-Y Russian Program",       detail: "Accepted, U.S. Department of State",
      url: "https://www.nsliforyouth.org/" },
    { tag: "Coursework",    title: "AI and quantum computing",             detail: "Completed coursework" },
  ],

  /* ---------- Toolkit ---------- */

  toolkit: {
    tools: ["Wireshark", "Kali Linux", "Metasploit", "Sn1per", "Burp Suite", "GitHub", "AWS"],
    areas: ["Network security", "Hardware hacking", "Phishing", "Malware concepts", "Cloud security",
            "OSINT", "Threat intelligence", "Penetration testing", "Packet analysis"],

    // Selecting a tool or an area shows its note. The name here must match the name in
    // the list above exactly. An item with no note is plain text.
    notes: {
      "Wireshark":           "Captures network traffic and shows each packet for inspection.",
      "Kali Linux":          "A Linux system that comes with tools for security testing.",
      "Metasploit":          "A framework for testing whether known vulnerabilities can be exploited.",
      "Sn1per":              "An automated scanner for reconnaissance and finding vulnerabilities.",
      "Burp Suite":          "A toolkit for testing the security of web applications.",
      "GitHub":              "Hosting for code and its version history.",
      "AWS":                 "Amazon Web Services, a cloud computing platform.",
      "Network security":    "Protecting networks and the data that moves across them.",
      "Hardware hacking":    "Testing physical devices and their electronics for weaknesses.",
      "Phishing":            "Messages built to trick people into giving up access or information.",
      "Malware concepts":    "How malicious software works, spreads, and is detected.",
      "Cloud security":      "Protecting data and systems that run on cloud platforms.",
      "OSINT":               "Open-source intelligence: gathering and analyzing publicly available information.",
      "Threat intelligence": "Collecting and analyzing information about attackers and their methods.",
      "Penetration testing": "Authorized attacks on a system to find weaknesses before someone else does.",
      "Packet analysis":     "Reading captured network traffic to work out what happened.",
    },
  },


  /* ---------- Press ---------- */
  // Put a photo or scan of the newspaper at images/press.jpg.
  // Fill in whichever details you have; blank ones are simply not shown.
  // To add a second clipping, copy the { ... } block and use image: "press-2".

  press: [
    {
      image:    "press.webp",          // images/press.webp
      outlet:   "The Montgomery News", // newspaper name
      headline: "17-Year-Old Cybersecurity Genius",
      date:     "November 2026",
      url:      "https://www.themontynews.org/single-post/17-year-old-cybersecurity-genius",
    },
  ],


  /* ---------- Speaking ---------- */
  // Works like Press: a photo, the details, and a link. Blank details are not shown.
  // To add another talk, copy the { ... } block and use a new image name.

  talks: [
    {
      image:    "hope-talk.webp",      // images/hope-talk.webp
      outlet:   "Hackers on Planet Earth (HOPE 26), New York City",   // the event
      headline: "Modern OSINT Tradecraft: Attribution, Analysis, and OpSec",   // the talk
      date:     "August 2026",
      url:      "https://store.2600.com/collections/hope-downloads/products/digital-product-74",
      linkText: "Get the recording",
    },
  ],


  /* ---------- Beyond work ---------- */

  beyond: [
    {
      title: "Volunteering",
      text:  "I volunteer with SAVE, A Friend to Homeless Animals.",
    },
    {
      title: "Russian",
      text:  "I study Russian through the U.S. Department of State's Virtual NSLI-Y program.",
    },
    {
      title: "Reading and philosophy",
      text:  "I read widely, with a particular interest in Stoicism and philosophy.",
    },
  ],

  // Shown as book spines. Selecting a spine opens the book: a picture of its cover, its
  // author, and a line from it.
  //   cover    the picture of the cover. Either a file you put in the images folder, written
  //            as "images/scythe.jpg", or the number of a cover on openlibrary.org (find the
  //            book there, open its cover picture, and the number is in the address).
  //   quote    a line from the book.
  //   source   where in the book the line is from, and whose translation (optional).
  //   url      where "Find this book" goes (optional; otherwise a search on openlibrary.org).
  // Leave cover out and a plain cover in the spine's colour is shown. Leave quote out and
  // there is no quote. A book can also be written as just "Title". Set to [] to hide the shelf.
  books: [
    { title: "Meditations", author: "Marcus Aurelius", cover: "images/book-meditations.jpg",
      quote:  "The best way of avenging thyself is not to become like the wrong-doer.",
      source: "Book VI. Translated by George Long." },
    { title: "Crime and Punishment", author: "Fyodor Dostoevsky", cover: "images/book-crime-and-punishment.jpg",
      quote:  "Pain and suffering are always inevitable for a large intelligence and a deep heart.",
      source: "Part III, chapter 5. Translated by Constance Garnett." },
    { title: "War and Peace", author: "Leo Tolstoy", cover: "images/book-war-and-peace.jpg",
      quote:  "There is nothing stronger than those two: patience and time, they will do it all.",
      source: "Kutuzov, in Book Ten, chapter 16. Translated by Louise and Aylmer Maude." },
    { title: "The Prince", author: "Niccol\u00F2 Machiavelli", cover: "images/book-the-prince.jpg",
      quote:  "It is much safer to be feared than loved, when, of the two, either must be dispensed with.",
      source: "Chapter XVII. Translated by W. K. Marriott." },
    { title: "Scythe", author: "Neal Shusterman", cover: "images/book-scythe.jpg",
      quote:  "Hope in the shadow of fear is the world's most powerful motivator.",
      source: "Chapter 1." },
    { title: "Can't Hurt Me", author: "David Goggins", cover: "images/book-cant-hurt-me.jpg",
      quote:  "Denial is the ultimate comfort zone.",
      source: "Introduction." },
  ],

  // Photo gallery. The page looks for images/gallery-01.jpg, gallery-02.jpg, and so on,
  // up to the number of slots below. Captions are optional.
  gallery: {
    slots: 0,                          // 0 hides the gallery; raise it to bring the gallery back
    captions: {
      1: "",
      2: "",
      3: "",
      4: "",
      5: "",
      6: "",
    },
  },


  /* ---------- Playground page ---------- */
  // The page that collects the interactive effects. Each item is a card that says what
  // the effect is and how to try it.
  //   needs    the effect from "effects" above that the card describes. If that effect
  //            is not on for the Playground page, the card is left out.
  //   try      adds a button: "warp" plays the fly-through, "console" opens the console,
  //            "seen" opens the visitor panel, "palette" changes the colors.
  //   to       adds a link down the page: "system" is the solar system.

  playground: {
    title: "Playground",
    intro: "These are the interactive parts of this site, made in plain JavaScript and WebGL " +
           "with no libraries. They are kept on this page so that the home page stays about the work.",
    items: [
      { title: "Fly-through", needs: "hyperdrive",
        text:  "A flight through the stars that plays when this page opens.",
        try: "warp", tryLabel: "Play it again" },
      { title: "Solar system", needs: "solarSystem",
        text:  "A map of this site. The star is the profile and each planet is one section. Select one to see what it covers.",
        to: "system", toLabel: "Go to the map" },
      { title: "Rocket pointer", needs: "cursorBoosters",
        text:  "Move the pointer quickly. A flame trails behind it, a bar fills from red to green, and the speed is shown in mph. Mouse or trackpad only." },
      { title: "Asteroids", needs: "clickAsteroids",
        text:  "Click or tap an empty part of the page to throw an asteroid. There are three, then a four-second wait. A target drifts across now and then, and hits count toward four ranks." },
      { title: "Constellations", needs: "constellations",
        text:  "Seven constellations are spread down the background. Point at one, or tap it, to see its name. One more is hidden near the end of the page." },
      { title: "Command console", needs: "commandConsole",
        text:  "A small terminal. Press the / key or use the button, then type help for the list of commands.",
        try: "console", tryLabel: "Open the console" },
      { title: "What this page can see",
        text:  "A list of what any website can read from your browser without asking. It is read on your device and sent nowhere.",
        try: "seen", tryLabel: "Open the list" },
      { title: "Color palettes",
        text:  "Four palettes: chart, infrared, olive and amber. The choice lasts for this visit.",
        try: "palette", tryLabel: "Change the palette" },
    ],
  },


  /* ---------- Contact ---------- */

  contact: {
    text: "I am open to research, internships, and collaboration.",
  },

};
