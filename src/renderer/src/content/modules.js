// The four learning modules from the proposal.
// PLACEHOLDER content and emoji art: real questions, facts, illustrations and recorded
// audio replace these once BRB's nutrition experts have validated the content.
// Sugar/salt counts are rough, child-friendly illustrations, NOT validated figures.
//
// game: 'thali'  -> screens/ThaliGame.jsx (content in content/thali.js)
// game: 'rounds' -> screens/RoundsGame.jsx, played as a series of picture questions.
//
// A round:
//   prompt    the question (spoken aloud)
//   options   2-3 picture cards; `correct: true` marks the answer
//   praise    said after the right pick, explaining why
//   hint      said after another pick; gentle, never "wrong". That card fades out.
//   reveal    optional visual after the right pick, e.g. spoons of sugar per option
//   collect   emoji added to the module's collection tray when solved

const CHALLENGES = {
  thali: {
    en: 'At dinner today, find one vegetable on your plate!',
    hi: 'आज रात के खाने में अपनी थाली में एक सब्ज़ी ढूँढो!'
  },
  knowFood: {
    en: 'Ask your family which fruit grows near your home.',
    hi: 'घरवालों से पूछो, तुम्हारे घर के पास कौन सा फल उगता है।'
  },
  snacking: {
    en: 'Drink a glass of water when you get home.',
    hi: 'घर जाकर एक गिलास पानी पियो।'
  },
  quiz: {
    en: 'Show your family the healthy food you picked today.',
    hi: 'आज जो अच्छा खाना चुना, वो घरवालों को बताओ।'
  }
}

