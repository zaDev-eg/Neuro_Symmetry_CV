// Facial asymmetry: notebook-identical landmark features + trained model inference (JSON) with heuristic fallback
import {FaceLandmarker,FilesetResolver,DrawingUtils} from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';

const pairs=s=>s.split(' ').map(x=>x.split('-').map(Number));
const REGIONS={
 'eye':pairs('33-263 133-362 159-386 145-374 158-385 153-380 160-387 144-373'),
 'brow':pairs('70-300 63-293 105-334 66-296 107-336 46-276 53-283 52-282 65-295 55-285'),
 'mouth':pairs('61-291 185-409 40-270 39-269 37-267 146-375 91-321 181-405 84-314 78-308 81-311 178-402 88-318 87-317'),
 'nose_cheek':pairs('48-278 129-358 98-327 50-280 205-425 117-346 123-352 187-411 207-427 216-436 212-432'),
 'contour':pairs('234-454 93-323 132-361 58-288 172-397 136-365 150-379 149-378 176-400 148-377 127-356 162-389 21-251 54-284 103-332 67-297 109-338')};
const AR={'eye':'العينين','brow':'الحواجب','mouth':'الفم','nose_cheek':'الأنف والخدين','contour':'إطار الوش'};
const FEATURES=['eye_asym','brow_asym','mouth_asym','nose_cheek_asym','contour_asym','total_asym',
 'eye_open_img_left','eye_open_img_right','eye_open_diff','brow_height_diff','mouth_corner_drop','mouth_width_diff',
 'eye_corner_drop','eye_width_diff','mouth_open_diff','mouth_corner_signed','brow_slope_diff',
 'nose_deviation','lip_center_shift','chin_deviation'];
const LABELS_AR={Normal:'طبيعي',Mild:'بسيط',Severe:'شديد'};
const COLORS={Normal:'#10b981',Mild:'#f59e0b',Severe:'#f43f5e'};
const $=id=>document.getElementById(id);
const box=$('cameraBox'),cam=$('cameraPreview'),img=$('imagePreview'),status=$('analysisStatus');
const canvas=box.appendChild(document.createElement('canvas'));canvas.className='mesh';
const ctx=canvas.getContext('2d');
const draw=new DrawingUtils(ctx);
const badge=box.appendChild(document.createElement('div'));badge.className='live-badge';badge.hidden=true;
let model,last=null,frozen=false,busy=0,clf=null,hbClf=null,history=[],voteHistory=[];
let lastUiUpdate=0,badFrames=0;
const FRAME_INTERVAL=120;   // mesh tracking interval (~8 fps)
const UI_INTERVAL=1200;     // update numeric reading every 1.2s so user can read it
const SMOOTH_WINDOW=25;     // rolling median window (~3s of frontal frames)
const MIN_SAMPLES=5;        // wait for 5 frontal frames before showing first live verdict
const VOTE_WINDOW=5;        // majority vote window for stable class/HB label
const LOST_LIMIT=8;         // tolerate brief blinks / micro head turns (~1s) before clearing
window.getLast=()=>last;

const load=()=>model??=FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm')
 .then(f=>FaceLandmarker.createFromOptions(f,{baseOptions:{modelAssetPath:'/models/face_landmarker.task'},runningMode:'IMAGE',numFaces:1,outputFacialTransformationMatrixes:true}))
 .catch(e=>{model=undefined;throw e});

// Load trained exported models if available
fetch('/models/asymmetry_model.json').then(r=>r.ok?r.json():null).then(j=>{if(j?.type!=='heuristic'){clf=j;status.textContent='موديل التصنيف متحمّل ✓'}}).catch(()=>{});
fetch('/models/hb_model.json').then(r=>r.ok?r.json():null).then(j=>{if(j?.type==='logistic'||j?.type==='forest')hbClf=j}).catch(()=>{});

const dist=(p,i,j)=>Math.hypot(p[i][0]-p[j][0],p[i][1]-p[j][1]);
const mean=(p,idx)=>idx.reduce((s,i)=>[s[0]+p[i][0],s[1]+p[i][1]],[0,0]).map(v=>v/idx.length);
const relDiff=(a,b)=>Math.abs(a-b)/Math.max(Math.abs(a),Math.abs(b),1e-6)*100;

