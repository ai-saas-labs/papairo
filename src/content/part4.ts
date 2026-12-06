import type { Part } from './types'

export const part4: Part = {
  id: 'part-4',
  number: 4,
  title: 'Using AI well',
  emoji: '🛠️',
  blurb: 'Better prompts, fewer made-up answers, picking a model.',
  outcome: {
    stage: 'You can use AI well',
    youCan: [
      'Get better answers with clear prompts, examples and step-by-step thinking',
      'Know when to trust an AI answer and when to check it',
      'Pick the right kind of model for a job',
    ],
  },
  episodes: [
    {
      id: 'prompt-engineering',
      number: 19,
      title: 'Prompt engineering',
      tagline: 'System prompts, examples and step-by-step thinking',
      emoji: '✍️',
      minutes: 2,
      reward: { title: 'Prompt Crafter', pose: 'level-up', line: 'You can now get much better answers from any AI!' },
      canDo: 'Write prompts that get clearly better answers',
      cards: [
        { type: 'talk', pose: 'happy', text: 'The AI is only as good as what you ask it.', sub: 'What you type is called a prompt.' },
        {
          type: 'chat',
          prompt: 'Same AI, two prompts. Send both and compare.',
          turns: [
            {
              label: 'Vague prompt',
              user: 'Write about dogs.',
              ai: 'Dogs are domesticated animals that have lived with humans for thousands of years. There are many breeds…',
              note: 'It had to guess what you wanted, so you got something generic.',
            },
            {
              label: 'Clear prompt',
              user: 'Write a 2-line, funny Instagram caption for a photo of my sleepy bulldog.',
              ai: 'Professional napper. Part-time snack inspector. 😴🐾\nDo not disturb unless you have treats.',
              note: 'You gave it the task, the length, the tone and the subject. Much better!',
              good: true,
            },
          ],
        },
        {
          type: 'insight',
          tag: 'Key idea',
          emoji: '✍️',
          title: 'Prompt engineering',
          text: 'Writing your request so the AI has what it needs: the goal, the context, the format you want, and who it is for.',
        },
        {
          type: 'reveal',
          title: '3 tricks the pros use',
          items: [
            { emoji: '🎭', text: 'System prompt: set its role and rules up front, like “You are a patient maths tutor”' },
            { emoji: '📋', text: 'Examples: show one or two samples of what you want (few-shot)' },
            { emoji: '🪜', text: 'Step by step: ask it to think it through before answering' },
          ],
        },
        {
          type: 'match',
          prompt: 'Match the trick to the prompt',
          pairs: [
            { a: 'System prompt', b: '“You are a friendly travel guide.”' },
            { a: 'Few-shot example', b: '“Like this: Paris → 🇫🇷. Now do Tokyo.”' },
            { a: 'Step by step', b: '“Work through it one step at a time.”' },
          ],
          feedback: 'Role, examples, steps. Three tools you can use today.',
        },
        {
          type: 'chat',
          prompt: 'A tricky sum. Try it with and without step-by-step.',
          turns: [
            {
              label: 'Just answer',
              user: 'I had 23 apples, used 20 for pie, then bought 6 more. How many now? Answer only.',
              ai: '27',
              note: 'It jumped straight to an answer and slipped. Rushing causes mistakes.',
            },
            {
              label: 'Step by step',
              user: 'Same question, but think step by step.',
              ai: 'Start with 23. Use 20 → 3 left. Buy 6 more → 3 + 6 = 9. The answer is 9.',
              note: 'Writing out the steps gives it room to reason, so it gets it right.',
              good: true,
            },
          ],
        },
        {
          type: 'multi',
          prompt: 'Tap everything that makes a prompt better',
          options: [
            { label: 'Say the format you want', emoji: '📐', correct: true },
            { label: 'Give background', emoji: '🧾', correct: true },
            { label: 'Show an example', emoji: '📋', correct: true },
            { label: 'Keep it mysterious', emoji: '🕵️', correct: false },
          ],
          feedback: 'Clear beats clever. The AI cannot read your mind.',
          hint: 'Not quite. Which ones give the AI more to work with?',
        },
        {
          type: 'recap',
          title: 'Episode 19 in a nutshell',
          points: ['Be specific: goal, context, format, audience.', 'Use a role, examples and step-by-step thinking.', 'A better prompt gives a better answer.'],
        },
      ],
    },
    {
      id: 'hallucinations',
      number: 20,
      title: 'Hallucinations',
      tagline: 'Why AI makes things up, and how to reduce it',
      emoji: '🫠',
      minutes: 1,
      reward: { title: 'Fact Checker', pose: 'investigating', line: 'You know when to trust an AI, and when to check!' },
      canDo: 'Spot when AI may be making things up, and reduce it',
      cards: [
        { type: 'talk', pose: 'oops', text: 'Sometimes AI says something totally wrong…', sub: '…and sounds completely sure about it.' },
        {
          type: 'chat',
          prompt: 'Ask about a book that does not exist.',
          turns: [
            {
              label: 'Ask the AI',
              user: 'Summarise the 1987 novel “The Glass Lighthouse of Mumbai”.',
              ai: '“The Glass Lighthouse of Mumbai” (1987) follows Arjun, a lighthouse keeper who discovers letters hidden in the lamp room…',
              note: 'That book is made up. The AI invented a plot instead of saying “I don’t know”.',
            },
          ],
        },
        {
          type: 'insight',
          tag: 'Key idea',
          emoji: '🫠',
          title: 'Hallucination',
          text: 'When an AI states something false as if it were fact. It is not lying. It is predicting words that sound right.',
        },
        {
          type: 'choice',
          prompt: 'Why does this happen?',
          visual: '🔮',
          options: [
            { label: 'It predicts likely words, not checked facts', emoji: '🔮', correct: true, feedback: 'Right. “Likely” and “true” usually match. When they don’t, you get a hallucination.' },
            { label: 'It wants to trick you', emoji: '😈', feedback: 'It has no such goal. It simply writes what sounds most likely, even when it has no real answer.' },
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
            { label: 'Rewording your email politely', emoji: '✉️', bucket: 'ok', why: 'You can judge the result yourself, and nothing depends on facts.' },
            { label: 'A medicine dose', emoji: '💊', bucket: 'check', why: 'A wrong answer could hurt someone. Check a trusted source.' },
            { label: 'Ideas for a party theme', emoji: '🎉', bucket: 'ok', why: 'There is no wrong answer to brainstorming.' },
            { label: 'A legal case to cite in court', emoji: '⚖️', bucket: 'check', why: 'AI has invented fake cases before. Always verify quotes and sources.' },
          ],
        },
        {
          type: 'reveal',
          title: 'How to get fewer hallucinations',
          items: [
            { emoji: '📎', text: 'Give it the source text and ask it to answer only from that' },
            { emoji: '🙋', text: 'Tell it that “I don’t know” is an allowed answer' },
            { emoji: '🔗', text: 'Ask for sources, then actually open them' },
            { emoji: '🔍', text: 'Double-check anything important yourself' },
          ],
        },
        {
          type: 'choice',
          prompt: 'The AI sounds very confident. Does that mean it is right?',
          visual: '😎',
          options: [
            { label: 'No. It sounds confident either way', emoji: '🙅', correct: true, feedback: 'Exactly. Tone tells you nothing. Check what matters.' },
            { label: 'Yes, confident means correct', emoji: '✅', feedback: 'Careful! It uses the same sure tone for true and false answers.' },
          ],
        },
        {
          type: 'recap',
          title: 'Episode 20 in a nutshell',
          points: ['A hallucination is a confident, wrong answer.', 'It comes from predicting likely words.', 'Give sources, allow “I don’t know”, and verify.'],
        },
      ],
    },
    {
      id: 'open-vs-closed-models',
      number: 21,
      title: 'Open vs closed models',
      tagline: 'GPT, Claude and Gemini vs Llama, Mistral and Qwen',
      emoji: '🔓',
      minutes: 1,
      reward: { title: 'Model Picker', pose: 'graduation', line: 'Part 4 complete. You can use AI well!' },
      canDo: 'Choose between a closed model and an open one',
      cards: [
        { type: 'talk', pose: 'curious', text: 'There are many AI models out there.', sub: 'They come in two big families.' },
        {
          type: 'insight',
          tag: 'Family 1',
          emoji: '🔒',
          title: 'Closed models',
          text: 'The company keeps the model on its own servers. You use it through an app or an API. Examples: GPT, Claude, Gemini.',
        },
        {
          type: 'insight',
          tag: 'Family 2',
          emoji: '🔓',
          title: 'Open-weight models',
          text: 'The trained model file is shared, so anyone can download it and run it on their own computer. Examples: Llama, Mistral, Qwen.',
        },
        {
          type: 'sort',
          prompt: 'Closed or open?',
          buckets: [
            { id: 'closed', label: 'Closed', emoji: '🔒' },
            { id: 'open', label: 'Open-weight', emoji: '🔓' },
          ],
          items: [
            { label: 'GPT (OpenAI)', emoji: '🟢', bucket: 'closed', why: 'You reach it through ChatGPT or OpenAI’s API.' },
            { label: 'Llama (Meta)', emoji: '🦙', bucket: 'open', why: 'Meta shares the weights for anyone to download.' },
            { label: 'Claude (Anthropic)', emoji: '🟠', bucket: 'closed', why: 'It runs on Anthropic’s servers and its cloud partners.' },
            { label: 'Mistral and Qwen', emoji: '🌬️', bucket: 'open', why: 'Both families have models you can download and run yourself.' },
            { label: 'Gemini (Google)', emoji: '🔷', bucket: 'closed', why: 'Used through Google’s apps and API.' },
          ],
        },
        {
          type: 'match',
          prompt: 'Match each need to the better fit',
          pairs: [
            { a: 'Top quality, zero setup', b: 'Closed model, via an app' },
            { a: 'Data must never leave my computer', b: 'Open model, run locally' },
            { a: 'No cost per message', b: 'Open model on my own machine' },
          ],
          feedback: 'Neither family is “best”. It depends on what you need.',
        },
        {
          type: 'choice',
          prompt: 'A hospital must keep patient notes inside its own building. Good choice?',
          visual: '🏥',
          options: [
            { label: 'An open model on its own servers', emoji: '🔓', correct: true, feedback: 'Yes. Nothing is sent outside, and the hospital stays in control.' },
            { label: 'Paste the notes into any public chatbot', emoji: '🌐', feedback: 'That sends private data to someone else’s servers. Running a model in-house avoids it.' },
          ],
        },
        {
          type: 'recap',
          title: 'Part 4 in a nutshell',
          points: ['Clear prompts get better answers.', 'AI can hallucinate, so check what matters.', 'Closed models are easy, open models give control.'],
        },
      ],
    },
  ],
}
