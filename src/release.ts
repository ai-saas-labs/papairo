/**
 * What is released on the live site.
 *
 * The Pro labs (6 to 11) and the whole Master section are paid and not released yet. On the live site
 * (Vercel builds of `main`) they show as tiles people can look at, but tapping one only offers
 * "we'll email you when it opens". Every other branch, and local `npm run dev`, can play them, so they can
 * still be built and reviewed on preview deployments.
 *
 * The server checks the same thing: api/llm.ts refuses every request on production and on `main`,
 * so the live AI cannot be reached from the live site even by calling it directly.
 *
 * To release Pro: set `PRO_LOCKED` to false here, and set PAPAIRO_PRO=open in Vercel for api/llm.ts.
 */
export const PRO_LOCKED = __GIT_BRANCH__ === 'main'
