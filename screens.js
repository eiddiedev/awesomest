import {board, due, range, pad, week, plans} from './simulation.js';
const mint='#89f8c3', white='#f0f3e8', amber='#ffbc67',muted='#a3bab8';
const fmt='-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
const font=(c,text,x,y,size,color=white,bold=500,align='left',type=fmt)=>{
  c.fillStyle=color;c.textAlign=align;c.font=bold+' '+size+'px '+type;c.fillText(text,x,y);
};
function square(c,x,y,w,h,tone){c.fillStyle=tone;c.fillRect(x,y,w,h)}
function plot(c,x,y,w,h){
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  const shape=(u,v)=>{const a=u*1.17-.08-v*.16;const f=(i,s)=>Math.exp(-((i/s)**2));return [x+w*u,y+h*(.62+v*.49-.53*f(a-.63,.17)*f(v-.32,.45)-.21*f(a-.27,.16)*f(v-.72,.52)-.15*f(a-.94,.18)*f(v-.17,.46)+.039*Math.sin(a*16+v*5))]};
  const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#eaffb0');g.addColorStop(.25,'#66f8c2');g.addColorStop(.7,'#399a90');g.addColorStop(1,'#153643');
  for(let j=0;j<=32;j++){
    c.beginPath();for(let i=0;i<120;i++){let p=shape(i/119,j/32);c.lineTo(...p)}
    c.strokeStyle=g;c.lineWidth=1.8;c.stroke();c.lineTo(x+w,y+h);c.lineTo(x,y+h);c.fillStyle='rgba(15,48,54,.38)';c.fill()
  }
  for(let j=0;j<52;j++){c.beginPath();for(let i=0;i<=28;i++)c.lineTo(...shape(j/51+i*.004,i/28));c.lineWidth=1.25;c.strokeStyle=g;c.globalAlpha=.6;c.stroke()}
  c.restore();
}
export function mainScreen(c,s){
  const g=c.createLinearGradient(0,0,850,675);g.addColorStop(0,'#172931');g.addColorStop(1,'#09171d');square(c,0,0,1200,675,g);
  const t=(...p)=>font(c,...p);
  const p=plans[s.plan],done=s.progress===100;
  const dayStr=done?'可发布':'12/'+pad(due(s));
  t(s.over?'折叠智能   /   本轮结算':'折叠智能   /   训练中心',52,69,34,white,650);
  square(c,922,42,18,18,mint); t(s.over?(s.published?'已发布':'已清算'):p.name,1140,69,36,mint,600,'right');
  square(c,52,101,1094,2,'#385257');
  for(let x=650;x<1140;x+=32)for(let y=136;y<390;y+=32)square(c,x,y,3,3,'#36535a');
  plot(c,583,128,563,255);
  t('CHAIR-2',44,253,113,white,800);
  t(s.published?'实测   '+s.published.toFixed(1)+' 分':'内测   '+range(s),53,330,43,'#bad0c9',500);
  square(c,50,383,1096,18,'#2f4a4b');square(c,50,383,1096*s.progress/100,18,mint);
  for(let i=1;i<72;i++)square(c,50+1096*i/72,383,3,18,'#10252b');
  t(s.progress+'%   '+(done?'训练完成':'训练进度'),50,460,38,mint,650);t(s.over?(s.published?'发布完成':'训练终止'):done?'等待开榜':'预计 '+dayStr+' 完成',1145,460,38,white,600,'right');
  square(c,50,502,1095,2,'#395055');
  [['可用现金',s.cash+' 万'],['每天净支出',p.cost+' 万'],['用户满意度',s.users+'%'],['信用',s.trust]].forEach(([a,b],i)=>{
    const x=[52,364,694,1000][i];t(a,x,560,34,muted,500);t(b,x,632,51,i===0&&s.cash<70?amber:white,650);
  });
}
export function ranking(c,s){
  const t=(...p)=>font(c,...p);square(c,0,0,680,756,'#131d29');
  t('全球模型榜',39,78,52,white,700);t('模拟',637,76,35,'#9bafbf',500,'right');
  square(c,38,110,601,2,'#39495b');
  board(s).forEach(({name,score,player},i)=>{
    const y=193+i*103;
    if(player){square(c,14,y-70,652,101,'#1c473f');square(c,14,y-70,8,101,mint)}
    const tone=player?mint:white;
    t('0'+(i+1),39,y,35,i===0?amber:player?mint:muted,650);t(name,117,y,42,tone,650);t(score.toFixed(1),640,y,43,tone,700,'right')
  });
  square(c,38,645,601,2,'#39495b');
  const lead=board(s)[0].score-board(s).find(i=>i.player).score;
  t(lead?'距榜首  '+lead.toFixed(1)+' 分':'已登顶',39,712,41,lead?amber:mint,600);
}
export function calendar(c,s){
  const t=(...p)=>font(c,...p);square(c,0,0,560,530,'#fff6dd');square(c,0,0,560,123,'#c64326');
  t('2026   /   12',280,97,48,'#fff9e6',850,'center');
  t(pad(s.day),280,373,272,'#22201d',900,'center','Arial, sans-serif');
  square(c,65,412,430,3,'#dacbb8');t('星 期 '+week(s.day),280,487,49,'#7c3d2c',700,'center');
}
export function phone(c,s){
  const t=(...p)=>font(c,...p);square(c,0,0,360,726,'#162530');square(c,29,60,74,6,mint);
  t('动态',28,164,72,white,700);t(s.news.length+' 条',30,235,48,mint,600);
  square(c,30,285,300,3,'#476169');t('置顶',28,390,48,muted,600);
  t(s.pledge?s.pledge+' 分':'未发帖',28,478,61,white,700);
  square(c,28,586,298,90,'#93f5ca');t('查看',180,649,50,'#092523',650,'center')
}
