const API=window.API_BASE||'http://127.0.0.1:8001/api/v1';
const $=id=>document.getElementById(id),q=s=>document.querySelector(s);
const toLogin=()=>{sessionStorage.clear();location.replace('login.html')};

// Strict single-doctor auth gate: no demo bypass allowed
if(!sessionStorage.getItem('token')||sessionStorage.getItem('token')==='demo'){
 toLogin();
 throw new Error('Authentication required');
}

let renewing;
const renew=()=>renewing??=fetch(API+'/users/refresh',{
 method:'POST',
 headers:{Authorization:'Bearer '+sessionStorage.getItem('refresh')},
}).then(async r=>{
 if(!r.ok){toLogin();throw new Error('انتهت الجلسة. سجّل دخول تاني.')}
 const d=await r.json();
 sessionStorage.setItem('token',d.access_token);
 sessionStorage.setItem('refresh',d.refresh_token);
}).finally(()=>renewing=null);

async function api(path,body,method=body?'POST':'GET',retry=true){
 const r=await fetch(API+path,{
  method,
  headers:{Authorization:'Bearer '+sessionStorage.getItem('token'),'Content-Type':'application/json'},
  body:body&&JSON.stringify(body),
 });
 if(r.status===401&&retry){await renew();return api(path,body,method,false)}
 if(r.status===401||r.status===403){toLogin();throw new Error('غير مصرح لك بالوصول.')}
 if(!r.ok){
  let detail='';
  try{const err=await r.json();detail=typeof err.detail==='string'?err.detail:''}catch(_){}
  throw new Error(detail?'خطأ من السيرفر ('+r.status+'): '+detail:'خطأ من السيرفر ('+r.status+')');
 }
 return r.status===204?null:r.json();
}

let patients=[],sessions=[],editing=null;
const button=(text,run,cls='')=>{const b=document.createElement('button');b.className='icon-btn'+(cls?' '+cls:'');b.textContent=text;b.onclick=run;return b};
const group=(...items)=>{const s=document.createElement('span');s.append(...items);return s};
const badge=(text,tone='')=>{const s=document.createElement('span');s.className='status'+(tone?' '+tone:'');s.textContent=text;return s};
const verdictTone=v=>!v?'info':v.includes('شديد')||v.includes('Severe')?'danger':v.includes('بسيط')||v.includes('Mild')?'warn':'';
const notify=(msg,type='info')=>window.showToast?window.showToast(msg,type):alert(msg);
const barColor=val=>val<2.5?'linear-gradient(180deg,#10b981,rgba(16,185,129,.35))':val<5?'linear-gradient(180deg,#f59e0b,rgba(245,158,11,.35))':'linear-gradient(180deg,#f43f5e,rgba(244,63,94,.35))';

function form(p){
 editing=p?.patient_id??null;
 $('newName').value=p?.name??'';
 $('newAge').value=p?.age??'';
 $('newPhone').value=p?.phone??'';
}

function validatePatientForm(){
 const name=$('newName').value.trim();
 if(name.length<2||name.length>100){$('newName').focus();return null}
 const rawAge=$('newAge').value.trim();
 let age=null;
 if(rawAge!==''){
  age=Number(rawAge);
  if(!Number.isInteger(age)||age<0||age>130){notify('العمر لازم يكون رقم صحيح بين 0 و130.','error');$('newAge').focus();return null}
 }
 const phone=$('newPhone').value.trim()||null;
 return {name,age,phone};
}

async function logout(){
 const refresh=sessionStorage.getItem('refresh');
 const token=sessionStorage.getItem('token');
 if(token&&refresh){
  try{
   await fetch(API+'/users/logout',{
    method:'POST',
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify({refresh_token:refresh}),
   });
  }catch(_){}
 }
 sessionStorage.clear();
 location.replace('login.html');
}

async function remove(path,question){
 if(!confirm(question))return;
 try{await api(path,null,'DELETE');await reload();notify('تم الحذف بنجاح.','ok')}catch(e){notify(e.message,'error')}
}

