// Shared read-only planner. Only measured space counts towards a transfer.
function recoveryMath(stats,selected,percent,transfer){
  if(!stats||![stats.free,stats.total,stats.reserve,selected,percent,transfer].every(Number.isFinite)||
     stats.reserve<=0||stats.total<stats.reserve||stats.free<0||stats.free>stats.total||
     selected<0||percent<0||percent>100||transfer<0)return null;
  const returned=selected*percent/100;
  const possible=stats.free+returned<=stats.total;
  const after=possible?stats.free+returned-transfer:null;
  const margin=stats.free-stats.reserve-transfer;
  return {returned,after,margin,short:margin<0,forecast:possible?after-stats.reserve:null};
}
function storageRecovery(root,plans){
  const make=(tag,cls,t)=>{
    const n=document.createElement(tag);if(cls)n.className=cls;
    if(t!=null)n.textContent=t;
    if(tag==='button')n.type='button';
    return n;
  };
  const size=n=>n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' GiB';
  const delta=n=>Math.abs(n)<.00001?'At reserve':size(Math.abs(n))+(n<0?' short':' above reserve');
  const header=make('div','rc-header'),stamp=make('span'),goto=make('a','','Fix it →');
  goto.href='#fix-it';
  header.append(make('h2','','Storage Recovery Center'),stamp,goto);
  const strip=make('div','rc-strip'),body=make('div','rc-body'),left=make('div','rc-current'),right=make('div','rc-options');
  const status=make('strong','rc-status'),limits=make('div','rc-limits'),meters=make('div','rc-meters');
  const bars=['Free now','After plan'].map(name=>{
    const row=make('div','rc-row'),line=make('div','rc-line'),fill=make('i'),tick=make('u'),number=make('b');
    line.append(fill,tick);line.setAttribute('aria-hidden','true');
    row.append(make('span','',name),line,number);meters.append(row);
    return {fill,tick,number};
  });
  const figure=make('div','rc-figure'),forecast=make('strong'),extra=make('span');
  figure.append(forecast,extra);
  const label=make('label','rc-field','Incoming transfer (GiB)'),input=make('input');
  input.type='number';input.min='0';input.step='any';input.value='0';input.inputMode='decimal';label.append(input);
  const guard=make('div','rc-guard');guard.setAttribute('role','status');
  left.append(status,limits,meters,figure,label,guard);
  const controls=make('div','rc-header'),reset=make('button','','Reset'),list=make('div','rc-list');
  controls.append(make('strong','','What if space returns?'),reset);
  const scale=make('label','rc-field'),range=make('input'),percent=make('b'),sum=make('div','rc-sum');
  range.type='range';range.min=0;range.max=100;range.step=5;range.value=100;
  scale.append(make('span','','Space returned'),range,percent);
  const details=make('details'),info=make('p');
  details.append(make('summary','','Verification and limits'),info);
  right.append(controls,list,scale,sum,details);
  body.append(left,right);
  root.append(header,strip,body,make('div','rc-disclaimer','Simulation only · No files or settings change. Check transfers against measured free space.'));
  let active=0,data={},previous;
  const options=plans.map(plan=>{
    const btn=make('button'),number=make('b'),state=make('span');
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 100 30');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
    btn.append(make('strong','',plan.name),number,svg,state);
    btn.onclick=()=>{active=plans.indexOf(plan);choose();};
    strip.append(btn);
    return {btn,number,state,svg,selected:new Set(),rate:100,transfer:'0'};
  });
  function recalc(){
    const plan=plans[active],o=options[active],s=data.storage?.[plan.key];
    const potential=[...o.selected].reduce((a,i)=>a+plan.items[i][1],0);
    const valid=input.value!==''&&input.validity.valid&&Number.isFinite(input.valueAsNumber);
    const volume=recoveryMath(s,0,0,0),r=valid?recoveryMath(s,potential,+range.value,input.valueAsNumber):null;
    status.textContent=volume?delta(volume.margin):'Waiting for fresh capacity';
    status.dataset.tone=!volume?'off':volume.short?'bad':'ok';
    limits.textContent=volume?plan.name+' · '+size(s.reserve)+' protected · '+size(s.total)+' total':plan.name+' · Estimates paused';
    percent.textContent=range.value+'%';
    range.setAttribute('aria-valuetext',percent.textContent+' of selected space');
    sum.textContent=size(potential)+' selected · '+size(potential*range.value/100)+' assumed back';
    const cap=volume?Math.max(s.free,s.reserve*1.18,s.free+potential,plan.goal||0):1;
    bars.forEach(({fill,tick,number},i)=>{
      const n=i?r?.after:volume?s.free:null;
      number.textContent=n==null?'—':n<0?'Over capacity':size(n);
      fill.style.width=(Math.max(0,n||0)*100/cap)+'%';
      tick.hidden=!volume;
      tick.style.left=volume?(100*s.reserve/cap)+'%':'0';
    });
    forecast.textContent=!valid?'Enter a nonnegative transfer size':!r?'No estimate available':r.after==null?'Plan exceeds disk size':delta(r.forecast)+' after plan';
    forecast.dataset.tone=r?.forecast==null?'off':r.forecast<0?'bad':'ok';
    extra.textContent=r?.after!=null&&plan.goal?(r.after>=plan.goal?'Goal reached in this scenario.':size(plan.goal-r.after)+' still needed for the '+plan.goal+' GiB goal.'):'The marker shows the protected reserve.';
    guard.dataset.tone=!r?'off':r.short?'bad':plan.hold?'warn':'ok';
    guard.textContent=!r?'Transfer check unavailable':(r.short?'Hold · '+size(-r.margin)+' below reserve with this transfer.':size(r.margin)+' above reserve after transfer, before any recovery.')+(plan.hold?' '+plan.hold:'');
  }
  function choose(){
    const plan=plans[active],o=options[active];
    options.forEach(({btn},i)=>btn.setAttribute('aria-pressed',String(i===active)));
    input.value=o.transfer;range.value=o.rate;
    list.replaceChildren();details.open=false;info.textContent=plan.note;
    plan.items.forEach(([name,amount,reason],i)=>{
      const row=make('label','rc-choice'),c=make('input'),desc=make('span','',name);
      c.type='checkbox';c.checked=o.selected.has(i);
      c.onchange=()=>{if(c.checked)o.selected.add(i);else o.selected.delete(i);recalc();};
      desc.append(make('small','',reason));row.append(c,desc,make('b','',size(amount)));list.append(row);
    });
    if(!plan.items.length)list.append(make('p','','No reviewed cleanup candidates. Use the transfer check to protect this reserve.'));
    scale.hidden=sum.hidden=!plan.items.length;
    recalc();
  }
  input.oninput=()=>{options[active].transfer=input.value;recalc();};
  range.oninput=()=>{options[active].rate=range.value;recalc();};
  reset.onclick=()=>{const o=options[active];o.selected.clear();o.rate=100;o.transfer='0';choose();};
  choose();
  return next=>{
    if(previous===next.version)return;
    previous=next.version;data=next;stamp.textContent=next.label;
    plans.forEach(({key},i)=>{
      const {btn,number,state,svg}=options[i],s=data.storage?.[key],r=recoveryMath(s,0,0,0);
      btn.dataset.tone=!r?'off':r.short?'bad':'ok';
      number.textContent=r?size(s.free)+' free':'No current reading';
      const series=data.series?.[key]||[];
      const diff=series.length>1&&Number.isFinite(series[0])&&Number.isFinite(series.at(-1))?series.at(-1)-series[0]:null;
      state.textContent=diff===null?'7-day change unavailable':'7 days · '+(diff>0?'+':'')+(diff<0?'−':'')+size(Math.abs(diff));
      traceLine(svg,series);
    });
    recalc();
  };
}
