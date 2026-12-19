import type { PersonId } from '../game/social/accounts'
import anthropic from './media/avatars/AnthropixAI.svg'
import lab from './media/avatars/ai_index.svg'
import dario from './media/avatars/DarioAmodel.svg'
import deepseek from './media/avatars/deepseek_dev.svg'
import dotey from './media/avatars/dotea.svg'
import elon from './media/avatars/elonmars.svg'
import me from './media/avatars/founder_sf.svg'
import google from './media/avatars/GoogleDeepMint.svg'
import grok from './media/avatars/grokbot.svg'
import dzy from './media/avatars/j4kdev.svg'
import kimi from './media/avatars/Kimi_Moonshift.svg'
import karpathy from './media/avatars/karpathix.svg'
import chubby from './media/avatars/kimmonist.svg'
import cafe from './media/avatars/latte_sf.svg'
import fin from './media/avatars/mission_vc.svg'
import news from './media/avatars/model_wire.svg'
import openai from './media/avatars/OpenAIX.svg'
import orange from './media/avatars/oran_g.svg'
import dev from './media/avatars/pipe_dev.svg'
import poteto from './media/avatars/potetoy.svg'
import gong from './media/avatars/rentgpu.svg'
import rowan from './media/avatars/rowanchew.svg'
import leak from './media/avatars/SF_leaks.svg'
import sam from './media/avatars/samax.svg'
import simon from './media/avatars/simonwiz.svg'
import tip from './media/avatars/thsottix.svg'
import vista from './media/avatars/vista88.svg'
import xqc from './media/avatars/xQCode.svg'

export const avatars = {
  tip,
  poteto,
  dzy,
  chubby,
  xqc,
  sam,
  elon,
  dario,
  karpathy,
  dotey,
  vista,
  orange,
  simon,
  rowan,
  me,
  lab,
  fin,
  leak,
  dev,
  gong,
  cafe,
  news,
  openai,
  anthropic,
  google,
  deepseek,
  kimi,
  grok,
} as const satisfies Record<PersonId, string>

type Rank = { name: string; rank: number; score: string; player: boolean }
export function boardArt(rows: Rank[], esc: (v: string) => string): string {
  const height = 98 + rows.length * 59
  const streams = Array.from(
    { length: 24 },
    (_, i) =>
      `<path d="M280 ${12 + i * 4} C415 ${-28 + i * 4} 426 ${129 - i * 5} 690 ${i * 3 - 32}" opacity="${0.16 + i * 0.025}" stroke="${i < 11 ? '#426bff' : '#66ddff'}" stroke-width="1.5"/>`,
  )
  return `<svg class="xp-rank-art" viewBox="0 0 640 ${height}" role="img" aria-label="本局瘫坐指数排名">
    <rect fill="#0b1528" width="640" height="${height}"/>
    <g fill="none">${streams.join('')}</g>
    <g font-family="-apple-system,Helvetica Neue,Arial,sans-serif" fill="#ffffff">
    <path d="M31 47h8v11h-8zm13-11h8v22h-8zm13-10h8v32h-8z" fill="#5fbdff"/>
    <text x="80" y="55" font-size="30" font-weight="760">AI Index</text>
    <text x="215" y="54" font-size="22" fill="#a5bad5">瘫坐指数</text>
    ${rows
      .map(
        (row, i) => `<g transform="translate(0 ${79 + i * 59})">
      <rect x="17" width="606" height="55" rx="8" fill="${row.player ? '#194d94' : '#101f35'}"/>
      <text x="33" y="38" fill="${row.player ? '#77edff' : '#95abc8'}" font-size="27" font-weight="700">${row.rank}</text>
      <text x="78" y="38" font-size="27" font-weight="600">${esc(row.name.slice(0, 18))}</text>
      <rect x="354" y="22" width="150" height="12" rx="6" fill="#314460"/>
      <rect x="354" y="22" width="${Math.min(150, Math.max(9, (Number(row.score) - 45) * 7))}" height="12" rx="6" fill="${row.player ? '#63edff' : '#6699ff'}"/>
      <text x="596" y="38" text-anchor="end" font-size="29" font-weight="700">${row.score}</text>
    </g>`,
      )
      .join('')}</g></svg>`
}
