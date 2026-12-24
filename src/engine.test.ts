import { describe, expect, it } from 'vitest'
import { checkMove, hintFor, moveFromText, sanList, solverColor, type Puzzle } from './engine'

// Real Lichess puzzle 8g4h0 (mate in 2); moves[0] is the opponent's setup move.
const p: Puzzle = {
  id: '8g4h0',
  fen: '8/1pp2pk1/p7/P2Q1Pq1/1P2r3/2P1r2P/5R1K/5R2 w - - 0 33',
  moves: ['f1g1', 'e3h3', 'h2h3', 'e4h4'],
  rating: 1388,
  themes: ['mateIn2'],
}

describe('engine', () => {
  it('solver is the side that moves after the setup move', () => {
    expect(solverColor(p)).toBe('black')
  })
  it('accepts the book move and finishes on the last one', () => {
    const played = [p.moves[0]]
    const r1 = checkMove(p, played, 'e3', 'h3')
    expect(r1).toEqual({ kind: 'correct', uci: 'e3h3', done: false })
    const r2 = checkMove(p, [...played, 'e3h3', 'h2h3'], 'e4', 'h4')
    expect(r2).toMatchObject({ kind: 'correct', done: true })
  })
  it('rejects a legal but wrong move and an illegal one', () => {
    expect(checkMove(p, [p.moves[0]], 'g5', 'g1')).toEqual({ kind: 'wrong' })
    expect(checkMove(p, [p.moves[0]], 'a6', 'a1')).toEqual({ kind: 'illegal' })
  })
  it('hints are progressive', () => {
    expect(hintFor(p, [p.moves[0]], 1)).toEqual({ from: 'e3', to: null, arrow: false })
    expect(hintFor(p, [p.moves[0]], 2)).toMatchObject({ to: 'h3', arrow: false })
    expect(hintFor(p, [p.moves[0]], 3)).toMatchObject({ arrow: true })
  })
  it('lists SAN', () => {
    expect(sanList(p, p.moves)).toHaveLength(4)
  })
  it('reads typed moves as SAN or UCI, and nothing else', () => {
    const played = [p.moves[0]]
    expect(moveFromText(p, played, 'e3h3')).toEqual({ from: 'e3', to: 'h3' })
    expect(moveFromText(p, played, 'E3-H3')).toEqual({ from: 'e3', to: 'h3' })
    expect(moveFromText(p, played, ' Rh3+ ')).toEqual({ from: 'e3', to: 'h3' })
    expect(moveFromText(p, played, 'Rxh3')).toEqual({ from: 'e3', to: 'h3' })
    expect(moveFromText(p, played, 'a6a1')).toBeNull() // not legal
    expect(moveFromText(p, played, 'e4')).toBeNull() // no black pawn move to e4 (and not UCI)
    expect(moveFromText(p, played, '')).toBeNull()
    expect(moveFromText(p, played, 'banana')).toBeNull()
  })
  it('reads a typed promotion, with or without the new piece', () => {
    // After the setup move White promotes on e8; the book asks for a knight.
    const promo: Puzzle = { id: 'promo', fen: '8/4P3/8/8/8/k7/8/K7 b - - 0 1', moves: ['a3b3', 'e7e8n'], rating: 900, themes: ['promotion'] }
    const played = ['a3b3']
    const squares = { from: 'e7', to: 'e8' }
    expect(moveFromText(promo, played, 'e7e8')).toEqual(squares)
    expect(moveFromText(promo, played, 'e7e8r')).toEqual({ ...squares, promotion: 'r' })
    expect(moveFromText(promo, played, 'e8=N')).toEqual({ ...squares, promotion: 'n' })
    for (const text of ['e8', 'e8+', 'e8!']) expect(moveFromText(promo, played, text)).toEqual(squares)
    const taking = { ...promo, fen: '5r2/4P3/8/8/8/k7/8/K7 b - - 0 1', moves: ['a3b3', 'e7f8q'] }
    for (const text of ['exf8', 'e7xf8', 'e7f8']) expect(moveFromText(taking, played, text)).toEqual({ from: 'e7', to: 'f8' })
    expect(moveFromText(taking, played, 'exf8=N')).toEqual({ from: 'e7', to: 'f8', promotion: 'n' })
    // no piece named: the book's; a named piece is the one that is judged
    expect(checkMove(promo, played, 'e7', 'e8')).toMatchObject({ kind: 'correct', uci: 'e7e8n' })
    expect(checkMove(promo, played, 'e7', 'e8', 'n')).toMatchObject({ kind: 'correct', uci: 'e7e8n' })
    expect(checkMove(promo, played, 'e7', 'e8', 'q')).toEqual({ kind: 'wrong' })
  })
})
