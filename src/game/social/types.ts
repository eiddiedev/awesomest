import type { PersonId } from './accounts'

export interface Copy {
  body: string
  zh?: string
}

export interface SocialPost extends Copy {
  id: string
  user: PersonId
  date: string
  metrics: [replies: number, reposts: number, likes: number, views: number]
  age?: string
  wave?: number
  generated?: boolean
  gallery?: 'hq'
  pic?: {
    model: string
    rank: number
    score: string
    intelligence?: string
    night?: boolean
    board?: { name: string; score: string; rank: number; player: boolean }[]
  }
  poll?: [string, number][]
  pledge?: number
  reply?: string
  quote?: string
}

export interface ChatMessage {
  text: string
  zh?: string
  mine?: boolean
  post?: string
}

export interface SocialDb {
  date: string
  feed: SocialPost[]
  wave: number
  responses: SocialPost[]
  likes: string[]
  reposts: string[]
  books: string[]
  hidden: string[]
  follows: PersonId[]
  mine: SocialPost[]
  archive: Record<string, SocialPost>
  chats: Partial<Record<PersonId, ChatMessage[]>>
  votes: Record<string, number>
  read: Record<string, string>
  next: number
}
