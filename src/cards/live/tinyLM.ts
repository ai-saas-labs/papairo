/**
 * A real, tiny language model that runs in the browser: it counts which word follows which
 * in the sentences below, and guesses the next word from those counts.
 * Big chatbots do the same job (guess the next word) with a giant neural network and trillions of words.
 * This one reads about a hundred sentences, so it is small enough to show every number it uses.
 */
export const CORPUS = `
thank you so much for your help today.
thank you for the lovely dinner last night.
thank you for coming to my party.
i love my dog and my dog loves me.
i love pizza with extra cheese.
i love the smell of rain in the morning.
i want to learn how ai really works.
i want to go to the beach this weekend.
i want a cup of tea with honey.
i think the weather will be sunny tomorrow.
i think my phone needs a new battery.
i think you are right about that.
i am going to the park with my friends.
i am learning something new every day.
i am so happy to see you again.
i can not find my keys anywhere.
i can help you with your homework.
i need a cup of coffee before work.
i need to call my mom tonight.
i will see you at the park tomorrow.
i will send you the photos tonight.
my dog likes to play in the park.
my dog sleeps on the sofa all day.
my cat sat on the mat and slept.
my cat likes to sleep in the sun.
my mom makes the best pizza in town.
my friends and i went to the beach.
my phone is almost out of battery.
my favourite food is pizza with cheese.
the cat sat on the mat.
the cat chased the dog around the park.
the dog ran to the park with the ball.
the dog barked at the cat all night.
the weather is lovely today.
the weather will be rainy tomorrow.
the sun is shining and the sky is blue.
the sky is dark and the rain is coming.
the pizza was hot and the cheese was perfect.
the coffee here is really good.
the movie was so much fun.
the kids played in the park all day.
the train to work was late again.
can you help me with my homework.
can you send me the photos from the party.
can you call me when you get home.
can i have a cup of tea please.
can we go to the beach this weekend.
please send me the photos tonight.
please call me when you get home.
please help me find my keys.
see you tomorrow at the park.
see you at the party tonight.
have a lovely day.
have a great weekend with your friends.
good morning and have a great day.
good night and sleep well.
let us go to the park after lunch.
let us order pizza for dinner tonight.
we went to the beach and played all day.
we love to eat pizza on friday night.
we are going to the movie tonight.
she is my best friend.
she likes to read books in the park.
he plays football with his friends after school.
he is learning how to cook pizza.
ai can write a story in a few seconds.
ai can help you with your homework.
ai learns from lots of examples.
ai guesses the next word again and again.
a computer can learn from examples.
a cup of tea makes everything better.
a walk in the park is always a good idea.
it is raining again today.
it is so much fun to learn new things.
it was a lovely day at the beach.
how are you today.
how was your weekend.
how was the party last night.
what time is the movie tonight.
what are you doing this weekend.
where are my keys.
happy birthday to you.
happy birthday my friend.
happy new year to you and your family.
`

const ENDS = new Set(['.'])

function tokenize(text: string) {
  return text
    .toLowerCase()
    .replace(/[.]/g, ' . ')
    .split(/\s+/)
    .filter(Boolean)
}

type Counts = Map<string, Map<string, number>>

function add(m: Counts, key: string, next: string) {
  let row = m.get(key)
  if (!row) m.set(key, (row = new Map()))
  row.set(next, (row.get(next) ?? 0) + 1)
}

/** Train: count every pair (one word of context) and every triple (two words of context). */
function train(text: string) {
  const bi: Counts = new Map()
  const tri: Counts = new Map()
  const vocab = new Set<string>()
  for (const line of text.trim().split('\n')) {
    const w = tokenize(line)
    w.forEach((x) => vocab.add(x))
    for (let i = 0; i + 1 < w.length; i++) {
      add(bi, w[i], w[i + 1])
      if (i + 2 < w.length) add(tri, `${w[i]} ${w[i + 1]}`, w[i + 2])
    }
  }
  return { bi, tri, vocab, sentences: text.trim().split('\n').length, words: tokenize(text).filter((x) => !ENDS.has(x)).length }
}

export const MODEL = train(CORPUS)

export type Guess = { word: string; p: number }

/**
 * The model's guesses for the next word, most likely first, with real probabilities in percent.
 * It looks at the last two words if it has seen them together, else just the last word.
 */
export function nextWords(words: string[], k = 3): { guesses: Guess[]; context: string[] } {
  const last2 = words.slice(-2).join(' ')
  const last1 = words[words.length - 1]
  let row = words.length >= 2 ? MODEL.tri.get(last2) : undefined
  let context = words.slice(-2)
  // Two words of context only when they leave a real choice; otherwise fall back to one word, as real models smooth their guesses.
  if (!row || row.size < 2) {
    row = MODEL.bi.get(last1)
    context = [last1]
  }
  if (!row) return { guesses: [], context: [] }
  const total = [...row.values()].reduce((a, b) => a + b, 0)
  const guesses = [...row.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, k)
    .map(([word, n]) => ({ word, p: Math.round((n / total) * 100) }))
  return { guesses, context }
}

export const knows = (word: string) => MODEL.vocab.has(word.toLowerCase())
