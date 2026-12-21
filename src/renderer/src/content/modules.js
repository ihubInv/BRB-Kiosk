// The four learning modules from the proposal. Each has one sample mission for now.
// PLACEHOLDER content and emoji art: real missions, illustrations and recorded audio
// replace these once BRB's nutrition experts have validated the content.
//
// A mission is one "decide by touch" question:
//   prompt   what the child is asked (spoken aloud)
//   options  2-3 picture choices; `healthy: true` marks the better choice
//   praise   said after a healthy choice, explaining why
//   hint     said after another choice; gentle, never "wrong"
//   challenge one small action to try offline
// Any text can later get an `audio` file path next to it for human recordings.

export const MODULES = [
  {
    id: 'thali',
    game: 'thali', // full drag-to-plate game in screens/ThaliGame.jsx
    emoji: '🍛',
    color: 'bg-mango',
    title: { en: 'Build My Thali', hi: 'मेरी थाली बनाओ' },
    mission: {
      prompt: {
        en: 'Your thali needs a vegetable. Which one will you add?',
        hi: 'तुम्हारी थाली में सब्ज़ी चाहिए। कौन सी डालोगे?'
      },
      options: [
        { id: 'carrot', emoji: '🥕', label: { en: 'Carrot', hi: 'गाजर' }, healthy: true },
        { id: 'chips', emoji: '🍟', label: { en: 'Chips', hi: 'चिप्स' } },
        { id: 'sweets', emoji: '🍬', label: { en: 'Sweets', hi: 'मिठाई' } }
      ],
      praise: {
        en: 'Yes! Vegetables make your thali colourful and help you grow strong.',
        hi: 'हाँ! सब्ज़ी से थाली रंग-बिरंगी बनती है और तुम मज़बूत बनते हो।'
      },
      hint: {
        en: 'Hmm, that is a treat. Can you find a vegetable?',
        hi: 'हम्म, वो तो कभी-कभी खाने वाली चीज़ है। क्या तुम सब्ज़ी ढूँढ सकते हो?'
      },
      challenge: {
        en: 'At dinner today, find one vegetable on your plate!',
        hi: 'आज रात के खाने में अपनी थाली में एक सब्ज़ी ढूँढो!'
      }
    }
  },
  {
    id: 'know-food',
    emoji: '🌾',
    color: 'bg-leaf',
    title: { en: 'Know Your Food', hi: 'अपने खाने को जानो' },
    mission: {
      prompt: {
        en: 'Which one is the healthier choice?',
        hi: 'इनमें से कौन सा ज़्यादा अच्छा है?'
      },
      options: [
        { id: 'orange', emoji: '🍊', label: { en: 'Orange', hi: 'संतरा' }, healthy: true },
        { id: 'cola', emoji: '🥤', label: { en: 'Cold drink', hi: 'कोल्ड ड्रिंक' } }
      ],
      praise: {
        en: 'Right! An orange is sweet from nature, and full of goodness.',
        hi: 'सही! संतरा कुदरती मीठा है और बहुत फ़ायदेमंद है।'
      },
      hint: {
        en: 'A cold drink has lots of sugar. Try the other one!',
        hi: 'कोल्ड ड्रिंक में बहुत चीनी होती है। दूसरा चुनकर देखो!'
      },
      challenge: {
        en: 'Ask your family which fruit grows near your home.',
        hi: 'घरवालों से पूछो, तुम्हारे घर के पास कौन सा फल उगता है।'
      }
    }
  },
  {
    id: 'snacking',
    emoji: '💧',
    color: 'bg-sky',
    title: { en: 'Smart Snacking', hi: 'समझदारी से नाश्ता' },
    mission: {
      prompt: {
        en: 'You are thirsty after playing. What will you drink?',
        hi: 'खेलने के बाद प्यास लगी है। क्या पियोगे?'
      },
      options: [
        { id: 'water', emoji: '💧', label: { en: 'Water', hi: 'पानी' }, healthy: true },
        { id: 'soda', emoji: '🥤', label: { en: 'Soda', hi: 'सोडा' } },
        { id: 'juice', emoji: '🧃', label: { en: 'Packet juice', hi: 'पैकेट जूस' } }
      ],
      praise: {
        en: 'Water is the best drink when you are thirsty!',
        hi: 'प्यास लगे तो पानी सबसे अच्छा है!'
      },
      hint: {
        en: 'That has a lot of sugar. What is the best drink for thirst?',
        hi: 'उसमें बहुत चीनी है। प्यास के लिए सबसे अच्छा क्या है?'
      },
      challenge: {
        en: 'Drink a glass of water when you get home.',
        hi: 'घर जाकर एक गिलास पानी पियो।'
      }
    }
  },
  {
    id: 'quiz',
    emoji: '🏅',
    color: 'bg-plum',
    title: { en: 'Quiz & Badges', hi: 'क्विज़ और इनाम' },
    mission: {
      prompt: {
        en: 'Which snack is best for your tiffin?',
        hi: 'टिफ़िन के लिए कौन सा नाश्ता सबसे अच्छा है?'
      },
      options: [
        { id: 'banana', emoji: '🍌', label: { en: 'Banana', hi: 'केला' }, healthy: true },
        { id: 'biscuit', emoji: '🍪', label: { en: 'Biscuits', hi: 'बिस्कुट' } },
        { id: 'chocolate', emoji: '🍫', label: { en: 'Chocolate', hi: 'चॉकलेट' } }
      ],
      praise: {
        en: 'A banana gives you energy to learn and play!',
        hi: 'केला पढ़ने और खेलने के लिए ताकत देता है!'
      },
      hint: {
        en: 'That one is for sometimes. Can you find a fruit?',
        hi: 'वो कभी-कभी के लिए है। क्या तुम फल ढूँढ सकते हो?'
      },
      challenge: {
        en: 'Show your family the healthy snack you picked today.',
        hi: 'आज जो अच्छा नाश्ता चुना, वो घरवालों को बताओ।'
      }
    }
  }
]

export function getModule(id) {
  return MODULES.find((m) => m.id === id)
}
