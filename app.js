const KEY='ski33-state-v1';
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return {}}};
let S={days:{},metrics:{},settings:{}};
const DN=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const addD=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return iso(d)};
const fmt=s=>new Date(s+'T12:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short'});
const TODAY=iso(new Date());
function toast(t){const e=$('#status');e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),1600)}
async function put(b,k,v){try{S[b]??={};if(v===null)delete S[b][k];else S[b][k]=v;localStorage.setItem(KEY,JSON.stringify(S));toast('Сохранено')}catch(e){toast('Ошибка сохранения')}}
const p7=()=>+S.settings.p7?.value||260;
const watts=w=>{if(!w)return'';const f=p7()/260,r=x=>Math.round(x*f/5)*5;return `${r(w[0])}–${r(w[1])} Вт`};
function allDays(){const out=[];PLAN.forEach(wk=>wk.days.forEach((d,i)=>{const date=addD(START,wk.n*7+i);const ov=S.days[date]||{};
 out.push({date,wk,dow:i,...d,...(ov.plan||{}),log:ov.log||{}})}));return out}
function zoneOf(d){return d.type==='erg'&&d.w&&!(S.days[d.date]?.plan?.zone)?watts(d.w)+(d.zone?' · '+d.zone:''):d.zone}
function card(d){const st=d.log.status;const b=st==='done'?'<span class="badge done">Выполнено</span>':st==='skip'?'<span class="badge skip">Пропуск</span>':st==='mod'?'<span class="badge">Изменено</span>':'';
 return `<button class="day${d.date===TODAY?' today':''}" data-t="${d.type}" data-date="${d.date}"><div class="dhead"><span>${DN[d.dow]}, ${fmt(d.date)}</span>${b}</div><div class="dtitle">${esc(d.title)}</div><div class="dzone">${esc(zoneOf(d))}</div>${d.note?`<div class="dnote">${esc(d.note)}</div>`:''}${d.log.feel?`<div class="dnote">Самочувствие: ${d.log.feel}/5${d.log.rpe?' · RPE '+d.log.rpe:''}</div>`:''}</button>`}
function readiness(m){if(!m)return{c:'n',t:'Нет данных за утро',d:'Внеси метрики Garmin во вкладке «Garmin».'};
 if(m.ill)return{c:'r',t:'Красный: отмени интенсивность',d:'Симптомы болезни или боль. Отдых; при симптомах со стороны сердца — к врачу.'};
 const base=S.settings.rhrBase?.value||47;let y=0;
 if(m.rhr&&m.rhr>=+base+5)y++;if(m.hrv7&&m.hrv7<55)y++;if(m.sleep&&m.sleep<6)y++;if(m.ready&&m.ready<50)y++;if(m.legs==='heavy')y++;
 if(y>=2)return{c:'r',t:'Жёлтый+: облегчи день',d:'Несколько тревожных сигналов: 20–40 мин Z1 или отдых.'};
 if(y===1)return{c:'y',t:'Жёлтый: осторожно',d:'Начни с нижней границы. Если после разминки не лучше — −5–10% мощности или минус 1–2 повтора.'};
 return{c:'g',t:'Зелёный: по плану',d:'Можно делать план. Верх диапазона — только если первые повторы идут ровно.'}}
function lightHtml(m){const r=readiness(m);return `<div class="light ${r.c}"><div><b>${r.t}</b>${r.d}</div></div>`}
function renderToday(){const ds=allDays();const i=ds.findIndex(d=>d.date===TODAY);const cur=i<0?(TODAY<START?0:ds.length-7):i;
 const wkStart=cur-((cur)%7);const wk=ds[cur].wk;const done=ds.slice(wkStart,wkStart+7).filter(d=>d.log.status==='done').length;
 const tot=ds.filter(d=>d.date<=TODAY&&d.type!=='rest');const tdone=tot.filter(d=>d.log.status==='done').length;
 $('#tab-today').innerHTML=`<h2>${i<0?'Ближайший день':'Сегодня'}</h2><div class="grid"><div>${card(ds[cur])}${lightHtml(S.metrics[TODAY])}<div class="btns"><button class="btn ghost" data-go="metrics">Внести метрики утра</button></div></div>
 <div class="card"><div class="mut">Неделя ${wk.n} · ${esc(wk.name)}</div><div style="font-size:22px;font-weight:600">${done} из 7 дней отмечено</div><div class="prog"><i style="width:${done/7*100}%"></i></div>
 <div class="mut" style="margin-top:12px">Всего выполнено тренировок к сегодняшнему дню: <b>${tdone}</b> из ${tot.length}</div><div class="mut">P7 для расчёта ватт: <b>${p7()} Вт</b></div></div></div>
 <h2>Эта неделя</h2><div class="wdays">${ds.slice(wkStart,wkStart+7).map(card).join('')}</div>`}