// --- Know Your Food: where food comes from, sugar and salt awareness ---
const KNOW_FOOD_ROUNDS = [
  {
    id: 'origin-milk',
    prompt: { en: 'Where does milk come from?', hi: 'दूध कहाँ से आता है?' },
    options: [
      { id: 'cow', emoji: '🐄', label: { en: 'Cow', hi: 'गाय' }, correct: true },
      { id: 'tree', emoji: '🌳', label: { en: 'Tree', hi: 'पेड़' } },
      { id: 'factory', emoji: '🏭', label: { en: 'Factory', hi: 'फ़ैक्ट्री' } }
    ],
    praise: {
      en: 'Yes! Milk comes from a cow or a buffalo. It makes your bones strong.',
      hi: 'हाँ! दूध गाय या भैंस से आता है। इससे हड्डियाँ मज़बूत होती हैं।'
    },
    hint: { en: 'Hmm, think of an animal on a farm!', hi: 'हम्म, खेत के किसी जानवर के बारे में सोचो!' },
    collect: '🥛'
  },
  {
    id: 'origin-mango',
    prompt: { en: 'Where does a mango grow?', hi: 'आम कहाँ उगता है?' },
    options: [
      { id: 'tree', emoji: '🌳', label: { en: 'On a tree', hi: 'पेड़ पर' }, correct: true },
      { id: 'ground', emoji: '🟫', label: { en: 'Under the ground', hi: 'ज़मीन के अंदर' } },
      { id: 'shop', emoji: '🏪', label: { en: 'In a shop', hi: 'दुकान में' } }
    ],
    praise: {
      en: 'Right! Mangoes grow on big trees in summer.',
      hi: 'सही! गर्मी में आम बड़े पेड़ों पर उगते हैं।'
    },
    hint: { en: 'Look up high! Where do fruits hang?', hi: 'ऊपर देखो! फल कहाँ लटकते हैं?' },
    collect: '🥭'
  },
  {
    id: 'origin-carrot',
    prompt: { en: 'Where does a carrot grow?', hi: 'गाजर कहाँ उगती है?' },
    options: [
      { id: 'ground', emoji: '🟫', label: { en: 'Under the ground', hi: 'ज़मीन के अंदर' }, correct: true },
      { id: 'tree', emoji: '🌳', label: { en: 'On a tree', hi: 'पेड़ पर' } },
      { id: 'cow', emoji: '🐄', label: { en: 'Cow', hi: 'गाय' } }
    ],
    praise: {
      en: 'Yes! A carrot grows hidden under the ground. Only its green leaves peek out.',
      hi: 'हाँ! गाजर ज़मीन के अंदर छिपकर उगती है। बस हरी पत्तियाँ बाहर दिखती हैं।'
    },
    hint: { en: 'Carrots like to hide. Where could they hide?', hi: 'गाजर छिपना पसंद करती है। कहाँ छिप सकती है?' },
    collect: '🥕'
  },
  {
    id: 'sugar-cola',
    prompt: { en: 'Which one has more sugar?', hi: 'किसमें ज़्यादा चीनी है?' },
    options: [
      { id: 'cola', emoji: '🥤', label: { en: 'Cold drink', hi: 'कोल्ड ड्रिंक' }, correct: true },
      { id: 'orange', emoji: '🍊', label: { en: 'Orange', hi: 'संतरा' } }
    ],
    praise: {
      en: 'Yes! A cold drink has lots and lots of sugar. An orange is sweet from nature.',
      hi: 'हाँ! कोल्ड ड्रिंक में बहुत सारी चीनी है। संतरा कुदरती मीठा है।'
    },
    hint: { en: 'An orange is sweet from nature. Try the other one!', hi: 'संतरा कुदरती मीठा है। दूसरा देखो!' },
    reveal: { emoji: '🥄', counts: { cola: 8, orange: 0 } },
    collect: '🍊'
  },
  {
    id: 'salt-chips',
    prompt: { en: 'Which one has a lot of salt?', hi: 'किसमें बहुत नमक है?' },
    options: [
      { id: 'chips', emoji: '🍟', label: { en: 'Chips', hi: 'चिप्स' }, correct: true },
      { id: 'cucumber', emoji: '🥒', label: { en: 'Cucumber', hi: 'खीरा' } }
    ],
    praise: {
      en: 'Right! Chips have a lot of salt and oil. Cucumber is fresh and crunchy.',
      hi: 'सही! चिप्स में बहुत नमक और तेल है। खीरा ताज़ा और कुरकुरा है।'
    },
    hint: { en: 'Cucumber is fresh from the farm. Try the other one!', hi: 'खीरा खेत से ताज़ा आता है। दूसरा देखो!' },
    reveal: { emoji: '🧂', counts: { chips: 5, cucumber: 0 } },
    collect: '🥒'
  }
]

