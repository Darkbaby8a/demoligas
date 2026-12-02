'use strict';
const $=selector=>document.querySelector(selector);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtMoney=new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN',minimumFractionDigits:0,maximumFractionDigits:2});
const fmtCentavos=new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN',minimumFractionDigits:2,maximumFractionDigits:2});
const money=cents=>(cents%100?fmtCentavos:fmtMoney).format(cents/100);
const shortDay=(day,opts={day:'numeric',month:'short'})=>new Intl.DateTimeFormat('es-MX',opts).format(new Date(day+'T12:00:00')).replace(/\.$/,'');
const monthName=period=>shortDay(period+'-01',{month:'long',year:'numeric'});
const init=name=>String(name).trim().split(/\s+/).slice(0,2).map(n=>n.charAt(0)).join('').toUpperCase();
const colors=['sage','lilac','sky','sand','rose','mint'];
function palette(v){let n=0;for(const c of String(v))n=(n+c.charCodeAt(0))%colors.length;return colors[n];}
const paths={
 crest:'<path d="M3 3h18v11c0 3-5 6-9 8-4-2-9-5-9-8z" fill="currentColor" stroke="none"/><path d="m7 13 5-6 5 6m-8 3 3-4 3 4" fill="none" stroke="#16352d" stroke-width="1.7"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>',
 people:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m0-15a3 3 0 0 1 0 6m2 2a5 5 0 0 1 4 5v2"/>',
 coin:'<rect x="2.5" y="5" width="19" height="14" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M5 8h1m12 8h1"/>',
 wallet:'<path d="M3 7h16v13H3zM3 7V5l13-3v5"/><path d="M22 11h-7v5h7z"/>',
 check:'<path d="m4 12 5 5L20 6"/>',clip:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M8 13l3 3 5-6"/>',
 chat:'<path d="M21 11a9 9 0 0 1-13 8l-5 2 1.5-5A9 9 0 1 1 21 11Z"/><path d="M9 7c-2 2 2 8 6 8l1-2-3-1-1 1-2-3 1-1Z" stroke-width="1.3"/>',
 cup:'<path d="M7 3h10v5c0 4-2 6-5 6S7 12 7 8zm0 2H3v2c0 3 2 4 5 4m9-6h4v2c0 3-2 4-5 4m-4 3v5m-4 2h8"/>',
 table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18m-12 0v10m-6-5h18"/>',
 rank:'<path d="m9 14-3 8 4-2 2 2 2-8"/><circle cx="12" cy="8" r="6"/><path d="m12 5 1 2 2 .3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1L9 7.3l2-.3z" stroke-width="1"/>',
 cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v5m10-5v5M3 11h18"/>',
 pitch:'<rect x="2" y="5" width="20" height="14" rx="1"/><path d="M12 5v14M2 9h3v6H2m20-6h-3v6h3"/><circle cx="12" cy="12" r="2.6"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',plus:'<path d="M12 5v14M5 12h14"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 close:'<path d="m5 5 14 14M19 5 5 19"/>',home:'<path d="m3 11 9-8 9 8m-15-2v11h12V9"/>',ball:'<circle cx="12" cy="12" r="9"/><path d="m12 8 4 3-1.6 4.5H9.6L8 11Zm0 0V3m4 8 4.7-1.6m-6.3 6.1 2.7 4M9.6 15.5l-2.7 4M8 11l-4.7-1.6"/>',
 edit:'<path d="m4 16-1 5 5-1L20 8l-4-4zm10-10 4 4"/>',list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1"/>',
 mark:'<path d="M3 20V4h15l-2 4 2 4H3"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.2"/>'
};
function icon(key,size=20){return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${paths[key]||''}</svg>`;}
function badge(text,style='neutral'){return `<span class="badge ${style}">${esc(text)}</span>`;}
function options(values,value,placeholder=''){return (placeholder?`<option value="">${esc(placeholder)}</option>`:'')+values.map(item=>{
  const [v,label]=Array.isArray(item)?item:[item,item];
  return `<option value="${esc(v)}" ${String(v)===String(value)?'selected':''}>${esc(label)}</option>`;
}).join('');}
function btn(label,act,kind='btn',ico=''){return `<button type="button" class="${kind}" ${act}>${ico?icon(ico,17):''}${esc(label)}</button>`;}
function table(headers,rows,empty='No hay registros para esta selección.'){return `<div class="table-wrap" tabindex="0" role="region" aria-label="Tabla de datos"><table><thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')||`<tr><td colspan="${headers.length}" class="empty">${esc(empty)}</td></tr>`}</tbody></table></div>`;}
function playerTag(p){return `<span class="identity"><span class="avatar ${palette(p.id)}">${esc(init(p.name))}</span><span><b>${esc(p.name)}</b><small>${esc(p.category)} · #${esc(p.shirt)}</small></span></span>`;}
function club(name,idx=''){return `<span class="identity team"><span class="crest ${palette(idx||name)}">${esc(init(name))}</span><b>${esc(name)}</b></span>`;}
function head(title,sub,action=''){return `<div class="page-heading"><div><h1>${esc(title)}</h1><p>${esc(sub)}</p></div>${action}</div>`;}
function panelHead(title,action='',sub=''){return `<div class="panel-head"><div><h2>${esc(title)}</h2>${sub?`<p>${esc(sub)}</p>`:''}</div>${action}</div>`;}
function showModal(title,body){
  const d=$('#dialog');
  d.innerHTML=`<div class="dialog-top"><h2 id="modal-title">${esc(title)}</h2>${btn('','data-close aria-label="Cerrar"','icon-btn','close')}</div>${body}`;
  if(!d.open)d.showModal();
}
function closeModal(){if($('#dialog').open)$('#dialog').close();}
let toastTimer;
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('on'),3200);}
function formError(msg){const e=$('#dialog .error')||$('#app .error');if(e){e.textContent=msg;e.hidden=false;e.scrollIntoView({block:'nearest'});}else toast(msg);}
const errorBox='<p class="error" role="alert" hidden></p>';
const formActions=text=>`<div class="actions">${btn('Cancelar','data-close')}<button class="btn primary" type="submit">${esc(text)}</button></div>`;
function tactics(){return `<svg class="tactics" viewBox="0 0 310 200" aria-hidden="true" fill="none"><g transform="rotate(-12 170 100)" stroke="#94ba91" stroke-width="1.15" opacity=".65"><rect x="31" y="22" width="262" height="156" rx="1"/><path d="M162 22v156M31 57h42v86H31m0-68h16v50H31m262-68h-42v86h42m0-68h-16v50h16"/><circle cx="162" cy="100" r="27"/><circle cx="162" cy="100" r="2" fill="#94ba91"/><path d="M73 78q21 22 0 44m178-44q-21 22 0 44"/></g><path d="M83 139Q117 121 145 82l50 28q26-23 55-54" stroke="#dcf68c" stroke-dasharray="4 5" stroke-width="1.9"/><g fill="#d7f58b" stroke="#214b3c" stroke-width="3"><circle cx="83" cy="139" r="6"/><circle cx="145" cy="82" r="6"/><circle cx="195" cy="110" r="6"/><circle cx="250" cy="56" r="7"/></g></svg>`;}

