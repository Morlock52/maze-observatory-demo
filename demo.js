const $=selector=>document.querySelector(selector);
const panel=$('#panel'), content=$('#content'), menu=$('#menu'), hero=$('#mz-hero');
const shortcuts=['overview','defense','apps','marquee','fix-it','containers',access,recovery];
const pinned=['overview','fix-it','defense','apps','network','containers','storage'];
const label={ok:'Passing',warn:'Warning',bad:'Critical',off:'Expected stop',info:'Record'};
let page, rows, activeIssues, filter;
const link=id=>'<a href="#'+encodeURIComponent(id)+'">'+names[id]+'</a>';
const list=items=>items.map(([name,v,note])=>'<div class="obs-row"><strong>'+name+'</strong><b>'+v+'</b><span>'+note+'</span></div>').join('');
const jump=(i,title)=>'<button data-scroll="group-'+i+'">'+title+' →</button>';
const rail=percent=>'<span class="mf-track"><i style="width:'+percent+'%"></i></span>';
const stamp=i=>new Date((15+i)*900000).toISOString().slice(11,16);
installLabMotion($('.mz-page-nav'));

$('#directory').innerHTML=Object.keys(directory).map((group,i)=>
  '<section><h2>0'+(i+1)+' '+group+'</h2>'+pages.filter(p=>p.group===group).map(p=>link(p.id)).join('')+'</section>').join('');
