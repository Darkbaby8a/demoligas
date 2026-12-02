'use strict';
$('#brand-mark').innerHTML=icon('crest',39);
$('.crumb-home').innerHTML=icon('home',17);
$('#menu').innerHTML=icon('menu',22);
$('#menu').addEventListener('click',()=>{
  document.body.classList.add('menu-open');$('#veil').hidden=false;$('#menu').setAttribute('aria-expanded','true');$('#sidebar .brand').focus();
});
$('#veil').addEventListener('click',clearMenu);
window.matchMedia('(max-width:800px)').addEventListener('change',clearMenu);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.body.classList.contains('menu-open')){clearMenu();$('#menu').focus();}
});
$('#reset').addEventListener('click',()=>{
  clearMenu();
  showModal('Restablecer el ejemplo',`<p>Se borrarán los cambios de esta demo en este navegador y se cargarán los equipos, pagos y partidos de muestra.</p><div class="actions">${btn('Cancelar','data-close')}${btn('Restablecer ejemplo','data-action="confirm-reset"','btn danger')}</div>`);
});
document.addEventListener('click', e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const d=b.dataset;
  if(b.hasAttribute('data-close')){closeModal();return;}
  if(d.page){go(d.page);return;}
  if(d.edit){playerModal(d.edit);return;}
  if(d.payment){paymentModal(d.payment);return;}
  if(d.history){historyModal(d.history);return;}
  if(d.remind){ui.waPlayer=d.remind;closeModal();go('WhatsApp');return;}
  if(d.mark){(state.attendance[ui.day]??={})[d.mark]=d.value;save();render();document.querySelector(`button[data-mark="${d.mark}"][data-value="${d.value}"]`)?.focus({preventScroll:true});return;}
  if(d.tour){ui.tour=d.tour;go('Torneo');return;}
  if(d.week){ui.week=Number(d.week);render();return;}
  if(d.game){scoringModal(d.game);return;}
  if(d.action==='nextWeek'){
    const m=upcoming()[0];ui.week=m?.week||state.tournament.weeks;ui.tour=m?'Calendario':'Fase final';go('Torneo');return;
  }
  if(d.action==='apply-tournament'){applyTournament();return;}
  if(d.action==='confirm-reset'){
    state=demoState(today);Object.assign(ui,{week:null,month:currentMonth,day:today,tour:'Calendario',payFilter:'',rosterCat:'',rankCat:'',attendanceCat:'',search:'',waPlayer:null});
    save();closeModal();go('Resumen');toast('Datos de ejemplo restablecidos.');
  }
});
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.matches('[data-search]')){ui.search=el.value;$('#roster-table').innerHTML=rosterTable();return;}
  if(el.form?.id==='config-form'&&['count','weeks','legs','cap'].includes(el.name))configInput(el.form,el.name==='count');
  if(el.form?.id==='score-form'&&['a','b'].includes(el.name))updatePenaltyBox(el.form);
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.dataset.ui){
    if(['month','day'].includes(el.dataset.ui)&&!el.value){el.value=ui[el.dataset.ui];return;}
    ui[el.dataset.ui]=el.value;render();return;
  }
  if(el.dataset.action==='week-select'){ui.week=Number(el.value);render();return;}
  if(el.form?.id==='wa-form'&&['player','template'].includes(el.name))updateWa(el.form);
});
document.addEventListener('submit',e=>{
  e.preventDefault();
  const f=e.target;
  const handlers={'player-form':savePlayer,'pay-form':savePayment,'wa-form':showDraft,'config-form':propose,'score-form':saveScore};
  if(handlers[f.id])handlers[f.id](f);
});
$('#dialog').addEventListener('close',()=>{
  if(ui.page==='WhatsApp'&&$('#wa-form')) {
    const f=$('#wa-form'),p=f.elements.player.value,type=f.elements.template.value,text=f.elements.text.value;
    render();const r=$('#wa-form');r.elements.player.value=p;r.elements.template.value=type;r.elements.text.value=text;
  }
});
save();render();

