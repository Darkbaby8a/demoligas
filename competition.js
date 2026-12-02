'use strict';
const tabs=['Calendario','Fase final','Configurar'];
const allGames=()=>state.tournament.games.concat(Liga.bracket(state.tournament));
const gameById=id=>allGames().find(m=>m.id===id);
function gameTitle(game,side){return nameOf(game[side],game[side==='a'?'labelA':'labelB']);}
function resultText(game){
  if(!game.score)return '—';
  const s=game.score;return s.reg.join(' – ')+(s.pens?' ('+s.pens.join('–')+' pen.)':'');
}
function standingsView(){
  const t=state.tournament,count=t.teams.length<4?2:4,hasStats=t.games.some(m=>m.score);
  const rows=Liga.standings(t).map((row,i)=>`<tr><td class="rank-no">${i+1}</td><td>${club(row.name,row.id)}</td><td>${row.pj}</td><td>${row.g}</td><td>${row.e}</td><td>${row.p}</td><td>${row.gf}</td><td>${row.gc}</td><td>${row.dg>0?'+':''}${row.dg}</td><td class="posscore">${row.pts}</td></tr>`);
  return head('Tabla de posiciones',t.title+' · Clasifican los primeros '+count+'.',btn('Ver fase final','data-tour="Fase final"','btn','cup'))+
   (hasStats?'':'<p class="notice">La tabla empezará a sumar puntos con el primer marcador.</p>')+
    `<section class="panel">${table(['Pos.','Equipo','PJ','G','E','P','GF','GC','DG','Pts.'],rows)}</section><p class="footnote">Victoria 3 puntos · Empate 1 · Derrota 0. Desempates de esta demo: diferencia de goles, goles a favor y orden alfabético.</p>`;
}
function tournamentView(){
  const t=state.tournament;
  return head('Torneo',t.title+' · '+t.teams.length+' equipos · '+t.weeks+' semanas',btn('Tabla de posiciones','data-page="Tabla de posiciones"','btn','table'))+
    `<div class="tabs" aria-label="Vistas del torneo">${tabs.map(v=>`<button data-tour="${v}" class="${ui.tour===v?'on':''}" ${ui.tour===v?'aria-current="page"':''}>${v}</button>`).join('')}</div>`+
    (ui.tour==='Configurar'?configView():ui.tour==='Fase final'?bracketView():calendarView());
}
function calendarView(){
  const t=state.tournament,all=allGames(),week=ui.week||upcoming()[0]?.week||t.weeks;
  const matches=all.filter(m=>m.week===week);
  const weekStart=Liga.plusDays(t.start,(week-1)*7);
  const nums=Array.from({length:t.weeks},(_,i)=>[i+1,'Semana '+(i+1)+' · '+shortDay(Liga.plusDays(t.start,i*7))]);
  const roundNumbers=[...new Set(matches.filter(m=>m.phase==='Liga').map(m=>m.round))];
  const rest=roundNumbers.map(r=>{
    const played=matches.filter(m=>m.round===r).flatMap(m=>[m.a,m.b]);
    const absent=t.teams.find(x=>!played.includes(x.id));
    return absent?'Jornada '+r+' · Descansa '+absent.name:'';
  }).filter(Boolean);
  return `<div class="toolbar"><label>Semana de juego<select data-action="week-select">${options(nums,week)}</select></label><div class="inline-actions">
    ${btn('Anterior',`data-week="${week-1}" ${week===1?'disabled':''}`,'btn small')}${btn('Siguiente',`data-week="${week+1}" ${week===t.weeks?'disabled':''}`,'btn small')}</div></div>
    <section class="panel">${panelHead('Semana '+week,'',shortDay(weekStart,{day:'numeric',month:'long'})+' al '+shortDay(Liga.plusDays(weekStart,6),{day:'numeric',month:'long',year:'numeric'}))}
    ${table(['Fase','Fecha y sede','Local','Marcador','Visitante',''],matches.map(m=>`<tr><td>${m.phase==='Liga'?'Jornada '+m.round:m.phase}</td><td><b>${esc(shortDay(m.date))} · ${m.time}</b><br><small class="meta">${m.field}</small></td><td>${esc(gameTitle(m,'a'))}</td><td class="score">${resultText(m)}</td><td>${esc(gameTitle(m,'b'))}</td><td>${m.a&&m.b?btn(m.score?'Editar':'Capturar',`data-game="${m.id}"`,'link'):badge('Por definir')}</td></tr>`),'Semana libre. No se programaron encuentros.')}
    </section>${rest.length?`<p class="footnote">${esc(rest.join(' · '))}</p>`:''}<p class="footnote">${t.games.length} partidos de liga · ${Liga.bracket(t).length} de fase final · Horarios locales.</p>`;
}
function knockoutCard(m){
  const champ=Liga.winner(m);
  return `<article class="panel knock"><div class="inline-actions">${badge(m.phase,m.phase==='Final'?'gold':'neutral')}<span class="meta">${shortDay(m.date)} · ${m.time} · ${m.field}</span></div>
   ${['a','b'].map((side,i)=>`<div class="club-line">${club(gameTitle(m,side),m[side])}<b>${m.score?.reg[i]??'—'}</b></div>`).join('')}<div class="foot"><small class="meta">${m.score?.pens?'Penales '+m.score.pens.join('–'):m.score?'Jugado':m.a&&m.b?'Listo para jugar':'En espera de rivales'}</small>${m.a&&m.b?btn(m.score?'Editar resultado':'Capturar resultado',`data-game="${m.id}"`,'link'):''}</div>${m.phase==='Final'&&champ?`<div class="champ"><b>Campeón · ${esc(nameOf(champ))}</b></div>`:''}</article>`;
}
function bracketView(){
  const t=state.tournament,b=Liga.bracket(t),remaining=t.games.filter(m=>!m.score).length;
  return (remaining?`<p class="notice">Faltan ${remaining} ${remaining===1?'partido de liga':'partidos de liga'} por capturar. Al cerrar la liga se asignarán los equipos a la fase final.</p>`:'')+
    `<div class="bracket">${b.length>1?`<section><h3>Semifinales · Semana ${t.weeks-1}</h3>${b.slice(0,2).map(knockoutCard).join('')}</section>`:''}<section><h3>Final · Semana ${t.weeks}</h3>${knockoutCard(b.at(-1))}</section></div>`;
}
function teamInputs(names){return names.map((name,i)=>`<label class="field">Equipo ${i+1}<input name="team" aria-label="Nombre del equipo ${i+1}" maxlength="60" required value="${esc(name)}"></label>`).join('');}
function configView(){
  const t=state.tournament;
  return `<div class="two"><section class="panel pad"><form id="config-form" class="form-grid">
    <label class="field">Nombre del torneo<input name="title" required maxlength="65" value="${esc(t.title)}"></label>
    <div class="small-grid"><label class="field">Cantidad de equipos<input name="count" type="number" min="2" max="24" required value="${t.teams.length}"></label><label class="field">Semanas disponibles<input name="weeks" type="number" min="2" max="52" required value="${t.weeks}"></label></div>
    <div class="small-grid"><label class="field">Formato de liga<select name="legs">${options([[1,'Una vuelta'],[2,'Ida y vuelta']],t.legs)}</select></label><label class="field">Jornadas por semana<select name="cap">${options([[1,'Máximo 1'],[2,'Máximo 2'],[3,'Máximo 3']],t.cap)}</select></label></div>
    <label class="field">Fecha del primer partido<input name="start" type="date" required value="${t.start}"></label>
    <details open><summary>Nombres de los equipos</summary><div class="team-edit" id="team-inputs">${teamInputs(t.teams.map(x=>x.name))}</div></details>
    ${errorBox}<div><button type="submit" class="btn primary">${icon('cal',17)} Revisar calendario</button></div></form></section>
    <aside class="panel pad" style="position:static"><h2>Distribución del torneo</h2><div id="cal-preview">${planSummary(t.teams.length,t.weeks,t.legs,t.cap)}</div>
    <p class="footnote">Cada equipo juega como máximo una vez por jornada. Con un número impar de equipos, uno descansa por jornada. Los horarios se reparten entre dos canchas desde las 09:00.</p></aside></div>`;
}
function planSummary(count,weeks,legs,cap){
  if(!Number.isInteger(count)||count<2||count>24||!Number.isInteger(weeks)||weeks<2||weeks>52)return '<p class="footnote">Elige entre 2 y 24 equipos y entre 2 y 52 semanas.</p>';
  const a=Liga.analyze(count,weeks,legs,cap);
  return `<ul class="value-list"><li><b>${a.rounds} jornadas de liga</b><span>${a.games} partidos en total</span></li><li><b>${a.finalGames===1?'Final directa':'Dos semifinales y una final'}</b><span>${a.playoffs} ${a.playoffs===1?'semana reservada':'semanas reservadas'} para definir al campeón</span></li></ul><p class="${weeks<a.minimum?'error':'notice'}">${weeks<a.minimum?'Hacen falta '+a.minimum+' semanas con este límite. Aumenta el plazo o las jornadas por semana.':'Cabe en '+weeks+' semanas. '+(a.leagueWeeks<a.rounds?'Algunas semanas tendrán más de una jornada.':'Se jugará como máximo una jornada de liga por semana.')}</p>`;
}
function configInput(form,changeCount){
  const n=Number(form.elements.count.value);
  if(changeCount&&Number.isInteger(n)&&n>=2&&n<=24){
    const prev=Array.from(form.querySelectorAll('[name="team"]'),x=>x.value);
    $('#team-inputs').innerHTML=teamInputs(Array.from({length:n},(_,i)=>prev[i]??('Equipo '+(i+1))));
  }
  $('#cal-preview').innerHTML=planSummary(n,Number(form.elements.weeks.value),Number(form.elements.legs.value),Number(form.elements.cap.value));
}
let proposedTournament=null;
function propose(form){
  const d=new FormData(form);
  try{proposedTournament=Liga.generate({names:d.getAll('team'),weeks:Number(d.get('weeks')),legs:Number(d.get('legs')),cap:Number(d.get('cap')),start:d.get('start'),title:d.get('title')});}
  catch(e){return formError(e.message);}
  const t=proposedTournament;
  showModal('Aplicar calendario',`<p><b>${esc(t.title)}</b> · ${t.teams.length} equipos · ${t.weeks} semanas.</p><p class="notice">${t.games.length} partidos de liga y ${Liga.bracket(t).length} de fase final. La final se jugará el ${esc(shortDay(Liga.bracket(t).at(-1).date,{day:'numeric',month:'long',year:'numeric'}))}.</p><p class="note">Esto reemplaza el torneo activo, sus marcadores y su ranking de goleo. Las fichas, la asistencia y los pagos se conservan.</p><div class="actions">${btn('Volver','data-close')}${btn('Aplicar calendario','data-action="apply-tournament"','btn primary')}</div>`);
}
function applyTournament(){
  if(!proposedTournament)return;
  state.tournament=proposedTournament;proposedTournament=null;ui.week=1;ui.tour='Calendario';save();closeModal();render();toast('Calendario generado.');
}
function scoringModal(id){
  const m=gameById(id);if(!m?.a||!m.b)return toast('Primero completa la fase anterior.');
  const reg=m.score?.reg||['',''], pens=m.score?.pens||['',''];
  const scoringTeams=['a','b'].map((side,sideIdx)=>{
    const players=state.players.filter(p=>Liga.valueKey(p.team)===Liga.valueKey(gameTitle(m,side)));
    return `<h3 class="list-head">${esc(gameTitle(m,side))}</h3>${players.map(p=>`<label class="goal-alloc">${esc(p.name)} <input type="number" name="goals-${p.id}" data-scorer="${p.id}" data-side="${sideIdx}" min="0" max="99" value="${m.score?.scorers?.[p.id]||0}"></label>`).join('')||'<p class="meta">Este equipo no tiene jugadores registrados.</p>'}`;
  }).join('');
  showModal('Capturar resultado',`<p class="note">${esc(m.phase==='Liga'?'Jornada '+m.round:m.phase)} · ${shortDay(m.date)} · ${m.time} · ${m.field}</p>
    <form id="score-form" class="score-form" data-game-id="${id}"><div class="small-grid">${['a','b'].map((s,i)=>`<label class="field">${esc(gameTitle(m,s))}<input type="number" min="0" max="99" step="1" name="${s}" required value="${reg[i]}"></label>`).join('')}</div>
    ${m.phase!=='Liga'?`<div id="pens-box" ${reg[0]!==''&&reg[0]===reg[1]?'':'hidden'}><p class="note">Empate en eliminatoria. Registra la tanda de penales.</p><div class="small-grid">${['a','b'].map((s,i)=>`<label class="field">Penales ${i?'visitante':'local'}<input type="number" min="0" max="99" step="1" name="pen${s}" value="${pens[i]}"></label>`).join('')}</div></div>`:''}
    <details><summary>Asignar goleadores (opcional)</summary>${scoringTeams}</details>
    ${Object.keys(state.tournament.knockout).length&&m.phase!=='Final'?'<p class="note">Si cambian los clasificados, se volverán a abrir únicamente las eliminatorias cuyos rivales cambien.</p>':''}
    ${errorBox}${formActions('Guardar resultado')}</form>`);
}
function updatePenaltyBox(form){
  const box=$('#pens-box');if(!box)return;
  const [a,b]=[form.elements.a.value,form.elements.b.value],needed=a!==''&&b!==''&&Number(a)===Number(b);
  box.hidden=!needed;box.querySelectorAll('input').forEach(el=>el.required=needed);
}
function saveScore(form){
  const m=gameById(form.dataset.gameId),d=new FormData(form),reg=[Number(d.get('a')),Number(d.get('b'))],pens=m.phase!=='Liga'&&reg[0]===reg[1]&&d.get('pena')!==''&&d.get('penb')!==''?[Number(d.get('pena')),Number(d.get('penb'))]:null;
  const scorers={},totals=[0,0];
  for(const input of form.querySelectorAll('[data-scorer]')){
    const n=Number(input.value||0);if(!Number.isInteger(n)||n<0)return formError('Revisa los goles individuales.');
    if(n)scorers[input.dataset.scorer]=n;totals[Number(input.dataset.side)]+=n;
  }
  if(totals.some((value,i)=>value>reg[i]))return formError('Los goles asignados a los jugadores no pueden superar el marcador de su equipo.');
  try{Liga.record(state.tournament,m,reg,pens,scorers);}catch(e){return formError(e.message);}
  save();closeModal();render();toast('Marcador guardado. Tabla y ranking actualizados.');
}