function measure(pts){
 const c=mean(pts,[133,362]);
 let ax=mean(pts,[263,362])[0]-mean(pts,[33,133])[0],ay=mean(pts,[263,362])[1]-mean(pts,[33,133])[1];
 const an=Math.hypot(ax,ay)||1;ax/=an;ay/=an;
 const down=[-ay,ax];
 const iod=dist(pts,33,263)||1;
 const dots=[],byRegion={};
 for(const [name,ps] of Object.entries(REGIONS)){
  let sum=0;
  for(const [i,j] of ps){
   const a=pts[i],b=pts[j],d=2*((a[0]-c[0])*ax+(a[1]-c[1])*ay);
   const e=Math.hypot(a[0]-d*ax-b[0],a[1]-d*ay-b[1])/iod*100;
   sum+=e;dots.push([a,e],[b,e]);
  }
  byRegion[name]=sum/ps.length;
 }
 const eyeOpen=(verts,corner)=>{
  let s=0;for(const [i,j] of verts)s+=dist(pts,i,j);
  return (s/verts.length)/dist(pts,...corner);
 };
 const earA=eyeOpen([[159,145],[158,153],[160,144]],[33,133]);
 const earB=eyeOpen([[386,374],[385,380],[387,373]],[362,263]);
 const h=i=>pts[i][0]*down[0]+pts[i][1]*down[1];
 const hmean=idx=>idx.reduce((s,i)=>s+h(i),0)/idx.length;
 const browA=hmean([33,133])-hmean([70,63,105,66,107]);
 const browB=hmean([362,263])-hmean([300,293,334,296,336]);
 const f={
  eye_asym:byRegion.eye,brow_asym:byRegion.brow,mouth_asym:byRegion.mouth,
  nose_cheek_asym:byRegion.nose_cheek,contour_asym:byRegion.contour,
  total_asym:Object.values(byRegion).reduce((s,v)=>s+v,0)/5,
  eye_open_img_left:earA,eye_open_img_right:earB,eye_open_diff:relDiff(earA,earB),
  brow_height_diff:relDiff(browA,browB),
  mouth_corner_drop:Math.abs(h(61)-h(291))/iod*100,
  mouth_width_diff:relDiff(Math.abs((pts[61][0]-c[0])*ax+(pts[61][1]-c[1])*ay),
                           Math.abs((pts[291][0]-c[0])*ax+(pts[291][1]-c[1])*ay)),
  eye_corner_drop:Math.abs(h(33)-h(263))/iod*100,
  eye_width_diff:relDiff(dist(pts,33,133),dist(pts,362,263)),
  mouth_open_diff:relDiff(dist(pts,13,14),dist(pts,82,83)),
  mouth_corner_signed:(h(61)-h(291))/iod*100,
  brow_slope_diff:Math.abs((h(70)-h(63))-(h(300)-h(293)))/iod*100,
  nose_deviation:Math.abs((pts[1][0]-c[0])*ax+(pts[1][1]-c[1])*ay)/iod*100,
  lip_center_shift:Math.abs((pts[0][0]-c[0])*ax+(pts[0][1]-c[1])*ay)/iod*100,
  chin_deviation:Math.abs((pts[152][0]-c[0])*ax+(pts[152][1]-c[1])*ay)/iod*100,
 };
 const regions=Object.entries(AR).map(([k,n])=>[n,byRegion[k]]);
 return {features:f,regions,dots,total:f.total_asym};
}

