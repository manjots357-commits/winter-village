/**
 * WINTER VILLAGE — site content: settings, stops, events, gifts,
 * gallery, prize draw and FAQ.
 */

export const SITE = {
  name: 'Winter Village',
  /** IANA timezone used by the countdown and the advent calendar. */
  timezone: 'Asia/Kolkata',
  /**
   * Inbox for notes, ticket requests and gift orders. Visitors' requests
   * open in their own email app addressed here. The contact block, ticket
   * requests and checkout stay hidden until this is set.
   */
  contactEmail: '',
};

/* ── Village guide (section 04) ─────────────────────────────── */
export const STOPS = [
  {
    id: 'tree-square',
    name: 'Tree Square',
    kicker: 'The heart of the village',
    icon: 'tree',
    // position on the illustrated map, in % of the map box
    x: 50, y: 40,
    hours: 'Lights on from 5:30 pm, every evening',
    body: 'Every path in the village bends toward the great fir. Its 2,400 lanterns rise in a slow spiral, and when the bells ring at the top of each hour, the whole square goes quiet to watch them breathe.',
    highlights: ['Hourly lantern breath at :00', 'Wish ribbons on the lower boughs', 'Carol circle on the stone steps'],
  },
  {
    id: 'cookie-cottage',
    name: 'Cookie Cottage',
    kicker: 'Warm ovens since dusk',
    icon: 'cookie',
    x: 24, y: 58,
    hours: 'Ovens open 4 pm – 10 pm',
    body: 'A crooked cottage that smells of cardamom, jaggery and brown butter. Roll your own gingerbread star, ice it at the long oak table, and carry it out still warm in a paper sleeve.',
    highlights: ['Decorate-your-own gingerbread', 'Saffron milk & spiced cocoa', 'Eggless tray every night'],
  },
  {
    id: 'gift-market',
    name: 'Gift Market',
    kicker: 'Lanterns, wool and wood',
    icon: 'gift',
    x: 76, y: 60,
    hours: 'Stalls open 3 pm – 11 pm',
    body: 'Thirty little stalls under a canopy of fairy lights — hand-turned wooden toys, block-printed wraps, beeswax candles and lanterns made by the people who sell them.',
    highlights: ['Makers at every stall', 'Free gift wrapping corner', 'Quiet hour 3 – 4 pm'],
  },
  {
    id: 'ice-rink',
    name: 'Ice Rink',
    kicker: 'Glide under the lanterns',
    icon: 'skate',
    x: 30, y: 24,
    hours: 'Sessions every 45 min, 4 pm – 10 pm',
    body: 'A small round rink ringed with pine boughs. First-time skaters get a penguin helper to lean on, and the last session of the night is skated by lantern light alone.',
    highlights: ['Penguin helpers for little ones', 'Skate hire included', 'Lantern skate at 9:15 pm'],
  },
  {
    id: 'santas-workshop',
    name: 'Santa’s Workshop',
    kicker: 'Where the hammers hum',
    icon: 'workshop',
    x: 72, y: 22,
    hours: 'Visits 5 pm – 9 pm, book at the door',
    body: 'Climb the snowy steps to the workshop, where the elves are mending sleigh bells and painting tin stars. Santa keeps a chair by the fire and a very long list on the desk.',
    highlights: ['Letter-writing desk', 'Elf toy-painting bench', 'Photo by the hearth'],
  },
];

/* ── Festival schedule (section 05) ─────────────────────────── */
export const EVENTS = [
  { id: 'e1', category: 'music', day: 'Fri 19 Dec', time: '6:00 pm', title: 'Lantern Lighting Choir', place: 'Tree Square', body: 'Fifty voices sing the tree awake as the first lanterns come on.' },
  { id: 'e2', category: 'music', day: 'Sat 20 Dec', time: '7:30 pm', title: 'Brass by the Fire', place: 'Gift Market', body: 'A five-piece brass band plays carols and old film themes beside the fire pits.' },
  { id: 'e3', category: 'music', day: 'Sun 21 Dec', time: '8:00 pm', title: 'Strings & Snowfall', place: 'Ice Rink', body: 'A string quartet on the rink-side balcony, timed to the snow machines.' },
  { id: 'e4', category: 'music', day: 'Wed 24 Dec', time: '11:00 pm', title: 'Midnight Bells', place: 'Tree Square', body: 'Handbells ring the village into Christmas Day under the North Star.' },
  { id: 'e5', category: 'food', day: 'Fri 19 Dec', time: '5:00 pm', title: 'Plum Cake Unveiling', place: 'Cookie Cottage', body: 'The first slice of the rum-soaked village plum cake (and an alcohol-free twin).' },
  { id: 'e6', category: 'food', day: 'Sat 20 Dec', time: '4:00 pm', title: 'Gingerbread Street Workshop', place: 'Cookie Cottage', body: 'Build a gingerbread house with a baker. All ingredients and aprons included.' },
  { id: 'e7', category: 'food', day: 'Mon 22 Dec', time: '6:30 pm', title: 'Hot Cocoa Trail', place: 'Across the village', body: 'Five stalls, five cocoas: saffron, chilli, orange, hazelnut and classic.' },
  { id: 'e8', category: 'food', day: 'Tue 23 Dec', time: '7:00 pm', title: 'Long Table Supper', place: 'Gift Market', body: 'One long candlelit table, shared bowls and strangers who leave as neighbours.' },
  { id: 'e9', category: 'family', day: 'Sat 20 Dec', time: '3:30 pm', title: 'Penguin Skate School', place: 'Ice Rink', body: 'A gentle first lesson for skaters aged 4 to 9, with helpers and hot milk after.' },
  { id: 'e10', category: 'family', day: 'Sun 21 Dec', time: '5:00 pm', title: 'Letters to the North Pole', place: 'Santa’s Workshop', body: 'Write, seal and post a letter in the workshop’s red mailbox.' },
  { id: 'e11', category: 'family', day: 'Tue 23 Dec', time: '4:30 pm', title: 'Lantern Parade', place: 'Village gate to Tree Square', body: 'Make a paper lantern, then walk it up the cobbled path with the band.' },
  { id: 'e12', category: 'family', day: 'Thu 25 Dec', time: '10:00 am', title: 'Christmas Morning Stories', place: 'Tree Square', body: 'Storytellers by the tree, blankets on the steps, cocoa in every hand.' },
];

