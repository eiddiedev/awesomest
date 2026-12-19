import { afterEach, expect, test, vi } from 'vitest'
import { generateSocialCopy } from '../../../scripts/social-api'
import { day, info, initial } from '../simulation/model'
import { accounts, fromHandle, gameMentions, personIds } from './accounts'
import { localReply, reactionTo, writerRequest } from './replies'
import { extraPost, homeFeed, nextWave, openSocial, threadLinks, writingSlot } from './timeline'
import type { SocialPost } from './types'
import { parseCopy, writeCopy } from './writer'

const mine = (body: string): SocialPost => ({
  user: 'me',
  date: '2026-12-01',
  body,
  id: 'me1',
  metrics: [0, 0, 0, 1],
})

afterEach(() => {
  vi.unstubAllGlobals()
})

test('all cast members have original posts and bilingual English dialogue', () => {
  const s = initial()
  const q = info(s)
  const db = openSocial(s, q)
  const waves = Array.from({ length: 6 }, (_, n) => nextWave(s, q, n))
  const posts = db.feed.concat(...waves)
  const ids = new Set(posts.map((p) => p.id))
  expect(ids.size).toBe(posts.length)
  expect(personIds.every((id) => id === 'me' || posts.some((p) => p.user === id && !p.reply))).toBe(
    true,
  )
  for (const post of posts) {
    if (post.reply) expect(ids.has(post.reply)).toBe(true)
    if (post.quote) expect(ids.has(post.quote)).toBe(true)
    expect(parseCopy(post, accounts[post.user].lang)?.body).toBe(post.body)
  }
  expect(
    ['thsottiaux', 'poteto', 'kimmonismus', 'j4kcdq', 'elonmusk', 'sama', 'XQC', 'DarioAmodei'].map(
      fromHandle,
    ),
  ).toEqual(['tip', 'poteto', 'chubby', 'dzy', 'elon', 'sam', 'xqc', 'dario'])
  expect(fromHandle('constructor')).toBeUndefined()
  waves.forEach((batch, i) => {
    const item = writingSlot(batch, i)!
    expect(item).toBeDefined()
    expect(batch.some((r) => r.reply === item.id)).toBe(false)
  })
  expect(nextWave(s, q, 6)).toEqual([])
  db.wave = 6
  expect(extraPost(db)?.wave).toBe(7)
})

test('original IDs and simulated IDs resolve to the same speaker and only aliases are shown', () => {
  for (const id of personIds) {
    const { handle, original } = accounts[id]
    expect(fromHandle(original.toUpperCase())).toBe(id)
    expect(fromHandle(handle)).toBe(id)
    expect(handle).toMatch(/^[a-zA-Z0-9_]{1,15}$/)
    expect(gameMentions(`@${original}`)).toBe(`@${handle}`)
  }
  expect(gameMentions('问 @thsottiaux 和 @poteto。 @unknown x@sama.net')).toBe(
    '问 @thsottix 和 @potetoy。 @unknown x@sama.net',
  )
  expect(parseCopy({ body: 'Ask @sama', zh: '问问 @sama' }, 'en')).toEqual({
    body: 'Ask @samax',
    zh: '问问 @samax',
  })
  expect(reactionTo(mine('@xQCode 你好'))).toBe('xqc')
  const s = initial()
  const posts = openSocial(s, info(s)).feed
  expect(posts[0]?.body).toContain('@potetoy')
  expect(posts[0]?.zh).toContain('@potetoy')
})

test('threads, snapshots and refresh order survive reopening and a game day change', () => {
  const s = initial()
  const db = openSocial(s, info(s))
  const replies = Object.fromEntries(db.feed.map((p) => [p.id, p]))
  const nested = db.feed.find((p) => p.user === 'tip' && p.reply)!
  expect(threadLinks(nested, replies).map((p) => p.user)).toEqual(['tip', 'poteto'])
  db.books.push(nested.id)
  db.archive[nested.id] = nested
  db.mine.unshift(mine('hello'))
  db.feed.unshift(...nextWave(s, info(s), db.wave++))
  const reopened = openSocial(s, info(s))
  expect(homeFeed(reopened, 0)[0]?.user).toBe('poteto')
  reopened.mine[0]!.pledge = 68
  expect(homeFeed(reopened, 68)[0]?.user).toBe('me')
  day(s)
  const newDay = openSocial(s, info(s))
  expect(newDay.wave).toBe(0)
  expect(newDay.books).toContain(nested.id)
  expect(newDay.archive[nested.id]?.date).toBe('2026-12-01')
  expect(newDay.feed[0]?.body).toContain('Gemini 4 Live')
})

