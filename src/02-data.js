// ===== 02 data: every food, ammo type, person, mutation and one-liner lives here =====
// Pure tables. Add a row, get a new thing in the game. Reusable as-is for a pinball or cabinet version.

// fx = what the ammo does on arrival. buff = eaten for a timed power instead of ammo.
const FOODS = [
  { id: 'banana',  e: '🍌', food: 'Banana',            poo: 'Classic Log',     shots: 3,  fx: 'plain',   col: '#6b3f1d', w: 30, min: 0, desc: 'Reliable. Dependable. Brown.' },
  { id: 'chili',   e: '🌶️', food: 'Ghost chili',       poo: 'Ring of Fire',    shots: 2,  fx: 'fire',    col: '#d6401b', w: 9,  min: 0, desc: 'Explodes. Victims run around on fire.' },
  { id: 'cupcake', e: '🧁', food: 'Sprinkle cupcake',  poo: 'Glitter Bomb',    shots: 2,  fx: 'glitter', col: '#ff4fa3', w: 9,  min: 0, desc: 'Fabulous blast. Glittered people score double forever.' },
  { id: 'sushi',   e: '🍣', food: 'Gas-station sushi', poo: 'Patient Zero',    shots: 2,  fx: 'sick',    col: '#7fbf2a', w: 8,  min: 1, desc: 'Contagious. Spreads through the crowd on its own.' },
  { id: 'beans',   e: '🥫', food: 'Can of beans',      poo: 'Cluster Dump',    shots: 2,  fx: 'cluster', col: '#8a4b22', w: 8,  min: 0, desc: 'Splits into six in mid-air.' },
  { id: 'corn',    e: '🌽', food: 'Corn on the cob',   poo: 'Corn Shrapnel',   shots: 2,  fx: 'corn',    col: '#c9a227', w: 8,  min: 1, desc: 'Kernels spray sideways into the neighbours.' },
  { id: 'cheese',  e: '🧀', food: 'Cheese wheel',      poo: 'The Brick',       shots: 2,  fx: 'brick',   col: '#4a2a12', w: 7,  min: 1, desc: 'Three days in the making. Bowls through a whole row.' },
  { id: 'coffee',  e: '☕', food: 'Triple espresso',   poo: 'The Runs',        shots: 16, fx: 'squirt',  col: '#7a5230', w: 8,  min: 0, desc: 'Hold your finger down. Hose everything.' },
  { id: 'icecream',e: '🍦', food: 'Soft serve',        poo: 'Brain Freeze',    shots: 2,  fx: 'ice',     col: '#9fe3ff', w: 7,  min: 1, desc: 'Freezes a group solid. Shatter them for triple points.' },
  { id: 'gum',     e: '🍬', food: 'Bubble gum',        poo: 'Bouncy Nugget',   shots: 2,  fx: 'bounce',  col: '#ff8fd0', w: 7,  min: 1, desc: 'Ricochets between four faces.' },
  { id: 'garlic',  e: '🧄', food: 'Whole garlic',      poo: 'Heat-Seeker',     shots: 3,  fx: 'homing',  col: '#b9a37a', w: 7,  min: 2, desc: 'Finds a face by itself. Cannot miss.' },
  { id: 'egg',     e: '🥚', food: 'Egg of unknown age',poo: 'Stink Cloud',     shots: 2,  fx: 'cloud',   col: '#9aa82a', w: 6,  min: 2, desc: 'Leaves a lingering fog. Anyone who walks in regrets it.' },
  { id: 'honey',   e: '🍯', food: 'Jar of honey',      poo: 'Sticky Icky',     shots: 2,  fx: 'sticky',  col: '#e0a020', w: 6,  min: 2, desc: 'Glues a group to the spot. Sitting ducks.' },
  { id: 'coconut', e: '🥥', food: 'Coconut',           poo: 'Cannonball',      shots: 2,  fx: 'cannon',  col: '#3a2412', w: 5,  min: 2, desc: 'Triple damage. Goes through umbrellas, shields and dignity.' },
  { id: 'shroom',  e: '🍄', food: 'Suspicious mushroom',poo: 'Trippy Turd',    shots: 1,  fx: 'trip',    col: '#a05cff', w: 4,  min: 3, desc: 'Victims switch sides and start flinging for you.' },
  { id: 'taco',    e: '🌮', food: 'Dollar taco',       poo: 'Taco Tsunami',    shots: 1,  fx: 'wave',    col: '#7a4a1a', w: 2,  min: 3, desc: 'A wall of regret sweeps the entire park.' },
  { id: 'gold',    e: '🍌', food: 'Golden banana',     poo: 'Golden Nugget',   shots: 1,  fx: 'gold',    col: '#ffd23f', w: 1,  min: 2, golden: true, desc: 'Turns one lucky person into a priceless statue. x10.' },
  { id: 'burrito', e: '🌯', food: 'Breakfast burrito', buff: 'triple', dur: 10, w: 4, min: 1, desc: 'Triple Barrel: every fling is three flings.' },
  { id: 'prune',   e: '🧃', food: 'Prune juice',       buff: 'slow',   dur: 7,  w: 4, min: 1, desc: 'Prune Time: the whole park moves in slow motion.' },
  { id: 'choco',   e: '🍫', food: 'Choco-Lax',         buff: 'fever',  dur: 6,  w: 3, min: 2, desc: 'Fever: unlimited rapid fire. Just hold on.' },
];
const FOOD_BY_ID = Object.fromEntries(FOODS.map((f) => [f.id, f]));
const NUGGET = { id: 'nugget', poo: 'Dry Nugget', fx: 'plain', col: '#8a6a4a', weak: true };
const BUFF_NAMES = { triple: 'TRIPLE BARREL', slow: 'PRUNE TIME', fever: 'CHOCO-LAX FEVER' };

