// Starter content. Everything here is a DRAFT drawn only from the Project Brief.
// Goals are placeholders until her OT and psychologist redraft them.
// Quests start as status "draft" and must be approved in the parent view.

export const SUPPORTS = [
  { id: 'sw', name: 'Support worker' },
  { id: 'parent', name: 'Mum or Dad' },
  { id: 'ot', name: 'OT' },
  { id: 'ep', name: 'Exercise physiology' },
  { id: 'physio', name: 'Play physio' },
  { id: 'psych', name: 'Psychology' },
  { id: 'music', name: 'Music therapy' },
  { id: 'school', name: 'Teacher / learning support' },
];

export const TRACKS = [
  { id: 'safety', name: 'Personal safety', icon: '🛡️' },
  { id: 'money', name: 'Money', icon: '💰' },
  { id: 'body', name: 'Body and growing up', icon: '🌱' },
  { id: 'friends', name: 'Friendships and social', icon: '🤝' },
  { id: 'faith', name: 'Faith and values', icon: '🌙' },
];

export const TOUCHPOINTS = [
  { id: 'morning', name: 'Morning', icon: '🌅', by: 'sw' },
  { id: 'afternoon', name: 'Quest', icon: '⭐', by: 'sw' },
  { id: 'evening', name: 'Story', icon: '🌙', by: 'parent' },
  { id: 'big', name: 'Big quest', icon: '🗺️', by: 'parent' },
];

// Help levels. These map directly to the brief's success measures
// ("supervision only", "one prompt").
export const HELP = [
  { id: 'own', label: 'On her own', short: 'Own', score: 4 },
  { id: 'supervision', label: 'Supervision only', short: 'Supervised', score: 3 },
  { id: 'one', label: '1 prompt', short: '1 prompt', score: 2 },
  { id: 'some', label: '2+ prompts', short: '2+ prompts', score: 1 },
  { id: 'hands', label: 'Hands-on help', short: 'Hands-on', score: 0 },
];

export const ENERGY = [
  { id: 'good', label: 'Great', face: '😄', load: 'Full day + stretch' },
  { id: 'ok', label: 'Okay', face: '🙂', load: 'Full day, stretch optional' },
  { id: 'low', label: 'Tired', face: '😴', load: 'Light day, no stretch' },
];

// Items that grow her buddy's world (she loves animals and nature).
export const WORLD_ITEMS = ['🌳','🌻','🐶','🐱','🐠','🦋','🐢','🌷','🐰','🍄','🐦','🌈','🐞','🦊','🌵','🐝','🐬','🍎','🐴','🌸','🦉','🐸','🌲','⭐'];

export function starterGoals() {
  return [
    { id: 'g1', text: 'Prepare a simple meal with supervision only', status: 'placeholder', baseline: null },
    { id: 'g2', text: 'Complete morning routine with one prompt', status: 'placeholder', baseline: null },
    { id: 'g3', text: 'Pay for items and check change', status: 'placeholder', baseline: null },
    { id: 'g4', text: '[Memory / learning goal: to draft with OT and psychologist]', status: 'placeholder', baseline: null },
  ];
}

