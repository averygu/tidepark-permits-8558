function permitRules(data){
 'use strict';
 const days=data.dates,events=data.events,sites=data.sites,papers=data.papers;
 const trial=(x,y)=>x===y||JSON.stringify(x)===JSON.stringify(y);
 const eq=(a,b)=>a.day===b.day&&a.site===b.site&&a.start===b.start&&a.kind===b.kind&&a.size===b.size&&a.length===b.length&&a.access===b.access&&a.amp===b.amp;
 const end=p=>p.start+p.length;
 const site=p=>sites.find(s=>s.id===p.site),event=p=>events.find(e=>e.id===p.kind);
 const shape=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&trial(Object.keys(x).sort(),[...k].sort());
 const request=p=>Boolean(shape(p,Object.keys(data.initial))&&event(p)&&site(p)&&Number.isInteger(p.day)&&days[p.day]&&typeof p.amp==='boolean'&&typeof p.access==='boolean'&&Number.isInteger(p.size)&&p.size>=1&&p.size<=200&&data.durations.includes(p.length)&&(p.start===null||Number.isInteger(p.start)&&p.start>=0&&p.start<1440&&p.start%data.steps===0));
 const lead=days.map(d=>{
  let n=0;for(let ms=Date.parse(data.day)+864e5;ms<Date.parse(d);ms+=864e5){
   const day=new Date(ms),weekday=day.getUTCDay(),key=day.toISOString().slice(0,10);
   if(data.overrides[key]??(weekday>0&&weekday<6))n++
  }return n
 });
 const required=p=>p.size>data.edge||p.amp?data.review:data.standard;
 const interval=p=>[p.start-event(p).setup,end(p)+event(p).clear];
 const requiredPapers=p=>papers.filter(d=>({all:true,crowd:p.size>data.edge,stage:p.kind==='stage',amp:p.amp})[d.scope]);
 const sanitize=(p,docs)=>Object.fromEntries(requiredPapers(p).filter(o=>o.options.some(([key])=>key===docs?.[o.id])).map(o=>[o.id,docs[o.id]]));
 const ready=(p,d)=>shape(d,requiredPapers(p).map(x=>x.id))&&Object.keys(sanitize(p,d)).length===requiredPapers(p).length;
 const latest=r=>r.history.at(-1);
 const restrictions=p=>{
  const s=site(p),a=[];
  if(lead[p.day]<required(p))a.push('只隔 '+lead[p.day]+' 个办理日，需 '+required(p)+' 个');
  if(!s.events.includes(p.kind))a.push('不接待'+event(p).name);
  if(p.size>s.max)a.push('人数超过 '+s.max+' 人上限');
  if(p.access&&!s.access)a.push('入口有台阶');
  if(p.amp&&!s.sound)a.push('该场地不开放扩音');
  return a
 };
 function occupied(db,p,skip){
  const fixed=data.blocks.filter(a=>a[0]===p.site&&a[1]===p.day).map(a=>a.slice(2));
  for(const r of db){
   const x=latest(r);
   if(skip===r.id||x.state==='撤回'||x.plan.day!==p.day||x.plan.site!==p.site)continue;
   fixed.push([...interval(x.plan),'我的办件 '+r.id]);
  }
  return fixed.sort((a,b)=>a[0]-b[0])
 }
 function timetable(db,p,skip=null){
  const s=site(p),rules=restrictions(p),blocks=occupied(db,p,skip),starts=[],taken=[];
  for(let t=s.hours[0];t<s.hours[1];t+=data.steps){
   const z={...p,start:t},[a,b]=interval(z);
   if(a<s.hours[0]||b>s.hours[1])continue;
   if(p.amp&&(t<data.amplified[0]||end(z)>data.amplified[1]))continue;
   let collision=blocks.find(([c,d])=>a<d&&c<b);
   if(collision)taken.push([t,collision]);else if(!rules.length)starts.push(t)
  }
  if(!starts.length&&!rules.length)rules.push('连续空档不足，含布撤场需 '+(p.length+event(p).setup+event(p).clear)+' 分钟');
  return {starts,blocks,taken,rules}
 }
 function nearest(db,p,skip=null){
  for(let day=p.day;day<days.length;day++){
   let pick=null;
   for(const v of sites){
    let q={...p,day,site:v.id};const t=timetable(db,q,skip).starts[0];
    if(t!==undefined&&(!pick||t<pick.start))pick={...q,start:t}
   }
   if(pick)return pick
  }return null
 }
 const validRef=x=>x===null||Boolean(shape(x,['id','rev'])&&typeof x.id==='string'&&/^TW-04-\d{3,6}$/.test(x.id)&&Number.isSafeInteger(x.rev)&&x.rev>0);
 function current(db,ref){
  if(!ref)return null;
  const r=db.find(a=>a.id===ref.id);
  return r&&r.history.length===ref.rev&&latest(r).state!=='撤回'?r:null
 }
 const canBook=(db,p,skip)=>request(p)&&p.start!==null&&timetable(db,p,skip).starts.includes(p.start);
 function apply(db,action,number){
  if(!shape(action,['type','ref','plan','docs'])||!validRef(action.ref))throw Error('格式不符');
  const {type,ref,plan,docs}=action,old=current(db,ref);
  if(ref&&!old)throw Error('原办件已更新或撤回，请重新查看');
  let entry;
  if(type==='withdraw'){
   if(!old||plan!==null||docs!==null)throw Error('需要有效办件');
   entry={...latest(old),state:'撤回',kind:'撤回',number}
  }else{
   if(type!=='send'||!request(plan)||!ready(plan,docs))throw Error('请核对活动条件和材料');
   if(!canBook(db,plan,old?.id))throw Error('当前档期不可用，可能已被其他页面占用');
   const prior=old&&latest(old);
   if(old&&eq(prior.plan,plan)&&trial(sanitize(plan,prior.docs),sanitize(plan,docs)))throw Error('办件没有变化，请修改时间或材料');
   const kind=!old?'提交':eq(prior.plan,plan)?'补交材料':'变更';
   if(prior?.state==='补正'&&docs.plan==='P0')throw Error('请补交标有出入口的布置图');
   entry={plan:{...plan},docs:{...docs},kind,number,state:docs.plan==='P0'?'补正':'受理'}
  }
  const id=old?.id||('TW-04-'+String(db.length+1).padStart(3,'0'));
  const result={id,history:[...(old?.history||[]),entry]};
  return {db:old?db.map(q=>q.id===id?result:q):[...db,result],id}
 }
 function recover(raw){
  if(raw===null)return{log:[],db:[]};
  const saved=JSON.parse(raw);
  if(!shape(saved,['ver','log'])||saved.ver!==data.version||!Array.isArray(saved.log)||saved.log.length>2500)throw Error('记录版本或长度不符');
  let db=[];for(const [i,a]of saved.log.entries())db=apply(db,a,i+1).db;
  return {log:saved.log,db}
 }
 return {lead,site,event,eq,request,required,interval,end,requiredPapers,sanitize,ready,restrictions,occupied,timetable,nearest,latest,validRef,current,canBook,apply,recover}
}
if(typeof module!=='undefined'&&module.exports)module.exports=permitRules;
