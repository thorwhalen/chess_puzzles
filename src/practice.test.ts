// Practice and the log's "By theme" name themes one can practise. Lichess tags a puzzle's
// length, result and advantage in the same list ("short", "mate", "crushing"): those are neither.
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import type { Attempt } from './history'
import { isPractisable, PICKER_THEMES } from './themes'

const puzzle = { id: 'new', fen: '2r3k1/1p3ppp/3p3q/3P1b2/5N2/Pp2Q1P1/1PR4P/K6R b - - 0 27', moves: ['c8c2', 'e3e8'], rating: 800, themes: ['pin', 'short'] }
vi.mock('./api', () => ({ fetchNext: vi.fn(async () => puzzle), fetchPuzzle: vi.fn(async () => puzzle), fetchMeta: vi.fn() }))
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} })

const { useStore } = await import('./store')
const { fetchNext } = await import('./api')
const { Log } = await import('./Log')

// "short" is failed most often, then "pin".
const attempt = (i: number, themes: string[], outcome: Attempt['outcome']): Attempt => ({ id: `p${i}`, rating: 800, themes, outcome, mistakes: 1, hints: 0, at: i })
const history = [
  ...[1, 2, 3, 4].map((i) => attempt(i, ['short', 'mate'], 'failed')),
  ...[5, 6].map((i) => attempt(i, ['pin', 'short'], 'failed')),
  attempt(7, ['pin'], 'clean'),
]

afterEach(() => vi.restoreAllMocks())

it('serves, and names, the weakest theme that can be practised', async () => {
  vi.spyOn(Math, 'random').mockReturnValue(0) // take the practice branch: nothing is due for review yet
  useStore.setState({ rating: 800, puzzle: null, recent: [], history, theme: null })
  await useStore.getState().loadNext()
  expect(vi.mocked(fetchNext).mock.calls[0][0]).toMatchObject({ theme: 'pin' })
  expect(useStore.getState().note).toBe('Practice: Pin is your trickiest theme.')
})

it('lists only such themes under "By theme" in the log', () => {
  Object.assign(useStore.getInitialState(), { history }) // what a server render reads
  const html = renderToStaticMarkup(createElement(Log))
  const byTheme = html.slice(html.indexOf('By theme</h2>'), html.indexOf('Recent</h2>'))
  expect(byTheme).toContain('>Pin<')
  expect(byTheme).not.toMatch(/>(Short|Checkmate)</)
})

it('counts every named theme, also those the picker leaves out, and no other tag', () => {
  expect([...PICKER_THEMES, 'zugzwang', 'defensiveMove'].filter((t) => !isPractisable(t))).toEqual([])
  expect(['short', 'veryLong', 'mate', 'crushing', 'toString'].filter(isPractisable)).toEqual([])
})