// People. threat = walks at you and nets you. shield = free blocks before a hit counts.
const PEOPLE = [
  { id: 'tourist',  label: 'Tourist',        w: 16, min: 0, v: [0.5, 0.9], hp: 1, pts: 100, outfit: 'hawaii', hat: 'bucket', prop: 'camera', pause: 0.5,
    q: ['This was NOT in the brochure!', 'Honey, get the camera!', 'One star. ONE.', 'Is this included in the tour?'] },
  { id: 'jogger',   label: 'Jogger',         w: 12, min: 0, v: [1.7, 2.4], hp: 1, pts: 150, outfit: 'sport', hat: 'band',
    q: ['My personal best!', 'Not the smartwatch!', 'I am gluten free!', 'Cardio was a mistake!'] },
  { id: 'suit',     label: 'Businessman',    w: 12, min: 0, v: [0.9, 1.3], hp: 1, pts: 120, outfit: 'suit', prop: 'phone', drops: ['coffee'],
    q: ["Let's take this offline!", "I'll circle back!", 'This is NOT synergy!', 'Billing you for this!'] },
  { id: 'influ',    label: 'Influencer',     w: 9,  min: 0, v: [0.6, 1.0], hp: 1, pts: 200, outfit: 'crop', prop: 'selfie', pause: 0.7,
    q: ['Smash that like bu—', 'This is so NOT sponsored!', 'Chat, is this real?!', 'My engagement!'] },
  { id: 'brenda',   label: 'Manager-Seeker', w: 7,  min: 1, v: [0.8, 1.1], hp: 1, pts: 180, outfit: 'cardigan', hat: 'bob', snitch: true,
    q: ['I want the MANAGER!', 'I pay your salary, monkey!', 'I know the owner!', 'This is going on the neighbourhood app!'] },
  { id: 'vendor',   label: 'Hot Dog Guy',    w: 6,  min: 0, v: [0.4, 0.6], hp: 1, pts: 120, outfit: 'apron', hat: 'paper', prop: 'cart', drops: 3,
    q: ['My wieners!', 'Not the buns!', "That's coming out of your tab!", 'Health inspector is gonna love this.'] },
  { id: 'mime',     label: 'Mime',           w: 5,  min: 1, v: [0.5, 0.9], hp: 1, pts: 250, outfit: 'stripe', hat: 'beret', shield: 1, shieldKind: 'box',
    q: ['...', '(silent screaming)', '(mimes disgust, convincingly)', '!!!'] },
  { id: 'granny',   label: 'Granny',         w: 6,  min: 1, v: [0.3, 0.5], hp: 1, pts: 220, outfit: 'floral', hat: 'bun', prop: 'umbrella', shield: 1, shieldKind: 'umbrella',
    q: ['In MY day we flung it back!', 'I survived worse, dearie.', 'Language!', 'Wait till I find my purse.'] },
  { id: 'gym',      label: 'Gym Bro',        w: 6,  min: 2, v: [0.7, 1.0], hp: 3, pts: 300, outfit: 'tank', wide: 1.35, prop: 'dumbbell',
    q: ['Do you even fling, bro?', 'Not on leg day!', 'Bro. BRO.', "That's pure protein!"] },
  { id: 'clown',    label: 'Clown',          w: 4,  min: 2, v: [0.7, 1.1], hp: 1, pts: 200, outfit: 'clown', hat: 'wig', pie: true,
    q: ['Honk?!', 'Everyone is a critic!', 'I went to clown college for this?', 'Pie for you, furball!'] },
  { id: 'hipster',  label: 'Hipster',        w: 7,  min: 0, v: [0.6, 0.9], hp: 1, pts: 130, outfit: 'flannel', hat: 'beanie', beard: true,
    q: ['I was into poop before it was cool.', 'This is artisanal, right?', 'Is it locally sourced?', 'Ugh. Mainstream.'] },
  { id: 'mayor',    label: 'The Mayor',      w: 2,  min: 3, v: [0.5, 0.7], hp: 1, pts: 500, outfit: 'suit', hat: 'top', sash: true,
    q: ['No comment!', 'I blame my opponent!', 'Cut the cameras!', 'This is a re-election disaster!'] },
  { id: 'bride',    label: 'Bride',          w: 2,  min: 2, v: [0.5, 0.7], hp: 1, pts: 600, outfit: 'gown', hat: 'veil', prop: 'bouquet',
    q: ['MY SPECIAL DAY!', 'The dress is a RENTAL!', 'Mother warned me about outdoor venues!', 'Kevin, DO something!'] },
  { id: 'mascot',   label: 'Banana Mascot',  w: 3,  min: 1, v: [0.6, 0.9], hp: 1, pts: 150, outfit: 'banana', drops: ['banana', 'banana', 'banana'],
    q: ["I'm not even a real banana!", 'I have a theatre degree!', 'Minimum wage!', 'Why always me?'] },
  { id: 'keeper',   label: 'Zookeeper',      w: 0,  min: 1, v: [0.55, 0.75], hp: 2, pts: 250, outfit: 'khaki', hat: 'safari', prop: 'net', threat: true,
    q: ['Bad monkey! BAD!', 'Not again!', 'I need a raise.', 'Code brown! CODE BROWN!'] },
  { id: 'riot',     label: 'Riot Keeper',    w: 0,  min: 4, v: [0.4, 0.55], hp: 3, pts: 400, outfit: 'riot', hat: 'helmet', prop: 'shield', threat: true, shield: 2, shieldKind: 'riot', wide: 1.2,
    q: ['Hold the line!', 'The shield is ruined!', 'They do not pay me enough!', 'Fall back!'] },
  { id: 'hazmat',   label: 'Hazmat Guy',     w: 0,  min: 6, v: [0.7, 0.9], hp: 3, pts: 450, outfit: 'hazmat', hat: 'hood', prop: 'net', threat: true, immune: true,
    q: ['Suit breach! SUIT BREACH!', 'It got in the visor!', 'This suit was rated for chemicals, not THIS!', 'Decon! Now!'] },
];
const PERSON_BY_ID = Object.fromEntries(PEOPLE.map((p) => [p.id, p]));

