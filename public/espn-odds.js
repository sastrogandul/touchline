(function(root){'use strict';
const day=d=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(d));
function phase(game,mode,now){if(mode==='open'||mode==='current')return mode;const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',hour:'2-digit',hourCycle:'h23'}).format(new Date(now)));return day(game.date)<=day(now)||hour>=20?'current':'open'}
function number(value,total=false){if(typeof value!=='number'&&typeof value!=='string')return null;const text=String(value).trim().replace(/^[ou]/i,'');if(!/^[+-]?\d+(\.\d+)?$/.test(text))return null;const n=Number(text);return Number.isFinite(n)&&Math.abs(n*4-Math.round(n*4))<1e-8&&(total?n>0&&n<=20:Math.abs(n)<=15)?n:null}
function parse(data,game,leagueId,mode='auto',now=Date.now()){
 if(!['eng.1','esp.1','ger.1','uefa.champions','uefa.europa'].includes(leagueId))throw Error('Liga odds tidak didukung');
 const c=data.header?.competitions?.[0],type=c?.status?.type;
 if(String(data.header?.id)!==String(game.id)||!c||type?.state!=='pre'||type.completed||!Number.isFinite(Date.parse(c.date))||Date.parse(c.date)<=now||Date.parse(game.date)<=now)throw Error('Laga sudah dimulai, ditunda, atau identitas jadwal tidak sesuai');
 if(type.name&&type.name!=='STATUS_SCHEDULED')throw Error('Odds hanya diambil untuk laga terjadwal');
 const teams=c.competitors||[];for(const side of ['home','away'])if(!teams.some(t=>t.homeAway===side&&String(t.team?.id)===String(game[side].id)))throw Error('Urutan tim ESPN tidak sesuai');
 // Keep one consistent provider; do not mix DraftKings spreads with another provider's totals/1X2.
 const p=(data.pickcenter||data.odds||[]).find(x=>String(x.provider?.id)==='100');if(!p)throw Error('ESPN/DraftKings belum menyediakan garis untuk laga ini');
 const selected=phase(game,mode,now),slot=selected==='open'?'open':'close',home=p.pointSpread?.home?.[slot],away=p.pointSpread?.away?.[slot],over=p.total?.over?.[slot],under=p.total?.under?.[slot];
 const handicap=number(home?.line),total=number(over?.line,true),opposite=number(away?.line),underLine=number(under?.line,true);if(handicap===null||total===null)throw Error('Garis '+selected+' belum lengkap; catatan sebelumnya tetap');if(opposite!==null&&Math.abs(handicap+opposite)>1e-8||underLine!==null&&underLine!==total)throw Error('Garis sumber tidak konsisten');
 for(const side of ['home','away']){const id=p[side+'TeamOdds']?.teamId??p[side+'TeamOdds']?.team?.id;if(id!=null&&String(id)!==String(game[side].id))throw Error('Tim penyedia odds tidak cocok')}
 return{total,handicap,at:new Date(now).toISOString(),late:false,source:'ESPN',providerId:'100',providerName:p.provider.name||'DraftKings',phase:selected,sourceField:slot,leagueId,homeTeamId:String(game.home.id),awayTeamId:String(game.away.id),sourceUrl:'https://www.espn.com/soccer/match/_/gameId/'+game.id,prices:{homeSpread:home.odds??null,awaySpread:away?.odds??null,over:over.odds??null,under:under?.odds??null}};
}
const api={parse,phase};if(typeof module==='object'&&module.exports)module.exports=api;else root.TouchlineOdds=api;
})(typeof window==='object'?window:globalThis);
