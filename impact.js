// A dependency describes exposure. Only direct evidence can establish a failure.
function incidentMap(model,selection){
  const el=(tag,cls,text)=>{
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(text!=null)n.textContent=text;
    return n;
  };
  const root=el('section','im-map');
  root.setAttribute('aria-label','Incident dependencies');
  const head=el('div','im-head'),reason=el('div','im-reason');
  const tone=model.stale?'off':model.critical?'bad':'warn';
  root.dataset.level=tone;
  head.append(el('b','',model.confidence),el('span','',model.stamp));
  reason.append(head,el('strong','',model.cause),el('p','',model.next));
  root.append(reason);
  const apps=model.apps||[];
  let frame=null;
  incidentReplay(root,model,selection,f=>{frame=f;if(root.querySelector('.im-scene'))draw();});
  if(!apps.length){
    root.append(el('p','im-empty',model.empty||'No verified application dependencies for this alert.'));
    return root;
  }
  const grid=el('div','im-grid'),scene=el('div','im-scene'),canvas=el('canvas');
  const labels=el('div','im-labels'),destination=el('b'),source=el('b','',model.source);
  labels.append(source,el('span','','→'),destination);
  canvas.setAttribute('aria-hidden','true');
  const tools=el('div','im-tools');
  tools.append(el('span','','Dependency path'));
  const list=el('div','im-list'),rail=el('div','im-rail');
  const link=el('a'),detail=el('div','im-explain');
  link.href='#'+model.target;
  link.textContent='Open '+model.label+' →';
  detail.setAttribute('aria-live','polite');
  let angle=0,active=0,drag;
  function draw(){
    const app=apps[active],data=model.history;
    const observed=frame&&data.bindings?.find(([a,b])=>a<=frame.at&&b>=frame.at);
    const access=observed?.[2]?.[data.volume.key]?.[app.name];
    const known=typeof access==='boolean';
    const sample=frame?.hits.find(e=>e.name===app.name);
    const appTone=!frame?app.tone:sample?.tone||(known&&access&&frame.alert?'warn':'off');
    const sourceTone=!frame?tone:data.related?frame.tone:'off';
    const message=!frame?'Current dependency':!known?'Current path · Historical link unknown':
      data.network?(access?'Single resolver':'Fallback available'):access?(frame.alert?'Write access · At risk':'Write access recorded'):'Read-only access recorded';
    tools.firstChild.textContent=frame?'Replay':'Dependency path';
    pathState.textContent=message;
    destination.dataset.level=appTone;
    projection.classList.toggle('rp-unverified',!!frame&&!known);
    projection.style.setProperty('--angle',Math.atan(.43*Math.tan(angle))+'rad');
    projection.style.setProperty('--pulse',sourceTone==='bad'?'#ff8d99':sourceTone==='warn'?'#ffce83':'#74f3fc');
    drawLab(canvas,[{kind:model.kind,tone:sourceTone,driveCount:0},{kind:4,tone:appTone}],1,angle,[]);
  }
  function rotate(a){angle=Math.min(.33,Math.max(-.33,a));draw();}
  for(const [title,glyph,step] of [['Rotate left','↶',-.16],['Reset view','⌂',0],['Rotate right','↷',.16]]){
    const b=el('button','',glyph);b.type='button';b.setAttribute('aria-label',title);b.title=title;
    b.onclick=()=>rotate(step?angle+step:0);tools.append(b);
  }
  canvas.onpointerdown=e=>{drag={x:e.clientX,angle};canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{if(drag)rotate(drag.angle+(e.clientX-drag.x)/canvas.clientWidth);};
  canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};
  const projection=el('div','rp-project'),pulse=el('i','rp-pulse'),pathState=el('div','rp-path');
  pulse.setAttribute('aria-hidden','true');
  projection.append(canvas,pulse);
  scene.append(tools,projection,labels,pathState);
  function choose(i){
    active=i;
    const app=apps[i];
    selection.id=model.id;selection.name=app.name;
    destination.textContent=app.name;
    destination.dataset.level=app.tone;
    for(const [j,b] of Array.from(list.children).entries())b.setAttribute('aria-pressed',String(i===j));
    detail.replaceChildren(el('b','',app.name+' · '+app.role),el('span','',app.why));
    draw();
  }
  apps.forEach((app,i)=>{
    const b=el('button');b.type='button';b.dataset.level=app.tone;
    b.append(el('b','',app.name),el('span','',app.role));
    b.onclick=()=>choose(i);list.append(b);
  });
  const title=el('div','im-title');
  title.append(el('b','',model.group),el('span','',String(apps.length)));
  rail.append(title,list);
  const foot=el('div','im-foot');
  foot.append(detail,link);
  grid.append(scene,rail);
  root.append(grid,foot);
  choose(Math.max(0,apps.findIndex(a=>selection.id===model.id&&selection.name===a.name)));
  if(active)requestAnimationFrame(()=>{if(root.isConnected)list.scrollTop=Math.max(0,active-1)*49;});
  return root;
}
