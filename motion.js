// One visible-area observer for dashboard charts, tables and the Pulse drawer.
function installLabMotion(nav) {
  const root=document.documentElement, reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const control=document.createElement('button');
  control.className='obs-motion';
  control.type='button';
  nav.append(control);
  let paused=false;
  try {paused=localStorage.getItem('mz-still')==='true';} catch {}
  const running=new Set();
  function play(node,frames,duration=520,delay=0) {
    const animation=node.animate(frames,{duration,delay,fill:'backwards',easing:'cubic-bezier(.2,.75,.3,1)'});
    running.add(animation);
    animation.onfinish=animation.oncancel=()=>running.delete(animation);
  }
  const rows='.tiles > .tile,.mz-priority button,.mz-stat,tbody > tr,[role="row"],.obs-row,.mi-grid > div,.mf-tiles > div,.mz-fix-row,.mz-ops-heat-row,.mz-control-row,.mz-now-row,.at-inventory-row,.mz-sec-row,.mo-proof-rows > div,.mz-grant-list > div,.mh-report > div';
  const columns='.mf-visual > svg:not(.mz-viz-plot),.mz-rel-bars,.mz-priority-trend,.mz-control-trend,.mz-inv-bars,.mz-sec-bars,.mz-page-hours,.mz-viz-strip,.mf-dots';
  const horizontal='meter,progress,.mf-track i,.mz-ms-row i,.mz-why-bar i,.mz-viz-rail i,.mz-sec-track i,.mz-page-track i,.mz-page-rail';
  const traces='.service-block iframe[src^="/"],.mz-viz-plot,.mz-why-spark,.sp-row svg,.mh-track,.mz-fleet-history';
  const gauges='.mi-dial,.obs-ring,.mz-viz-ring,.mz-why-ring,.mz-rel-ring,.mz-sec-dial,.mz-gauge,[data-mz-trend],[data-mzp-meter]';
  const pulse='.list > .row,.brow,.trow,.meter i,.pool i,svg.spark';
  const embedded='tbody > tr,.bar > span,#score-row .score';
  const targets=[rows,columns,horizontal,traces,gauges,'.obs-stage','.playback'].join(',');
  function dial(node) {
    const arc=node.querySelector('.mi-line'),tip=node.querySelector('.mi-tip');
    if(node.dataset.tone==='off'||!node.classList.contains('obs-visible'))return;
    if(arc)play(arc,[{strokeDashoffset:100},{}],850);
    const dot=node.querySelector('.dial-dot');
    if(dot)play(dot,[{opacity:0},{opacity:1}],160,760);
    if(tip)play(tip,[{transform:'rotate(0deg)'},{}],850);
  }
  function enter(node,i) {
    if(node.matches('.obs-stage'))return;
    if(node.localName==='iframe' && node.contentDocument?.getElementById('score-row'))return;
    if(node.matches('.mi-dial'))return dial(node);
    if(node.matches('.obs-ring,.mz-viz-ring,.mz-why-ring')) {
      for(const arc of node.querySelectorAll('circle[stroke-dasharray]:not(.obs-glint),.mz-viz-ink')){
        const [size,gap]=arc.getAttribute('stroke-dasharray').split(' ');
        play(arc,[{strokeDasharray:'0 '+gap},{strokeDasharray:size+' '+gap}],720);
      }
    } else if(node.matches('.mz-gauge'))play(node,[{'--pct':'0'},{}],800);
    else if(node.matches('[data-mz-trend]'))play(node,[{backgroundSize:'0px 16px'},{}],780);
    else if(node.matches('[data-mzp-meter]'))play(node,[{'--mzp-fill':'0'},{}],700);
    else if(node.matches('.mz-sec-dial'))play(node,[{'--lvl':'0'},{}],780);
    else if(node.matches('.mz-rel-ring'))play(node,[{'--up-end':'0%','--down-end':'0%'},{}],780);
    else if(node.matches(columns)){
      const bars=node.children;
      for(let j=0;j<bars.length;j++){
        const bar=bars[j];
        if(bar.matches('.missing,.gap,[data-missing=true]'))continue;
        play(bar,[{scale:'1 0.04',transformOrigin:'center bottom',transformBox:'fill-box'},
          {scale:'1 1',transformOrigin:'center bottom',transformBox:'fill-box'}],480,j*340/bars.length);
      }
    } else if(node.matches(horizontal+',.meter i,.pool i,.bar > span,'+traces+',svg.spark')){
      play(node,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],720);
    } else {
      play(node,[{opacity:.6,translate:'0 5px'},{opacity:1,translate:'0 0'}],360,Math.min(i,10)*26);
    }
  }
  // Only charts in the viewport advance. Replaced ranges and tabs drop out immediately.
  const playing=new Set();
  let timer;
  function track(node,on){
    if(on)playing.add(node);
    else playing.delete(node);
    if(playing.size&&!timer)timer=setInterval(()=>{
      if(document.querySelector('dialog[open]'))return;
      for(const chart of playing)chart.advance();
    },1400);
    if(!playing.size&&timer){clearInterval(timer);timer=null;}
  }
  const visible=new IntersectionObserver(entries=>{
    let row=0;
    for(const {target,isIntersecting} of entries){
      if(!target.isConnected||paused||reduce.matches||document.hidden)continue;
      if(target.matches('.playback')){track(target,isIntersecting);continue;}
      if(target.matches('.obs-stage,.mi-dial,.mf-track i'))target.classList.toggle('obs-visible',isIntersecting);
      if(!isIntersecting)continue;
      enter(target,row);
      if(target.matches('.mf-visual > svg')){
        const cursor=target.parentNode.querySelector('.cursor');
        if(cursor)play(cursor,[{opacity:0},{opacity:1}],140,730);
      }
      if(target.matches(rows+',.row,.brow,.trow'))row++;
    }
  });
  function watch(tree,add) {
    if(add && tree.id==='mzx-layer-host')observe(tree.shadowRoot);
    const selector=tree.ownerDocument!==document ? embedded : tree.getRootNode() instanceof ShadowRoot ? pulse : targets;
    const visit=node=>{
      if(add)visible.observe(node);
      else {
        visible.unobserve(node);
        if(playing.has(node))track(node,false);
      }
    };
    if(tree.nodeType===1 && (!add||tree.matches(selector)))visit(tree);
    if(tree.firstElementChild)tree.querySelectorAll(add?selector:targets+','+pulse+','+embedded).forEach(visit);
  }
  const changes=new MutationObserver(records=>{
    const changed=new Set();
    for(const m of records){
      if(m.type==='attributes'){
        if(m.attributeName==='data-mz-tab')document.querySelectorAll('#mz-instruments .mi-dial').forEach(dial);
        else if(m.target.isConnected)visible.observe(m.target);
        continue;
      }
      for(const n of m.removedNodes)if(n.nodeType===1)watch(n,false);
      for(const n of m.addedNodes)if(n.nodeType===1&&n.isConnected)watch(n,true);
      const text=m.type==='characterData'?m.target:m.addedNodes[0];
      if(text?.nodeType!==3 || !text.isConnected)continue;
      const cell=text.parentElement?.closest('td,[role=cell],.obs-row b,.mi-grid b,.rv,.bv,.trow > span');
      if(cell && (m.oldValue??m.removedNodes[0]?.textContent)!==text.data)changed.add(cell);
    }
    for(const cell of changed)play(cell,[{backgroundColor:'rgba(35,186,217,.28)'},{}],850);
  });
  function observe(tree){
    if(!tree?.nodeType)return;
    watch(tree,true);
    changes.observe(tree,{subtree:true,childList:true,attributes:true,attributeFilter:['data-mzp-meter','data-mz-trend'],characterData:true,characterDataOldValue:true});
  }
  const feed='.service-block iframe[src^="/"]';
  function syncFeed(frame){
    const doc=frame.contentDocument;
    if(!doc?.body)return;
    const off=paused||reduce.matches||document.hidden;
    if(!off&&doc.getElementById('score-row'))observe(doc.body);
    // The same-origin network panels have their own CSS pulses and line drawing.
    if(!doc.querySelector('svg .ln,.radar'))return;
    const override=doc.getElementById('obs-no-motion');
    if(!off){override?.remove();return;}
    if(override)return;
    const style=doc.createElement('style');
    style.id='obs-no-motion';
    style.textContent='*,*::before,*::after{animation:none!important;transition:none!important}html.intro .ln{stroke-dashoffset:0!important}.ring{opacity:0}';
    doc.head.append(style);
  }
  document.addEventListener('load',event=>{
    if(event.target.matches?.(feed))syncFeed(event.target);
  },true);
  function sync(){
    const off=paused||reduce.matches;
    root.toggleAttribute('data-obs-still',off);
    root.toggleAttribute('data-obs-idle',document.hidden);
    control.disabled=reduce.matches;
    control.textContent=reduce.matches?'Motion reduced':paused?'Play motion':'Pause motion';
    control.title=reduce.matches?'Reduced motion is enabled on this device':'Charts, tables, gauges and lab lights';
    visible.disconnect();changes.disconnect();
    for(const chart of playing)track(chart,false);
    for(const animation of running)animation.cancel();
    running.clear();
    document.querySelectorAll(feed).forEach(syncFeed);
    if(off||document.hidden)return;
    observe(document.body);
    observe(document.querySelector('#mzx-layer-host')?.shadowRoot);
    changes.observe(root,{attributes:true,attributeFilter:['data-mz-tab']});
  }
  control.onclick=()=>{
    paused=!paused;
    try {localStorage.setItem('mz-still',String(paused));} catch {}
    sync();
  };
  reduce.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  sync();
}