const FIRST = ['Chad', 'Brenda', 'Todd', 'Karen', 'Kyle', 'Linda', 'Gary', 'Tiffany', 'Doug', 'Sheila', 'Brad', 'Debbie', 'Trevor', 'Pam', 'Keith', 'Janice', 'Derek', 'Gail', 'Nigel', 'Barb', 'Stu', 'Mandy', 'Vince', 'Dolores', 'Chip', 'Fern', 'Lance', 'Trish'];
const TITLES = ['Regional Manager', 'Crypto Enthusiast', 'Yelp Elite', 'HOA President', 'Life Coach', 'CrossFit Guy', 'Wine Mom', 'Podcast Host', 'Fantasy League Commissioner', 'LinkedIn Thought Leader', 'Essential Oils Rep', 'Amateur DJ', 'Reply-All Offender', 'Loud Phone Talker', 'Close Talker', 'Guy With a Drone', 'Timeshare Owner', 'Parking Vigilante', 'Self-Published Author', 'Third-Place Finisher'];

const SKIN = ['#f6d3b3', '#eab892', '#d49a6a', '#b0764a', '#8a5a36', '#5e3b22'];
const HAIR = ['#2a1a0e', '#5a3a1c', '#b5651d', '#e0c060', '#b0b0b0', '#1a1a22', '#c0392b'];
const BRIGHT = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff924c', '#52a675', '#f15bb5', '#00bbf9', '#9b5de5'];

