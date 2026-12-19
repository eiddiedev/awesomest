// All prices in USD per million tokens. Raw benchmark values stay independent.
export const versions=[
 ['Fable 5.2',64.8,'Anthropic'],['Gemini 4 Neon',61.5,'Google'],['Opus 5.5',59.1,'Anthropic'],
 ['DeepSeek V4.1',57.9,'DeepSeek'],['Kimi K3',55.8,'Moonshot']
]
export const openingMarket=()=>versions.map(([name,score,org])=>({name,score,org,date:'2026-11-30',player:false}))
// Prices, public sentiment, reach, service satisfaction and credibility are game data.
const profiles={
 Anthropic:[10,72,60,85,82], Google:[7,62,56,71,71], DeepSeek:[3.5,62,62,72,66],
 Moonshot:[4,64,45,71,69], OpenAI:[9,70,68,82,81]
}
export const referencePrice=8
export const weights=Object.freeze({intelligence:40,affordability:20,opinion:20,users:10,trust:10})
export const originalTrial=Object.freeze({intelligence:66,price:8,sentiment:86,heat:64,users:84,trust:73,pledge:0})
const limit=(v,defaultValue=0)=>Math.min(100,Math.max(0,Number.isFinite(v)?v:defaultValue))
const tenth=v=>Math.round((v+1e-9)*10)/10

export function impact(input){
 const intelligence=limit(input.intelligence),price=Math.max(0,Number.isFinite(input.price)?input.price:referencePrice)
 const sentiment=limit(input.sentiment,50),heat=limit(input.heat),users=limit(input.users,50),trust=limit(input.trust,50)
 const pledge=limit(input.pledge)
 const affordability=100*referencePrice/(referencePrice+price)
 // Attention amplifies both cheers and backlash. Neutral sentiment earns zero extra points.
 const opinion=50+(sentiment-50)*(.5+heat/200)
 const penalty=Math.min(12,2*Math.max(0,pledge-intelligence))
 const factors={intelligence,affordability,opinion,users,trust}
 const parts=Object.fromEntries(Object.entries(weights).map(([key,weight])=>[key,factors[key]*weight/100]))
 const total=Object.values(parts).reduce((a,b)=>a+b,0)-penalty
 return {...factors,price,sentiment,heat,pledge,parts,penalty,index:tenth(limit(total))}
}
function opponent(v){
 const [price,sentiment,heat,users,trust]=profiles[v.org]||[8,50,50,75,70]
 return {...v,...impact({price,sentiment,heat,users,trust,intelligence:v.score,...v}),player:false}
}
function standings(competitors,own){
 const board=[...competitors.map(opponent),own].sort((a,b)=>b.index-a.index)
 for(const [i,item] of board.entries()){
  const previous=board[i-1]
  item.rank=item.index===previous?.index?previous.rank:i+1
  item.tied=previous?.index===item.index||board[i+1]?.index===item.index
 }
 return board
}
export function leaderboard(s){
 const current=impact({intelligence:s.base,price:s.price,sentiment:s.sentiment,heat:s.hype,users:s.users,trust:s.trust,pledge:s.currentPledge})
 return standings(s.competitors,{name:s.current,org:s.company,score:s.base,date:s.currentDate,player:true,...current})
}
// Replace the previous generation only in the rehearsal. Never mutate its listing or campaign.
export function rehearsal(state={}){
 const trial=impact({...originalTrial,...state.trial})
 const player={...trial,name:state.model||'CHAIR-2',org:state.company||'折叠智能',player:true}
 const board=standings(state.competitors??openingMarket(),player)
 const leader=board.find(v=>!v.player)?.index??0
 return {...player,board,leader,gap:tenth(player.index-leader)}
}
