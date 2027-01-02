import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';const src=fs.readFileSync(process.argv[2]||'index.html','utf8').match(/<script>([\s\S]*)<\/script>/)[1];const noop=()=>{};const elem=new Proxy(function(){},{get:(t,p)=>p==='getContext'?()=>elem:p==='style'||p==='classList'||p==='dataset'?elem:p==='querySelectorAll'?()=>[]:p==='getBoundingClientRect'?()=>({width:390,height:700}):p==='value'?'':p==='clientWidth'?390:p==='clientHeight'?700:elem,apply:()=>elem});const doc={getElementById:()=>elem,createElement:()=>elem,querySelector:()=>elem,querySelectorAll:()=>[],documentElement:elem,addEventListener:noop};const ctx=vm.createContext({console,document:doc,window:{addEventListener:noop,location:{href:'https://example.com/alpha/'},devicePixelRatio:1},localStorage:{getItem:()=>null,setItem:noop},sessionStorage:{getItem:()=>null,setItem:noop},performance:{now:()=>0},setTimeout:noop,clearTimeout:noop,setInterval:noop,requestAnimationFrame:noop,URL});
vm.runInContext(src.slice(0,src.indexOf('autoRoutesReady=true;pinActiveRoutes();')),ctx);
const result=vm.runInContext(`autoRoutesReady=true;(()=>{
 const initial=s,real=Date.now,base=real(),report=[],realNetwork=roadNetwork,realDistance=distance;let networkTier=-1,networkMemo,simDistances=new Map();roadNetwork=()=>{const tier=highest();if(tier!==networkTier){networkTier=tier;networkMemo=realNetwork();simDistances.clear()}return networkMemo};distance=(from,to,type)=>{roadNetwork();const key=from+':'+to+':'+type;if(!simDistances.has(key))simDistances.set(key,realDistance(from,to,type));return simDistances.get(key)};
 try{for(const policy of ['upgrade','fleet','casual']){
 let clock=base;Date.now=()=>clock;s=fresh();networkTier=-1;simDistances.clear();let spent=0,earned=0,invalid=0,skipped=0,steps=0;
 const trip=(a,j)=>{a.jobs=[{...j,transportType:a.type,start:clock,end:clock+j.duration*1000,pathNodes:routeNodes(j.from,j.to,a.type).slice()}]};
 const horizons=[1,4,12,24,100];
 for(const hours of horizons){const target=base+hours*3600000;
 while(clock<target){if(++steps>500000)throw Error('simulation runaway');const complete=update(clock);earned+=complete.earn;
 const crew=s.assets.filter(a=>a.crew&&!a.jobs.length);
 for(const a of crew){
 if(a.order&&a.at!==SHOP){trip(a,{from:a.at,to:SHOP,name:'Repositioning',travel:true,pay:0,xp:0,duration:durationFor(a.at,SHOP,a.type,a)});continue}
 const spare=s.assets.filter(q=>!q.crew&&q.at===a.at&&transportOrder(q.type)>transportOrder(a.type)).sort((x,y)=>transportOrder(y.type)-transportOrder(x.type))[0];if(spare){performSpareAssignment(spare,a);continue}
 const next=orderedTransport().filter(({q,i})=>transportOrder(i)>transportOrder(a.type)&&transportTier(i)<=highest()+1&&s.xp>=q.xp&&s.money>=q.cost).at(-1);
 if(next&&(policy!=='fleet'||s.money>=next.q.cost+recruitCost())){s.money-=next.q.cost;spent+=next.q.cost;a.order={type:next.i,cost:next.q.cost};if(a.at===SHOP)collectOrder(a,clock);else trip(a,{from:a.at,to:SHOP,name:'Repositioning',travel:true,pay:0,xp:0,duration:durationFor(a.at,SHOP,a.type,a)});continue}
 const list=offers(a);if(!list.length){skipped++;continue}
 if(list.some(j=>j.weight>VEH[a.type].capacity||j.duration<=0||j.pay<=0||j.xp<=0))invalid++;
 const job=list.sort((x,y)=>policy==='casual'?y.duration-x.duration:y.pay/y.duration-x.pay/x.duration)[0];trip(a,job)
 }
 if(policy!=='casual'&&recruitmentOpen()){const cost=recruitCost(),crew=nextStaffName(s.assets);s.money-=cost;spent+=cost;s.assets.push({id:s.nextId++,type:0,crew,at:SHOP,jobs:[],seq:0})}
 const nextTime=Math.min(target,...s.assets.flatMap(a=>a.jobs.map(j=>j.end)));clock=Math.min(target,Math.max(clock+300000,nextTime));
 }
 const complete=update(clock);earned+=complete.earn;
 report.push({policy,hours,cash:s.money,earned,spent,xp:s.xp,deliveries:s.completed,staff:staffCount(),tier:highest(),invalid,skipped});console.error(JSON.stringify(report.at(-1)));
 }
 }}finally{Date.now=real;s=initial;roadNetwork=realNetwork;distance=realDistance}return report})()`,ctx);
assert(result.every(x=>!x.invalid&&x.cash>=0));console.log(JSON.stringify(result,null,2));