async function reload(){
 [patients,sessions]=await Promise.all([api('/clinic/patients'),api('/clinic/sessions')]);
 draw();
 report(sessions[0]?.patient_id);
}

const date=s=>new Date(s).toLocaleDateString('ar-EG',{dateStyle:'medium'});
const pct=v=>Number(v).toFixed(1)+'%';
const nameOf=id=>patients.find(p=>p.patient_id===id)?.name??'—';
function rows(body,list){
 body.replaceChildren();
 for(const cells of list){
  const tr=body.insertRow();
  for(const c of cells){const td=tr.insertCell();c instanceof Node?td.append(c):td.textContent=c}
 }
}

function report(id){
 const list=sessions.filter(s=>s.patient_id===id),s=list[0],bars=[...document.querySelectorAll('.chart .bar')];
 q('#reports small').textContent='عدم التماثل (آخر جلسة)';
 q('#reports .score').textContent=s?pct(s.total):'—';
 q('#reports .card p').textContent=s?`آخر تحليل للمريض ${nameOf(id)}.`:'مفيش جلسات للمريض ده لسه.';
 const regions=Object.entries(s?.regions??{}).slice(0,bars.length);
 bars.forEach((b,i)=>{
  const val=regions[i]?.[1]??0;
  b.style.height=Math.min(val/8*100,100)+'%';
  b.style.background=barColor(val);
 });
 q('.chart+p').textContent=regions.map(r=>r[0]).join(' — ');
 rows(q('#reports tbody'),list.map((x,i)=>{
  const prev=list.slice(i+1)[0];
  return [date(x.created_at),pct(x.total)+(x.verdict?' · '+x.verdict:''),prev?(x.total>prev.total?'+':'')+pct(x.total-prev.total):'—'];
 }));
}

function drawActivity(){
 const box=q('.activity');
 if(!box)return;
 const items=[
  ...sessions.slice(0,3).map(s=>({icon:'✓',text:`تحليل وجه لـ ${nameOf(s.patient_id)} (${pct(s.total)})`,time:date(s.created_at)})),
  ...patients.slice(0,2).map(p=>({icon:'+',text:`ملف المريض ${p.name}`,time:p.created_at?date(p.created_at):'مضاف حديثًا'}))
 ].slice(0,4);
 box.replaceChildren();
 if(!items.length){
  const empty=document.createElement('p');
  empty.className='muted';empty.style.cssText='font-size:13px;margin:0';
  empty.textContent='لا يوجد نشاط بعد. أضف أول مريض لبدء المتابعة.';
  box.append(empty);return;
 }
 for(const item of items){
  const row=document.createElement('div');row.className='activity-item';
  const ico=document.createElement('div');ico.className='activity-icon';ico.textContent=item.icon;
  const body=document.createElement('div');
  const p=document.createElement('p');p.style.cssText='margin:0;font-size:13px;color:var(--ink-soft)';p.textContent=item.text;
  const sm=document.createElement('small');sm.style.cssText='font-size:11.5px;color:var(--muted)';sm.textContent=item.time;
  body.append(p,sm);row.append(ico,body);box.append(row);
 }
}