// --- Smart Snacking: drinks, tiffin and market choices ---
const SNACKING_ROUNDS = [
  {
    id: 'thirsty',
    prompt: { en: 'You are thirsty after playing. What will you drink?', hi: 'खेलने के बाद प्यास लगी है। क्या पियोगे?' },
    options: [
      { id: 'water', emoji: '💧', label: { en: 'Water', hi: 'पानी' }, correct: true },
      { id: 'soda', emoji: '🥤', label: { en: 'Soda', hi: 'सोडा' } },
      { id: 'juice', emoji: '🧃', label: { en: 'Packet juice', hi: 'पैकेट जूस' } }
    ],
    praise: { en: 'Water is the best drink when you are thirsty!', hi: 'प्यास लगे तो पानी सबसे अच्छा है!' },
    hint: { en: 'That has a lot of sugar. What is best for thirst?', hi: 'उसमें बहुत चीनी है। प्यास के लिए सबसे अच्छा क्या है?' },
    collect: '💧'
  },
  {
    id: 'tiffin',
    prompt: { en: 'What will you put in your tiffin?', hi: 'टिफ़िन में क्या रखोगे?' },
    options: [
      { id: 'banana', emoji: '🍌', label: { en: 'Banana', hi: 'केला' }, correct: true },
      { id: 'chocolate', emoji: '🍫', label: { en: 'Chocolate', hi: 'चॉकलेट' } },
      { id: 'biscuit', emoji: '🍪', label: { en: 'Biscuits', hi: 'बिस्कुट' } }
    ],
    praise: { en: 'A banana gives you energy to learn and play!', hi: 'केला पढ़ने और खेलने के लिए ताकत देता है!' },
    hint: { en: 'That one is for sometimes. Can you find a fruit?', hi: 'वो कभी-कभी के लिए है। क्या तुम फल ढूँढ सकते हो?' },
    collect: '🍌'
  },
  {
    id: 'market',
    prompt: { en: 'At the market, you can pick one snack. Which one?', hi: 'बाज़ार में एक नाश्ता चुन सकते हो। कौन सा?' },
    options: [
      { id: 'chana', emoji: '🫘', label: { en: 'Roasted chana', hi: 'भुने चने' }, correct: true },
      { id: 'chips', emoji: '🍟', label: { en: 'Chips packet', hi: 'चिप्स का पैकेट' } }
    ],
    praise: { en: 'Roasted chana is tasty, crunchy and makes you strong!', hi: 'भुने चने स्वादिष्ट, कुरकुरे हैं और ताकत देते हैं!' },
    hint: { en: 'Chips have lots of salt and oil. What else is crunchy?', hi: 'चिप्स में बहुत नमक और तेल है। और क्या कुरकुरा है?' },
    collect: '🫘'
  },
  {
    id: 'after-school',
    prompt: { en: 'You are hungry after school. What is a good snack?', hi: 'स्कूल के बाद भूख लगी है। अच्छा नाश्ता क्या है?' },
    options: [
      { id: 'bhutta', emoji: '🌽', label: { en: 'Bhutta', hi: 'भुट्टा' }, correct: true },
      { id: 'donut', emoji: '🍩', label: { en: 'Donut', hi: 'डोनट' } },
      { id: 'candy', emoji: '🍭', label: { en: 'Lollipop', hi: 'लॉलीपॉप' } }
    ],
    praise: { en: 'Yes! A roasted bhutta is a healthy, filling snack.', hi: 'हाँ! भुना भुट्टा अच्छा और पेट भरने वाला नाश्ता है।' },
    hint: { en: 'That is very sweet. Which one grows on a farm?', hi: 'वो बहुत मीठा है। कौन सा खेत में उगता है?' },
    collect: '🌽'
  }
]

// Extra questions only for the quiz; the quiz also mixes in rounds from other modules.
const QUIZ_EXTRA_ROUNDS = [
  {
    id: 'colourful',
    prompt: { en: 'Which plate is more colourful and healthy?', hi: 'कौन सी थाली ज़्यादा रंग-बिरंगी और अच्छी है?' },
    options: [
      { id: 'mixed', emoji: '🥗', label: { en: 'Many colours', hi: 'कई रंग' }, correct: true },
      { id: 'fried', emoji: '🍟', label: { en: 'Only fried', hi: 'सिर्फ़ तला हुआ' } }
    ],
    praise: { en: 'Yes! Many colours on your plate means many good things for your body.', hi: 'हाँ! थाली में कई रंग, मतलब शरीर के लिए कई अच्छी चीज़ें।' },
    hint: { en: 'Look for the plate with green, red and yellow!', hi: 'हरे, लाल और पीले रंग वाली थाली ढूँढो!' },
    collect: '🥗'
  },
  {
    id: 'wash-hands',
    prompt: { en: 'What do we do before eating?', hi: 'खाने से पहले क्या करते हैं?' },
    options: [
      { id: 'wash', emoji: '🧼', label: { en: 'Wash hands', hi: 'हाथ धोते हैं' }, correct: true },
      { id: 'tv', emoji: '📺', label: { en: 'Watch TV', hi: 'टीवी देखते हैं' } }
    ],
    praise: { en: 'Yes! Clean hands keep germs away from your food.', hi: 'हाँ! साफ़ हाथ कीटाणुओं को खाने से दूर रखते हैं।' },
    hint: { en: 'Germs can be on our hands. What should we do?', hi: 'हाथों पर कीटाणु हो सकते हैं। क्या करना चाहिए?' },
    collect: '🧼'
  },
  {
    id: 'play',
    prompt: { en: 'What helps your body grow strong?', hi: 'शरीर को मज़बूत क्या बनाता है?' },
    options: [
      { id: 'play', emoji: '⚽', label: { en: 'Playing outside', hi: 'बाहर खेलना' }, correct: true },
      { id: 'phone', emoji: '📱', label: { en: 'Phone all day', hi: 'दिन भर फ़ोन' } }
    ],
    praise: { en: 'Yes! Running and playing make your body strong and happy.', hi: 'हाँ! दौड़ना और खेलना शरीर को मज़बूत और खुश बनाता है।' },
    hint: { en: 'Your body likes to move! Try again.', hi: 'शरीर को हिलना-डुलना पसंद है! फिर से देखो।' },
    collect: '⚽'
  }
]

