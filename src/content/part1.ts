import type { Part } from './types'

export const part1: Part = {
  id: 'part-1',
  number: 1,
  title: 'What is AI?',
  level: 'Beginner',
  episodes: [
    {
      id: 'what-is-ai',
      number: 1,
      title: 'What is AI?',
      tagline: 'How you spot a bulb, and how a computer could too',
      emoji: '💡',
      minutes: 1,
      reward: { title: 'Curious Mind', pose: 'level-up', line: 'You just learned what AI really is!' },
      cards: [
        { type: 'talk', pose: 'happy', text: "Hi, I'm Papi! 👋", sub: 'Quick question for you…' },
        {
          type: 'choice',
          prompt: 'What is this?',
          visual: 'bulb',
          options: [
            { label: 'A light bulb', emoji: '💡', correct: true, feedback: 'Yes! You knew it in a blink.' },
            { label: 'A pear', emoji: '🍐', feedback: 'Close shape, but look again: glass top, metal screw base.' },
          ],
        },
        { type: 'talk', pose: 'curious', text: 'You knew it instantly.', sub: 'But… how did you know? 🤔' },
        {
          type: 'reveal',
          title: 'Your brain quietly did 4 things',
          items: [
            { emoji: '🔵', text: 'Saw its shape' },
            { emoji: '🧩', text: 'Spotted patterns: glass on top, screw at the bottom' },
            { emoji: '🎨', text: 'Noticed its color' },
            { emoji: '🧠', text: 'Matched it with bulbs you have seen before' },
          ],
          outro: 'You built this skill over years of learning and experience.',
        },
        { type: 'talk', pose: 'thinking', text: 'Now… what if we want a computer to do the same?' },
        {
          type: 'choice',
          prompt: 'Can a computer learn to recognize a bulb?',
          visual: '🖥️',
          options: [
            { label: 'Yes, if we teach it', emoji: '✅', correct: true, feedback: "Exactly! That's where AI comes in." },
            { label: 'No, never', emoji: '🚫', feedback: 'It can! Your phone already recognizes faces and objects.' },
          ],
        },
        {
          type: 'insight',
          tag: 'Key idea',
          emoji: '✨',
          title: 'Artificial Intelligence',
          text: 'Teaching computers to do things that normally need human intelligence, like seeing, understanding and deciding.',
        },
        {
          type: 'multi',
          prompt: 'Tap everything that uses AI',
          options: [
            { label: 'Face unlock', emoji: '🤳', correct: true },
            { label: 'Voice assistant', emoji: '🗣️', correct: true },
            { label: 'Movie suggestions', emoji: '🍿', correct: true },
            { label: 'Light switch', emoji: '🔌', correct: false },
          ],
          feedback: 'A light switch just follows on/off. The other three recognize, understand or predict.',
        },
        {
          type: 'recap',
          title: 'Episode 1 in a nutshell',
          points: [
            'You recognize things using shape, patterns and memory.',
            'AI = computers doing things that need human-like intelligence.',
            'You already use AI every day.',
          ],
        },
      ],
    },
    {
      id: 'what-is-ml',
      number: 2,
      title: 'What is Machine Learning?',
      tagline: 'Writing rules vs learning from examples',
      emoji: '📚',
      minutes: 1,
      reward: { title: 'Pattern Spotter', pose: 'level-up', line: 'You can spot the difference between rules and learning!' },
      cards: [
        { type: 'talk', pose: 'thinking', text: 'How do we make a computer smart?', sub: 'There are two ways. Let’s try both.' },
        {
          type: 'reveal',
          title: 'Way 1: Write the rules ✍️',
          items: [
            { emoji: '👂', text: 'IF it has pointy ears…' },
            { emoji: '〰️', text: 'AND it has whiskers…' },
            { emoji: '🐱', text: 'THEN it’s a cat!' },
          ],
          outro: 'Sounds easy. But watch this…',
        },
        {
          type: 'choice',
          prompt: 'This cat has folded ears. What does our rule say?',
          visual: 'foldcat',
          options: [
            { label: 'Not a cat!', emoji: '❌', correct: true, feedback: 'Right, and that’s wrong! Rules break on surprises.' },
            { label: 'A cat', emoji: '🐱', feedback: 'You know it’s a cat. But the rule needs pointy ears, so it says “not a cat”.' },
          ],
        },
        { type: 'talk', pose: 'oops', text: 'The world has too many surprises to write a rule for each one.' },
        {
          type: 'reveal',
          title: 'Way 2: Learn from examples 🧠',
          items: [
            { emoji: '🖼️', text: 'Show the computer thousands of cat photos' },
            { emoji: '🔍', text: 'It finds the patterns by itself' },
            { emoji: '🎯', text: 'Now it spots cats it has never seen' },
          ],
        },
        {
          type: 'insight',
          tag: 'Key idea',
          emoji: '📚',
          title: 'Machine Learning',
          text: 'A way to build AI where computers learn patterns from examples, instead of following rules we write.',
        },
        {
          type: 'choice',
          prompt: 'Be the machine! Find the pattern:  2 → 4,  3 → 6,  5 → 10.  So 7 → ?',
          visual: '🔢',
          options: [
            { label: '14', correct: true, feedback: 'You learned “double it” from examples. That’s machine learning!' },
            { label: '12', feedback: 'Look again: each answer is the number times 2.' },
            { label: '9', feedback: 'Not quite. Each answer is the number times 2.' },
          ],
        },
        {
          type: 'sort',
          prompt: 'Rules or learning?',
          buckets: [
            { id: 'rules', label: 'Fixed rules', emoji: '✍️' },
            { id: 'learn', label: 'Learns from examples', emoji: '🧠' },
          ],
          items: [
            { label: 'Calculator adding numbers', emoji: '🧮', bucket: 'rules', why: 'Adding never changes, so a rule is perfect.' },
            { label: 'Spam filter', emoji: '📧', bucket: 'learn', why: 'It learns from emails people marked as spam.' },
            { label: 'Alarm clock', emoji: '⏰', bucket: 'rules', why: 'Ring at 7:00. A simple rule.' },
            { label: 'Photo app finding faces', emoji: '📸', bucket: 'learn', why: 'Faces vary too much for rules, so it learns.' },
          ],
        },
        {
          type: 'recap',
          title: 'Episode 2 in a nutshell',
          points: [
            'Rules work for simple, fixed tasks.',
            'Real life is messy, so rules break.',
            'Machine learning = learning patterns from examples.',
          ],
        },
      ],
    },
    {
      id: 'how-machines-learn',
      number: 3,
      title: 'How a machine learns',
      tagline: 'Data → training → testing, like studying for an exam',
      emoji: '🎓',
      minutes: 1,
      reward: { title: 'Data Student', pose: 'learning', line: 'You know how machines study and take exams!' },
      cards: [
        { type: 'talk', pose: 'learning', text: 'Remember studying for an exam?', sub: 'Machines learn in a very similar way.' },
        {
          type: 'order',
          prompt: 'Put your exam prep in order',
          items: [
            { label: 'Collect your notes', emoji: '📒' },
            { label: 'Study and practice', emoji: '✏️' },
            { label: 'Take the exam', emoji: '📝' },
          ],
          feedback: 'Machines do the same three steps!',
        },
        {
          type: 'reveal',
          title: 'A machine learns in 3 steps',
          items: [
            { emoji: '📦', text: 'Data: lots of examples, like photos labeled “cat” or “dog”' },
            { emoji: '🏋️', text: 'Training: it studies them and slowly adjusts itself' },
            { emoji: '✅', text: 'Testing: we check it on NEW photos it has never seen' },
          ],
        },
        {
          type: 'train',
          prompt: 'Help it study! Tap to run a training round.',
          steps: [
            { accuracy: 38, note: 'Round 1: mostly guessing 😅' },
            { accuracy: 71, note: 'Round 2: patterns are clicking!' },
            { accuracy: 93, note: 'Round 3: getting really good 🎉' },
          ],
          done: 'Each round it fixes its mistakes a little. Ready for the exam!',
        },
        {
          type: 'choice',
          prompt: 'Why test with NEW photos, not the ones it studied?',
          visual: '🧐',
          options: [
            { label: 'To check it truly learned, not just memorized', emoji: '🎯', correct: true, feedback: 'Yes! Like an exam with fresh questions.' },
            { label: 'Because the old photos are used up', emoji: '🗑️', feedback: 'Nope. Old photos would let it pass by memorizing answers.' },
          ],
        },
        {
          type: 'insight',
          tag: 'Remember',
          emoji: '🥗',
          title: 'Good data in, good results out',
          text: 'A machine is only as good as the examples it learns from. Messy or one-sided data leads to bad answers.',
        },
        {
          type: 'choice',
          prompt: 'It only studied cats in daylight. Now it sees a cat at night…',
          visual: '🌙',
          options: [
            { label: 'It might struggle', emoji: '😬', correct: true, feedback: 'Right. It never saw night photos, so it may get confused.' },
            { label: 'No problem at all', emoji: '😎', feedback: 'Risky! It never practiced on dark photos.' },
          ],
        },
        {
          type: 'recap',
          title: 'Episode 3 in a nutshell',
          points: ['Data = the study material.', 'Training = studying and adjusting.', 'Testing = the exam, on new examples.'],
        },
      ],
    },
    {
      id: 'three-ways',
      number: 4,
      title: '3 ways machines learn',
      tagline: 'Supervised, unsupervised and reinforcement',
      emoji: '🧭',
      minutes: 2,
      reward: { title: 'Learning Explorer', pose: 'proud', line: 'You know all three ways machines learn!' },
      cards: [
        { type: 'talk', pose: 'curious', text: 'Machines learn in 3 main ways.', sub: 'Funny thing: you learn these ways too.' },
        {
          type: 'insight',
          tag: 'Way 1',
          emoji: '🏷️',
          title: 'Supervised learning',
          text: 'Learning with an answer key. Every example has a label, like “spam” or “not spam”.',
        },
        {
          type: 'insight',
          tag: 'Way 2',
          emoji: '🫧',
          title: 'Unsupervised learning',
          text: 'No answer key. The machine finds groups on its own, like shoppers with similar habits.',
        },
        {
          type: 'insight',
          tag: 'Way 3',
          emoji: '🏆',
          title: 'Reinforcement learning',
          text: 'Trial and error with rewards. Like training a puppy with treats, or an AI learning to win a game.',
        },
        {
          type: 'sort',
          prompt: 'Which way is it?',
          buckets: [
            { id: 'sup', label: 'Supervised', emoji: '🏷️' },
            { id: 'unsup', label: 'Unsupervised', emoji: '🫧' },
            { id: 'rl', label: 'Reinforcement', emoji: '🏆' },
          ],
          items: [
            { label: 'Learning from X-rays labeled “healthy” or “sick”', emoji: '🩻', bucket: 'sup', why: 'Each X-ray comes with the answer.' },
            { label: 'Grouping songs that sound alike, no labels', emoji: '🎵', bucket: 'unsup', why: 'No answers given. It finds groups itself.' },
            { label: 'Game AI gets points for winning', emoji: '🎮', bucket: 'rl', why: 'Rewards guide it through trial and error.' },
            { label: 'Robot learns to walk by falling and retrying', emoji: '🤖', bucket: 'rl', why: 'Each step that works is rewarded.' },
          ],
        },
        {
          type: 'choice',
          prompt: 'A baby learns that crying brings milk 🍼. Which way is that most like?',
          visual: '👶',
          options: [
            { label: 'Supervised', emoji: '🏷️', feedback: 'Nobody gave the baby labeled examples. Try again!' },
            { label: 'Reinforcement', emoji: '🏆', correct: true, feedback: 'Yes! Action → reward → do it again.' },
            { label: 'Unsupervised', emoji: '🫧', feedback: 'Close, but the milk is a reward. Try again!' },
          ],
        },
        {
          type: 'recap',
          title: 'Episode 4 in a nutshell',
          points: ['Supervised: learn from labeled answers.', 'Unsupervised: find groups without answers.', 'Reinforcement: learn by rewards.'],
        },
      ],
    },
    {
      id: 'what-is-a-model',
      number: 5,
      title: 'What is a model?',
      tagline: 'The “brain” that comes out of training',
      emoji: '🧠',
      minutes: 1,
      reward: { title: 'Model Maker', pose: 'graduation', line: 'Part 1 complete. You understand the basics of AI!' },
      cards: [
        { type: 'talk', pose: 'thinking', text: 'After all that training…', sub: 'what do we actually get at the end?' },
        {
          type: 'reveal',
          title: 'The recipe',
          items: [
            { emoji: '📦', text: 'Data' },
            { emoji: '🏋️', text: '+ Training' },
            { emoji: '🧠', text: '= a Model!' },
          ],
        },
        {
          type: 'insight',
          tag: 'Key idea',
          emoji: '🧠',
          title: 'Model',
          text: 'The “brain” that comes out of training. It stores what was learned, saved as a big file of numbers.',
        },
        {
          type: 'tryModel',
          prompt: 'Try our trained pet model! Tap a photo.',
          inputs: [
            { emoji: '🐱', label: 'Photo 1', guess: 'Cat', confidence: 96, note: 'It learned cat patterns well.' },
            { emoji: '🐶', label: 'Photo 2', guess: 'Dog', confidence: 94, note: 'Floppy ears, snout: dog!' },
            { emoji: '🦊', label: 'Photo 3', guess: 'Dog?', confidence: 52, note: 'It never saw a fox in training, so it guesses. A model only knows what it learned.' },
          ],
        },
        {
          type: 'choice',
          prompt: 'Is a model a list of rules someone typed in?',
          visual: '📜',
          options: [
            { label: 'No, it’s patterns it learned', emoji: '🧠', correct: true, feedback: 'Exactly. Nobody wrote the rules. Training found them.' },
            { label: 'Yes, a list of rules', emoji: '✍️', feedback: 'That was Way 1 from Episode 2. A model learns its patterns from data.' },
          ],
        },
        {
          type: 'talk',
          pose: 'proud',
          text: 'Apps like ChatGPT, Claude and Gemini run on models too.',
          sub: 'Just very, very big ones. You’ll meet them in Part 3!',
        },
        {
          type: 'recap',
          title: 'Part 1 in a nutshell',
          points: [
            'AI: computers doing smart, human-like tasks.',
            'Machine learning: learning from examples.',
            'Data → training → testing.',
            'Supervised, unsupervised, reinforcement.',
            'A model is the trained “brain”.',
          ],
        },
      ],
    },
  ],
}

/** Coming next, shown as a single teaser so the journey stays focused. */
export const upcomingParts = [
  { number: 2, title: 'Inside the AI brain', emoji: '🧠' },
  { number: 3, title: 'How ChatGPT-style AI works', emoji: '💬' },
  { number: 4, title: 'Using AI well', emoji: '🛠️' },
  { number: 5, title: 'AI with your own data', emoji: '📂' },
  { number: 6, title: 'AI that takes action', emoji: '🚀' },
]
