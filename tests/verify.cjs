const assert=require('node:assert/strict'),D=require('../input/parks.json'),R=require('../src/permit.js')(D);
const base={...D.initial,start:540},form={form:'F1',plan:'P1'},send=(plan=base,docs=form,ref=null)=>({type:'send',ref,plan,docs});
const dates=[2,3,4,4,5,6,7],startSet=[...Array(24*2)].map((_,n)=>n*30);
assert.deepEqual(R.lead,dates);
function grid(p){
 const v=D.sites.find(s=>p.site===s.id);
 if(dates[p.day]<(p.size>=61||p.amp?4:2)||p.size>v.max||p.amp&&p.site!=='C'||p.access&&p.site==='B'||p.kind==='study'&&p.site==='C'||p.kind==='stage'&&['B','D'].includes(p.site))return [];
 const busy=new Set();
 for(const [site,day,a,b]of D.blocks)if(site===v.id&&day===p.day)for(let t=a;t<b;t+=30)busy.add(t);
 return startSet.filter(t=>{
  if(p.amp&&(t<600||t+p.length>1020))return false;
  const low=t-(p.kind==='stage'?60:30),high=t+p.length+(p.kind==='meet'?0:30);
  for(let k=low;k<high;k+=30)if(k<v.hours[0]||k>=v.hours[1]||busy.has(k))return false;
  return true
 })
}
let count=0,valid=0,possible=0;
for(const day of D.dates.keys())for(const {id:site}of D.sites)for(const kind of ['study','meet','stage'])
for(const size of [1,36,37,60,61,80,81,140,141,200])for(const length of D.durations)for(const amp of [false,true])for(const access of [false,true]){
 const p={day,site,kind,size,length,amp,access,start:null};
 const h=grid(p);
 assert.deepEqual(R.timetable([],p).starts,h);
 const keys=R.requiredPapers(p).map(t=>t.id);
 assert.deepEqual(keys,['form','plan',...(size>=61?['order']:[]),...(kind==='stage'?['set']:[]),...(amp?['sound']:[])]);
 count++;valid+=h.length;possible+=Number(h.length>0)
}
for(let n of [0,201,1.5,'4',null,Infinity,NaN])assert(!R.request({...base,size:n}));
assert.deepEqual(R.timetable([],base).starts,[540]);
assert.equal(R.nearest([],{...base,size:61,kind:'stage',amp:true}).start,600);
assert.equal(R.nearest([],{...base,size:61,kind:'stage',amp:true}).day,2);
assert.equal(R.nearest([],{...base,size:141}),null);
const log=[send(base,{...form,plan:'P0'})],ref={id:'TW-04-001',rev:1};
const re=(a=log)=>R.recover(JSON.stringify({ver:D.version,log:a})).db;
const p1=re();assert.equal(R.latest(p1[0]).state,'补正');
assert.throws(()=>R.apply(p1,send(),2),/档期/);
assert.throws(()=>R.apply(p1,send(base,{...form,plan:'P0'},ref),2),/变化/);
log.push(send(base,form,ref));const p2=re();assert.equal(R.latest(p2[0]).state,'受理');assert.equal(p2[0].history.length,2);
const next={...base,day:2,start:750};assert(R.canBook(p2,next));
log.push(send(next));const p3=re(),copy=JSON.stringify(p3),ref2={...ref,rev:2};
assert.throws(()=>R.apply(p3,send(next,form,ref2),4),/档期/);assert.equal(copy,JSON.stringify(p3));assert(!R.canBook(p3,base));
log.push(send({...next,start:900},form,ref2));
const p4=re();assert(R.canBook(p4,base));assert.equal(R.latest(p4[0]).plan.start,900);assert.equal(R.latest(p4[0]).kind,'变更');
log.push({type:'withdraw',ref:{...ref,rev:3},plan:null,docs:null});
assert(R.canBook(re(),{...next,start:900}));
assert.throws(()=>R.apply(re(),send(base,form,ref2),6),/撤回/);
for(const a of [send(base,{form:'F1'}),send({...base,start:541}),send({...base,start:null}),send(base,{...form,extra:2}),send(base,{...form,plan:'bad'}),{...send(),memo:'other'},send(base,form,{...ref,rev:0})])assert.throws(()=>re([a]));
assert.throws(()=>R.recover('{'));
console.log(JSON.stringify({count,possible,valid,leadDays:R.lead,states:p4.map(r=>r.history.map(x=>x.state)),log:re().map(r=>r.history.map(x=>x.kind))},null,2))
