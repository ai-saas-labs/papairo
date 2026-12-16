import type { Episode } from '../content/types'
import { tuningMore } from './deep/track1b'
import { engine } from './deep/track2'
import { engineMore } from './deep/track2b'
import { prompting } from './deep/track3'
import { promptingMore } from './deep/track3b'
import { ragPro } from './deep/track4'
import { agentsPro } from './deep/track5'
import { media } from './deep/track6'
import { world } from './deep/track7'

/**
 * Master · Deep dives: 70 next-level episodes that Learn skips, numbered 31 to 100
 * so Learn (1 to 30) and Master together make the full 100. Seven tracks of ten.
 * A topic without an episode yet shows as coming soon; one new deep dive opens each week.
 */

export type DeepTopic = { title: string; emoji: string }

export type Track = {
  id: string
  number: number
  title: string
  emoji: string
  blurb: string
  /** Builds on this Learn part. */
  after: string
  topics: DeepTopic[]
  /** Written episodes, in the same order as the first topics. */
  episodes: Episode[]
}

const tuning: Episode[] = [
  {
    id: 'dd-prompt-rag-finetune',
    number: 31,
    title: 'Prompt, RAG or fine-tune?',
    tagline: 'The three levers for making AI fit your job',
    emoji: '🎛️',
    minutes: 4,
    reward: { title: 'Lever Picker', pose: 'proud', line: 'You know which lever to pull first.' },
    canDo: 'Choose between a better prompt, RAG and fine-tuning for a real task',
    cards: [
      {
        type: 'talk',
        pose: 'thinking',
        text: 'Your company wants an AI that writes in its voice and knows its products.',
        sub: 'Someone says “just fine-tune it”. Is that right? Let’s find out.',
      },
      {
        type: 'reveal',
        title: 'Three levers you can pull',
        items: [
          { emoji: '✍️', text: 'Prompt: change the instructions and examples you send. Takes minutes.' },
          { emoji: '📚', text: 'RAG: fetch the right facts and add them to the prompt at question time.' },
          { emoji: '🔧', text: 'Fine-tune: train the model further on your own examples, so its weights change.' },
        ],
        outro: 'They solve different problems, and they cost very different amounts.',
      },
      {
        type: 'insight',
        tag: 'Key idea',
        emoji: '🧬',
        title: 'Fine-tuning changes habits, not facts',
        text: 'Fine-tuning is great at teaching a style, a format or a narrow skill. It is a poor way to add facts that change, because the model may blur or forget them. Facts belong in RAG.',
      },
      {
        type: 'sort',
        prompt: 'Which lever fits each job best?',
        buckets: [
          { id: 'prompt', label: 'Prompt', emoji: '✍️' },
          { id: 'rag', label: 'RAG', emoji: '📚' },
          { id: 'tune', label: 'Fine-tune', emoji: '🔧' },
        ],
        items: [
          { label: 'Answer in bullet points', emoji: '•', bucket: 'prompt', why: 'One line in the prompt does it. No training needed.' },
          { label: 'Quote this week’s price list', emoji: '🏷️', bucket: 'rag', why: 'Prices change. Fetch them fresh at question time.' },
          { label: 'Sort 100,000 tickets into your 40 categories, cheaply', emoji: '🗂️', bucket: 'tune', why: 'A narrow, repeated skill at scale is where a small tuned model shines.' },
          { label: 'Know the refund policy updated yesterday', emoji: '📄', bucket: 'rag', why: 'New facts go in through retrieval, not training.' },
          { label: 'Always sound like your brand across every reply', emoji: '🎨', bucket: 'tune', why: 'A consistent voice is a habit. Habits are what fine-tuning teaches.' },
        ],
      },
      {
        type: 'order',
        prompt: 'Put them in the order a pro would try them.',
        items: [
          { label: 'Write a better prompt', emoji: '✍️' },
          { label: 'Add RAG for the facts', emoji: '📚' },
          { label: 'Fine-tune, if a gap is still left', emoji: '🔧' },
        ],
        feedback: 'Cheapest and fastest first. Many teams never need the third step.',
      },
      {
        type: 'reveal',
        title: 'How many examples does a fine-tune need?',
        items: [
          { emoji: '🥄', text: 'A handful: too few to train on. Put them in the prompt as examples instead.' },
          { emoji: '🍲', text: 'Hundreds to a few thousand: a typical range for teaching a format or a style.' },
          { emoji: '🏔️', text: 'Tens of thousands: for harder skills. Now collecting and checking data is the real work.' },
        ],
        outro: 'Quality beats quantity: 500 clean, correct examples teach more than 5,000 messy ones.',
      },
      {
        type: 'choice',
        prompt: 'A shop’s bot keeps inventing delivery times. What do you fix first?',
        visual: '🚚',
        options: [
          { label: 'Give it the real delivery table with RAG', emoji: '📚', correct: true, feedback: 'Right. It is missing facts, so hand it the facts.' },
          { label: 'Fine-tune it on old chats', emoji: '🔧', feedback: 'Old chats may hold old times. Training would bake the wrong facts in.' },
          { label: 'Raise the temperature', emoji: '🌡️', feedback: 'That makes answers more random, not more correct.' },
        ],
      },
      {
        type: 'recap',
        title: 'Deep dive 31 in a nutshell',
        points: ['Prompt first, then RAG, then fine-tune.', 'RAG adds facts. Fine-tuning adds habits.', 'A few hundred clean examples beat thousands of messy ones.'],
      },
    ],
  },
  {
    id: 'dd-lora',
    number: 32,
    title: 'LoRA: tuning on a budget',
    tagline: 'Change a giant model by training a tiny add-on',
    emoji: '🩹',
    minutes: 4,
    reward: { title: 'Adapter Ace', pose: 'excited', line: 'You know the trick behind cheap fine-tuning.' },
    canDo: 'Explain what LoRA is and why it makes fine-tuning cheap',
    cards: [
      {
        type: 'talk',
        pose: 'curious',
        text: 'Full fine-tuning updates every weight in the model.',
        sub: 'For a 70-billion-parameter model, that is 70 billion numbers to change and store. Ouch.',
      },
      {
        type: 'insight',
        tag: 'New word',
        emoji: '🩹',
        title: 'LoRA (Low-Rank Adaptation)',
        text: 'Freeze the original model. Bolt small extra layers of numbers onto it, and train only those. The add-on learns the change you want, while the giant model stays as it was.',
      },
      {
        type: 'reveal',
        title: 'Think of a textbook',
        items: [
          { emoji: '🖨️', text: 'Full fine-tuning: reprint the whole 1,000-page book with your edits.' },
          { emoji: '🗒️', text: 'LoRA: keep the book, and stick a thin pad of notes inside the cover.' },
          { emoji: '🔁', text: 'Want a different style? Swap the note pad, not the book.' },
        ],
      },
      {
        type: 'slider',
        prompt: 'How much of the model does LoRA actually train?',
        label: 'Weights trained',
        min: 0,
        max: 100,
        start: 100,
        unit: '%',
        zones: [
          { upTo: 1, emoji: '🪶', title: 'Often under 1%', text: 'LoRA usually trains a tiny slice: the add-on is a fraction of a percent of the model.' },
          { upTo: 99, emoji: '🤔', title: 'Somewhere in between', text: 'Not how LoRA works. It trains small add-ons only, and the rest stays frozen.' },
          { upTo: 100, emoji: '🏋️', title: '100%: full fine-tuning', text: 'Every weight changes. It needs far more GPU memory and makes a full new copy of the model.' },
        ],
        target: { min: 0, max: 1 },
        done: 'Tiny add-ons, big effect. That is why LoRA made fine-tuning possible on a single GPU.',
      },
      {
        type: 'choice',
        prompt: 'During LoRA training, what happens to the original weights?',
        options: [
          { label: 'They stay frozen', emoji: '🧊', correct: true, feedback: 'Yes. Only the small add-on learns. The base model is untouched.' },
          { label: 'They are all retrained', emoji: '🔥', feedback: 'That is full fine-tuning. LoRA leaves them alone.' },
        ],
      },
      {
        type: 'multi',
        prompt: 'Which are real benefits of LoRA? Pick all that apply.',
        options: [
          { label: 'Needs much less GPU memory', emoji: '💾', correct: true },
          { label: 'The add-on file is small, often megabytes', emoji: '📦', correct: true },
          { label: 'One base model can wear many swappable add-ons', emoji: '🔁', correct: true },
          { label: 'Teaches the model today’s news reliably', emoji: '📰', correct: false },
        ],
        feedback: 'Cheap, small and swappable. But like any fine-tune, it teaches habits better than fresh facts.',
        hint: 'Remember the last deep dive: facts belong in RAG.',
      },
      {
        type: 'insight',
        tag: 'Pro tip',
        emoji: '🗜️',
        title: 'QLoRA',
        text: 'LoRA on top of a squeezed (quantized) base model. It cuts memory again, so people fine-tune big open models on one gaming GPU.',
      },
      {
        type: 'recap',
        title: 'Deep dive 32 in a nutshell',
        points: ['LoRA freezes the model and trains a tiny add-on.', 'Often under 1% of the weights are trained.', 'Add-ons are small files you can swap.'],
      },
    ],
  },
  {
    id: 'dd-distillation',
    number: 33,
    title: 'Distillation',
    tagline: 'How a big model teaches a small one',
    emoji: '⚗️',
    minutes: 3,
    reward: { title: 'Model Brewer', pose: 'happy', line: 'You know where many small, fast models come from.' },
    canDo: 'Explain how a small model learns from a big “teacher” model',
    cards: [
      {
        type: 'talk',
        pose: 'curious',
        text: 'Big models are smart but slow and costly. Small models are fast but less smart.',
        sub: 'What if the big one could teach the small one?',
      },
      {
        type: 'insight',
        tag: 'New word',
        emoji: '⚗️',
        title: 'Distillation',
        text: 'A big “teacher” model answers lots of questions. A small “student” model is trained to copy those answers. The student keeps much of the skill at a fraction of the size.',
      },
      {
        type: 'order',
        prompt: 'Put the distillation steps in order.',
        items: [
          { label: 'Pick a strong teacher model', emoji: '🧑‍🏫' },
          { label: 'Collect many prompts for your task', emoji: '📝' },
          { label: 'Let the teacher answer them all', emoji: '💬' },
          { label: 'Train the student on those answers', emoji: '🎓' },
          { label: 'Test the student against the teacher', emoji: '⚖️' },
        ],
        feedback: 'That last step matters: always check how much quality the student kept.',
      },
      {
        type: 'insight',
        tag: 'The secret sauce',
        emoji: '🎯',
        title: 'Soft answers teach more',
        text: 'The teacher can share its probabilities, not just its pick: “80% cat, 15% fox, 5% dog”. That tells the student which mistakes are close and which are silly, so it learns faster.',
      },
      {
        type: 'choice',
        prompt: 'Compared with its teacher, a distilled student is usually…',
        options: [
          { label: 'Faster and cheaper, a little less capable', emoji: '🏃', correct: true, feedback: 'Right. You trade a bit of quality for big savings, often worth it for one task.' },
          { label: 'Smarter than the teacher at everything', emoji: '🦸', feedback: 'Rarely. It learns from the teacher, so the teacher usually sets the ceiling.' },
          { label: 'Exactly the same size', emoji: '📏', feedback: 'The whole point is a smaller model.' },
        ],
      },
      {
        type: 'choice',
        prompt: 'You want to distill a famous paid model’s answers into your own product. What do you check first?',
        visual: '📜',
        options: [
          { label: 'Its terms of use', emoji: '📜', correct: true, feedback: 'Yes. Many providers forbid using their outputs to train competing models.' },
          { label: 'Its logo colours', emoji: '🎨', feedback: 'Branding is not the issue. The licence is.' },
        ],
      },
      {
        type: 'recap',
        title: 'Deep dive 33 in a nutshell',
        points: ['A big teacher trains a small student.', 'Probabilities teach more than plain answers.', 'Smaller and cheaper, slightly less capable. Check the licence.'],
      },
    ],
  },
  {
    id: 'dd-quantization',
    number: 34,
    title: 'Quantization',
    tagline: 'Squeezing a model to fit your laptop',
    emoji: '🗜️',
    minutes: 4,
    reward: { title: 'Squeeze Master', pose: 'proud', line: 'You can read “4-bit” and know what it means.' },
    canDo: 'Work out roughly how much memory a model needs, and what 8-bit or 4-bit means',
    cards: [
      {
        type: 'talk',
        pose: 'thinking',
        text: 'You download a 7-billion-parameter model. It needs 14 GB of memory. Your laptop has 8.',
        sub: 'There is a way to make it fit.',
      },
      {
        type: 'insight',
        tag: 'New word',
        emoji: '🗜️',
        title: 'Quantization',
        text: 'Store each weight with fewer bits, like rounding ₹199.87 to ₹200. Each number gets a little less precise, but the model gets much smaller and faster.',
      },
      {
        type: 'slider',
        prompt: 'A 7-billion-parameter model. Drag the bits per weight.',
        label: 'Bits per weight',
        min: 2,
        max: 16,
        start: 16,
        zones: [
          { upTo: 2, emoji: '🫠', title: '2-bit: about 2 GB', text: 'Tiny, but quality drops a lot. Answers get confused.' },
          { upTo: 4, emoji: '💻', title: '4-bit: about 3.5 GB', text: 'A quarter of the size, with a small quality drop. The sweet spot for laptops.' },
          { upTo: 8, emoji: '👌', title: '8-bit: about 7 GB', text: 'Half the size, and almost the same quality.' },
          { upTo: 16, emoji: '🐘', title: '16-bit: about 14 GB', text: 'The usual full size: 2 bytes for each of 7 billion weights.' },
        ],
        done: 'Memory ≈ parameters × bytes per weight, plus a little extra to run it.',
      },
      {
        type: 'choice',
        prompt: 'Your laptop has 8 GB free for the model. Which 7B version should you pick?',
        visual: '💻',
        options: [
          { label: '4-bit', emoji: '🪶', correct: true, feedback: 'Right. About 3.5 GB, with room left to run it.' },
          { label: '16-bit', emoji: '🐘', feedback: 'About 14 GB. It will not fit.' },
          { label: '8-bit', emoji: '🤏', feedback: 'About 7 GB plus running space. Too tight for 8 GB.' },
        ],
      },
      {
        type: 'match',
        prompt: 'Match each term to what it means.',
        pairs: [
          { a: '16-bit', b: '2 bytes per weight' },
          { a: '8-bit', b: '1 byte per weight' },
          { a: '4-bit', b: 'Half a byte per weight' },
          { a: 'GGUF', b: 'A common file type for local models' },
        ],
        feedback: 'Now model names like “Q4” and “GGUF” on download pages make sense.',
      },
      {
        type: 'insight',
        tag: 'Trade-off',
        emoji: '⚖️',
        title: 'Not every task feels the squeeze equally',
        text: 'Chat and summaries usually survive 4-bit well. Tricky maths and code feel it more. Test on your own task before you pick.',
      },
      {
        type: 'recap',
        title: 'Deep dive 34 in a nutshell',
        points: ['Fewer bits per weight, smaller model.', '7B at 16-bit ≈ 14 GB, at 4-bit ≈ 3.5 GB.', 'Smaller costs some quality: test on your task.'],
      },
    ],
  },
  {
    id: 'dd-evals',
    number: 35,
    title: 'Evals: proving it got better',
    tagline: 'How pros test AI instead of guessing',
    emoji: '🧪',
    minutes: 4,
    reward: { title: 'Test Pilot', pose: 'investigating', line: 'You test AI like the pros do.' },
    canDo: 'Build a simple eval to check if an AI change really helped',
    cards: [
      {
        type: 'talk',
        pose: 'investigating',
        text: 'You tweak a prompt. Three answers look better. Ship it?',
        sub: 'Pros never trust three answers. They run an eval.',
      },
      {
        type: 'insight',
        tag: 'New word',
        emoji: '🧪',
        title: 'Eval',
        text: 'A fixed set of test questions, each with a way to score the answer. You run it after every change and compare the scores.',
      },
      {
        type: 'reveal',
        title: 'Three ways to score an answer',
        items: [
          { emoji: '🤖', text: 'Code checks: is the JSON valid? Does the date match exactly? Fast and strict.' },
          { emoji: '⚖️', text: 'AI as judge: another model scores it against a written checklist (a rubric).' },
          { emoji: '🧑', text: 'People: the slowest, and still the gold standard for things that really matter.' },
        ],
      },
      {
        type: 'sort',
        prompt: 'What should score each check?',
        buckets: [
          { id: 'code', label: 'Code', emoji: '🤖' },
          { id: 'judge', label: 'AI judge', emoji: '⚖️' },
          { id: 'human', label: 'Person', emoji: '🧑' },
        ],
        items: [
          { label: 'Is the output valid JSON?', emoji: '🧾', bucket: 'code', why: 'A program can check that perfectly, every time.' },
          { label: 'Is the reply polite and on topic?', emoji: '🙂', bucket: 'judge', why: 'Fuzzy, but a judge with a clear rubric handles it at scale.' },
          { label: 'Is this medical advice safe?', emoji: '🩺', bucket: 'human', why: 'High stakes need a qualified person.' },
          { label: 'Did it pull the right invoice total?', emoji: '💰', bucket: 'code', why: 'Compare against the known number.' },
        ],
      },
      {
        type: 'train',
        prompt: 'Improve a ticket-sorting prompt. Run the eval after each change.',
        meter: 'Pass rate',
        button: '▶️ Run eval',
        steps: [
          { accuracy: 62, note: 'Version 1, a plain instruction: 62 of 100 test tickets sorted right.' },
          { accuracy: 74, note: 'Version 2 adds three example tickets: up to 74.' },
          { accuracy: 71, note: 'Version 3 adds a long list of rules: down to 71. The eval caught a change that felt better but was worse.' },
          { accuracy: 86, note: '' },
        ],
        done: 'Version 4 keeps the examples and adds one rule for “unsure” tickets: 86. Without the eval, version 3 would have shipped.',
      },
      {
        type: 'choice',
        prompt: 'A model tops a famous public benchmark. Will it be best for your task?',
        visual: '🏆',
        options: [
          { label: 'Not necessarily. Test it on your own examples', emoji: '🧪', correct: true, feedback: 'Right. Benchmarks measure general skills, and some test questions leak into training data. Your own eval is what counts.' },
          { label: 'Yes, top score means best for everything', emoji: '🥇', feedback: 'Benchmarks are a rough guide. Your task may be very different.' },
        ],
      },
      {
        type: 'insight',
        tag: 'Pro habit',
        emoji: '🛡️',
        title: 'Catch regressions',
        text: 'A fix for one case can quietly break others. Keep every bug you find as a new test case, and the eval guards it for ever.',
      },
      {
        type: 'recap',
        title: 'Deep dive 35 in a nutshell',
        points: ['An eval is fixed tests plus a way to score.', 'Score with code, an AI judge or people.', 'Run it on every change. Trust numbers, not three nice answers.'],
      },
    ],
  },
]