function renderPlan(){const ds=allDays();$('#tab-plan').innerHTML=PLAN.map(wk=>{const w=ds.filter(d=>d.wk===wk);const dn=w.filter(d=>d.log.status==='done').length;
 return `<div class="week"><h3>Неделя ${wk.n} · ${esc(wk.name)} <span>${fmt(w[0].date)}–${fmt(w[6].date)} · ${dn}/7</span></h3><div class="wdays">${w.map(card).join('')}</div></div>`}).join('')}
let chart;
function renderMetrics(){const m=S.metrics[TODAY]||{};const rows=Object.keys(S.metrics).sort().reverse();
 $('#tab-metrics').innerHTML=`<h2>Утро, ${fmt(TODAY)}</h2><div class="card"><div class="f3">
 <div><label>ЧСС покоя</label><input id="m_rhr" type="number" value="${m.rhr??''}"></div><div><label>ВСР за ночь, мс</label><input id="m_hrv" type="number" value="${m.hrv??''}"></div><div><label>ВСР 7 дней, мс</label><input id="m_hrv7" type="number" value="${m.hrv7??''}"></div>
 <div><label>Training Readiness</label><input id="m_ready" type="number" value="${m.ready??''}"></div><div><label>Сон, ч</label><input id="m_sleep" type="number" step="0.1" value="${m.sleep??''}"></div><div><label>Средняя ЧСС ночью</label><input id="m_night" type="number" value="${m.night??''}"></div>
 <div><label>Вес, кг</label><input id="m_kg" type="number" step="0.1" value="${m.kg??''}"></div><div><label>Ноги</label><select id="m_legs"><option value="ok">Нормально</option><option value="heavy" ${m.legs==='heavy'?'selected':''}>Тяжёлые</option></select></div><div><label>Самочувствие 1–5</label><input id="m_feel" type="number" min="1" max="5" value="${m.feel??''}"></div></div>
 <label class="chk"><input id="m_ill" type="checkbox" ${m.ill?'checked':''}> Признаки болезни, температура или боль</label>
 <div class="btns"><button class="btn" id="saveM">Сохранить утро</button></div>${lightHtml(S.metrics[TODAY])}</div>
 <h2>Динамика</h2><div class="card"><canvas id="ch" height="110"></canvas></div>
 <h2>История</h2><div class="card tblw"><table><tr><th>Дата</th><th>ЧСС покоя</th><th>ВСР</th><th>ВСР 7д</th><th>Readiness</th><th>Сон</th><th>Вес</th><th>Сигнал</th></tr>
 ${rows.map(k=>{const x=S.metrics[k];return `<tr><td>${fmt(k)}</td><td>${x.rhr??'—'}</td><td>${x.hrv??'—'}</td><td>${x.hrv7??'—'}</td><td>${x.ready??'—'}</td><td>${x.sleep??'—'}</td><td>${x.kg??'—'}</td><td>${readiness(x).t.split(':')[0]}</td></tr>`}).join('')||'<tr><td colspan="8" class="mut">Пока нет записей</td></tr>'}</table></div>`;
 $('#saveM').onclick=async()=>{const n=id=>{const v=$('#m_'+id).value;return v===''?null:+v};const v={rhr:n('rhr'),hrv:n('hrv'),hrv7:n('hrv7'),ready:n('ready'),sleep:n('sleep'),night:n('night'),kg:n('kg'),feel:n('feel'),legs:$('#m_legs').value,ill:$('#m_ill').checked};
  S.metrics[TODAY]=v;await put('metrics',TODAY,v);renderAll()};
 const ks=Object.keys(S.metrics).sort();if(chart)chart.destroy();if(window.Chart)chart=new Chart($('#ch'),{type:'line',data:{labels:ks.map(fmt),datasets:[
  {label:'ЧСС покоя',data:ks.map(k=>S.metrics[k].rhr),borderColor:'#ff6b6b',tension:.35,spanGaps:true},{label:'ВСР ночь',data:ks.map(k=>S.metrics[k].hrv),borderColor:'#7cc8ff',tension:.35,spanGaps:true},{label:'ВСР 7 дней',data:ks.map(k=>S.metrics[k].hrv7),borderColor:'#ffffff',tension:.35,spanGaps:true}]},options:{plugins:{legend:{position:'bottom',labels:{color:'rgba(255,255,255,.8)'}}},scales:{x:{ticks:{color:'rgba(255,255,255,.6)'},grid:{color:'rgba(255,255,255,.08)'}},y:{ticks:{color:'rgba(255,255,255,.6)'},grid:{color:'rgba(255,255,255,.08)'}}}}})}
