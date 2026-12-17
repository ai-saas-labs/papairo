/**
 * What the learner builds in the live labs, kept in this browser so later labs can build on it:
 * the chatbot from the chatbot lab, the menu tool from the tools lab.
 */

export type Bot = {
  name: string
  emoji: string
  job: string
  personality: string
  rules: string[]
}

const KEY = 'papairo-shelf-v1'

type Shelf = { bot?: Bot; menu?: string }

function read(): Shelf {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Shelf
  } catch {
    return {}
  }
}

function write(s: Shelf) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* private mode: nothing kept, the labs still work */
  }
}

export const shelf = {
  bot: () => read().bot,
  saveBot: (bot: Bot) => write({ ...read(), bot }),
  menu: () => read().menu,
  saveMenu: (menu: string) => write({ ...read(), menu }),
}

/** The system prompt a bot's settings turn into. Shown to the learner word for word. */
export function botPrompt(b: Pick<Bot, 'name' | 'job' | 'personality' | 'rules'>) {
  const lines: string[] = []
  if (b.name.trim() || b.job.trim()) lines.push(`You are ${b.name.trim() || 'a chatbot'}${b.job.trim() ? `, ${b.job.trim()}` : ''}.`)
  if (b.personality.trim()) lines.push(`Your personality: ${b.personality.trim()}.`)
  const rules = b.rules.map((r) => r.trim()).filter(Boolean)
  if (rules.length) lines.push('', 'Your rules:', ...rules.map((r) => `- ${r}`))
  return lines.join('\n')
}
