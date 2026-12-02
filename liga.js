'use strict';
// Motor de calendario y clasificación. Las fechas son locales y los importes, centavos de MXN.
const Liga = (() => {
  const valueKey = s => String(s).trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const isoDay = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
  const plusDays = (iso, n) => { const d = new Date(iso+'T12:00:00'); d.setDate(d.getDate()+n); return isoDay(d); };
  function today() {
    const parts = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Ciudad_Juarez',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
    const get = k => parts.find(x => x.type === k).value;
    return get('year')+'-'+get('month')+'-'+get('day');
  }
  function analyze(n, weeks, legs, cap) {
    const rounds = (n%2?n:n-1)*legs, playoffs = n<4?1:2, leagueWeeks = weeks-playoffs;
    return {rounds, playoffs, leagueWeeks, minimum:Math.ceil(rounds/cap)+playoffs, games:n*(n-1)*legs/2, finalGames:n<4?1:3};
  }
  function generate({names, weeks, legs, cap, start, title}) {
    names = names.map(s => s.trim());
    if (!title.trim()) throw Error('Escribe el nombre de la liga.');
    if (names.length<2 || names.length>24 || names.some(n => !n) || new Set(names.map(valueKey)).size!==names.length) throw Error('Escribe de 2 a 24 nombres de equipo distintos.');
    if (!Number.isInteger(weeks)||weeks<2||weeks>52||![1,2].includes(legs)||![1,2,3].includes(cap)||!/^\d{4}-\d{2}-\d{2}$/.test(start)||plusDays(start,0)!==start) throw Error('Revisa la fecha, las semanas y el número de jornadas.');
    const info = analyze(names.length,weeks,legs,cap);
    if (weeks<info.minimum) throw Error('Con este formato hacen falta '+info.minimum+' semanas. Aumenta las semanas o permite más jornadas por semana.');
    const teams = names.map((name,i)=>({id:'t'+(i+1),name}));
    const ids = teams.map(t => t.id);
    if (ids.length%2) ids.unshift(null);
    const firstLeg = [];
    for(let r=0;r<ids.length-1;r++){
      const pairs=[];
      for(let j=0;j<ids.length/2;j++) {
        let a=ids[j],b=ids[ids.length-1-j];
        if (j===0 ? r%2 : j%2) [a,b]=[b,a];
        if (a&&b) pairs.push([a,b]);
      }
      firstLeg.push(pairs);
      ids.splice(1,0,ids.pop());
    }
    const rounds = legs===1?firstLeg:firstLeg.concat(firstLeg.map(games=>games.map(([a,b])=>[b,a])));
    const usedByWeek=new Map(), games=[];
    rounds.forEach((pairs,index)=>{
      const week= rounds.length===1?1:info.leagueWeeks>=rounds.length ? 1+Math.round(index*(info.leagueWeeks-1)/(rounds.length-1)) : 1+Math.floor(index*info.leagueWeeks/rounds.length);
      const slot=usedByWeek.get(week)||0;
      usedByWeek.set(week,slot+1);
      const daysBetween = cap===2?3:2;
      const day=plusDays(start,(week-1)*7+slot*daysBetween);
      pairs.forEach(([a,b],i)=>games.push({id:'j'+(index+1)+'p'+(i+1),phase:'Liga',round:index+1,week,date:day,...kickoff(i),a,b,score:null}));
    });
    return {title:title.trim(),teams,weeks,legs,cap,start,games,knockout:{}};
  }
  function kickoff(index) {
    const minutes=9*60+Math.floor(index/2)*75;
    return {time:String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0'), field:'Cancha '+(index%2+1)};
  }
  function standings(t) {
    const rows=t.teams.map(team=>({...team,pj:0,g:0,e:0,p:0,gf:0,gc:0,pts:0}));
    const byId=new Map(rows.map(r=>[r.id,r]));
    t.games.forEach(({a,b,score})=>{
      if (!score) return;
      const home=byId.get(a),away=byId.get(b),[h,v]=score.reg;
      home.pj++; away.pj++; home.gf+=h; home.gc+=v; away.gf+=v; away.gc+=h;
      if(h===v){home.e++;away.e++;home.pts++;away.pts++;}
      else { const [win,lose]=h>v?[home,away]:[away,home];win.g++;win.pts+=3;lose.p++; }
    });
    return rows.map(r=>({...r,dg:r.gf-r.gc})).sort((a,b)=>b.pts-a.pts||b.dg-a.dg||b.gf-a.gf||a.name.localeCompare(b.name,'es'));
  }
  function winner(m) {
    if(!m || !m.score) return null;
    const s=m.score, pair=s.reg[0]===s.reg[1]?s.pens:s.reg;
    return !pair?null:(pair[0]>pair[1]?m.a:m.b);
  }
  function bracket(t) {
    const ranked=t.games.every(m=>m.score)?standings(t).map(r=>r.id):[];
    function tie(id,phase,week,a,b,labelA,labelB,index=0) {
      const prior=t.knockout[id];
      return {id,phase,week,date:plusDays(t.start,7*(week-1)),...kickoff(index),a:a||null,b:b||null,labelA,labelB,
        score:prior&&prior.a===a&&prior.b===b?prior.score:null};
    }
    if(t.teams.length<4) return [tie('F','Final',t.weeks,ranked[0],ranked[1],'1.º de liga','2.º de liga')];
    const one=tie('S1','Semifinal 1',t.weeks-1,ranked[0],ranked[3],'1.º de liga','4.º de liga');
    const two=tie('S2','Semifinal 2',t.weeks-1,ranked[1],ranked[2],'2.º de liga','3.º de liga',1);
    return [one,two,tie('F','Final',t.weeks,winner(one),winner(two),'Ganador semifinal 1','Ganador semifinal 2')];
  }
  function record(t,m,reg,pens,scorers={}) {
    const valid=a=>Array.isArray(a)&&a.length===2&&a.every(x=>Number.isInteger(x)&&x>=0&&x<=99);
    if(!m.a||!m.b||!valid(reg)) throw Error('Completa los dos marcadores.');
    if(m.phase!=='Liga'&&reg[0]===reg[1]&&(!valid(pens)||pens[0]===pens[1])) throw Error('En eliminatorias empatadas, registra una tanda de penales con ganador.');
    const score={reg,pens:m.phase!=='Liga'&&reg[0]===reg[1]?pens:null,scorers};
    if(m.phase==='Liga') t.games.find(g=>g.id===m.id).score=score;
    else t.knockout[m.id]={a:m.a,b:m.b,score};
    for(const game of bracket(t)) if(t.knockout[game.id]&&!game.score) delete t.knockout[game.id];
  }
  function fee(p,month) {
    return p.rates.filter(r=>r.from<=month).sort((a,b)=>b.from.localeCompare(a.from))[0]?.cents??0;
  }
  function paid(s,id,month) {return s.payments.filter(p=>p.id===id&&p.month===month).reduce((total,p)=>total+p.cents,0);}
  function goals(t) {
    const result={};
    for(const m of t.games.concat(bracket(t))) for(const [id,n] of Object.entries(m.score?.scorers||{})) result[id]=(result[id]||0)+n;
    return result;
  }
  return {generate,analyze,standings,bracket,record,winner,kickoff,goals,fee,paid,today,plusDays,valueKey,isoDay};
})();
if(typeof module!=='undefined') module.exports=Liga;