export const QUIZ_LENGTH = 5

export const MODULES = [
  {
    id: 'thali',
    game: 'thali',
    emoji: '🍛',
    color: 'bg-mango',
    title: { en: 'Build My Thali', hi: 'मेरी थाली बनाओ' },
    badge: { emoji: '🍛', name: { en: 'Thali Star', hi: 'थाली स्टार' } },
    challenge: CHALLENGES.thali
  },
  {
    id: 'know-food',
    game: 'rounds',
    emoji: '🌾',
    color: 'bg-leaf',
    title: { en: 'Know Your Food', hi: 'अपने खाने को जानो' },
    badge: { emoji: '🔍', name: { en: 'Food Explorer', hi: 'खाना खोजी' } },
    intro: { en: "Let's find out where our food comes from!", hi: 'चलो पता करें, हमारा खाना कहाँ से आता है!' },
    rounds: KNOW_FOOD_ROUNDS,
    challenge: CHALLENGES.knowFood
  },
  {
    id: 'snacking',
    game: 'rounds',
    emoji: '💧',
    color: 'bg-sky',
    title: { en: 'Smart Snacking', hi: 'समझदारी से नाश्ता' },
    badge: { emoji: '🎒', name: { en: 'Smart Snacker', hi: 'समझदार नाश्ता' } },
    intro: { en: "Let's fill your tiffin with good snacks!", hi: 'चलो टिफ़िन में अच्छा नाश्ता भरें!' },
    rounds: SNACKING_ROUNDS,
    challenge: CHALLENGES.snacking
  },
  {
    id: 'quiz',
    game: 'rounds',
    emoji: '🏅',
    color: 'bg-plum',
    title: { en: 'Quiz & Badges', hi: 'क्विज़ और इनाम' },
    badge: { emoji: '🏆', name: { en: 'Quiz Champ', hi: 'क्विज़ चैंपियन' } },
    intro: { en: "Quiz time! Let's see what you know.", hi: 'क्विज़ का समय! देखें तुम क्या जानते हो।' },
    // A fresh mix every time: practice, not memorising one order.
    rounds: 'quiz',
    challenge: CHALLENGES.quiz
  }
]

export function getModule(id) {
  return MODULES.find((m) => m.id === id)
}

function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// The rounds to play for a module. Quiz rounds and option order are shuffled.
export function roundsFor(module) {
  const rounds =
    module.rounds === 'quiz'
      ? shuffle([...KNOW_FOOD_ROUNDS, ...SNACKING_ROUNDS, ...QUIZ_EXTRA_ROUNDS]).slice(0, QUIZ_LENGTH)
      : module.rounds
  return rounds.map((r) => ({ ...r, options: shuffle(r.options) }))
}