export const TRACKS: Track[] = [
  {
    id: 'track-tuning',
    number: 1,
    title: 'Tune, shrink and test models',
    emoji: '🔧',
    blurb: 'The words you see on every AI launch, finally clear: fine-tuning, LoRA, distillation, quantization and evals.',
    after: 'part-3',
    episodes: [...tuning, ...tuningMore],
    topics: [
      { title: 'Prompt, RAG or fine-tune?', emoji: '🎛️' },
      { title: 'LoRA: tuning on a budget', emoji: '🩹' },
      { title: 'Distillation', emoji: '⚗️' },
      { title: 'Quantization', emoji: '🗜️' },
      { title: 'Evals: proving it got better', emoji: '🧪' },
      { title: 'RLHF and DPO in depth', emoji: '👍' },
      { title: 'Synthetic data', emoji: '🧫' },
      { title: 'Catastrophic forgetting', emoji: '🫥' },
      { title: 'Reading a model card', emoji: '🪪' },
      { title: 'Open weights and licences', emoji: '📜' },
    ],
  },
  {
    id: 'track-engine',
    number: 2,
    title: 'Inside the engine',
    emoji: '⚙️',
    blurb: 'What really happens between your question and the answer, one level deeper than Learn.',
    after: 'part-2',
    episodes: [...engine, ...engineMore],
    topics: [
      { title: 'Activation functions', emoji: '📈' },
      { title: 'Loss functions', emoji: '🎯' },
      { title: 'Backpropagation, step by step', emoji: '🔙' },
      { title: 'Overfitting and how to stop it', emoji: '🧷' },
      { title: 'Logits and softmax', emoji: '🎲' },
      { title: 'Top-k and top-p sampling', emoji: '🎰' },
      { title: 'Positional encoding', emoji: '📍' },
      { title: 'Reasoning models: thinking before answering', emoji: '🧠' },
      { title: 'Mixture of experts', emoji: '👥' },
      { title: 'Scaling laws', emoji: '📏' },
    ],
  },
  {
    id: 'track-prompts',
    number: 3,
    title: 'Prompting like a pro',
    emoji: '✍️',
    blurb: 'Techniques that power users and AI engineers use every day.',
    after: 'part-4',
    episodes: [...prompting, ...promptingMore],
    topics: [
      { title: 'System prompts', emoji: '🧭' },
      { title: 'Few-shot examples that work', emoji: '🧩' },
      { title: 'Chain of thought', emoji: '🔗' },
      { title: 'Getting clean JSON out', emoji: '🧾' },
      { title: 'Prompt chaining', emoji: '⛓️' },
      { title: 'Long documents in one prompt', emoji: '📜' },
      { title: 'Prompt caching and cost', emoji: '💸' },
      { title: 'Prompt injection defence', emoji: '🛡️' },
      { title: 'Prompts for images', emoji: '🖼️' },
      { title: 'Prompt templates for teams', emoji: '📋' },
    ],
  },
  {
    id: 'track-rag',
    number: 4,
    title: 'RAG, the pro version',
    emoji: '📚',
    blurb: 'Make AI answer from your documents reliably, not just in a demo.',
    after: 'part-5',
    episodes: ragPro,
    topics: [
      { title: 'Chunking strategies', emoji: '✂️' },
      { title: 'Hybrid search', emoji: '🔀' },
      { title: 'Reranking', emoji: '🥇' },
      { title: 'Query rewriting', emoji: '🔁' },
      { title: 'Citations you can trust', emoji: '🔖' },
      { title: 'Metadata filters', emoji: '🏷️' },
      { title: 'Evaluating RAG', emoji: '🧪' },
      { title: 'GraphRAG', emoji: '🕸️' },
      { title: 'Long context vs RAG', emoji: '📏' },
      { title: 'Keeping answers fresh', emoji: '🔄' },
    ],
  },
  {
    id: 'track-agents',
    number: 5,
    title: 'Agents in the real world',
    emoji: '🤖',
    blurb: 'Design agents that plan, remember and stay safe with real money and data.',
    after: 'part-6',
    episodes: agentsPro,
    topics: [
      { title: 'Planning and task breakdown', emoji: '🗺️' },
      { title: 'Agent memory', emoji: '🧠' },
      { title: 'Designing good tools', emoji: '🧰' },
      { title: 'Guardrails', emoji: '🚧' },
      { title: 'Human in the loop', emoji: '🙋' },
      { title: 'Multi-agent patterns', emoji: '👥' },
      { title: 'Computer-use agents', emoji: '🖱️' },
      { title: 'Building an MCP server', emoji: '🔌' },
      { title: 'Cost and speed of agents', emoji: '⏱️' },
      { title: 'Testing agents', emoji: '🧪' },
    ],
  },
  {
    id: 'track-media',
    number: 6,
    title: 'Images, voice and video',
    emoji: '🎨',
    blurb: 'How AI sees, hears, speaks and creates beyond text.',
    after: 'part-3',
    episodes: media,
    topics: [
      { title: 'How diffusion paints', emoji: '🌫️' },
      { title: 'Models that see and read', emoji: '👁️' },
      { title: 'Speech to text', emoji: '🎙️' },
      { title: 'Text to speech and voice cloning', emoji: '🗣️' },
      { title: 'Video generation', emoji: '🎬' },
      { title: 'Editing images with AI', emoji: '🖌️' },
      { title: 'CLIP: matching words and pictures', emoji: '🔗' },
      { title: 'Reading documents and forms', emoji: '🧾' },
      { title: 'AI music', emoji: '🎵' },
      { title: 'Spotting deepfakes', emoji: '🕵️' },
    ],
  },
  {
    id: 'track-world',
    number: 7,
    title: 'AI and the world',
    emoji: '🌍',
    blurb: 'Safety, fairness, law, money and jobs: what every AI user should know.',
    after: 'part-6',
    episodes: world,
    topics: [
      { title: 'Bias and fairness', emoji: '⚖️' },
      { title: 'Privacy and your data', emoji: '🔒' },
      { title: 'Copyright and AI', emoji: '©️' },
      { title: 'Alignment and safety', emoji: '🛡️' },
      { title: 'AI laws around the world', emoji: '🏛️' },
      { title: 'What AI really costs', emoji: '💰' },
      { title: 'AI and energy', emoji: '⚡' },
      { title: 'AI and jobs', emoji: '💼' },
      { title: 'Benchmarks and leaderboards', emoji: '🏆' },
      { title: 'Using AI responsibly at work', emoji: '🤝' },
    ],
  },
]

export const DEEP_TOTAL = TRACKS.reduce((n, t) => n + t.topics.length, 0)
/**
 * Choice cards are written with the right answer first. Move it to a spot that varies
 * from card to card, so the answer is never given away by its position.
 */
function spreadAnswers(ep: Episode): Episode {
  return {
    ...ep,
    cards: ep.cards.map((c, i) => {
      if (c.type !== 'choice') return c
      const right = c.options.findIndex((o) => o.correct)
      const at = (ep.number + i) % c.options.length
      if (right < 0 || right === at) return c
      const rest = c.options.filter((_, k) => k !== right)
      return { ...c, options: [...rest.slice(0, at), c.options[right], ...rest.slice(at)] }
    }),
  }
}
for (const t of TRACKS) t.episodes = t.episodes.map(spreadAnswers)

export const deepEpisodes = TRACKS.flatMap((t) => t.episodes)
export const deepById = (id: string) => deepEpisodes.find((e) => e.id === id)
export const trackOf = (episodeId: string) => TRACKS.find((t) => t.episodes.some((e) => e.id === episodeId))!
export const trackById = (id: string) => TRACKS.find((t) => t.id === id)
