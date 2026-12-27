(()=>{
'use strict';
const $=id=>document.getElementById(id),R=permitRules(MODEL),D=MODEL;
const ico={
 book:'M12 6Q8 2 2 5V20Q8 17 12 20Q16 17 22 20V5Q16 2 12 6V20',
 doc:'M15 3H5V21H19V7Z M14 3V8H19 M8 12H16 M8 16H14',
 tick:'M4 12L10 18L20 6',
 right:'M4 12H20M14 6L20 12L14 18',
 down:'M5 9L12 16L19 9',
 pin:'M12 22C10 20 4 14 4 9A8 8 0 1 1 20 9C20 14 14 20 12 22M15 9A3 3 0 1 1 9 9A3 3 0 0 1 15 9',
 list:'M9 6H21M9 12H21M9 18H21M3 6H4M3 12H4M3 18H4',
 clock:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 7V12L16 15',
 back:'M20 12H4M10 6L4 12L10 18',
 undo:'M5 4V10H11M5 10A8 8 0 1 1 6 17',
 box:'M3 7V20H21V7M3 7L7 3H17L21 7ZM10 11H14',
 save:'M4 16V20H20V16M12 3V15M7 10L12 15L17 10',
 minus:'M4 12H20',plus:'M4 12H20M12 4V20'
};
function icon(k){return `<span class="sym" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="${ico[k]}"/></svg></span>`}
document.querySelectorAll('[data-icon]').forEach(b=>b.outerHTML=icon(b.dataset.icon));
const editor=Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-');
const todayKey='tw-park-demo-'+D.version,journal=todayKey+'-journal',draft=todayKey+'-draft';
const pad=v=>String(v).padStart(2,'0'),time=x=>pad(Math.floor(x/60))+':'+pad(x%60);
const span=a=>a.map(time).join('–'),hours=p=>span([p.start,R.end(p)]),full=p=>span(R.interval(p));
const wd=i=>D.week[new Date(D.dates[i]).getUTCDay()],day=i=>'4 月 '+Number(D.dates[i].slice(-2))+' 日 周'+wd(i);
const choose=(x,y)=>x===y?' selected':'',press=(v)=>'aria-pressed="'+Boolean(v)+'"';
const btn=(action,label,cl='inline',id='',other='')=>`<button class="${cl}" data-act="${action}" ${id?'id="'+id+'"':''} ${other}>${label}</button>`;
const actions=(left,right)=>'<div class="actions">'+left+right+'</div>';
const h=(title,step=0)=>`<div class="headings"><h1>${title}</h1>${step?'<ol class="steps" aria-label="办理进度">'+['选场地','备材料','确认申请'].map((s,i)=>`<li ${step===i+1?'aria-current="step"':step>i+1?'class="done"':''}><b>${i+1}</b>${s}</li>`).join('')+'</ol>':''}</div>`;
const sites=D.sites,display={撤回:'已撤回',受理:'已受理',补正:'待补正'};
const main=$('main'),dialog=$('panel');
let volatile=false,broken=false,db=[],log=[],plan={...D.initial},docs={},ref=null,stage='pick',shown=null,alert='',busy=false,edited=false,draftBroken=false,seenDraft=null;
function read(){
 if(volatile)return;
 try{({db,log}=R.recover(localStorage.getItem(journal)));broken=false}
 catch{broken=true}
}
function startup(){
 try{
  if(!navigator.locks?.request)throw Error();
  const probe=todayKey+'-probe';localStorage.setItem(probe,'1');localStorage.removeItem(probe)
 }catch{volatile=true}
 read();
 if(volatile||broken)return;
 try{
  const s=localStorage.getItem(draft);if(!s)return;
  const x=JSON.parse(s);seenDraft=s;
  if(!R.request(x.plan)||!R.validRef(x.ref)||!['pick','papers','verify'].includes(x.stage))throw Error();
  if(x.ref&&!R.current(db,x.ref)){alert='上次编辑的办件已更新。请从「我的办件」查看最新版本。';return}
  plan=x.plan;docs=R.sanitize(plan,x.docs);ref=x.ref;stage=x.stage;edited=true;
  if(plan.start!==null&&!R.canBook(db,plan,ref?.id)){plan.start=null;stage='pick';alert='草稿的时段发生变化，请重新选择。'}
  if(plan.start===null)stage='pick';
  if(stage==='verify'&&!R.ready(plan,docs))stage='papers'
 }catch{draftBroken=true}
}
function save(){
 edited=true;
 if(volatile||broken||draftBroken||!['pick','papers','verify'].includes(stage))return;
 try{
  const s=JSON.stringify({plan,docs,ref,stage,editor});
  localStorage.setItem(draft,s);seenDraft=s
 }catch{draftBroken=true}
}
function dropDraft(previous){
 if(!volatile&&!broken&&!draftBroken)try{
  const raw=localStorage.getItem(draft);
  if(raw&&raw===seenDraft){const x=JSON.parse(raw);if(!previous||(R.eq(x.plan,previous.plan)&&JSON.stringify(x.ref)===JSON.stringify(previous.ref)&&JSON.stringify(x.docs)===JSON.stringify(previous.docs)))localStorage.removeItem(draft)}
  seenDraft=null
 }catch{draftBroken=true}
}
function note(s){$('announce').textContent=s}
function bar(){
 $('cache').textContent=broken?'记录异常 · 已保护':volatile?'仅本页演示 · 关闭后清空':draftBroken?'草稿异常 · 未覆盖':edited?'最近草稿已存本机':'仅存本机';
 $('cache').classList.toggle('volatile',volatile||broken||draftBroken);
 $('count').textContent=db.length||'';
 const msg=[broken?'本机办件记录有误，已停止写入并保留原记录。可查看排期，暂不能提交。':'',draftBroken?'草稿不可用，已保留原内容。新的未提交操作只在本页有效。':'',alert].filter(Boolean).join(' ');
 $('alert').textContent=msg;$('alert').hidden=!msg
}
function info(p){return [R.event(p).name,p.size+' 人',p.length+' 分钟',p.access?'无台阶入口':'不限入口',p.amp?'使用扩音':'不扩音'].join(' · ')}
function toggle(k,label){return btn('toggle',`<i>${plan[k]?icon('tick'):''}</i>${label}`,'flag',k,press(plan[k])+' data-field="'+k+'"')}
function destination(p){return day(p.day)+'　'+R.site(p).name+'　'+hours(p)}
const advisory=()=>`<div class="service"><p>${day(plan.day)}前有 ${R.lead[plan.day]} 个完整办理日。本次至少需要 ${R.required(plan)} 个，含布撤场共 ${plan.length+R.event(plan).setup+R.event(plan).clear} 分钟。</p>${btn('guide','查看办理口径 '+icon('right'))}</div>`;
const leading=()=>ref?`<div class="positive">正在编辑 ${ref.id} · 新方案确认成功前，原预约仍然保留。${btn('files','退出编辑')}</div>`:'';
function form(){
 return `${h(ref?'变更公园活动申请':'公园活动用地申请',1)}${leading()}<section class="paper" aria-label="活动条件">
 <div class="criteria"><label class="field" for="kind">活动类型<select id="kind">${D.events.map(e=>`<option value="${e.id}"${choose(e.id,plan.kind)}>${e.name}</option>`).join('')}</select></label>
 <div class="field"><label for="size">参加人数</label><div class="spin">${btn('less','−','','less','aria-label="减少一人"')}<input type="number" inputmode="numeric" min="1" max="200" step="1" value="${plan.size}" id="size">${btn('more','+','','more','aria-label="增加一人"')}</div></div>
 <label for="length" class="field">活动时长<select id="length">${D.durations.map(v=>`<option value="${v}" ${choose(v,plan.length)}>${v} 分钟</option>`).join('')}</select></label>
 <div class="lab"><span>场地要求</span><div class="choices">${toggle('access','无台阶入口')}${toggle('amp','使用扩音')}</div></div></div>
 <div id="days" role="group" aria-label="活动日期，2027 年 4 月">${D.dates.map((d,i)=>btn('day',`<span>周${wd(i)}</span><b>4/${d.slice(-2)}</b>`,'date','day'+i,press(plan.day===i)+' data-i="'+i+'"')).join('')}</div>
 </section>
 <div class="work">
 <section class="paper mapBox"><div class="broad mapTitle"><h2>澄湾公园</h2>${btn('list',icon('list')+'场地列表','inline','list')}</div>
 <div class="map" aria-label="公园示意图，在图上选择场地">${PARK}
 <span class="gate gw">西门</span><span class="gate gn">北门</span>
 <span class="gate gs">南门</span><span class="gate ge">东门</span>
 ${sites.map(s=>{
 const q=R.timetable(db,{...plan,site:s.id},ref?.id);
 return btn('site','<span class="mark">'+s.id+'</span><span>'+s.name+'</span>','pin','pin'+s.id,press(plan.site===s.id)+` data-loc="${s.id}" data-ok="${q.starts.length?'yes':'no'}" style="left:${s.point[0]}%;top:${s.point[1]}%" aria-label="${s.id} ${s.name}，${q.starts.length?'可选 '+q.starts.length+' 个时刻':'无匹配时刻'}"`)
 }).join('')}
 <span class="compass"><svg viewBox="0 0 16 16" aria-hidden="true"><path fill="#054e40" d="M8 0L15 16L8 12L1 16Z"/></svg>北</span></div>
 <div class="map-key"><span class="row">${icon('pin')}${R.site(plan).path}</span><span class="hint">导览示意图</span></div></section>
 <section id="detail" class="paper detail" aria-label="场地与时间" tabindex="-1">${availability()}</section>
 </div>${advisory()}`
}
function beats(blocks){
 const s=R.site(plan),[a,b]=s.hours;
 const band=(k,[c,d])=>`<span class="band ${k}" style="left:${100*(c-a)/(b-a)}%;width:${100*(d-c)/(b-a)}%"></span>`;
 return `<div class="broad"><h3>场地日程</h3><div class="legend"><span><i></i>空闲</span><span><i class="occ"></i>占用</span>${plan.start!==null?'<span><i class="buffer"></i>布撤场</span><span><i class="actual"></i>活动</span>':''}</div></div>
 <div class="ruler" aria-hidden="true">${blocks.map(x=>band('occ',x)).join('')}${plan.start!==null?band('buffer',R.interval(plan))+band('actual',[plan.start,R.end(plan)]):''}</div>
 <div class="hours"><span>${time(a)}</span><span>${day(plan.day)}</span><span>${time(b)}</span></div>
 ${blocks.length?`<details><summary>查看 ${blocks.length} 段占用</summary>${blocks.map(x=>'<p>'+span(x)+'　'+x[2]+'</p>').join('')}</details>`:''}`
}
function availability(){
 const s=R.site(plan),table=R.timetable(db,plan,ref?.id),n=table.starts.length,ok=plan.start!==null,ev=R.event(plan);
 let picker='';
 if(n){
  picker=`<div class="broad"><h3>活动开始时间</h3><span class="small">提前 ${ev.setup} 分钟布场${ev.clear?'，撤场 '+ev.clear+' 分钟':''}</span></div>
  <div class="slots">${table.starts.map(t=>{
   const opt={...plan,start:t};
   return btn('hour',time(t),'stamp','start'+t,press(t===plan.start)+' data-t="'+t+'" aria-label="活动 '+hours(opt)+'，含布撤场占用 '+full(opt)+'"')
  }).join('')}</div>
  ${n>1?`<details id="compare"><summary>对照全部 ${n} 个时段</summary>
   <table><thead><tr><th scope="col">活动时间</th><th scope="col">含布撤场占用</th></tr></thead>
   <tbody>${table.starts.map(t=>{const opt={...plan,start:t};return `<tr><td>${hours(opt)}</td><td>${full(opt)}</td></tr>`}).join('')}</tbody></table></details>`:''}
  <div class="selection">${ok?`<strong>活动 ${hours(plan)}</strong><p>含布撤场占用 ${full(plan)} · 免费办理</p>`:`<p>${n>1?'最早一档':'可选活动'} ${hours({...plan,start:table.starts[0]})}，含布撤场占用 ${full({...plan,start:table.starts[0]})}。点选上方时刻继续。</p>`}</div>`
 }else{
  const rec=R.nearest(db,plan,ref?.id);
  picker=`<div class="bad"><h3>暂时无法安排</h3>${table.rules.map(r=>'<p>'+r+'</p>').join('')}</div>${rec?`<h3>之后最早可办</h3><p id="nextFit">${destination(rec)}</p><p class="small" id="nextHold">含布撤场占用 ${full(rec)}</p>${btn('suggest','选用这个时段 '+icon('right'),'inline','suggest')}`:`<p id="none">从所选日期至 4 月 22 日没有匹配时段。可试试其他日期或改动上方条件。</p>`}`
 }
 return `<div class="broad"><div class="row"><span class="mark big">${s.id}</span><h2>${s.name}</h2></div><span id="available" class="tag${n?'':' no'}">${n?n+' 个可选时刻':'条件不符'}</span></div>
 <div class="labels"><span>容纳 ${s.max} 人</span><span>${s.access?'无台阶入口':'入口有台阶'}</span><span>${s.sound?'允许限时扩音':'不可扩音'}</span></div>
 ${beats(table.blocks)}<div class="line"></div>${picker}
 ${actions(btn('reset',icon('undo')+'重设','inline','reset'),btn('papers','准备材料 '+icon('right'),'act','toDocs',ok&&!broken?'':'disabled'))}`
}


function names(p,d){
 return R.requiredPapers(p).map(k=>[k.name,k.options.find(([val])=>val===d[k.id])?.[1]||'待选择'])
}
function facts(p,att=null){
 const items=[['活动与人数',R.event(p).name+'　'+p.size+' 人'],['地点','澄湾公园 · '+R.site(p).name],['日期',day(p.day)],['活动时间',hours(p)+'　'+p.length+' 分钟'],['场地占用',full(p)],['活动条件',(p.access?'无台阶入口':'不限入口')+' · '+(p.amp?'使用扩音':'不扩音')],['办理日',R.lead[p.day]+' 个完整办理日，至少需 '+R.required(p)+' 个'],['办理费用','免费']];
 if(att)items.push(...names(p,att));
 return `<dl class="facts">${items.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`
}
function paperwork(){
 const list=R.requiredPapers(plan),needs=ref&&R.current(db,ref)&&R.latest(R.current(db,ref)).state==='补正';
 return `<div class="docs">${h(needs?'补正申请材料':'准备材料',2)}${leading()}
 <section class="paper"><div class="broad"><h2>${R.site(plan).name}</h2>${btn('pick','改活动或时间','inline','return')}</div>
 <p>${day(plan.day)}　${hours(plan)}，占场 ${full(plan)}</p><p class="small">${info(plan)}</p></section>
 <section class="paper"><div class="broad"><h2>随申请提交</h2><span id="progress" class="tag"></span></div>
 <p class="small">演示只使用本页样件，无须上传。每一项均需选择。</p>
 <div class="line"></div>
 <div class="grid-docs">${list.map(o=>`<label class="field">${o.name}<select data-paper="${o.id}" id="doc-${o.id}"><option value="">选择样件</option>${o.options.map(([code,text])=>`<option value="${code}"${choose(code,docs[o.id])}>${text}</option>`).join('')}</select></label>`).join('')}</div>
 <div id="needPlan" class="bad" hidden></div>
 <div class="actions">${btn('pick',icon('back')+'返回选场地')}${btn('verify','确认信息 '+icon('right'),'act','toVerify')}</div></section></div>`
}
function requirements(){
 const n=Object.keys(docs).length,total=R.requiredPapers(plan).length,check=ref&&R.current(db,ref)&&R.latest(R.current(db,ref)).state==='补正';
 const bad=docs.plan==='P0';
 $('progress').textContent='已选 '+n+' / '+total+' 份';
 $('toVerify').disabled=n!==total||Boolean(check&&bad)||broken;
 $('needPlan').hidden=!bad;
 $('needPlan').textContent=check?'请把简版布置图换成含出入口的总平面图，再次提交。':'这份图没有标出入口。现在更换可以直接受理，继续提交将进入待补正。';
 note($('progress').textContent+(bad?'。'+$('needPlan').textContent:''))
}
function confirmPage(){
 return `<div class="docs">${h('确认申请',3)}${leading()}
 <section class="paper"><div class="broad"><h2>活动与申报材料</h2>${btn('papers','修改材料','inline','revise')}</div>
 ${facts(plan,docs)}${docs.plan==='P0'?'<p class="bad">预审提示　布置图未标出入口。提交后还需补正。</p>':''}
 <div class="okbox"><label class="confirm-label"><input type="checkbox" id="agree"><span>我已核对以上模拟申请，理解受理后仍需审核。仅在本机演示。</span></label></div>
 ${actions(btn('papers',icon('back')+'返回材料'),btn('send',ref?'提交变更':'提交申请','act','send','disabled'))}
 </section></div>`
}
function stateBadge(x){return `<span class="receiptTag ${x.state==='撤回'?'cancel':x.state==='补正'?'no':''}">${display[x.state]}</span>`}
const byId=id=>db.find(v=>v.id===id);
const recordBtn=(type,label,cl,id)=>btn(type,label,cl,type+id,'data-key="'+id+'"');
function recordActions(r){
 const a=R.latest(r),edit=a.state==='撤回'?'':recordBtn('modify',a.state==='补正'?'补正材料':'变更申请','act',r.id)+recordBtn('withdraw','撤回','secondary badBtn',r.id);
 return `<div class="toolbar">${edit}${recordBtn('download',icon('save')+'下载回执','secondary',r.id)}${recordBtn('print','打印','secondary',r.id)}</div>`
}
function receipt(r){
 const a=R.latest(r);
 const reason=a.state==='补正'?'简版布置图缺少出入口，请更换为含出入口的总平面图。在此期间保留当前时段。':a.state==='撤回'?'本地申请已撤回，原时段已释放。':'已在本机登记，占用时段已保留。正式举办仍需审批，本演示不签发许可。';
 return `<div class="records">${h('模拟办件回执')}
 <section class="paper"><div class="broad"><div class="statushead">${icon(a.state==='受理'?'tick':a.state==='补正'?'doc':'undo')}<div><h2>${display[a.state]}</h2><p class="hint">${r.id} · 第 ${r.history.length} 版</p></div></div>${btn('files','所有办件 '+icon('right'))}</div>
 <div class="${a.state==='补正'?'bad':'positive'}">${reason}</div>
 ${facts(a.plan,a.docs)}<div class="line"></div>${recordActions(r)}</section>
 <section class="paper"><h2>经办记录</h2><p class="small">模拟办理日　2027 年 4 月 12 日 · 以本机记录顺序区分先后。</p>
 <ol class="log">${r.history.map((x,i)=>`<li><div class="broad"><strong>第 ${i+1} 版 · ${x.kind} · ${display[x.state]}</strong><span class="small">流水 ${x.number}</span></div>
 <p>${destination(x.plan)} · ${x.plan.size} 人</p><p class="small">${names(x.plan,x.docs).map(z=>z[1]).join('　')}</p></li>`).reverse().join('')}</ol></section>
 ${actions(btn('files',icon('back')+'我的办件'),btn('fresh','再办一件','act','new'))}</div>`
}
function records(){
 return `<div class="records"><div class="headings"><h1>我的办件</h1>${btn('fresh',icon('plus')+'新申请','act','new')}</div>
 ${edited?`<div class="positive"><div class="broad"><strong>最近的申请草稿</strong>${btn('resume','继续填写 '+icon('right'))}</div>${day(plan.day)} · ${R.site(plan).name} · ${plan.size} 人</div>`:''}
 ${db.length?db.slice().reverse().map(r=>{const a=R.latest(r);return `<section class="paper"><div class="broad"><div class="row">${stateBadge(a)}<h2>${R.site(a.plan).name}</h2></div><span class="small">${r.id} · 第 ${r.history.length} 版</span></div>
 <p style="margin-top:16px">${day(a.plan.day)}　${hours(a.plan)}</p>
 <p class="small">${info(a.plan)}</p>${a.state==='补正'?'<p class="bad">待补交标有出入口的总平面图。</p>':''}
 <div class="toolbar" style="margin-top:15px">${recordBtn('open','查看回执','secondary',r.id)}${a.state==='撤回'?'':recordBtn('modify',a.state==='补正'?'补正材料':'变更申请','act',r.id)}</div>
 </section>`}).join(''):`<div class="paper void"><h2>还没有办理记录</h2><p class="small">在本机提交后，可在这里补正、变更或查看回执。</p>${btn('home','去选场地','act')}</div>`}</div>`
}
function pop(title,body){
 $('panel-inside').innerHTML=`<div class="broad"><h2 id="dialog-title">${title}</h2>${btn('close','×','','dismiss','aria-label="关闭" autofocus')}</div>${body}`;
 dialog.showModal();dialog.scrollTop=0
}
function list(){
 pop('比较四个场地',`<p class="small">${day(plan.day)}　${info(plan)}</p>`+sites.map(s=>{
 const p={...plan,site:s.id},t=R.timetable(db,p,ref?.id);
 return `<div class="seat"><div class="broad"><h3>${s.id}　${s.name} · ${s.max} 人</h3>${btn('site',s.id===plan.site?'正在查看':'查看',s.id===plan.site?'act':'secondary','list'+s.id,'data-loc="'+s.id+'"')}</div>
 <p class="small">${s.path}。${s.events.map(k=>R.event({kind:k}).name).join('、')}。${s.sound?'限时扩音':'不扩音'}。</p>
 <p>${t.starts.length?t.starts.length+' 个可选时刻，最早 '+time(t.starts[0]):t.rules.join('。')}</p></div>`
 }).join(''))
}
function guide(){
 pop('办事指南 · 模拟服务',`<p>为社区公益活动申请澄湾公园临时场地。四处场地均免费。本指南所有规则都为演示虚构。</p>
 <h3>什么时候可办</h3><p>模拟今天是 4 月 12 日。普通活动须提前留出两个完整办理日。超过 60 人或使用扩音须留四个。工作日办理，4 月 15 日停办，17 日周六加开。举办日和今天均不计。</p>
 <h3>场地日程怎么算</h3><p>自然课堂提前 30 分钟布场，撤场另需 30 分钟。邻里交流只提前 30 分钟。公益展演提前 60 分钟，撤场 30 分钟。占场不能跨越开放时间或已有预约。只有水阶剧场允许扩音，活动须在 10:00–17:00 内。</p>
 <h3>需要哪些材料</h3><p>申请表与标注出入口的布置图。超过 60 人加人流疏导方案，展演加节目清单，扩音加使用说明。仅从虚构样件中选择。</p>
 <h3>提交以后</h3><p>「我的办件」可查看回执、补图、变更或撤回。待补正时保留原时段，变更成功才替换。撤回后保留历史，无法恢复该办件。</p>
 <h3>本地保存范围</h3><p>允许本地存储和同源锁时，同一浏览器同一路径保留办件和最近一份草稿。浏览器清理或更换路径可能丢失。未开启协同支持时仅在当前页面演示。没有外部办理和联网提交。</p>
 <div class="actions">${btn('close','我知道了','act')}</div>`)
}


let resume='pick';
function render(focus){
 if(edited&&['pick','papers','verify'].includes(stage))resume=stage;
 bar();
 main.innerHTML=stage==='pick'?form():stage==='papers'?paperwork():stage==='verify'?confirmPage():stage==='file'&&byId(shown)?receipt(byId(shown)):records();
 if(stage==='papers')requirements();
 if(focus==='top'){main.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'})}
 else if(focus)$(focus)?.focus({preventScroll:true})
}
function go(place,write=true){stage=place;if(write)save();render('top')}
function fresh(){
 plan={...D.initial};ref=null;docs={};edited=false;resume='pick';shown=null;dropDraft();alert='';go('pick',false)
}
function choice(p,focus){
 alert='';read();
 plan=p;
 if(plan.start!==null&&!R.canBook(db,plan,ref?.id))plan.start=null;
 docs=R.sanitize(plan,docs);save();render(focus);
 const n=R.timetable(db,plan,ref?.id).starts.length;
 note(R.site(plan).name+' · '+n+' 个可选时刻'+(plan.start!==null?'，已选 '+hours(plan):''))
}
function validateSlot(){
 read();
 if(broken){bar();return false}
 if(ref&&!R.current(db,ref)){
  alert='原办件已更新或撤回。请在「我的办件」中重新查看。';dropDraft({plan,ref,docs});edited=false;ref=null;go('files',false);return false
 }
 if(!R.canBook(db,plan,ref?.id)){
  plan={...plan,start:null};alert='此时段已不能使用，请重新选择。未更改已有办件。';go('pick');return false
 }
 return true
}
function amend(r){
 const a=R.latest(r);
 if(!a||a.state==='撤回')return;
 plan={...a.plan};docs={...a.docs};ref={id:r.id,rev:r.history.length};alert='';
 go(a.state==='补正'?'papers':'pick')
}
function chooseAgain(){
 if(ref&&!R.current(db,ref)){edited=false;ref=null;alert='原办件已更新，请重新打开。';go('files',false);return}
 if(!edited){fresh();return}
 if(resume!=='pick'&&!validateSlot())return;
 if(plan.start!==null&&!R.canBook(db,plan,ref?.id)){plan={...plan,start:null};resume='pick'}
 go(resume)
}
async function submit(action){
 if(busy)return;busy=true;
 const old={plan,docs,ref},initial=stage;
 if($('send'))$('send').disabled=true;
 try{
  function run(){
   read();if(broken)throw Error('记录不可用');
   if(log.length>=2500)throw Error('已达到演示记录上限');
   const result=R.apply(db,action,log.length+1),updated=log.concat(action);
   if(!volatile)localStorage.setItem(journal,JSON.stringify({ver:D.version,log:updated}));
   db=result.db;log=updated;shown=result.id;
   if(action.type==='send'||action.ref?.id===ref?.id){dropDraft(old);edited=false;ref=null;plan={...D.initial};docs={};resume='pick'}
   alert='';stage='file';render('top');note('已记录 '+result.id)
  }
  if(!volatile)await navigator.locks.request(journal,run);else run()
 }catch(err){
  read();
  const known=['原办件已更新或撤回，请重新查看','办件没有变化，请修改时间或材料','请补交标有出入口的布置图','当前档期不可用，可能已被其他页面占用','已达到演示记录上限'];
  alert=(known.includes(err.message)?err.message:'本次操作无法写入，请核对存储权限')+'。未更改已有办件。';
  if(action.ref&&!R.current(db,action.ref)){
   if(ref?.id===action.ref.id){dropDraft(old);edited=false;ref=null}
   go('files',false)
  }else if(initial==='verify'&&!R.canBook(db,plan,ref?.id)){plan={...plan,start:null};go('pick')}
  else{if(initial==='verify'&&err.message?.includes('没有变化'))stage='papers';render('top')}
 }finally{busy=false}
}
function exportFile(r){
 const body={version:D.version,simulation:true,agency:'汀湾市公园管理处 · 虚构',serviceDate:D.day,fee:0,number:r.id,revision:r.history.length,records:r.history.map((v,i)=>({revision:i+1,journalIndex:v.number,action:v.kind,status:display[v.state],event:R.event(v.plan).name,site:R.site(v.plan).name,date:D.dates[v.plan.day],time:hours(v.plan),occupancy:full(v.plan),conditions:v.plan,documents:names(v.plan,v.docs),codes:v.docs}))};
 const url=URL.createObjectURL(new Blob([JSON.stringify(body,null,2)+'\n'],{type:'application/json'})),a=document.createElement('a');
 a.href=url;a.download=r.id+'-v'+r.history.length+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function confirmLeave(action,doit){
 if(!edited){doit();return}
 pop('将替换当前草稿',`<p>继续后，最近填写但尚未提交的草稿会被替换。已提交的申请保持不变。</p>${actions(btn('close','保留草稿','secondary'),btn('overwrite',action,'act','overwrite'))}`);
 $('overwrite').onclick=()=>{dialog.close();doit()}
}
let sizeEdit=null;
main.addEventListener('focusin',e=>{if(e.target.id==='size')sizeEdit={field:e.target,plan,docs}});
main.addEventListener('input',e=>{
 const t=e.target;
 if(t.id==='size'){
  const ok=t.value!==''&&Number.isInteger(t.valueAsNumber)&&t.valueAsNumber>=1&&t.valueAsNumber<=200;
  t.setCustomValidity(ok?'':'请输入 1 到 200 的整数');t.setAttribute('aria-invalid',String(!ok));
  if(ok){alert='';setSize(t);bar()}
  else if($('toDocs'))$('toDocs').disabled=true
 }
});
function updateOptions(){
 const staged=document.createElement('div');staged.innerHTML=form();
 for(const k of ['.work','.service'])main.querySelector(k).replaceWith(staged.querySelector(k))
}
function setSize(t){
 const base=sizeEdit?.field===t?sizeEdit:null;
 if(!t.checkValidity()){
  if(base&&plan!==base.plan){plan=base.plan;docs=base.docs;read();save();updateOptions()}
  t.value=plan.size;t.setCustomValidity('');t.removeAttribute('aria-invalid');
  alert='人数请填 1 到 200 之间的整数。已保留原人数。';bar();
  if($('toDocs'))$('toDocs').disabled=plan.start===null||broken;
  return
 }
 const size=t.valueAsNumber;
 if(size!==plan.size){
  const n=base?.plan.size===size?base.plan:{...plan,size,start:null};
  alert='';read();plan=n;docs=R.sanitize(plan,base?base.docs:docs);
  save();bar();updateOptions();note(size+' 人。'+$('available').textContent)
 }else if($('toDocs'))$('toDocs').disabled=plan.start===null||broken
}
main.addEventListener('keydown',e=>{if(e.target.id==='size'&&e.key==='Enter'){e.preventDefault();setSize(e.target);$('size')?.blur()}});
main.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='size')setSize(t);
 if(['kind','length'].includes(t.id))choice({...plan,[t.id]:t.id==='length'?Number(t.value):t.value,start:null},t.id);
 if(t.dataset.paper){
  docs=R.sanitize(plan,{...docs,[t.dataset.paper]:t.value});save();bar();requirements()
 }
 if(t.id==='agree')$('send').disabled=!t.checked||broken
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]');if(!b||b.disabled||busy)return;
 const {act,i,field,loc,t,key}=b.dataset;
 if(act==='close'){dialog.close();return}
 if(act==='overwrite'||act==='remove')return;
 if(act==='zoom'){const large=document.documentElement.classList.toggle('large');b.setAttribute('aria-pressed',String(large));b.textContent=large?'标准':'大字';return}
 if(act==='guide'){guide();return}
 if(act==='list'){list();return}
 if(act==='home'||act==='resume'){read();alert='';chooseAgain();return}
 if(act==='fresh'){confirmLeave('新建申请',fresh);return}
 if(act==='reset'){docs={};choice({...D.initial},'reset');return}
 if(act==='files'){read();alert='';go('files',false);return}
 if(act==='pick'){alert='';go('pick');return}
 if(act==='toggle')choice({...plan,[field]:!plan[field],start:null},field);
 if(act==='more'||act==='less')choice({...plan,size:Math.max(1,Math.min(200,plan.size+(act==='more'?1:-1))),start:null},act);
 if(act==='day')choice({...plan,day:+i,start:null},b.id);
 if(act==='site'){
  const switcher=dialog.open;if(switcher)dialog.close();
  choice({...plan,site:loc,start:loc===plan.site?plan.start:null},switcher?'detail':'pin'+loc);
  if(switcher||matchMedia('(max-width:790px)').matches)$('detail').scrollIntoView({block:'nearest'})
 }
 if(act==='suggest'){
  read();const p=R.nearest(db,plan,ref?.id);
  if(p){choice(p,'start'+p.start);$('detail').scrollIntoView({block:'nearest'})}else render('detail')
 }
 if(act==='hour'){choice({...plan,start:+t},'start'+t)}
 if(act==='papers'&&validateSlot()){alert='';go('papers')}
 if(act==='verify'&&validateSlot()&&R.ready(plan,docs)){alert='';go('verify')}
 if(act==='send'&&stage==='verify'&&$('agree')?.checked){submit({type:'send',plan,docs,ref});return}
 if(!key)return;
 read();const r=byId(key);if(!r)return;
 if(act==='open'){shown=key;alert='';go('file',false)}
 if(act==='modify')confirmLeave('编辑这份申请',()=>amend(r));
 if(act==='print')window.print();
 if(act==='download')exportFile(r);
 if(act==='withdraw'){
  const link={id:key,rev:r.history.length};
  pop('确认撤回这份申请？',`<p>${key} · ${destination(R.latest(r).plan)}</p><p>撤回后将释放场地，原件不能恢复。历史和下载回执继续保留。</p>${actions(btn('close','保留申请','secondary','keep'),btn('remove','确认撤回','act','remove'))}`);
  $('remove').onclick=()=>{dialog.close();submit({type:'withdraw',ref:link,plan:null,docs:null})}
 }
});
window.addEventListener('storage',e=>{
 if(e.key!==journal||volatile||busy)return;
 read();
 if(stage==='pick'&&plan.start!==null&&!R.canBook(db,plan,ref?.id))plan={...plan,start:null};
 if(stage==='verify'||stage==='papers'){alert='另一个页面已更新办件，提交时将再次核对时段。';bar()}
 else render()
});
startup();render()
})();