// Shouted by the announcer as the combo climbs.
const CALLOUTS = [
  [3, 'TURD-KEY!'], [6, 'DOUBLE DOODY!'], [10, 'HOLY CRAP!'], [15, 'POO-NAMI!'], [20, 'FECES OF FURY!'],
  [28, 'UN-BOWEL-IEVABLE!'], [36, 'TOTAL SHITSTORM!'], [48, 'BROWN THUNDER!'], [60, 'SUPREME NUMBER TWO!'],
];
const RANKS = [
  [0, 'Tiny Tooter'], [3000, 'Stool Pigeon'], [8000, 'Skid Mark'], [16000, 'Log Jammer'], [30000, 'Dung Lord'],
  [50000, 'Sultan of Splat'], [80000, 'Brown Baron'], [130000, 'Supreme Leader of Number Two'],
];

// Timed crowd events that take over the spawner for a while.
const EVENTS = [
  { id: 'bus',      name: 'TOUR BUS ARRIVES',  sub: 'Fresh tourists, fresh shirts.',          types: ['tourist', 'tourist', 'influ'], rate: 0.45 },
  { id: 'marathon', name: 'FUN RUN',           sub: 'They trained months for this.',          types: ['jogger'], rate: 0.4 },
  { id: 'wedding',  name: 'OUTDOOR WEDDING',   sub: 'Something old, something new, something brown.', types: ['bride', 'suit', 'suit', 'granny'], rate: 0.6 },
  { id: 'mimes',    name: 'MIME CONVENTION',   sub: 'Nobody will hear them scream.',          types: ['mime'], rate: 0.6 },
  { id: 'fest',     name: 'FOOD FESTIVAL',     sub: 'All you can eat. All you can fling.',    types: ['vendor', 'mascot', 'hipster'], rate: 0.6, food: 2.2 },
  { id: 'gym',      name: 'OUTDOOR BOOTCAMP',  sub: 'Gains are temporary. Stains are forever.', types: ['gym', 'jogger'], rate: 0.6 },
  { id: 'circus',   name: 'CLOWN CAR',         sub: 'How many fit in there?',                 types: ['clown'], rate: 0.4 },
  { id: 'press',    name: 'PRESS CONFERENCE',  sub: 'The mayor would like to say a few words.', types: ['mayor', 'suit', 'influ'], rate: 0.6 },
  { id: 'raid',     name: 'KEEPER RAID',       sub: 'They brought friends.',                  types: ['keeper'], rate: 1.1, min: 3 },
];

// Solo mode: pick one between waves. apply() edits the modifiers object in 03.
const MUTATIONS = [
  { id: 'gut',    e: '💪', name: 'Iron Gut',          desc: 'Hold 2 more foods at once.',                       apply: (m) => { m.gut += 2; }, max: 1 },
  { id: 'fiber',  e: '🥦', name: 'Fiber Supplement',  desc: 'Dry nuggets reload twice as fast.',                apply: (m) => { m.nuggetCd *= 0.5; } },
  { id: 'twin',   e: '🍑', name: 'Twin Cheeks',       desc: 'Every fling throws one extra.',                    apply: (m) => { m.extra += 1; }, max: 2 },
  { id: 'chunky', e: '💥', name: 'Extra Chunky',      desc: 'All blasts are 35% bigger.',                       apply: (m) => { m.splash *= 1.35; } },
  { id: 'sticky', e: '🖐️', name: 'Sticky Fingers',    desc: 'Every food gives one more shot.',                  apply: (m) => { m.bonusShots += 1; } },
  { id: 'spicy',  e: '🌋', name: 'Spicy Gene',        desc: 'Plain logs have a 25% chance to explode.',         apply: (m) => { m.spicy += 0.25; }, max: 3 },
  { id: 'glam',   e: '✨', name: 'Glitter Gland',     desc: '20% of all hits also glitterize.',                 apply: (m) => { m.glam += 0.2; }, max: 3 },
  { id: 'combo',  e: '⏱️', name: 'Slow Colon',        desc: 'Combos last 2 seconds longer.',                    apply: (m) => { m.comboTime += 2; } },
  { id: 'lucky',  e: '🍀', name: 'Lucky Stool',       desc: 'Rare foods show up twice as often.',               apply: (m) => { m.luck *= 2; }, max: 2 },
  { id: 'arms',   e: '🦧', name: 'Long Arms',         desc: 'Food grabs itself before it rots away.',           apply: (m) => { m.magnet = true; }, max: 1 },
  { id: 'acid',   e: '🧪', name: 'Acid Reflux',       desc: 'Double damage to anyone holding a net.',           apply: (m) => { m.keeperDmg += 1; }, max: 2 },
  { id: 'heart',  e: '🍌', name: 'Emotional Support Banana', desc: 'One extra life.',                           apply: (m, g) => { g.lives += 1; } },
  { id: 'vines',  e: '🌿', name: 'Green Thumb',       desc: 'Vines grow food 40% faster.',                      apply: (m) => { m.foodRate *= 1.4; } },
];
