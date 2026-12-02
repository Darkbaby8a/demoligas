'use strict';
function demoState(today) {
  const names=['Cantera FC','Halcones','Deportivo Norte','Toros FC','Atlético Sur','Leones','Real Juárez','Soles'];
  const weekday=new Date(today+'T12:00:00').getDay();
  const nextSat=Liga.plusDays(today,(6-weekday+7)%7);
  const t=Liga.generate({names,title:'Liga de Invierno',weeks:9,legs:1,cap:1,start:Liga.plusDays(nextSat,-42)});
  const roster=[
    ['Mateo Hernández','Laura Hernández','Delantero',9],['Emilia Ríos','Luz Ríos','Portera',1],
    ['Santiago García','Ana García','Delantero',11],['Sofía Ortega','Luis Ortega','Defensa',5],
    ['Diego Martínez','Roberto Martínez','Mediocampista',8],['Valeria Molina','Rosa Molina','Delantera',10],
    ['Emiliano López','María López','Defensa',4],['Camila Luna','Pedro Luna','Delantera',9],
    ['Sebastián Torres','Patricia Torres','Delantero',10],['Daniela Ruiz','Lucía Ruiz','Mediocampista',6],
    ['Leonardo Ramírez','Carlos Ramírez','Mediocampista',7],['Ana Salazar','David Salazar','Defensa',3],
    ['Nicolás Flores','Elena Flores','Defensa',3],['Isabel Vega','Sara Vega','Delantera',9],
    ['Daniel Romero','Silvia Romero','Delantero',11],['Paola Ramos','Luis Ramos','Portera',1]];
  const players=roster.map(([name,parent,pos,shirt],i)=>({id:'p'+(i+1),name,parent,pos,shirt,phone:'',team:names[Math.floor(i/2)],category:['Sub-11','Sub-13','Sub-15'][Math.floor(i/2)%3],rates:[{from:Liga.plusDays(today,-75).slice(0,7),cents:65000}]}));
  t.games.filter(m=>m.round<7).forEach((m,i)=>{
    const h=(i*7+Math.floor(i/4))%4,v=(i*3+1+Math.floor(i/3))%4;
    const scorers={};
    [m.a,m.b].forEach((id,j)=>{
      const candidates=players.filter(p=>p.team===t.teams.find(x=>x.id===id).name);
      const total=j===0?h:v;
      for(let g=0;g<total;g++){const player=candidates[(i+g)%2];scorers[player.id]=(scorers[player.id]||0)+1;}
    });
    Liga.record(t,m,[h,v],null,scorers);
  });
  const month=today.slice(0,7),payments=[],attendance={};
  players.forEach((p,i)=>{
    const cents=i%5===2?30000:i%3===1?0:65000;
    if(cents) payments.push({id:p.id,cents,month,date:today,method:i%2?'Transferencia':'Efectivo'});
    for(const ago of [12,8,5,2]) { const day=Liga.plusDays(today,-ago);(attendance[day]??={})[p.id]=(i+ago)%9===0?'Falta':(i+ago)%11===0?'Justificada':'Presente'; }
  });
  return {version:3,tournament:t,players,payments,attendance,drafts:[]};
}