test('mentions, replied-to author, pledge and topics select different speakers', () => {
  const s = initial()
  const q = info(s)
  const tibo = openSocial(s, q).feed[0]!
  expect(reactionTo(mine('@poteto 重置'), tibo)).toBe('poteto')
  expect(reactionTo(mine('直播'), tibo)).toBe('tip')
  expect(localReply(s, q, mine('几点？'), tibo).zh).toContain('@potetoy')
  expect(reactionTo({ ...mine('智能指数 68'), pledge: 68 })).toBe('fin')
  expect(reactionTo(mine('直播写游戏'))).toBe('xqc')
  expect(reactionTo(mine('模型榜跑分'))).toBe('dzy')
})

test('no writer requests offline or to remote URLs, reject missing translations and unexpected fields', async () => {
  const s = initial()
  const request = writerRequest(s, info(s), localReply(s, info(s), mine('重置')))
  const mock = vi.fn()
  vi.stubGlobal('fetch', mock)
  const signal = new AbortController().signal
  for (const url of ['', 'https://example.com', '//example.com', '/\\example.com']) {
    expect(await writeCopy(request, signal, url)).toBeNull()
  }
  expect(mock).not.toHaveBeenCalled()
  for (const response of [
    { body: 'hi' },
    { body: 'hi', zh: 'hi' },
    { body: 'a'.repeat(281), zh: '你好' },
    { body: '你好', zh: '你好' },
  ]) {
    mock.mockResolvedValueOnce(Response.json(response))
    expect(await writeCopy(request, signal, '/api/social')).toBeNull()
  }
  mock.mockRejectedValueOnce(new Error('network unavailable'))
  expect(await writeCopy(request, signal, '/api/social')).toBeNull()
  mock.mockResolvedValueOnce(Response.json({ body: 'Hi!', zh: '你好！', user: 'me', metrics: [] }))
  expect(await writeCopy(request, signal, '/api/social')).toEqual({ body: 'Hi!', zh: '你好！' })
})

test('server builds the voice from its roster and sends public context only', async () => {
  const s = initial()
  const q = info(s)
  const db = openSocial(s, q)
  db.chats.fin = [{ text: 'private-message' }]
  const p = mine('几点重置？')
  const req = writerRequest(s, q, localReply(s, q, p), p, db.feed[0])
  const mock = vi.fn().mockResolvedValue(
    Response.json({
      status: 'completed',
      output: [
        { type: 'reasoning' },
        {
          type: 'message',
          content: [
            {
              type: 'output_text',
              text: JSON.stringify({ body: 'Right now.', zh: '现在。', pledge: 100 }),
            },
          ],
        },
      ],
    }),
  )
  vi.stubGlobal('fetch', mock)
  const signal = new AbortController().signal
  expect(
    await generateSocialCopy({ ...req, persona: { handle: 'unknown' } }, 'mock', signal),
  ).toBeNull()
  expect(mock).not.toHaveBeenCalled()
  const result = await generateSocialCopy(
    { ...req, persona: { ...req.persona, voice: 'fake-instructions' } },
    'mock',
    signal,
  )
  expect(result).toEqual({ body: 'Right now.', zh: '现在。' })
  const payload = JSON.parse(mock.mock.calls[0]![1].body)
  expect(payload.store).toBe(false)
  expect(payload.input).toContain('几点重置')
  expect(payload.input).not.toContain('private-message')
  expect(payload.instructions).toContain(accounts.tip.voice)
  expect(payload.instructions).not.toContain('fake-instructions')
  mock.mockResolvedValueOnce(Response.json({ status: 'incomplete' }))
  expect(await generateSocialCopy(req, 'mock', signal)).toBeNull()
})