function toggleMenu(open){
  $('#directory').hidden=!open;
  $('#quick').hidden=open;
  menu.setAttribute('aria-expanded',open);
  $('.mz-page-nav').toggleAttribute('data-menu-open',open);
}
menu.onclick=()=>toggleMenu($('#directory').hidden);
function navigate(id){
  if(page===id)render();
  else location.hash=encodeURIComponent(id);
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.body.classList.contains('presenting'))$('#present').click();
  if(e.key==='Escape'&&!$('#directory').hidden){toggleMenu(false);menu.focus();}
  if($('dialog[open]'))return;
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openPanel('Search');}
  if(e.altKey&&shortcuts[e.key-1]){e.preventDefault();navigate(shortcuts[e.key-1]);}
});
$('#theme').onclick=()=>{
  const light=document.body.classList.toggle('day');
  $('#theme').textContent=light?'☾':'☀';
  $('#theme').setAttribute('aria-label',light?'Dark theme':'Light theme');
};
const meters=Array.from({length:4},()=>{
  const item=document.createElement('button');
  item.className='mi-dial';
  item.innerHTML='<div class="mi-meter"><svg aria-hidden="true" viewBox="0 0 120 112"><path stroke-width="3" stroke-dasharray="1 4" d="M20 93A54 54 0 1 1 100 93"/><path stroke-width="6" opacity=".16" d="M26 87A46 46 0 1 1 94 87"/><path class="mi-line" stroke-linecap="round" pathLength="100" stroke-dasharray="100 100" stroke-width="6" d="M26 87A46 46 0 1 1 94 87"/><circle class="dial-dot" r="4.2"/></svg><b></b></div><strong></strong><span></span>';
  $('.mi-body').append(item);
  return item;
});
const lab=createObservatory({hero,meters,image:'observatory.webp',navigate});
function renderGauges(){
  const block=$('#mz-instruments');
  block.hidden=!instruments[page];
  lab.route(page);
  if(block.hidden)return;
  const [title,...data]=instruments[page];
  block.dataset.page=page;
  $('#mz-instruments h2').textContent=title;
  const gauges=data.map(([[name,value,note,tone='ok'],,,max=100],i)=>{
    const [n,total]=value.split('/');
    const share=parseFloat(n)/(Number(total)||max);
    const button=meters[i];
    button.dataset.tone=tone;
    const arc=button.querySelector('.mi-line');
    arc.style.strokeDashoffset=100-share*100;
    const tip=arc.getPointAtLength(arc.getTotalLength()*share);
    const dot=button.querySelector('.dial-dot');
    dot.setAttribute('cx',tip.x);
    dot.setAttribute('cy',tip.y);
    button.querySelector('b').textContent=value;
    button.querySelector('strong').textContent=name;
    button.querySelector('span').textContent=note;
    return {name,value,note,tone,share};
  });
  const sections=data.map(([,rows,target])=>({rows,target,label:title,link:'Open '+names[target],hint:'Results from the latest test restore for each backup set.'}));
  lab.update({gauges,sections,devices:nasDevices,demo:true,stamp:'Demo · 09:30'});
  document.documentElement.dataset.mzTab=page;
}
$('#gauges').onclick=()=>{
  const hidden=$('.mi-body').hidden=!$('.mi-body').hidden;
  $('#gauges').textContent=hidden?'Show gauges':'Hide gauges';
  $('#gauges').setAttribute('aria-expanded',!hidden);
};
function renderChart(hours){
  const [title,unit,all]=trends[page], samples=all.slice(-hours*4);
  const start=24-samples.length, peak=Math.max(...samples), max=unit==='%'?100:Math.max(peak,1);
  const format=n=>n+(['%','°C'].includes(unit)?'':' ')+unit;
  $('#history h2').textContent=title;
  document.querySelectorAll('[data-range]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.range===hours));
  const barWidth=480/samples.length;
  const bars=samples.map((n,i)=>{
    const h=n/max*100;
    return '<rect x="'+(barWidth*i+1)+'" y="'+(100-h)+'" width="'+(barWidth-3)+'" height="'+h+'" rx="2"><title>'+stamp(i+start)+' · '+format(n)+'</title></rect>';
  });
  $('#history .mf-visual').innerHTML='<svg role="img" aria-label="'+title+' · peak '+format(peak)+' · latest '+format(all.at(-1))+'" viewBox="0 0 480 100" preserveAspectRatio="none">'+bars.join('')+'</svg>';
  $('#history .axis').innerHTML='<span>'+stamp(start)+'</span><b>Peak '+format(peak)+'</b><span>09:30 · '+format(all.at(-1))+'</span>';
  $('#history summary').textContent='View all '+samples.length+' samples · 15 min intervals';
  $('#history th:last-child').textContent=title+' ('+unit+')';
  playback($('#history'),title,samples,max,format);
}
function setHeader(){
  const {group,name}=pages.find(p=>p.id===page);
  document.title=name+' · Maze Observatory Demo';
  $('#quick').innerHTML=pages.filter(p=>pinned.includes(p.id)||p.id===page).map(p=>link(p.id)).join('');
  document.querySelectorAll('nav a').forEach(a=>{
    if(decodeURIComponent(a.hash.slice(1))===page)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  $('.mz-title').textContent=name;
  $('.mz-eyebrow').textContent=group;
  const counts={bad:0,warn:0,ok:0,off:0};
  // One incident can have several rows of evidence. Count it once in the header.
  const rated=[...activeIssues,...rows.filter(r=>!['bad','warn','info'].includes(r[3]))];
  rated.forEach(([,,,tone='ok'])=>counts[tone]++);
  $('.mz-stats').innerHTML=Object.entries(counts).filter(([tone,n])=>n||tone==='warn'||tone==='bad').map(([tone,n])=>
    '<span class="mz-stat '+tone+'"><b>'+n+'</b> '+label[tone]+(n!==1&&['warn','off'].includes(tone)?'s':'')+'</span>').join('');
  $('.mz-verdict').textContent=page==='fix-it'?'3 source alerts grouped into 2 incidents.':
    page==='wall'?'Lab status at a glance.':activeIssues.length?'Review '+activeIssues.length+' open '+(activeIssues.length===1?'incident.':'incidents.') :
    !instruments[page]?rows.length+' items · '+Object.keys(groups[page]).length+' groups':
    (counts.ok+' checks passing'+(counts.off?' · '+counts.off+' scheduled jobs idle.':'.'));
  $('.mz-stats').hidden=!instruments[page]&&!activeIssues.length;
  const keys=Object.keys(groups[page]);
  $('.mz-priority').innerHTML=activeIssues.length?
    '<h2>'+(page==='fix-it'?'Incident list':'Check first')+'</h2>'+activeIssues.map(issue=>{
      const [name,v,,tone]=issue;
      return '<button data-issue="'+issues.indexOf(issue)+'"><small class="'+tone+'">'+label[tone]+'</small><strong>'+name+'</strong><span>'+v+'</span></button>';
    }).join(''):
    '<h2>Jump to a group</h2>'+keys.slice(0,3).map((key,i)=>'<button data-scroll="group-'+i+'"><strong>'+key+'</strong><span>'+groups[page][key].length+' tiles</span></button>').join('');
  $('#breakdown').textContent='Service group breakdown ('+keys.length+')';
  $('#trendLink').textContent=trends[page][0]+' · history';
}
const planner=$('#rc-center');
const updatePlanner=storageRecovery(planner,[
  {key:'archive',name:'Archive',goal:150,items:[
    ['Blue Harbor',18,'Review · Restore checked'],['Paper Skies',14,'Review · Restore checked'],
    ['Studio preview',12,'Higher risk · Check library use'],['Wild Meadow',7,'Higher risk · Restore pending']
  ],note:'Fictional inventory. Two restored copies passed the sample audit. Verify active library paths and retention before any change.'},
  {key:'studio',name:'Studio',items:[['Package downloads',8,'Lower risk · Verify source'],['Test renders',15,'Review · Check active jobs']],note:'Keep project originals and confirm replacements are available.'},
  {key:'vault',name:'Vault',items:[],note:'This reserve protects the backup destination.'}
]);
function render(){
  let hash;
  try {hash=decodeURIComponent(location.hash.slice(1));}catch{}
  document.body.classList.remove('presenting');
  page=Object.hasOwn(names,hash)?hash:'overview';
  panel.close();
  toggleMenu(false);
  rows=Object.values(groups[page]).flat();
  activeIssues=issues.filter(issue=>['overview','wall','fix-it',issue[4]].includes(page));
  filter='all';
  setHeader();
  planner.hidden=page!=='storage';
  if(!planner.hidden)updatePlanner({version:'demo',label:'Fictional data · 09:30',storage:{
    archive:nasDevices[0],vault:nasDevices[1],studio:{total:500,free:180,reserve:64}
  },series:sampleHistory().series});
  renderNas($('#nas-view'),nasDevices,'Fictional snapshot · 09:30',page);
  renderGauges();
  const outlook=$('.rp-outlook');
  outlook.hidden=page!=='overview';
  if(!outlook.hidden)renderOutlook(outlook,sampleHistory());
  renderFeature();
  $('#history details').open=false;
  renderChart(6);
  renderServices();
  window.scrollTo(0,0);
  $('.mz-title').focus({preventScroll:true});
}

function comparison(title,items){
  return '<section><header><h2>'+title+'</h2></header><div class="compare">'+items.map(([name,v,n])=>
    '<div><strong>'+name+'</strong><b>'+v+'</b>'+rail(n)+'</div>').join('')+'</div></section>';
}
const impactSelection={};
function sampleHistory(network=false){
  const end=Date.UTC(2026,5,10,9,30)/1000;
  const curve=fn=>Array.from({length:2017},(_,i)=>fn(i,2016-i));
  const trend=(id,before)=>curve((i,ago)=>ago<72?trends[id][2][23-Math.floor(ago/3)]:before(i,ago));
  const volumes=[{name:'Archive',key:'archive',reserve:100},{name:'Vault',key:'vault',reserve:200},{name:'Studio',key:'studio',reserve:64}];
  const series={cpu:trend('overview',i=>Math.round(38+18*Math.sin(i/17))),
    ram:trend('servers',i=>Math.round(59+7*Math.cos(i/19))),
    failed:curve((i,a)=>a<5||a>=9&&a<=10?1:0),probes:curve(()=>28),
    archive:trend('storage',(_,a)=>a<120?75:Math.round(106+(a-120)/144)),
    vault:curve((_,a)=>960+a/72),studio:curve((_,a)=>180+a/144)};
  const entries=network?[[50,'Secondary resolver timed out'],[40,'DNS probe recovered'],[20,'DNS timeout returned']]:
    [[595,'Archive fell below reserve'],[50,'Marquee · Import queued'],[35,'Marquee · Worker restarted'],[20,'Airwave · Recording started'],[10,'Marquee · Import resumed']];
  const events=entries.map(([m,text])=>({at:end-m*60,text,name:text.split(' · ')[0],tone:text.includes('resumed')?'ok':'warn'})).reverse();
  return {end,series,host:'Studio',volumes,volume:volumes[0],demo:true,label:'Demo · 09:30',related:true,network,events,
    bindings:[[end-604800,end,{archive:network?{Reader:false,Planner:true}:{Marquee:true,Airwave:true,Cinema:false}}]]};
}
function showImpact(i){
  const archive=nasDevices[0];
  const model=i===0?{
    id:'archive',source:archive.name,kind:2,critical:true,confidence:'Root cause · Confirmed',
    cause:archive.name+' has '+archive.free+' GiB free, '+(archive.reserve-archive.free)+' GiB below its reserve.',
    next:'Check the import queue before starting another transfer. No application outage is confirmed.',
    group:'Applications using Archive',target:'storage',label:'Storage',
    apps:[
      {name:'Marquee',role:'Writes at risk',tone:'warn',why:'New media imports write to Archive. Check queued requests and available space.'},
      {name:'Airwave',role:'Writes at risk',tone:'warn',why:'Scheduled recordings need space on Archive. Compare the next recording with available space.'},
      {name:'Cinema',role:'Read only',tone:'off',why:'Cinema streams existing files. A low reserve alone does not establish a playback issue.'}
    ]
  }:{
    id:'dns',source:'Secondary DNS',kind:0,confidence:'Root cause · Unconfirmed',
    cause:'The secondary DNS resolver timed out on one of four checks.',
    next:'Compare both resolvers. A timeout alone cannot distinguish a resolver fault from a network problem.',
    group:'Applications using DNS',target:'network',label:'Network',
    apps:[
      {name:'Reader',role:'Fallback available',tone:'off',why:'Reader can still resolve book metadata through the primary resolver.'},
      {name:'Planner',role:'Lookups at risk',tone:'warn',why:'Planner uses the secondary resolver for calendar sync. Check the last sync before reporting an outage.'}
    ]
  };
  const map=incidentMap({...model,history:sampleHistory(i===1),stamp:'Fictional snapshot · 09:30'},impactSelection);
  map.id='incident-impact';map.tabIndex=-1;
  const old=$('#incident-impact');
  if(old)old.replaceWith(map);else $('#feature').prepend(map);
  document.querySelectorAll('.mz-priority [data-issue]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.issue===i)));
}
function renderFeature(){
  let view='';
  if(page==='storage')view=comparison('Free space · share of volume',volumes.map(([n,v,note])=>[n,note.split(' · ')[0],100-parseFloat(v)]));
  if(page==='servers')view=comparison('CPU by host · 5 min average',hosts.map(([n,v])=>[n,v,parseFloat(v)]));
  if(page==='containers')view=comparison('Top consumers · share of one CPU core',[...jobs].sort((a,b)=>b[1]-a[1]).slice(0,4).map(([n,c])=>[n,c+'%',c]));
  if(page==='network')view=comparison('Network probes · pass rate',probes.map(([n,v])=>{const [a,b]=v.split('/');return [n,v,100*a/b];}))+networkHistory();
  if(page==='ops')view=comparison('Collection by source',collectors.map(([n,v])=>[n,v,100]));
  if(page==='fix-it')view='<section><header><h2>Evidence and next steps</h2></header>'+issues.map(([name,v,d,t,target],i)=>
    '<details id="issue-'+i+'"><summary><span class="'+t+'">'+label[t]+'</span> · '+name+' · '+v+'</summary><p>'+d+'</p>'+list(i?[probes[1]]:[volumes[0],forecast[0]])+link(target)+'</details>').join('')+'</section>';
  if(page==='wall')view='<section><header><h2>Wall display</h2><button id="present">Enter presentation</button></header><div class="wall">'+summary.map(([n,v,d,t='ok'])=>'<div class="obs-row"><strong>'+n+'</strong><b class="'+t+'">'+v+'</b><span>'+d+'</span></div>').join('')+'</div></section>';
  $('#feature').innerHTML=view;
  if(page==='fix-it'){
    showImpact(0);
    issues.forEach((_,i)=>{
      const row=$('#issue-'+i);
      row.ontoggle=()=>{if(row.isConnected&&row.open)showImpact(i);};
    });
  }
  if(page==='network')renderTrace(2);
  if($('#present'))$('#present').onclick=()=>{
    const full=document.body.classList.toggle('presenting');
    $('#present').textContent=full?'Exit presentation':'Enter presentation';
    window.scrollTo(0,0);
  };
}
function renderServices(){
  const tones=[...new Set(rows.map(r=>r[3]||'ok'))];
  const controls=tones.length>1?'<div class="filters">'+['all',...tones].map(t=>'<button data-filter="'+t+'" aria-pressed="'+(filter===t)+'">'+(t==='ok'&&!instruments[page]?'Samples':label[t]||'All')+'</button>').join('')+'</div>':'';
  $('#services').innerHTML=controls+Object.entries(groups[page]).map(([name,items],i)=>{
    const shown=items.filter(r=>filter==='all'||filter===(r[3]||'ok'));
    if(!shown.length)return '';
    return '<section id="group-'+i+'" tabindex="-1"><header><h2>'+name+'</h2><span>'+shown.length+' of '+items.length+'</span></header><div class="tiles">'+shown.map(item=>{
      const [title,v,d,t='ok',target]=item;
      const index=rows.indexOf(item);
      const status=t==='ok'&&!instruments[page]?(target?'Shortcut':'Sample'):label[t];
      const face=symbol(target||page)+'<span class="flag '+t+'">● '+status+'</span><strong>'+title+'</strong><b>'+v+'</b><span>'+d+'</span>';
      if(page!=='containers')return '<button class="tile" data-row="'+index+'">'+face+'<em>'+(target?'Open '+names[target]:'Details')+' →</em></button>';
      const [,cpu,ram]=jobs[index];
      return '<details class="tile"><summary>'+face+'<em>Container stats</em></summary>'+
        (cpu?'<div class="obs-row">CPU · one core<b>'+cpu+'%</b>'+rail(cpu)+'</div><div class="obs-row">Memory<b>'+ram+' MiB / 1 GiB</b>'+rail(ram/10.24)+'</div>':'<p>No active process. The last scheduled run completed successfully.</p>')+'</details>';
    }).join('')+'</div></section>';
  }).join('');
}
function show(title,html){
  $('#panelTitle').textContent=title;
  content.innerHTML=html;
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
  $('#panel .obs-close').focus({preventScroll:true});
}
function openPanel(key){
  const keys=Object.keys(groups[page]);
  if(key==='Search'){
    show(key,'<input type="search" aria-label="Search pages and services" placeholder="Find a page or service…"><div id="results"></div>');
    const field=$('#content input');
    field.oninput=()=>{
      const q=field.value.trim().toLowerCase();
      $('#results').innerHTML=pages.map(({id,name})=>{
        const hit=Object.values(groups[id]).flat().find(([n])=>n.toLowerCase().includes(q));
        if(!hit&&!name.toLowerCase().includes(q))return '';
        return '<div>'+link(id)+(q&&hit?' · '+hit[0]:'')+'</div>';
      }).join('')||'<p>No matching pages or services.</p>';
    };
    field.oninput();field.focus();
  }
  if(key==='Pulse')show(key,'<p>09:30 · Fictional lab snapshot</p>'+list(summary)+link('fix-it')+link('ops'));
  if(key==='Control Room')show(key,'<p>Explore the lab by system. The links open local demo reports.</p><div class="map">'+
    [['Access',access,'defense'],['Connectivity','network','remote'],['Compute','servers','containers'],['Recovery','storage',recovery],['Operations','ops','automation'],['Status','wall','fix-it']].map(([n,a,b])=>'<section><h3>'+n+'</h3>'+link(a)+link(b)+'</section>').join('')+'</div>');
  if(key==='Security posture')show(key,'<p>11 of 11 routes have access rules. Review recent blocks for false positives and confirm access grants each week.</p>'+list(routes)+link(access)+link('defense'));
  if(key==='Security settings')show(key,'<p>Read-only examples. These checks do not change any system.</p>'+list([
    ['Sign-in','Required','Use the access report to confirm user and administrator redirects.'],
    ['Application firewall','Enforcing','Review the affected application, time and rule before considering an exception.'],
    ['DNS filtering','Enabled','Check the secondary resolver before attributing failed lookups to a block.'],
    ['Recovery','Daily','Check the most recent test restore before editing a policy.']
  ])+link('defense')+link('network')+link(recovery));
  if(key==='Reading guide')show(key,'<p>'+(guidance[page]||'Select a tile for details. The chart summarizes '+trends[page][0].toLowerCase()+' at 15-minute intervals. Expand the table for exact samples.')+'</p>'+list([['Critical','Act first','A limit has been crossed.'],['Warning','Review','A check needs attention.'],['Expected stop','Idle','Scheduled jobs do not count as outages.']]));
  if(key==='Service groups')show(key,keys.map((key,i)=>jump(i,key+' · '+groups[page][key].length)).join(''));
}
function scrollToPart(id){
  if(id.startsWith('group-')&&filter!=='all'){filter='all';renderServices();}
  const target=document.getElementById(id);
  if(target.tagName==='DETAILS')target.open=true;
  (target.querySelector('summary')||target).focus({preventScroll:true});
  target.scrollIntoView({block:'start'});
}
document.addEventListener('click',event=>{
  const el=event.target.closest('button,a');
  if(!el)return;
  const d=el.dataset;
  if(el.matches('#panel .obs-close'))panel.close();
  if(el.tagName==='A'){
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    panel.close();
    if(el.id==='back'){window.scrollTo(0,0);menu.focus({preventScroll:true});}
    else navigate(decodeURIComponent(el.hash.slice(1)));
  }
  if(d.panel)openPanel(d.panel);
  if(d.feed!=null){
    document.querySelectorAll('[data-feed]').forEach(b=>b.setAttribute('aria-pressed',b===el));
    renderTrace(+d.feed);
  }
  if(d.range)renderChart(+d.range);
  if(d.scroll){panel.close();scrollToPart(d.scroll);}
  if(d.filter){filter=d.filter;renderServices();$('[data-filter="'+filter+'"]').focus({preventScroll:true});}
  if(d.issue!=null){
    const [name,v,note,t,target]=issues[d.issue];
    if(page==='fix-it'){showImpact(+d.issue);scrollToPart('incident-impact');}
    else show(name,'<p>'+note+'</p>'+list(+d.issue?[probes[1]]:[volumes[0],forecast[0]])+link('fix-it')+(page===target?'':link(target)));
  }
  if(d.row!=null){
    const row=rows[d.row];
    if(page==='fix-it'&&issues.includes(row)){showImpact(issues.indexOf(row));scrollToPart('incident-impact');}
    else if(row[4])navigate(row[4]);
    else show(row[0],list([row])+'<p>Fictional sample · 09:30 · '+names[page]+'</p><button data-scroll="history">Explore '+trends[page][0]+' →</button>');
  }
});
window.addEventListener('hashchange',render);
render();

function renderTrace(i){
  const [name,unit,points]=feeds[i],peak=Math.max(...points);
  const path=points.map((n,j)=>(j?'L':'M')+(20*j)+' '+(97-92*n/peak)).join(' ');
  const latest=points.at(-1)+' '+unit;
  $('#signal').innerHTML='<div class="mf-visual"><svg class="mz-viz-plot" aria-label="'+name+' · latest '+latest+'" role="img" viewBox="0 0 460 100" preserveAspectRatio="none">'+
    '<path fill="currentColor" opacity=".1" d="'+path+' V100 H0 Z"/><path fill="none" stroke="currentColor" stroke-width="3" vector-effect="non-scaling-stroke" d="'+path+'"/></svg></div>'+
    '<div class="axis"><span>03:45</span><b>Peak '+peak+' '+unit+'</b><span>09:30 · '+latest+'</span></div>'+
    '<details><summary>Inspect '+name+' readings</summary><table><thead><tr><th>Time</th><th>'+name+'</th></tr></thead><tbody>'+
    '</tbody></table></details>';
  playback($('#signal'),name,points,peak,v=>v+' '+unit,true);
}
function networkHistory(){
  return '<section class="history"><header><h2>Network history</h2><span>6 hours · 15 min intervals</span></header><div class="filters">'+
    feeds.map(([name],i)=>'<button data-feed="'+i+'" aria-pressed="'+(i===2)+'">'+name+'</button>').join('')+
    '</div><div id="signal"></div></section>';
}
function symbol(id){
  const shapes={
    network:'M12 17v-5M5 8l7 4 7-4M2 3h6v5H2zM16 3h6v5h-6zM9 17h6v5H9z',
    storage:'M3 6a9 4 0 1 0 18 0 9 4 0 1 0-18 0v12a9 4 0 0 0 18 0V6M3 12a9 4 0 0 0 18 0',
    servers:'M3 3h18v7H3zM3 14h18v7H3zM6 6h1m-1 11h1',
    containers:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10',
    defense:'M12 2l9 4v6q-1 6-9 10-8-4-9-10V6zM8 12l3 3 5-6',
    watch:'M3 4h18v16H3zM10 8v8l6-4z',
    photos:'M3 3h18v18H3zM3 17l5-5 4 4 4-6 5 7M8 7h1',
    books:'M2 4q6-1 10 2 4-3 10-2v15q-6-1-10 2-4-3-10-2zM12 6v15',
    games:'M7 6h10q4 0 5 11-1 4-6-1H8q-5 5-6 1Q3 6 7 6M6 11h4m-2-2v4m7-1h.5m2-2h.5',
    home:'M2 11l10-9 10 9M5 9v12h14V9m-9 12v-7h4v7',
    productivity:'M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h3',
    remote:'M2 4h20v13H2zM12 17v4m-5 0h10',
    ops:'M2 12h5l3-8 4 16 3-8h5'
  };
  const alias={[access]:'defense',marquee:'watch','live-tv':'watch',automation:'network'};
  return '<svg class="symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="'+(shapes[alias[id]||id]||shapes.ops)+'"/></svg>';
}

// Replay existing readings without changing their times, values or alert state.
function playback(section,title,values,max,format,line=false){
  const visual=section.querySelector('.mf-visual'), body=section.querySelector('tbody');
  const size=values.length, start=24-size;
  const bars=visual.querySelectorAll('rect');
  body.innerHTML=values.map((n,i)=>'<tr><td>'+stamp(start+i)+'</td><td>'+
    '<span class="sample-bar" aria-hidden="true">'+rail(n/max*100)+'</span>'+format(n)+'</td></tr>').join('');
  const player=document.createElement('div');
  player.className='playback';
  player.innerHTML='<span class="cursor" aria-hidden="true"></span>'+
    '<input type="range" min="0" max="'+(size-1)+'" step="1" aria-label="'+title+' sample">'+
    '<span class="sample-label"></span><strong></strong><button type="button">Hold</button>';
  const thumb=player.querySelector('input'), button=player.querySelector('button');
  const cursor=player.querySelector('.cursor'), value=player.querySelector('strong');
  let selected=size-1,held=false;
  function select(index){
    body.rows[selected].classList.remove('selected');
    bars[selected]?.classList.remove('selected');
    selected=index;
    body.rows[index].classList.add('selected');
    bars[index]?.classList.add('selected');
    const x=line?index/(size-1):(index+.5)/size;
    const y=line?97-92*values[index]/max:100-100*values[index]/max;
    cursor.style.left=x*100+'%';
    cursor.style.setProperty('--y',y+'%');
    thumb.value=index;
    value.textContent=stamp(start+index)+' · '+format(values[index]);
    thumb.setAttribute('aria-valuetext',value.textContent);
  }
  function hold(on){
    held=on;
    player.classList.toggle('held',held);
    button.textContent=held?'Resume':'Hold';
  }
  button.onclick=()=>hold(!held);
  thumb.oninput=()=>{hold(true);select(+thumb.value);};
  thumb.onpointerdown=()=>hold(true);
  thumb.onfocus=()=>hold(true);
  body.onclick=e=>{
    const row=e.target.closest('tr');
    if(row){hold(true);select(row.sectionRowIndex);}
  };
  player.advance=()=>{if(!held)select((selected+1)%size);};
  select(selected);
  visual.append(player);
}