export const EVENT_CATEGORIES = [
  { id: 'all', label: 'Everything' },
  { id: 'music', label: 'Music' },
  { id: 'food', label: 'Food' },
  { id: 'family', label: 'Family' },
];

/* ── Gift guide (section 06) ────────────────────────────────── */
export const GIFT_FILTERS = [
  { id: 'all', label: 'All gifts' },
  { id: 'keepsake', label: 'Keepsakes' },
  { id: 'cozy', label: 'Cozy nights' },
  { id: 'edible', label: 'Edible' },
];

export const GIFTS = [
  { id: 'g1', name: 'Enchanted Glass Snow Globe', tag: 'keepsake', price: 2450, image: 'shop/snow-globe.webp', maker: 'Glasswing Atelier',
    short: 'Hand-blown glass, a tiny lit village and drifting snow.',
    body: 'A hand-blown glass dome over a miniature village and fir, set on a walnut base with a brass rim. Turn it once and the snow takes a full minute to settle.' },
  { id: 'g2', name: 'Spiced Cocoa & Ornament Tin', tag: 'edible', price: 1290, image: 'shop/cocoa-tin.webp', maker: 'The Cocoa Trail',
    short: 'Dark cocoa with cinnamon and chilli, plus three glass baubles.',
    body: 'A keepsake tin with enough spiced cocoa for fifteen mugs, nested with three hand-painted glass ornaments. Stir two spoons into hot milk.' },
  { id: 'g3', name: 'Vintage Brass Lantern', tag: 'cozy', price: 3200, image: 'shop/brass-lantern.webp', maker: 'Brass & Glow',
    short: 'Hand-finished brass with a beeswax candle inside.',
    body: 'A hand-soldered brass lantern with bevelled glass panes and a ring handle, finished to a soft antique patina. Comes with a 40-hour beeswax candle.' },
  { id: 'g4', name: 'Gold North Star Ornament', tag: 'keepsake', price: 1450, image: 'shop/star-ornament.webp', maker: 'Glasswing Atelier',
    short: 'A gilded star that catches every light on the tree.',
    body: 'Cast and gilded by hand, with a silk ribbon for hanging. Arrives in a velvet-lined box, ready to give.' },
  { id: 'g5', name: 'Pine & Cardamom Candle', tag: 'cozy', price: 990, image: 'shop/candle.webp', maker: 'Hearthwax',
    short: 'Beeswax, forest pine and a whisper of spice.',
    body: 'Poured in small batches into a smoked-glass jar with a gold lid. About 40 hours of slow, clean burn.' },
  { id: 'g6', name: 'Heirloom Bauble Set', tag: 'keepsake', price: 2100, image: 'shop/bauble-set.webp', maker: 'Glasswing Atelier',
    short: 'Six mouth-blown baubles in emerald, midnight and gold.',
    body: 'Six mouth-blown glass baubles, each finished by hand in emerald, midnight blue and antique gold, nested in a keepsake box.' },
  { id: 'g7', name: 'Hand-Turned Wooden Reindeer', tag: 'keepsake', price: 1650, image: 'shop/reindeer.webp', maker: 'Turned Oak Toys',
    short: 'Sheesham wood, oiled by hand, made to last generations.',
    body: 'Turned from sheesham wood and finished with natural oil. A quiet centrepiece for the mantel that children are welcome to play with.' },
  { id: 'g8', name: 'Gingerbread Star Tin', tag: 'edible', price: 750, image: 'shop/gingerbread-tin.webp', maker: 'Cookie Cottage',
    short: 'Twelve iced stars, baked the evening you order.',
    body: 'Eggless gingerbread with jaggery and dry ginger, iced by hand and packed in a gold keepsake tin.' },
];

