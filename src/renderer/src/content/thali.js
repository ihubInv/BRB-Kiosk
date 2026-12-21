// Content for the "Build My Thali" game.
// PLACEHOLDER: foods, groups and copy to be validated by BRB's nutrition experts.
// Foods are meant to be local, seasonal and affordable for Delhi families.

// The five bowls (katoris) of the thali. Order = position around the plate.
export const GROUPS = [
  { id: 'grains', emoji: '🌾', color: '#F4B400', name: { en: 'grain', hi: 'अनाज' } },
  { id: 'pulses', emoji: '🫘', color: '#C0702E', name: { en: 'dal', hi: 'दाल' } },
  { id: 'veg', emoji: '🥬', color: '#3FA34D', name: { en: 'vegetable', hi: 'सब्ज़ी' } },
  { id: 'fruit', emoji: '🍎', color: '#E4572E', name: { en: 'fruit', hi: 'फल' } },
  { id: 'dairy', emoji: '🥛', color: '#29A8E0', name: { en: 'milk food', hi: 'दूध-दही' } }
]

// `group: null` marks a "sometimes food": it is gently sent back with a swap hint.
export const FOODS = [
  { id: 'roti', emoji: '🫓', group: 'grains', name: { en: 'Roti', hi: 'रोटी' } },
  { id: 'rice', emoji: '🍚', group: 'grains', name: { en: 'Rice', hi: 'चावल' } },
  { id: 'dal', emoji: '🍲', group: 'pulses', name: { en: 'Dal', hi: 'दाल' } },
  { id: 'chana', emoji: '🫘', group: 'pulses', name: { en: 'Chana', hi: 'चना' } },
  { id: 'carrot', emoji: '🥕', group: 'veg', name: { en: 'Carrot', hi: 'गाजर' } },
  { id: 'palak', emoji: '🥬', group: 'veg', name: { en: 'Palak', hi: 'पालक' } },
  { id: 'banana', emoji: '🍌', group: 'fruit', name: { en: 'Banana', hi: 'केला' } },
  { id: 'mango', emoji: '🥭', group: 'fruit', name: { en: 'Mango', hi: 'आम' } },
  { id: 'milk', emoji: '🥛', group: 'dairy', name: { en: 'Milk', hi: 'दूध' } },
  { id: 'paneer', emoji: '🧀', group: 'dairy', name: { en: 'Paneer', hi: 'पनीर' } },
  { id: 'chips', emoji: '🍟', group: null, name: { en: 'Chips', hi: 'चिप्स' } },
  { id: 'sweets', emoji: '🍬', group: null, name: { en: 'Sweets', hi: 'मिठाई' } },
  { id: 'cola', emoji: '🥤', group: null, name: { en: 'Cold drink', hi: 'कोल्ड ड्रिंक' } },
  { id: 'biscuit', emoji: '🍪', group: null, name: { en: 'Biscuits', hi: 'बिस्कुट' } }
]

// The "Done" button appears once this many bowls are filled.
export const MIN_GROUPS_TO_FINISH = 3

// Spoken lines. {food} and {group} are filled in at runtime.
export const LINES = {
  en: {
    intro: "Let's build a healthy thali! Touch a food, or drag it to your plate.",
    added: '{food}! That is a {group}.',
    sameGroup: 'You already have a {group}. Try a different food!',
    treat: '{food} is a sometimes food. Can you find something for an empty bowl?',
    allDone: 'Wow! Your thali has all five kinds of food!',
    partDone: 'Good thali! Next time, try to fill every bowl.',
    ready: 'My thali is ready!',
    next: 'Next'
  },
  hi: {
    intro: 'चलो एक अच्छी थाली बनाएँ! खाने को छुओ, या खींचकर थाली में रखो।',
    added: '{food}! ये {group} है।',
    sameGroup: '{group} तो थाली में है। कुछ अलग चुनो!',
    treat: '{food} कभी-कभी खाने की चीज़ है। खाली कटोरी के लिए कुछ और ढूँढो!',
    allDone: 'वाह! तुम्हारी थाली में पाँचों तरह का खाना है!',
    partDone: 'अच्छी थाली! अगली बार हर कटोरी भरने की कोशिश करना।',
    ready: 'मेरी थाली तैयार!',
    next: 'आगे'
  }
}

export function line(lang, key, vars = {}) {
  return LINES[lang][key].replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '')
}