const softmax=z=>{const m=Math.max(...z),e=z.map(v=>Math.exp(v-m)),s=e.reduce((a,b)=>a+b,0);return e.map(v=>v/s)};
function predictWith(m,f){
 if(!m)return null;
 const cols=m.features||FEATURES;
 const x=cols.map(k=>k==='is_brow'?(f.is_brow??(f.brow_asym>f.eye_asym?1:0)):(f[k]??0));
 let probs;
 if(m.type==='logistic'){
  const s=m.scaler,z=x.map((v,j)=>(v-s.mean[j])/(s.std[j]||1));
  probs=softmax(m.classes.map((_,c)=>m.intercept[c]+m.coef[c].reduce((a,v,j)=>a+v*z[j],0)));
 }else if(m.type==='forest'){
  const acc=m.classes.map(()=>0);
  for(const tree of m.trees){
   let node=0;
   while(tree.nodes[node].f!==null){const n=tree.nodes[node];node=x[n.f]<n.t?n.l:n.r}
   const v=tree.nodes[node].value;
   if(Array.isArray(v)){for(let j=0;j<v.length;j++)acc[j]+=v[j]}
   else acc[v]+=1;
  }
  probs=acc.map(v=>v/m.trees.length);
 }else return null;
 const T=m.temperature||1,w=m.class_weights||m.classes.map(()=>1);
 probs=softmax(probs.map((v,j)=>Math.log(Math.max(v,1e-7))/T+Math.log(w[j]||1)));
 const i=probs.indexOf(Math.max(...probs));
 return {label:m.classes[i],ar:m.labels_ar?.[m.classes[i]]??m.classes[i],classes:m.classes,
  color:m.colors?.[m.classes[i]],confidence:probs[i]*100,probs,
  expected:m.classes.reduce((s,c,j)=>s+(m.hb_values?.[j]??(j+1))*probs[j],0)};
}
const predict=f=>predictWith(clf,f);
function heuristic(total){
 const s=Math.max(0,Math.min(100,100-total*10));
 if(total<2.5)return {label:'Normal',ar:'طبيعي',color:COLORS.Normal,sym:s,heuristic:true};
 if(total<5)return {label:'Mild',ar:'بسيط',color:COLORS.Mild,sym:s,heuristic:true};
 return {label:'Severe',ar:'شديد',color:COLORS.Severe,sym:s,heuristic:true};
}
const median=a=>{const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
function verdict(f){
 const p=predict(f),hb=predictWith(hbClf,f);
 const h=heuristic(f.total_asym);
 if(!p)return {...h,hb,detail:`تقدير مبدئي (بدون موديل متدرّب) — عدم التماثل ${f.total_asym.toFixed(2)}%`};
 let label=p.label,ar=p.ar,color=p.color??COLORS[p.label]??h.color;
 // The model was trained on palsy grades only (no Normal class): low measured asymmetry overrides it
 if(!p.classes.includes('Normal')&&f.total_asym<(clf.normal_cutoff??2.5)){
  label='Normal';ar=LABELS_AR.Normal;color=COLORS.Normal;
 }
 const sym=p.classes.includes('Normal')
  ?Math.max(0,Math.min(100,100*(p.probs[0]+0.6*(p.probs[1]??0))))
  :h.sym;
 const gated=label==='Normal'&&p.label!=='Normal';
 const hbTxt=hb?` · ${hb.ar} (توقع ${hb.expected.toFixed(1)})`:'';
 return {label,ar,color,sym,hb,confidence:p.confidence,
  detail:`${gated?`عدم التماثل ${f.total_asym.toFixed(2)}% (أقل من حد الطبيعي)`:`ثقة الموديل ${p.confidence.toFixed(0)}%${hbTxt} · عدم التماثل ${f.total_asym.toFixed(2)}%`}`};
}
function pickStableVerdict(rawVerdict){
 voteHistory.push(rawVerdict);
 if(voteHistory.length>VOTE_WINDOW)voteHistory.shift();
 // majority vote for overall class label
 const counts={};
 for(const item of voteHistory)counts[item.label]=(counts[item.label]||0)+1;
 const stableLabel=Object.keys(counts).sort((a,b)=>counts[b]-counts[a])[0];
 const match=voteHistory.filter(v=>v.label===stableLabel);
 const avgSym=match.reduce((s,v)=>s+v.sym,0)/match.length;
 const ref=match[match.length-1];
 // majority vote for House-Brackmann grade if present
 let stableHb=ref.hb;
 const hbItems=voteHistory.map(v=>v.hb).filter(Boolean);
 if(hbItems.length){
  const hc={};
  for(const h of hbItems)hc[h.label]=(hc[h.label]||0)+1;
  const topHb=Object.keys(hc).sort((a,b)=>hc[b]-hc[a])[0];
  stableHb=hbItems.filter(h=>h.label===topHb).pop();
 }
 const avgConf=ref.confidence!=null?match.reduce((s,v)=>s+(v.confidence??0),0)/match.length:undefined;
 const hbTxt=stableHb?` · ${stableHb.ar} (توقع ${stableHb.expected.toFixed(1)})`:'';
 const detail=ref.heuristic
  ?ref.detail
  :`ثقة الموديل ${(avgConf??0).toFixed(0)}%${hbTxt} · متوسطة على آخر ${history.length} إطار`;
 return {...ref,label:stableLabel,sym:avgSym,hb:stableHb,confidence:avgConf,detail};
}
function clear(){ctx.clearRect(0,0,canvas.width,canvas.height);badge.hidden=true}
function render(m,v,liveUpdate=false){
 badge.hidden=false;badge.style.borderColor=v.color+'66';
 badge.innerHTML=`<span style="color:${v.color}">● ${v.ar} (${v.label})${v.hb?' · '+v.hb.ar:''}</span><b>${v.sym.toFixed(0)}% تماثل</b>`;
 const anim=liveUpdate?'animation:none;':'';
 const r=31,circ=2*Math.PI*r,offset=circ*(1-Math.max(0,Math.min(100,v.sym))/100);
 const hbPill=v.hb?`<div class="verdict-hb">${v.hb.ar}</div>`:'';
 $('results').innerHTML=
  `<div class="verdict" style="${anim}border-color:${v.color}44;background:linear-gradient(145deg,${v.color}14,rgba(15,22,32,.6))">
    <div class="verdict-row">
      <div class="verdict-info">
        <small>المؤشر العام ${clf?'· موديل متدرّب':'· تقديري'}</small>
        <div class="verdict-label" style="color:${v.color}">${v.ar} <span>(${v.label})</span></div>
        ${hbPill}
      </div>
      <div class="gauge" aria-label="نسبة التماثل ${v.sym.toFixed(0)}%">
        <svg viewBox="0 0 78 78">
          <circle class="gauge-track" cx="39" cy="39" r="${r}"/>
          <circle class="gauge-fill" cx="39" cy="39" r="${r}" stroke="${v.color}" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"/>
        </svg>
        <div class="gauge-val"><b>${v.sym.toFixed(0)}%</b><span>تماثل</span></div>
      </div>
    </div>
    <div class="verdict-detail">${v.detail} — مؤشر مساعد مش تشخيص.</div>
  </div>`+
  m.regions.map(([n,val])=>{const s=heuristic(val);return `<div class="meter"><span>${n}</span><div><i style="width:${Math.min(val/8*100,100)}%;background:${s.color}"></i></div><b>${val.toFixed(1)}% <small style="color:${s.color}">${s.ar}</small></b></div>`}).join('');
}
async function analyze(el,explicit=false){
 if(!model){status.textContent='جاري تحميل نموذج تحليل الوش...';}
 const lm=await load(),w=el.videoWidth||el.naturalWidth,h=el.videoHeight||el.naturalHeight;
 if(!w){if(explicit)status.textContent='الملف لسه مش جاهز للتحليل. جرب مرة تانية.';return}
 const isLive=el!==img;
 const res=lm.detect(el),face=res.faceLandmarks[0];
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 ctx.clearRect(0,0,canvas.width,canvas.height);
 if(!face){
  if(isLive&&++badFrames<LOST_LIMIT){status.textContent='مش لاقي وش لحظة... كمّل باصص للكاميرا.';return}
  badFrames=0;last=null;history=[];voteHistory=[];lastUiUpdate=0;badge.hidden=true;
  $('results').innerHTML='<p class="muted">مش لاقي وش. قرّب وبص للكاميرا في ضوء كويس.</p>';
  status.textContent='مش لاقي وش.';
  return;
 }
 const R=res.facialTransformationMatrixes?.[0]?.data;
 if(!R){status.textContent='جاري تجهيز مصفوفة الوجه...';return}
 const n=i=>Math.hypot(R[i],R[i+1],R[i+2]);
 const yaw=Math.asin(Math.max(-1,Math.min(1,-R[2]/n(0))))*180/Math.PI,pitch=Math.atan2(R[6]/n(4),R[10]/n(8))*180/Math.PI;
 if(Math.abs(yaw)>=15||Math.abs(pitch)>=20){
  if(isLive&&++badFrames<LOST_LIMIT){status.textContent=`عدّل وشك شوية للكاميرا (yaw ${yaw.toFixed(0)}° / pitch ${pitch.toFixed(0)}°).`;return}
  badFrames=0;last=null;history=[];voteHistory=[];lastUiUpdate=0;badge.hidden=true;
  $('results').innerHTML='<p class="muted">وجّه وشك للكاميرا مباشرة علشان القياس يكون مضبوط.</p>';
  status.textContent=`الراس مايلة (yaw ${yaw.toFixed(0)}° / pitch ${pitch.toFixed(0)}°). بص للكاميرا على طول.`;
  return;
 }
 badFrames=0;
 const cur=measure(face.map(p=>[p.x*w,p.y*h]));
 // draw smooth face mesh overlay on every frame
 ctx.save();ctx.globalAlpha=0.55;
 try{
  draw.drawConnectors(face, FaceLandmarker.FACE_LANDMARKS_TESSELATION, {color:'rgba(86, 214, 255, 0.18)', lineWidth:0.6});
  draw.drawConnectors(face, FaceLandmarker.FACE_LANDMARKS_FACE_OVAL, {color:'rgba(140, 255, 220, 0.75)', lineWidth:1.4});
  draw.drawConnectors(face, FaceLandmarker.FACE_LANDMARKS_LIPS, {color:'rgba(255, 180, 220, 0.75)', lineWidth:1.1});
  draw.drawConnectors(face, FaceLandmarker.FACE_LANDMARKS_LEFT_EYE, {color:'rgba(255, 220, 120, 0.85)', lineWidth:1.1});
  draw.drawConnectors(face, FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE, {color:'rgba(255, 220, 120, 0.85)', lineWidth:1.1});
  draw.drawConnectors(face, FaceLandmarker.FACE_LANDMARKS_LEFT_EYEBROW, {color:'rgba(120, 255, 170, 0.85)', lineWidth:1.1});
  draw.drawConnectors(face, FaceLandmarker.FACE_LANDMARKS_RIGHT_EYEBROW, {color:'rgba(120, 255, 170, 0.85)', lineWidth:1.1});
 }catch(_){ }
 ctx.restore();
 const L=face[234],Rr=face[454];ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=1;ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo((L.x+Rr.x)/2*w,0);ctx.lineTo((L.x+Rr.x)/2*w,h);ctx.stroke();ctx.setLineDash([]);
 for(const [[x,y],e] of cur.dots){ctx.fillStyle=`hsl(${Math.max(0,130-e*18)} 90% 62%)`;ctx.beginPath();ctx.arc(x,y,Math.max(1.6,w/360),0,7);ctx.fill()}

 if(isLive){
  history.push(cur.features);
  if(history.length>SMOOTH_WINDOW)history.shift();
  // Warm up for a few frontal frames before locking in the first live result
  if(history.length<MIN_SAMPLES&&!last){
   status.textContent=`جاري تثبيت القراءة (${history.length}/${MIN_SAMPLES})... اثبت وبص للكاميرا.`;
   return;
  }
  const now=performance.now();
  if(!explicit&&last&&now-lastUiUpdate<UI_INTERVAL){
   status.textContent=frozen?'القراءة متثبتة.':'قراءة مستقرة — التحديث كل ثانية تقريبًا.';
   return;
  }
  lastUiUpdate=now;
  const smooth=Object.fromEntries(FEATURES.map(k=>[k,median(history.map(f=>f[k]))]));
  const smoothRegions=Object.entries(AR).map(([k,n])=>[n,smooth[k+'_asym']]);
  const v=pickStableVerdict(verdict(smooth));
  const alreadyShown=Boolean(last);
  last={...cur,regions:smoothRegions,total:smooth.total_asym,features:smooth,verdict:v};
  status.textContent=frozen?'القراءة متثبتة.':'قراءة مستقرة — التحديث كل ثانية تقريبًا.';
  render(last,last.verdict,alreadyShown);
  return;
 }

 // Still image: show immediately without live warm-up or vote smoothing
 last={...cur,verdict:verdict(cur.features)};
 status.textContent='تم تحليل الصورة.';
 render(last,last.verdict,false);
}
const fail=e=>status.textContent='تعذر تشغيل التحليل: '+e.message;
async function loop(t){
 const el=[cam].find(v=>v.classList.contains('previewing'));
 if(el&&!frozen&&el.readyState>=2&&t-busy>FRAME_INTERVAL){busy=t;try{await analyze(el)}catch(e){fail(e);frozen=true}}
 requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
const reset=()=>{frozen=false;last=null;history=[];voteHistory=[];lastUiUpdate=0;badFrames=0;clear();$('captureCamera').textContent='تثبيت القراءة';};
document.querySelectorAll('.source-btn').forEach(b=>b.addEventListener('click',reset));
['startCamera','stopCamera'].forEach(id=>$(id).addEventListener('click',reset));
$('mediaInput').addEventListener('change',reset);
$('startCamera').addEventListener('click',()=>{status.textContent='جاري تحميل نموذج تحليل الوش...';load().catch(fail);});
$('captureCamera').textContent='تثبيت القراءة';
$('captureCamera').onclick=()=>{if(!cam.classList.contains('previewing')){status.textContent='شغّل الكاميرا الأول.';return} frozen=!frozen;if(frozen)cam.pause();if(!frozen)cam.play();$('captureCamera').textContent=frozen?'متابعة القياس':'تثبيت القراءة';status.textContent=frozen?'القراءة متثبتة.':'القياس شغال لايف...';};
$('analyzeMedia').onclick=()=>{
 history=[];
 const el=img;
 if(!el.classList.contains('previewing')){status.textContent='اختار صورة الأول.';return}
 frozen=false;
 status.textContent='جاري التحليل...';
 if(img.complete&&img.naturalWidth){analyze(img,true).catch(fail)}
 else{img.addEventListener('load',()=>analyze(img,true).catch(fail),{once:true});img.addEventListener('error',()=>status.textContent='تعذر تحميل الصورة.',{once:true})}
};
// saveAnalysis.onclick is owned by api.js (handles both real backend and demo persistence).
