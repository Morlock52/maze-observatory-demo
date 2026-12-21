// A step is five minutes. Missing samples are never treated as zero or interpolated.
function sampleMedian(values){
  const a=values.filter(Number.isFinite).sort((a,b)=>a-b),mid=Math.floor(a.length/2);
  return a.length?(a[mid]+a[a.length-1-mid])/2:null;
}
function predictLane(key,values,reserve,totals){
  const last=values.at(-1),recent=values.slice(-3);
  const quiet={level:'off',text:'Insufficient data',note:'Waiting for a complete recent sample and enough history.'};
  if(!Number.isFinite(last))return quiet;
  if(!['cpu','ram','failed'].includes(key)){
    if(!Number.isFinite(reserve)||reserve<0)return {...quiet,text:'Reserve unknown'};
    const margin=last-reserve;
    const rates=[];
    for(let i=values.length-1;i>=288;i-=288){
      if(Number.isFinite(values[i])&&Number.isFinite(values[i-288]))rates.push(values[i-288]-values[i]);
    }
    const daily=sampleMedian(rates);
    const note='Current reserve '+reserve.toLocaleString()+' GiB. '+(rates.length>=4?'Median daily use '+daily.toFixed(2)+' GiB across '+rates.length+' days. ':'Fewer than four daily comparisons. ');
    if(margin<=0)return {level:'bad',text:margin===0?'At reserve':Math.abs(margin).toFixed(1)+' GiB short',note:note+'Check active writes before starting another transfer.'};
    if(rates.length<4)return {...quiet,note};
    if(daily<=0||rates.filter(r=>r>0).length<Math.ceil(rates.length*.65))return {level:'off',text:'No steady growth',note:note+'No reliable date for reaching reserve.'};
    const days=Math.ceil(margin/daily);
    return {level:days<=7?'bad':days<=30?'warn':'ok',text:(days>365?'>365':days)+' d to reserve',note:note+'Estimate assumes the same pace. Review large transfers separately.'};
  }
  if(recent.length!==3||!recent.every(Number.isFinite))return quiet;
  const network=key==='failed';
  if(network&&(!totals||!Number.isFinite(totals.at(-1))||!totals.at(-1)||totals.slice(-3).some(n=>n!==totals.at(-1))))return {...quiet,text:'Probe set changed'};
  const base=values.slice(0,-3).filter((v,i)=>Number.isFinite(v)&&(!network||totals[i]===totals.at(-1)));
  const typical=sampleMedian(base);
  const sustained=recent.every(n=>n>=(network?1:85));
  if(base.length<288&&!sustained)return quiet;
  const spread=sampleMedian(base.map(v=>Math.abs(v-typical)));
  const high=base.length>=288&&recent.every(n=>n>=typical+Math.max(network?1:10,spread*4));
  const unit=network?' failed':'%';
  // Extrapolate only a sustained one-hour rise with both half-hours agreeing.
  const hour=values.slice(-13);
  if(!network&&last<85&&hour.length===13&&hour.every(Number.isFinite)){
    const blocks=[0,5,10].map(i=>sampleMedian(hour.slice(i,i+3)));
    const a=blocks[1]-blocks[0],b=blocks[2]-blocks[1];
    if(Math.min(a,b)>=2&&Math.max(a,b)<=2*Math.min(a,b)&&last>=blocks[2]){
      const eta=Math.ceil((85-last)*50/(a+b));
      if(eta<=30)return {level:'warn',text:'85% in ~'+eta+' min',note:'Estimate from the last hour of rising readings, assuming the same pace. Check Servers for rising load.'};
    }
  }
  const note=(base.length>=288?'Seven-day window · median '+typical.toFixed(1)+unit+'. ':'Limited history. ')+
    (network?'Three failed samples in a row trigger a warning. Check Network for failing endpoints.':
      'Warn after three readings at 85% or above, or four median absolute deviations above baseline with a 10-point minimum. Check Servers for sustained load.');
  return {text:sustained?(network?'Repeated failures':'Sustained pressure'):high?'Above baseline':network&&last?'Recent failures':'No sustained spike',level:sustained||high||network&&last?'warn':'ok',note};
}
function traceLine(svg,values){
  const known=values.filter(Number.isFinite);
  if(!known.length){svg.replaceChildren();return;}
  const low=Math.min(...known),span=Math.max(.01,Math.max(...known)-low);
  const shape=document.createElementNS(svg.namespaceURI,'path');
  let pen='M',d='';
  values.forEach((v,i)=>{
    if(!Number.isFinite(v)){pen='M';return;}
    d+=pen+(100*i/(values.length-1)).toFixed(2)+' '+(27-23*(v-low)/span).toFixed(1);
    pen='L';
  });
  shape.setAttribute('d',d);svg.replaceChildren(shape);
}
function replayElement(tag,cls,text){
  const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;
  if(tag==='button')n.type='button';return n;
}
function replayTrace(){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 100 30');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');return svg;
}
function sampleLabel(k,value,total){
  if(!Number.isFinite(value))return 'No sample';
  if(k==='failed')return Number.isFinite(total)&&total>0?value+'/'+total+' failed':'No sample';
  return value.toLocaleString('en-US',{maximumFractionDigits:1})+(['cpu','ram'].includes(k)?'%':' GiB');
}
function renderOutlook(root,data){
  if(!data){root.textContent='Early warnings · Waiting for a fresh report';return;}
  const el=replayElement,{series,host,volumes}=data;
  const head=el('div','rp-head'),grid=el('div','rp-grid'),note=el('p','rp-note');
  head.append(el('b','','Early warnings'),el('span','',data.label+' · 7-day baseline'));
  const lanes=[['cpu',host+' CPU'],['ram',host+' RAM working set'],['failed','Network probes'],...volumes.map(v=>[v.key,v.name+' free'])];
  const rows=lanes.map(([k,name])=>{
    const v=series[k]||[],r=predictLane(k,v,volumes.find(x=>x.key===k)?.reserve,series.probes);
    const b=el('button','rp-tile'),line=replayTrace();
    b.dataset.risk=r.level;
    traceLine(line,v.slice(-288));
    b.append(el('span','',name),el('strong','',sampleLabel(k,v.at(-1),series.probes?.at(-1))),line,el('b','',r.text));
    b.onclick=()=>{
      root.dataset.choice=k;
      for(const item of grid.children)item.setAttribute('aria-pressed',String(item===b));
      note.textContent=name+' · '+r.note+' Chart shows the last 24 hours.';
    };
    grid.append(b);return {k,b,level:r.level};
  });
  root.replaceChildren(head,grid,note);
  const choice=rows.find(x=>x.k===root.dataset.choice)||rows.find(x=>x.level==='bad')||rows.find(x=>x.level==='warn')||rows[0];
  choice.b.onclick();
}
function incidentReplay(root,model,selection,onFrame){
  const data=model.history;
  if(!data)return;
  const el=replayElement,{end,series,host,volume,events}=data;
  const box=el('div','rp-player'),head=el('div','rp-head'),ranges=el('div','rp-ranges');
  const heading=el('b','','Incident replay'),status=el('span'),track=el('div','rp-track'),slider=el('input');
  const lanes=el('div','rp-lanes'),event=el('select'),info=el('p','rp-info');
  const play=el('button','','Play'),live=el('button','','Latest');
  const state=selection.replay?.id===model.id?selection.replay:(selection.replay={id:model.id,minutes:60,at:null});
  const time=t=>new Date(t*1000).toLocaleString('en-US',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false,timeZone:data.demo?'UTC':undefined});
  const names=[['cpu',host+' CPU'],['ram','RAM working set'],['failed','Probe failures'],[volume.key,volume.name+' free']];
  const plots=names.map(([k,name])=>{
    const lane=el('div','rp-lane'),line=replayTrace(),value=el('b');
    lane.append(el('span','',name),value,line);lanes.append(lane);return {k,line,value};
  });
  head.append(heading,status);
  slider.type='range';slider.min=0;slider.step=1;slider.setAttribute('aria-label','Replay sample');
  event.setAttribute('aria-label','Jump to recorded event');
  track.append(play,slider,live);box.append(head,ranges,lanes,track,info,event);
  root.append(box);
  let timer,start,points;
  const step=el('span','rp-step','Step'),action=el('span','rp-action','Play');
  play.replaceChildren(step,action);
  function stop(){
    clearInterval(timer);timer=null;action.textContent='Play';
  }
  function show(at){
    state.at=at;
    const t=at??end,index=2016-Math.round((end-t)/300);
    const history=at!=null;
    slider.value=points-(end-t)/300;
    slider.setAttribute('aria-valuetext',time(t));
    status.textContent=(history?'Replay · ':data.demo?'Sample · ':'Latest · ')+time(t);
    live.disabled=!history;
    root.classList.toggle('rp-history',history);
    lanes.style.setProperty('--fraction',(t-start)/(end-start));
    for(const {k,value} of plots)value.textContent=sampleLabel(k,series[k]?.[index],series.probes?.[index]);
    const hits=events.filter(e=>e.at<=t&&e.at>t-300);
    const v=series[volume.key]?.[index],missing=!Number.isFinite(v);
    const alert=data.network?series.failed?.[index]>0:!missing&&v<volume.reserve;
    const tone=data.network?(Number.isFinite(series.failed?.[index])?(alert?'warn':'ok'):'off'):
      missing||!Number.isFinite(volume.reserve)?'off':alert?'bad':'ok';
    const text=data.network?'Network probe history':tone==='off'?'Reserve comparison unavailable':
      (alert?'Below':'At or above')+' current reserve of '+volume.reserve+' GiB';
    info.textContent=(hits.length?hits.map(e=>e.text).join(' · ')+' · ':'')+text+'.';
    onFrame(history?{at:t,tone,alert,hits}:null);
  }
  function range(minutes,reset=true){
    stop();state.minutes=minutes;points=minutes/5;start=end-points*300;
    slider.max=points;
    for(const b of ranges.children)b.setAttribute('aria-pressed',String(+b.value===minutes));
    for(const {k,line} of plots)traceLine(line,(series[k]||[]).slice(-points-1));
    const list=events.filter(e=>e.at>=start&&e.at<=end);
    event.replaceChildren(new Option(list.length?'Jump to event · '+list.length:'No recorded changes in this window',''));
    event.disabled=!list.length;
    for(const e of list)event.add(new Option(time(e.at)+' · '+e.text,String(Math.ceil(e.at/300)*300)));
    show(reset||state.at<start||state.at>end?null:state.at);
  }
  for(const [m,name] of [[15,'15m'],[60,'1h'],[360,'6h'],[1440,'24h'],[10080,'7d']]){
    const b=el('button','',name);b.value=m;b.onclick=()=>range(m);ranges.append(b);
  }
  slider.oninput=()=>{stop();show(start+Number(slider.value)*300);};
  event.onchange=()=>{if(event.value){stop();show(Number(event.value));event.selectedIndex=0;}};
  live.onclick=()=>{stop();show(null);};
  play.onclick=()=>{
    if(timer){stop();return;}
    if(document.documentElement.hasAttribute('data-obs-still')){show(state.at==null||state.at===end?start:state.at+300);return;}
    if(state.at==null||state.at>=end)show(start);
    action.textContent='Pause';
    timer=setInterval(()=>{
      if(!box.isConnected||document.hidden||document.documentElement.hasAttribute('data-obs-still')){stop();return;}
      const next=Math.min(end,state.at+Math.ceil(points/40)*300);
      const marker=events.filter(e=>e.at>state.at&&e.at<=next).at(-1);
      show(marker?Math.ceil(marker.at/300)*300:next);
      if(state.at===end)stop();
    },800);
  };
  range(state.minutes,false);
}
