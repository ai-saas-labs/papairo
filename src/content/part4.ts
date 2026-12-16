import type { Part } from './types'

export const part4: Part = {
  id: 'part-4',
  number: 4,
  title: 'Using AI well',
  emoji: '🛠️',
  blurb: 'Ask better, catch made-up answers, and pick the right AI.',
  outcome: {
    stage: 'You can use AI well',
    youCan: [
      'Get better answers by asking clearly, with examples and step by step',
      'Know when to trust an AI answer and when to check it',
      'Pick the right kind of AI for a job',
    ],
  },
  episodes: [
    {
      id: 'prompt-engineering',
      number: 19,
      title: 'How to ask AI better',
      tagline: 'Clear asks, examples and step-by-step thinking',
      emoji: '✍️',
      minutes: 2,
      reward: { title: 'Prompt Crafter', pose: 'level-up', line: 'You can now get much better answers from any AI!' },
      canDo: 'Write prompts that get clearly better answers',
      cards: [
        { type: 'talk', pose: 'happy', text: 'The answer you get depends a lot on how you ask.', sub: 'Whatever you type to an AI is called a “prompt”.' },
        {
          type: 'talk',
          pose: 'thinking',
          text: 'Imagine telling a tailor: “Make me a shirt.”',
          sub: 'What size? What colour? Full sleeves or half? You’d get something, but probably not what you wanted. AI is the same.',
        },
        {
          type: 'chat',
          prompt: 'Same AI, two prompts. Send both and compare.',
          turns: [
            {
              label: 'Unclear prompt',
              user: 'Write about dogs.',
              ai: 'Dogs are domesticated animals that have lived with humans for thousands of years. There are many breeds…',
              note: 'It had to guess what you wanted, so you got something boring.',
            },
            {
              label: 'Clear prompt',
              user: 'Write a 2-line, funny Instagram caption for a photo of my sleepy dog.',
              ai: 'Professional napper. Part-time snack inspector. 😴🐾\nDo not disturb unless you have biscuits.',
              note: 'You told it what to write, how long, what tone and about what. Much better!',
              good: true,
            },
          ],
        },
        {
          type: 'insight',
          tag: 'In simple words',
          emoji: '✍️',
          title: 'Asking clearly',
          term: 'Prompt engineering',
          text: 'Giving the AI everything it needs: what you want, the background, how the answer should look, and who it’s for. That’s it. People call this “prompt engineering”, but it’s really just asking clearly.',
        },
        {
          type: 'reveal',
          title: '3 simple tricks that work',
          items: [
            { emoji: '🎭', text: 'Give it a role first, like “You are a patient maths teacher”. Experts call this a “system prompt”.' },
            { emoji: '📋', text: 'Show one or two examples of what you want. Experts call this “few-shot”.' },
            { emoji: '🪜', text: 'Ask it to think step by step before giving the answer.' },
          ],
        },
        {
          type: 'match',
          prompt: 'Match the trick to the prompt',
          pairs: [
            { a: 'Give it a role', b: '“You are a friendly travel guide.”' },
            { a: 'Show an example', b: '“Like this: India → 🇮🇳. Now do Japan.”' },
            { a: 'Step by step', b: '“Work it out one step at a time.”' },
          ],
          feedback: 'Role, examples, steps. Three tricks you can use today.',
        },
        {
          type: 'chat',
          prompt: 'A tricky sum. Try it with and without “step by step”.',
          turns: [
            {
              label: 'Just answer',
              user: 'I had 23 apples, used 20 for a pie, then bought 6 more. How many now? Answer only.',
              ai: '27',
              note: 'It rushed to an answer and got it wrong. Rushing causes mistakes, for AI too.',
            },
            {
              label: 'Step by step',
              user: 'Same question, but think step by step.',
              ai: 'Start with 23. Use 20 → 3 left. Buy 6 more → 3 + 6 = 9. The answer is 9.',
              note: 'Writing out each step gave it room to think, so it got it right.',
              good: true,
            },
          ],
        },
        {
          type: 'multi',
          prompt: 'Tap everything that makes a prompt better',
          options: [
            { label: 'Say how the answer should look', emoji: '📐', correct: true },
            { label: 'Give some background', emoji: '🧾', correct: true },
            { label: 'Show an example', emoji: '📋', correct: true },
            { label: 'Keep it short and mysterious', emoji: '🕵️', correct: false },
          ],
          feedback: 'Clear beats clever. The AI can’t read your mind.',
          hint: 'Not quite. Which ones give the AI more to work with?',
        },
        {
          type: 'recap',
          title: 'Episode 19 in a nutshell',
          points: ['Say what you want, the background, the look and who it’s for.', 'Give a role, show an example, ask for steps.', 'A clearer ask gets a better answer.'],
        },
      ],
    },
    {
      id: 'hallucinations',
      number: 20,
      title: 'When AI makes things up',
      tagline: 'Why it happens, and how to catch it',
      emoji: '🫠',
      minutes: 1,
      reward: { title: 'Fact Checker', pose: 'investigating', line: 'You know when to trust an AI, and when to check!' },
      canDo: 'Spot when AI may be making things up, and reduce it',
      cards: [
        { type: 'talk', pose: 'oops', text: 'Sometimes AI says something totally wrong…', sub: '…and sounds completely sure about it.' },
        {
          type: 'chat',
          prompt: 'Ask about a book that doesn’t exist.',
          turns: [
            {
              label: 'Ask the AI',
              user: 'Tell me the story of the 1987 novel “The Glass Lighthouse of Mumbai”.',
              ai: '“The Glass Lighthouse of Mumbai” (1987) follows Arjun, a lighthouse keeper who finds letters hidden in the lamp room…',
              note: 'That book doesn’t exist. The AI made up a story instead of saying “I don’t know”.',
            },
          ],
        },
        {
          type: 'talk',
          pose: 'thinking',
          text: 'Remember the student who didn’t study, but still fills the exam paper with confident answers?',
          sub: 'They’re not trying to cheat. They just write what sounds right. AI does the same.',
        },
        {
          type: 'insight',
          tag: 'In simple words',
          emoji: '🫠',
          title: 'Confident, but wrong',
          term: 'Hallucination',
          text: 'When an AI says something false as if it were a fact. It isn’t lying. It’s guessing words that sound right, and sometimes they aren’t true. Experts call this a “hallucination”.',
        },
        {
          type: 'choice',
          prompt: 'Why does this happen?',
          visual: '🔮',
          options: [
            { label: 'It guesses likely words, it doesn’t check facts', emoji: '🔮', correct: true, feedback: 'Right. Most of the time “likely” and “true” match. When they don’t, it makes things up.' },
            { label: 'It wants to trick you', emoji: '😈', feedback: 'It has no wish to trick anyone. It just writes what sounds most likely, even when it doesn’t know.' },
          ],
        },
        {
          type: 'sort',
          prompt: 'Trust it, or double-check it?',
          buckets: [
            { id: 'ok', label: 'Usually fine', emoji: '👍' },
            { id: 'check', label: 'Always check', emoji: '🔍' },
          ],
          items: [
            { label: 'Making your email sound more polite', emoji: '✉️', bucket: 'ok', why: 'You can read it and judge it yourself. No facts involved.' },
            { label: 'How much medicine to take', emoji: '💊', bucket: 'check', why: 'A wrong answer could hurt someone. Ask a doctor or check a trusted source.' },
            { label: 'Ideas for a birthday party theme', emoji: '🎉', bucket: 'ok', why: 'There’s no wrong answer when you’re collecting ideas.' },
            { label: 'A court case to quote in front of a judge', emoji: '⚖️', bucket: 'check', why: 'AI has made up fake court cases before. Always check.' },
          ],
        },
        {
          type: 'reveal',
          title: 'How to get fewer made-up answers',
          items: [
            { emoji: '📎', text: 'Give it the real text, and ask it to answer only from that' },
            { emoji: '🙋', text: 'Tell it that saying “I don’t know” is OK' },
            { emoji: '🔗', text: 'Ask where it got the answer, then actually open the link' },
            { emoji: '🔍', text: 'Check anything important yourself' },
          ],
        },
        {
          type: 'choice',
          prompt: 'The AI sounds very sure. Does that mean it’s right?',
          visual: '😎',
          options: [
            { label: 'No. It sounds sure either way', emoji: '🙅', correct: true, feedback: 'Exactly. The tone tells you nothing. Check what matters.' },
            { label: 'Yes, sure means correct', emoji: '✅', feedback: 'Careful! It sounds just as sure when it’s wrong.' },
          ],
        },
        {
          type: 'recap',
          title: 'Episode 20 in a nutshell',
          points: ['AI sometimes makes things up and sounds sure.', 'It happens because it guesses likely words.', 'Give it real text, allow “I don’t know”, and check.'],
        },
      ],
    },
    {
      id: 'open-vs-closed-models',
      number: 21,
      title: 'Online AI vs AI you can download',
      tagline: 'ChatGPT, Claude and Gemini vs Llama, Mistral and Qwen',
      emoji: '🔓',
      minutes: 1,
      reward: { title: 'Model Picker', pose: 'graduation', line: 'Part 4 complete. You can use AI well!' },
      canDo: 'Choose between a closed model and an open one',
      cards: [
        { type: 'talk', pose: 'curious', text: 'There are many AI models out there.', sub: 'They come in two big families.' },
        {
          type: 'talk',
          pose: 'thinking',
          text: 'Think of eating at a restaurant vs getting the recipe to cook at home.',
          sub: 'The restaurant is easy, but you eat there. With the recipe, you cook it in your own kitchen.',
        },
        {
          type: 'insight',
          tag: 'Family 1 · Restaurant',
          emoji: '🔒',
          title: 'You use it on their computers',
          term: 'Closed models',
          text: 'The company keeps the AI on its own computers. You use it through their app or website. Your messages go to them. Examples: ChatGPT, Claude, Gemini. These are called “closed models”.',
        },
        {
          type: 'insight',
          tag: 'Family 2 · Recipe',
          emoji: '🔓',
          title: 'You can download it',
          term: 'Open-weight models',
          text: 'The company shares the AI file for free, so anyone can download it and run it on their own computer. Examples: Llama, Mistral, Qwen. These are called “open-weight models” (the “weights” are the billions of little number knobs inside the AI).',
        },
        {
          type: 'sort',
          prompt: 'Restaurant (closed) or recipe (open)?',
          buckets: [
            { id: 'closed', label: 'Closed', emoji: '🔒' },
            { id: 'open', label: 'Open', emoji: '🔓' },
          ],
          items: [
            { label: 'GPT (OpenAI)', emoji: '🟢', bucket: 'closed', why: 'You use it through ChatGPT or OpenAI’s service.' },
            { label: 'Llama (Meta)', emoji: '🦙', bucket: 'open', why: 'Meta shares the file for anyone to download.' },
            { label: 'Claude (Anthropic)', emoji: '🟠', bucket: 'closed', why: 'It runs on Anthropic’s computers and their partners’.' },
            { label: 'Mistral and Qwen', emoji: '🌬️', bucket: 'open', why: 'Both have models you can download and run yourself.' },
            { label: 'Gemini (Google)', emoji: '🔷', bucket: 'closed', why: 'You use it through Google’s apps.' },
          ],
        },
        {
          type: 'match',
          prompt: 'Match each need to the better choice',
          pairs: [
            { a: 'Best quality, nothing to set up', b: 'Closed, through an app' },
            { a: 'Data must never leave my computer', b: 'Open, on my own computer' },
            { a: 'No charge for every message', b: 'Open, free to run on my laptop' },
          ],
          feedback: 'Neither family is “the best”. It depends on what you need.',
        },
        {
          type: 'choice',
          prompt: 'A hospital must keep patient records inside its own building. What should it use?',
          visual: '🏥',
          options: [
            { label: 'An open model on its own computers', emoji: '🔓', correct: true, feedback: 'Yes. Nothing leaves the building, and the hospital stays in control.' },
            { label: 'Paste the records into any free chatbot', emoji: '🌐', feedback: 'That sends private records to someone else’s computers. Running the AI in-house avoids that.' },
          ],
        },
        {
          type: 'recap',
          title: 'Part 4 in a nutshell',
          points: ['Ask clearly to get better answers.', 'AI can make things up, so check what matters.', 'Closed AI is easy to use. Open AI can run on your own computer.'],
        },
      ],
    },
  ],
}