// step: { say: what the buddy says, show: <=5 words on screen, icon, core: kept on a light day,
//         ask: true = her idea first (mic before any options), ideas: options shown only after think time }
export function starterQuests() {
  const D = { status: 'draft', source: 'starter', stretch: false, track: 'core', safety: 'none' };
  return [
    { ...D, id: 'q-morning', touchpoint: 'morning', goalId: 'g2', supportId: 'ot', icon: '🌅',
      title: 'Get ready', intro: 'Good morning! Let\'s get ready together. One thing at a time.',
      steps: [
        { say: 'First, get dressed. Buttons are your practice today.', show: 'Get dressed', icon: '👕', core: true },
        { say: 'Now shoes on.', show: 'Shoes on', icon: '👟', core: true },
        { say: 'Brush your teeth.', show: 'Brush teeth', icon: '🪥', core: true },
        { say: 'Time for breakfast.', show: 'Breakfast', icon: '🥣', core: true },
        { say: 'What do you need in your school bag today? Tell me your idea.', show: 'Pack my bag', icon: '🎒', core: false, ask: true },
      ],
      gap: 'OT to confirm the routine steps and order, and which fastenings to practise or adapt.' },

    { ...D, id: 'q-stir', touchpoint: 'afternoon', goalId: 'g1', supportId: 'ot', icon: '🥄', safety: 'adult-kitchen',
      title: 'Kitchen helper', intro: 'Kitchen time! You\'re my kitchen helper today. A grown-up stays with you.',
      steps: [
        { say: 'Wash your hands first.', show: 'Wash hands', icon: '🧼', core: true },
        { say: 'What do you think we need first? Tell me your idea.', show: 'What do we need?', icon: '🤔', ask: true, core: false },
        { say: 'Pour it in carefully.', show: 'Pour', icon: '🫗', core: true },
        { say: 'Now stir, stir, stir.', show: 'Stir', icon: '🥄', core: true },
        { say: 'Help wash up.', show: 'Wash up', icon: '🫧', core: false },
      ],
      gap: 'Recipe not set. Parent or OT to choose the dish and add its steps.' },

    { ...D, id: 'q-spread', touchpoint: 'afternoon', goalId: 'g1', supportId: 'ot', icon: '🍞',
      title: 'Spread it', intro: 'Let\'s make a snack. You do the spreading.',
      steps: [
        { say: 'Wash your hands.', show: 'Wash hands', icon: '🧼', core: true },
        { say: 'What would you like on your bread? Tell me your idea.', show: 'What topping?', icon: '🤔', ask: true, core: true },
        { say: 'Spread it all the way to the edges.', show: 'Spread', icon: '🍞', core: true },
        { say: 'Put things away.', show: 'Tidy up', icon: '🧺', core: false },
      ],
      gap: 'OT to confirm the spreading tool and grip.' },

    { ...D, id: 'q-egg', touchpoint: 'afternoon', goalId: 'g1', supportId: 'ot', icon: '🥚', stretch: true, safety: 'adult-kitchen',
      title: 'Crack an egg', intro: 'Stretch quest! This one is tricky. Trying is the win.',
      steps: [
        { say: 'Wash your hands.', show: 'Wash hands', icon: '🧼', core: true },
        { say: 'Tap the egg on the bowl.', show: 'Tap the egg', icon: '🥚', core: true },
        { say: 'Open it with both thumbs.', show: 'Open it', icon: '👐', core: true },
        { say: 'Wash your hands again.', show: 'Wash hands', icon: '🧼', core: true },
      ] },

    { ...D, id: 'q-coins', touchpoint: 'afternoon', track: 'money', goalId: 'g3', supportId: 'sw', icon: '🪙',
      title: 'Coins and notes', intro: 'Money quest! Let\'s get to know our money.',
      steps: [
        { say: 'Feel the notes. Australian notes have little bumps. Can you feel them?', show: 'Feel the bumps', icon: '💵', core: true },
        { say: 'Which note do you think this is? Tell me your idea.', show: 'Which note?', icon: '🤔', ask: true, core: true },
        { say: 'Now sort the coins into groups.', show: 'Sort the coins', icon: '🪙', core: false },
      ],
      gap: 'Support worker to bring real coins and notes. Which amounts first is not set.' },

    { ...D, id: 'q-change', touchpoint: 'afternoon', track: 'money', goalId: 'g3', supportId: 'sw', icon: '🧾', stretch: true,
      title: 'Count my change', intro: 'Stretch quest! Let\'s play shop and count the change.',
      steps: [
        { say: 'Pay for something in our pretend shop.', show: 'Pay', icon: '💵', core: true },
        { say: 'How much change should you get? Tell me your idea.', show: 'How much change?', icon: '🤔', ask: true, core: true },
        { say: 'Count the change to check.', show: 'Count it', icon: '🪙', core: true },
      ] },

    { ...D, id: 'q-save', touchpoint: 'afternoon', track: 'money', goalId: 'g3', supportId: 'parent', icon: '🐷',
      title: 'Save for a goal', intro: 'What are you saving up for?',
      steps: [
        { say: 'What would you like to save for? Tell me your idea.', show: 'My saving goal', icon: '🤔', ask: true, core: true },
        { say: 'Put some of your chore money in your savings.', show: 'Save some', icon: '🐷', core: true },
      ],
      gap: 'Pocket-money rules not set yet (open item in the brief).' },

    { ...D, id: 'q-shopcook', touchpoint: 'big', track: 'money', goalId: 'g1', supportId: 'parent', icon: '🛒', stretch: true, safety: 'adult-kitchen',
      title: 'Shop then cook', intro: 'Big quest! You plan a meal, shop for it, pay, and cook it.',
      steps: [
        { say: 'What simple meal would you like to make? Tell me your idea.', show: 'Plan my meal', icon: '🤔', ask: true, core: true },
        { say: 'Say your shopping list out loud. I\'ll save it.', show: 'Say my list', icon: '📝', ask: true, core: true },
        { say: 'At the shop, pay safely and check your change.', show: 'Pay and check', icon: '💳', core: true },
        { say: 'Now let\'s cook it, with a grown-up.', show: 'Cook it', icon: '🍳', core: true },
      ],
      gap: 'Meal and shop not set. Writing the list by hand can be a separate fine-motor quest.' },
  ];
}

// Chores: shared family roster. Only names and placeholders, no chores invented for siblings.
export function starterKids() {
  return [
    { id: 'her', name: '', focus: true, placeholder: 'Her' },
    { id: 'k2', name: '', placeholder: 'Brother 1' },
    { id: 'k3', name: '', placeholder: 'Brother 2' },
    { id: 'k4', name: '', placeholder: 'Sister' },
  ];
}

export function starterChores() {
  // Brief: she starts with 2-3 chores her OT is happy with. None are named in the brief.
  return [
    { id: 'c1', kidId: 'her', title: 'Chore 1 (OT to choose)', icon: '🧹', when: 'morning', value: null },
    { id: 'c2', kidId: 'her', title: 'Chore 2 (OT to choose)', icon: '🧺', when: 'afternoon', value: null },
  ];
}