function renderSettings(){$('#tab-settings').innerHTML=`<h2>Параметры</h2><div class="card"><div class="f2">
 <div><label>P7 по тесту 7 мин, Вт</label><input id="s_p7" type="number" value="${p7()}"></div><div><label>Обычная ЧСС покоя</label><input id="s_rhr" type="number" value="${S.settings.rhrBase?.value||47}"></div></div>
 <p class="mut">Все ватты SkiErg пересчитываются как база × P7 / 260 с округлением до 5 Вт. Damper 3–5, drag factor 110–130.</p>
 <div class="btns"><button class="btn" id="saveS">Сохранить</button></div></div>
 <h2>Резервная копия</h2><div class="card"><p class="mut">Данные хранятся только в этом браузере. Для переноса на другое устройство скачай файл и загрузи его там.</p><div class="btns"><label class="btn ghost file">Загрузить JSON<input id="imp" type="file" accept="application/json" hidden></label><a class="btn ghost" id="exp" download="ski-plan-backup.json">Скачать JSON</a></div></div>
 <h2>Зоны ЧСС (макс 195)</h2><div class="card tblw"><table><tr><th>Зона</th><th>ЧСС</th></tr><tr><td>Z1</td><td>107–140</td></tr><tr><td>Z2</td><td>141–159</td></tr><tr><td>Z3</td><td>160–169</td></tr><tr><td>Z4</td><td>170–179</td></tr><tr><td>Z5</td><td>180–195</td></tr></table></div>`;
 $('#imp').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());S={days:d.days||{},metrics:d.metrics||{},settings:d.settings||{}};localStorage.setItem(KEY,JSON.stringify(S));toast('Данные загружены');renderAll()}catch(_){toast('Не удалось прочитать файл')}};
 $('#exp').href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(S,null,1));
 $('#saveS').onclick=async()=>{S.settings.p7={value:+$('#s_p7').value||260};S.settings.rhrBase={value:+$('#s_rhr').value||47};await put('settings','p7',S.settings.p7);await put('settings','rhrBase',S.settings.rhrBase);renderAll()}}
function openDay(date){const d=allDays().find(x=>x.date===date);const L=d.log;const f=$('#dlgForm');
 f.innerHTML=`<div class="mut">${DN[d.dow]}, ${fmt(date)} · Неделя ${d.wk.n}</div><h2 style="margin:4px 0 6px">${esc(d.title)}</h2>
 <label>Тренировка (план)</label><input id="d_title" value="${esc(d.title)}"><label>Цель / зоны</label><input id="d_zone" value="${esc(zoneOf(d))}"><label>Примечание</label><input id="d_note" value="${esc(d.note)}">
 <label>Статус</label><select id="d_st"><option value="">Не отмечено</option><option value="done">Выполнено</option><option value="mod">Выполнено с изменениями</option><option value="skip">Пропуск</option></select>
 <div class="f3"><div><label>Длительность, мин</label><input id="d_min" type="number" value="${L.min??''}"></div><div><label>Средняя ЧСС</label><input id="d_hr" type="number" value="${L.hr??''}"></div><div><label>Ср. мощность, Вт</label><input id="d_w" type="number" value="${L.w??''}"></div>
 <div><label>RPE 1–10</label><input id="d_rpe" type="number" min="1" max="10" value="${L.rpe??''}"></div><div><label>Самочувствие 1–5</label><input id="d_feel" type="number" min="1" max="5" value="${L.feel??''}"></div><div><label>Время / отсечки</label><input id="d_time" value="${esc(L.time||'')}"></div></div>
 <label>Комментарий</label><textarea id="d_c">${esc(L.c||'')}</textarea>
 <div class="btns"><button class="btn ghost" value="cancel">Закрыть</button><button class="btn ghost" id="d_reset" type="button">Сбросить план</button><button class="btn" id="d_save" type="button">Сохранить</button></div>`;
 $('#d_st').value=L.status||'';const dlg=$('#dlg');dlg.showModal();
 const base=PLAN.find(w=>w===d.wk).days[d.dow];
 $('#d_save').onclick=async()=>{const n=id=>{const v=$('#d_'+id).value;return v===''?null:+v};const plan={};
  const t=$('#d_title').value,z=$('#d_zone').value,no=$('#d_note').value;
  if(t!==base.title)plan.title=t;if(z!==(base.type==='erg'&&base.w?watts(base.w)+(base.zone?' · '+base.zone:''):base.zone))plan.zone=z;if(no!==base.note)plan.note=no;
  const v={plan,log:{status:$('#d_st').value,min:n('min'),hr:n('hr'),w:n('w'),rpe:n('rpe'),feel:n('feel'),time:$('#d_time').value,c:$('#d_c').value}};
  S.days[date]=v;await put('days',date,v);dlg.close();renderAll()};
 $('#d_reset').onclick=async()=>{const v={plan:{},log:S.days[date]?.log||{}};S.days[date]=v;await put('days',date,v);dlg.close();renderAll()}}
function renderAll(){const left=Math.round((new Date('2027-02-12T12:00')-new Date(TODAY+'T12:00'))/864e5);$('#countdown').innerHTML=`<b>${left>0?left:0} дн.</b>до гонки`;
 renderToday();renderPlan();renderMetrics();renderSettings()}
document.addEventListener('click',e=>{const t=e.target.closest('[data-tab],[data-go],.day');if(!t)return;
 if(t.classList.contains('day'))return openDay(t.dataset.date);const tab=t.dataset.tab||t.dataset.go;
 document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
 document.querySelectorAll('main section').forEach(s=>s.hidden=s.id!=='tab-'+tab)});
(async()=>{S=load();
 S.days??={};S.metrics??={};S.settings??={};renderAll()})();