/* ── Gallery (section 07) — original illustrations in /public/art ─ */
/* `src` is the full-resolution original (opened in the lightbox); a .webp
 * with the same name is used for the grid. Set `video` on The Great Fir to
 * 'images/the-great-fir.mp4' once that file is added to public/images/. */
export const GALLERY = [
  { src: 'images/the-great-fir.png', title: 'The Great Fir', featured: true, video: '',
    alt: 'A towering snow-dusted Christmas tree wrapped in swirling golden ribbons of light, crowned with a glowing star, with gifts at its base and villagers gathered in the snow.' },
  { src: 'images/the-lantern-path.png', title: 'The Lantern Path', alt: 'A snowy forest path lined with glowing brass lanterns leading to a log cabin strung with fairy lights.' },
  { src: 'images/warm-windows.png', title: 'Warm Windows', alt: 'Through a frosted window, friends share a candlelit dinner beside a roaring fireplace in a garland-decked cabin.' },
  { src: 'images/moonlit-valley.png', title: 'Moonlit Valley', alt: 'A full moon over a snowy mountain valley, a frozen river winding past a few lit cabins among the pines.' },
  { src: 'images/arriving-at-dusk.png', title: 'Arriving at Dusk', alt: 'A vintage steam train pulls into a snowy wooden station at dusk as travellers in winter coats wait under lamplight.' },
  { src: 'images/under-the-north-star.png', title: 'Under the North Star', alt: 'A bustling winter market square of lit wooden stalls and a Christmas tree beneath a brilliant North Star and northern lights.' },
  { src: 'images/strings-of-light.png', title: 'Strings of Light', alt: 'A stone arch bridge draped in thousands of golden fairy lights, reflected in an icy river with a snowy village beyond.' },
  { src: 'images/the-quiet-hour.png', title: 'The Quiet Hour', alt: 'A lone log cabin with glowing windows and chimney smoke beside a frozen mountain lake, framed by snow-laden pines.' },
];

/* ── Lucky Window Christmas Draw (added section) ──────────────
 * 24 windows; one hides the prize. Visitors pick a number (1–24) and
 * comment it on your post. On reveal day the winning window opens.
 *
 * ⚠ Keep `winningNumber` as null until the reveal. This is a static
 *   website, so anything written here can be read by anyone who opens the
 *   page source. Seal it instead:  npm run seal -- 7 "any secret words"
 *   Paste the printed fingerprint into `sealedFingerprint` now. On reveal
 *   day, fill in `winningNumber` and `secretPhrase` and redeploy. The page
 *   then proves the number was fixed in advance.
 *
 * Times are local to SITE.timezone. Format: 'YYYY-MM-DDTHH:MM'.
 */
export const DRAW = {
  prize: {
    title: 'The North Star Hamper',
    description: 'An enchanted glass snow globe, a vintage brass lantern, a pine & cardamom candle and a tin of spiced cocoa — gift-wrapped and sent to the winner.',
  },
  // Where people comment their number. Leave url '' to show the label only.
  commentOn: { label: 'our latest Instagram post', url: '' },
  hashtag: '#NorthStarVillage',
  closes: '2026-12-24T20:00',
  reveal: '2026-12-25T10:00',
  winningNumber: null,
  secretPhrase: '',
  sealedFingerprint: '',
  rules: [
    'One number per person. Comment a single number from 1 to 24 on the post before entries close.',
    'If more than one person picks the winning number, the earliest comment wins.',
    'The winning number was chosen before entries opened and does not change.',
    'The winner is announced on the post and contacted by direct message. We will never ask for payment or passwords.',
    'This draw is not sponsored, endorsed or run by Instagram or any other platform.',
  ],
};

/* ── FAQ (section 10) ───────────────────────────────────────── */
export const FAQ = [
  { q: 'When is Winter Village open?', a: 'Every evening from 19 to 25 December. Lights come on at 5:30 pm and the last lantern skate is at 9:15 pm. Christmas Day opens early, at 10 am, for morning stories by the tree.' },
  { q: 'How do I reserve festival tickets?', a: 'Choose an event in Festival Events and press Reserve Tickets. Your request opens in your email app with the event and party size filled in — send it and we confirm by reply.' },
  { q: 'How do gift orders work?', a: 'Add gifts to your cart and press Place Order. Your order is written out in an email for you to send; we reply to confirm availability, delivery and payment. We never ask for card details by email.' },
  { q: 'How does the Lucky Window draw work?', a: 'One of the 24 windows hides the Christmas prize. Pick your lucky number, comment it on our post before entries close, and come back on reveal day — the winning window opens on its own. The number was sealed before the draw began, so it can’t be changed afterwards.' },
  { q: 'Where does my wish card go?', a: 'Nowhere but your own device. Your card is drawn in your browser and downloaded as an image. Nothing is uploaded or published.' },
  { q: 'Can I turn off the snow or sound?', a: 'Yes. Use the snow and sound controls at the top of the page. Sound always starts muted, and if your device asks for reduced motion, the village holds still on its own.' },
];
