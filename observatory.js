// Shared by the live Homepage adapter and the fully offline specimen.
function createObservatory({hero, meters, image, navigate}) {
  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  function button(cls, label, click) {
    const b = make('button', cls, label);
    b.type = 'button';
    b.onclick = click;
    return b;
  }
  const stage = make('figure', 'obs-stage');
  stage.setAttribute('aria-label','Explore the lab by system');
  const art = make('img');
  art.src = image;
  art.alt = '';
  art.width = 1500;
  art.height = 870;
  art.decoding = 'async';
  stage.append(art);
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 500 290');
  svg.setAttribute('aria-hidden','true');
  svg.innerHTML = '<g fill="none" stroke="currentColor" stroke-width="1.5"><path d="M90 96V83L66 64H24 M298 97L360 43H403 M400 150L433 112H482"/><g fill="currentColor"><circle cx="90" cy="96" r="3"/><circle cx="298" cy="97" r="3"/><circle cx="400" cy="150" r="3"/></g></g>';
  // Projection of the aerials, rack LEDs, traces and disk from the Blender camera.
  svg.insertAdjacentHTML('beforeend', `<g class="obs-light" fill="#bbfff8">
    <g fill="none" stroke="#96ffff" stroke-width="1.8" stroke-linecap="round">
      <path pathLength="100" d="M129.4 205.3L154.6 211.1 193.3 204.2 203.6 193.4"/>
      <path pathLength="100" d="M295.5 211.4L311.5 215.1 331.2 211.6 346.1 215"/>
      <ellipse pathLength="100" cx="402.4" cy="142.4" rx="32" ry="15.6"/>
      <ellipse pathLength="100" cx="256.5" cy="224.8" rx="24" ry="11.7" stroke="#e6ff95"/>
    </g>
    <circle cx="61.6" cy="118.6" r="1.9"/><circle cx="135" cy="135.3" r="1.9"/>
    <circle cx="235.3" cy="81.9" r="1.65"/><circle cx="292.8" cy="147.4" r="1.65"/>
    <circle cx="235.3" cy="150.6" r="1.65"/><circle cx="292.8" cy="104" r="1.65"/>
  </g>`);
  stage.append(svg);
  const pins = [['Network',1],['Hosts',0],['Storage',3]].map(([name,i])=>{
    const b = button('obs-pin obs-'+i, '', ()=>open(i));
    b.append(make('span',null,name),make('b',null,'—'));
    b.setAttribute('aria-haspopup','dialog');
    stage.append(b);
    return [b,i];
  });
  // The illustrated controls share their accessible labels and actions with the callouts.
  stage.addEventListener('click',event=>{
    if(event.target.closest('button'))return;
    const r=stage.getBoundingClientRect();
    const x=(event.clientX-r.left)/r.width, y=(event.clientY-r.top)/r.height;
    if(x>.33 && x<.7 && y>.05 && y<.89)open(0);
    else if(x<=.33 && y>.38 && y<.9)open(1);
    else if(x>=.7 && y>.39 && y<.9)open(3);
  });
  const toggle = button('obs-toggle','',()=>{
    fold(!compact);
    try { localStorage.setItem('maze-compact-lab', String(compact)); } catch {}
  });
  const map=createCommandMap(make,button,navigate,open);
  let miniature=false;
  const switcher=button('obs-toggle','',()=>{miniature=!miniature;fold(false);});
  let compact = false;
  function fold(value) {
    compact=value;
    toggle.textContent=value?'Show lab model':'Hide lab model';
    toggle.setAttribute('aria-expanded',String(!value));
    switcher.textContent=miniature?'Interactive 3D map':'Blender miniature';
    switcher.hidden=value;
    hero.classList.toggle('obs-expanded',!value&&miniature);
    stage.hidden=value||!miniature;
    map.root.hidden=value||miniature;
  }
  try {compact=localStorage.getItem('maze-compact-lab')==='true';} catch {}
  const modal=make('dialog','obs-modal');
  modal.setAttribute('aria-labelledby','obs-title');
  const caption=make('small','obs-kicker'), title=make('h2'), clock=make('span','obs-time');
  title.id='obs-title';
  const head=make('header');
  const close=button('obs-close','×',()=>modal.close());
  close.setAttribute('aria-label','Close details');
  head.append(caption,close);
  const summary=make('div','obs-readout');
  const tabs=make('div','obs-tabs');
  const list=make('div','obs-list');
  const source=make('h3');
  const action=button('obs-action','',()=>{modal.close();navigate(target);});
  const foot=make('footer');foot.append(clock,action);
  modal.append(head,title,summary,tabs,source,list,foot);
  document.body.append(modal);
  let frame,index=0,target,origin,active;
  const choices = meters.map((m,i)=>{
    m.setAttribute('aria-haspopup','dialog');
    if(m.tagName!=='BUTTON'){
      m.setAttribute('role','button');
      m.tabIndex=0;
      m.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();m.click();}};
    }
    m.onclick=()=>open(i);
    const choice=button('obs-choice','',()=>{index=i;paint();list.scrollTop=0;});
    tabs.append(choice);
    return choice;
  });
  function open(i) {
    if(!frame)return;
    index=i;
    origin=document.activeElement;
    if(!origin||origin===document.body)origin=pins.find(([,key])=>key===i)?.[0]||meters[i];
    paint();
    modal.showModal();
    modal.scrollTop=list.scrollTop=0;
    close.focus({preventScroll:true});
  }
  modal.addEventListener('close',()=>{if(origin?.isConnected) origin.focus({preventScroll:true});});
  modal.onclick=e=>{
    const r=modal.getBoundingClientRect();
    if(e.target===modal && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close();
  };
  const meaning = {
    'CrowdSec':'Reporting CrowdSec monitoring targets. Check recent decisions and log freshness before interpreting an empty block list.',
    'Host metrics':'Host exporters reporting to Prometheus. A missing exporter can hide load or disk pressure.',
    'Container metrics':'Container exporters reporting to Prometheus. A missing sample does not prove the app is down.',
    'Log collectors':'Collectors reporting to Prometheus. Check log arrival separately in Loki.',
    'User redirects':'User routes that redirected signed-out requests to the expected identity provider.',
    'Admin redirects':'Admin routes that redirected signed-out requests to the expected identity provider.',
    'Edge health':'Lab Health assessment of the public edge. Review the underlying checks in Defense.',
    'Hosts reporting':'Hosts with recent metrics. Check Node Exporter on any silent host.',
    'Probes passing':'Successful network tests across the monitored endpoints. Check the failed group before investigating an individual app.',
    'Hottest sensor':'Highest temperature among reporting hosts. Check cooling at 80°C and above.',
    'Highest CPU · 5 min':'Busiest host averaged over five minutes. Compare it with I/O wait and the largest container loads.',
    'Highest RAM use':'Highest memory use on a reporting host. Check pressure and swap before restarting a service.',
    'Reserve met':'Volumes with enough free space to meet their configured reserve.',
    'DNS blocked':'Highest daily blocked share reported by Pi-hole. A high fraction alone does not establish an outage.',
    'Web parse errors':'Share of web log entries the collector could not interpret in the last hour. Check log format and coverage.',
    'TLS over 21 days':'Certificates with more than three weeks remaining. Inspect the earliest expiry first.',
    'Witnesses up':'Available failover observers. Check standby readiness separately.',
    'Targets reporting':'Successful metrics scrapes. Use network probes to check whether applications answer.',
    'cAdvisor':'Container exporters responding to Prometheus. Check missing collectors before judging container load.',
    'Web':'Successful web requests from the network monitor. Review the Web checks group below.',
    'DNS':'Passing name lookups and blocking checks. A failed blocking check can indicate a filtering problem.',
    'Local ping':'Local devices answering the monitor. Check device power and the local network if several stop responding.',
    'Internet ping':'External destinations answering the monitor. Compare these with local pings to narrow down a connection problem.',
    'Policy recorded':'Routes with an expected access policy. Review missing assignments before changing access.'
  };
  const probeNames={
    'net-http':'Web checks','net-dns':'DNS lookups','net-dns-block':'DNS blocking',
    'net-icmp-lan':'Local ping','net-icmp-wan':'Internet ping','net-tcp-edge':'Edge TCP connections'
  };
  // A highlight follows only the filled portion. The endpoint always represents the reading.
  function shine(line,share){
    let glint=line.parentNode.querySelector('.obs-glint');
    if(!Number.isFinite(share)||share<=.04){glint?.remove();return;}
    if(!glint){
      glint=line.cloneNode(false);
      glint.removeAttribute('style');
      glint.setAttribute('class','obs-glint');
      glint.setAttribute('stroke-dasharray','3 110');
      glint.setAttribute('aria-hidden','true');
      line.after(glint);
    }
    glint.style.setProperty('--travel',String(3-100*Math.min(share,1)));
  }
  function paint() {
    const {gauges,sections,stamp}=frame;
    const g=gauges[index], info=sections[index];
    target=info.target;
    caption.textContent=info.label+'   /   '+(index+1)+' of '+gauges.length;
    title.textContent=g.name;
    clock.textContent=stamp;
    action.textContent=info.link+' →';
    const available=g.share!=null && Number.isFinite(g.share);
    summary.dataset.tone=available?g.tone:'off';
    const ring=document.createElementNS(svg.namespaceURI,'svg');
    ring.setAttribute('viewBox','0 0 120 120');
    ring.setAttribute('aria-hidden','true');
    ring.innerHTML='<circle cx="60" cy="60" r="51" opacity=".14"/><circle cx="60" cy="60" r="51" pathLength="100" transform="rotate(-90 60 60)" stroke-linecap="round"/>';
    const n=available?Math.min(100,Math.max(0,g.share*100)):0;
    ring.lastChild.setAttribute('stroke-dasharray',n+' 101');
    if(!n)ring.lastChild.setAttribute('opacity','0');
    shine(ring.lastChild,g.share);
    const meter=make('div','obs-ring');
    meter.append(ring,make('b',null,available?g.value:'—'));
    const desc=make('div');
    const explanation=meaning[g.name]||(
      g.name.endsWith(' used')?'Share of this filesystem in use. The reserve is the free space to keep available for writes and recovery.':
      g.name.endsWith(' CPU')?'Host CPU use averaged over five minutes. The container list below counts CPU cores.':
      g.note==='Of memory cap'?'Memory in use relative to the worker limit. Compare with recent transcription activity.':
      g.name.endsWith(' RAM')?'Share of host memory in use. Container readings below show working sets.':info.hint);
    desc.append(make('strong',null,available?(g.note==='Blackbox'?'Blackbox network probes':g.note):'Reading unavailable'),make('p',null,available?explanation:'Check the collection time and data source before acting. Missing values are excluded.'));
    summary.replaceChildren(meter,desc);
    choices.forEach((b,i)=>{
      const item=gauges[i];
      b.setAttribute('aria-pressed',String(i===index));
      b.textContent=item.name;
    });
    source.textContent=info.label;
    const pos=list.scrollTop;
    // Keep rows in place on refresh so a changed cell can highlight without replaying the whole list.
    if(!info.rows.length){
      list.replaceChildren(make('p',null,'No current samples for this source.'));
    } else {
      for(const [i,[name,v,detail]] of info.rows.entries()){
        const label=Object.hasOwn(probeNames,name)?probeNames[name]:name;
        const current=list.children[i];
        if(current?.firstElementChild?.textContent===label){
          if(current.children[1].textContent!==String(v))current.children[1].textContent=v;
          if(current.children[2].textContent!==String(detail))current.children[2].textContent=detail;
        }else{
          const row=make('div','obs-row');
          row.append(make('strong',null,label),make('b',null,v),make('span',null,detail));
          if(current)current.replaceWith(row);
          else list.append(row);
        }
      }
      while(list.children.length>info.rows.length)list.lastElementChild.remove();
    }
    list.scrollTop=pos;
  }
  return {
    route(page) {
      if(page===active)return;
      active=page;
      frame=null;
      if(modal.open)modal.close();
      if(page==='overview'){
        hero.querySelector('.mz-priority').before(stage);
        const bars=hero.querySelector('.mz-page-bars');
        if(bars){bars.before(map.root);bars.prepend(toggle,switcher);}
        else hero.append(map.root);
        fold(compact);
      } else {
        hero.classList.remove('obs-expanded');
        if(map.root.isConnected)map.save();
        stage.remove();toggle.remove();switcher.remove();map.root.remove();
      }
    },
    update(next) {
      frame=next;
      meters.forEach((meter,i)=>shine(meter.querySelector('.mi-line'),next.gauges[i].share));
      if(active==='overview'){
        const bars=hero.querySelector('.mz-page-bars');
        if(bars&&!toggle.isConnected)bars.prepend(toggle,switcher);
        if(bars&&map.root.nextElementSibling!==bars)bars.before(map.root);
        map.update(next);
        for(const [b,i] of pins){
          const g=frame.gauges[i];
          b.lastChild.textContent=g.value;
          b.dataset.tone=g.tone;
          b.setAttribute('aria-label',g.name+' · '+g.value+' · Open details');
        }
      }
      if(modal.open)paint();
    }
  };
}