function draw(){
 rows($('patientsBody'),patients.map((p,i)=>{
  const last=sessions.find(s=>s.patient_id===p.patient_id);
  const actions=group(
   button('عرض الملف',()=>{report(p.patient_id);q('[data-view="reports"]').click()}),
   button('تعديل',()=>{form(p);$('patientModal').classList.add('open')}),
   button('حذف',()=>remove('/clinic/patients/'+p.patient_id,`تحذف ${p.name} وكل جلساته؟`),'danger')
  );
  return ['NS-'+(1000+patients.length-i),p.name,p.age??'—',last?date(last.created_at):'—',last?badge('متابعة','info'):badge('جديد'),actions];
 }));
 rows(q('#sessions tbody'),sessions.map((s,i)=>[
  'SE-'+(1000+sessions.length-i),nameOf(s.patient_id),date(s.created_at),pct(s.total),s.verdict?badge(s.verdict,verdictTone(s.verdict)):'—',
  button('حذف',()=>remove('/clinic/sessions/'+s.session_id,'تحذف الجلسة دي؟'),'danger')
 ]));
 rows(q('#dashboard tbody'),sessions.slice(0,5).map(s=>[nameOf(s.patient_id),date(s.created_at),pct(s.total),s.verdict?badge(s.verdict,verdictTone(s.verdict)):'—']));
 [...q('#sessions tbody').rows].forEach((tr,i)=>tr.dataset.time=Date.parse(sessions[i].created_at));
 window.applyFilters?.();
 const week=sessions.filter(s=>Date.now()-Date.parse(s.created_at)<7*864e5).length;
 const stats=[
  ['إجمالي المرضى',patients.length],
  ['إجمالي الجلسات',sessions.length],
  ['تحليلات آخر 7 أيام',week],
  ['متوسط عدم التماثل',sessions.length?pct(sessions.reduce((a,s)=>a+s.total,0)/sessions.length):'—']
 ];
 document.querySelectorAll('.stat').forEach((el,i)=>{
  el.querySelector('small').textContent=stats[i][0];
  el.querySelector('strong').textContent=stats[i][1];
  el.querySelector('em').textContent='';
 });
 const select=q('#analysis select'),chosen=select.value;
 select.replaceChildren(...patients.map(p=>new Option(p.name,p.patient_id)));
 if(patients.some(p=>p.patient_id===chosen))select.value=chosen;
 drawActivity();
}

const head=(id,names)=>q(id+' thead tr').replaceChildren(...names.map(n=>Object.assign(document.createElement('th'),{textContent:n})));
head('#sessions',['رقم الجلسة','المريض','التاريخ','عدم التماثل','النتيجة','']);
head('#dashboard',['المريض','التاريخ','عدم التماثل','النتيجة']);
head('#reports',['التاريخ','عدم التماثل','التغير']);

$('logout').onclick=logout;
$('addPatient').onclick=()=>{form();$('patientModal').classList.add('open')};

$('savePatient').onclick=async()=>{
 const data=validatePatientForm();
 if(!data)return;
 try{
  const saved=await api('/clinic/patients'+(editing?'/'+editing:''),data,editing?'PATCH':'POST');
  await reload();
  if(!editing&&saved?.patient_id){
   q('#analysis select').value=saved.patient_id;
   q('[data-view="analysis"]').click();
  }
  notify(editing?'تم تحديث بيانات المريض.':'تم إضافة المريض.','ok');
  form();$('patientModal').classList.remove('open');
 }catch(e){notify(e.message,'error')}
};

$('saveAnalysis').onclick=async()=>{
 const last=window.getLast?.(),id=q('#analysis select').value,status=$('analysisStatus');
 if(!last||!id){status.textContent=id?'اعمل تحليل الأول.':'ضيف مريض الأول.';return}
 const payload={patient_id:id,kind:'تحليل وجه',total:last.total,verdict:last.verdict.ar,regions:Object.fromEntries(last.regions)};
 try{
  sessions.unshift(await api('/clinic/sessions',payload));
  draw();report(id);notify('تم حفظ الجلسة وعرض التقرير.','ok');q('[data-view="reports"]').click();
 }catch(e){status.textContent=e.message;notify(e.message,'error')}
};

q('.doctor').style.visibility='hidden';
api('/clinic/me').then(u=>{
 const label=u.username.startsWith('د.')?u.username:'د. '+u.username;
 q('.doctor strong')?.replaceChildren(label);
 q('.doctor').style.visibility='';
}).catch(()=>{});
draw();report();
reload().catch(e=>notify('تعذر تحميل البيانات: '+e.message,'error'));
