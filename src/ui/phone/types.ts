import type { GameInfo, GameState } from '../../game/simulation/model'
import type { Startup } from '../../game/simulation/startup'
import type { PersonId } from './icons'

export type PhoneSession = { s: GameState; data: GameInfo } | { s: Startup; data: null }
export type PhoneState = PhoneSession['s']

export type NavViewId = 'home' | 'search' | 'grok' | 'bell' | 'mail'
export type ViewName =
  NavViewId | 'recipients' | 'following' | 'books' | 'profile' | 'chat' | 'detail' | 'compose'
export type ListKey = 'likes' | 'reposts' | 'books' | 'hidden' | 'follows'

export type PersonTuple = readonly [string, string, string, number, number]
export type PhoneEvent = readonly [PersonId, string, string]

export interface PostPic {
  model: string
  rank: number
  score: string
  intelligence?: string | undefined
  night?: boolean | undefined
}

export interface PhonePost {
  id: string
  user: PersonId
  body: string
  date: string
  metrics: [number, number, number, number]
  age?: string | undefined
  pic?: PostPic | null | undefined
  comment?: string | undefined
  pledge?: number | undefined
  reply?: string | undefined
}

export interface ChatMessage {
  text: string
  mine?: boolean | undefined
}

export interface PhoneSocialDb {
  likes: string[]
  reposts: string[]
  books: string[]
  hidden: string[]
  follows: PersonId[]
  mine: PhonePost[]
  archive: Record<string, PhonePost>
  chats: Record<string, ChatMessage[]>
  read: Record<string, string>
  next: number
}

export interface ViewState {
  name: ViewName
  key: string
  tab: number
  query: string
  scroll: number
  draft: string
  pledge: number
  original?: string | undefined
}

export const navViews: Record<NavViewId, string> = {
  home: '主页',
  search: '搜索',
  grok: 'Grok',
  bell: '通知',
  mail: '私信',
}

export const createViewState = (name: ViewName, key = ''): ViewState => ({
  name,
  key,
  tab: 0,
  query: '',
  scroll: 0,
  draft: '',
  pledge: 0,
})

export function ensureSocialDb(s: Pick<GameState, 'social'> = { social: {} }): PhoneSocialDb {
  if (!s.social) s.social = {}
  const raw = s.social as Record<string, unknown>
  if (!Array.isArray(raw.likes)) raw.likes = []
  if (!Array.isArray(raw.reposts)) raw.reposts = []
  if (!Array.isArray(raw.books)) raw.books = []
  if (!Array.isArray(raw.hidden)) raw.hidden = []
  if (!Array.isArray(raw.follows)) raw.follows = ['lab', 'tip', 'fin']
  if (!Array.isArray(raw.mine)) raw.mine = []
  if (!raw.archive || typeof raw.archive !== 'object') raw.archive = {}
  if (!raw.chats || typeof raw.chats !== 'object') raw.chats = {}
  if (!raw.read || typeof raw.read !== 'object') raw.read = {}
  if (typeof raw.next !== 'number') raw.next = 1
  return raw as unknown as PhoneSocialDb
}
