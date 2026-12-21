// Logical lab model. All inputs come from the current dashboard snapshot.
function inspectNas(device) {
  const {name,total,free,reserve,api,smb,report,hardware}=device;
  const hw=hardware?.up===1?hardware:null;
  const drives=Object.values(hw?.drives||report?.drives||{});
  const arrays=Object.values(hw?.arrays||{});
  const finite=Number.isFinite, valid=finite(total)&&total>0&&finite(free)&&free>=0&&free<=total;
  const margin=valid&&finite(reserve)&&reserve>=0?free-reserve:null;
  const known=v=>v===1||v===2;
  const coverage={
    RAID:arrays.length&&arrays.every(a=>Number.isInteger(a.raidStatus)&&a.raidStatus>=1&&a.raidStatus<=20),
    'drive health':drives.length&&drives.every(d=>['Normal','Warning','Critical','Failing'].includes(d.smart)||
      ([1,2,3,4,5].includes(d.diskStatus)&&[1,2,3,4].includes(d.diskHealthStatus))),
    'drive heat':drives.length&&drives.every(d=>finite(d.diskTemperature)),
    system:known(hw?.systemStatus),'case heat':finite(hw?.temperature??report?.temperature),
    fan:known(hw?.systemFanStatus),power:known(hw?.powerStatus)
  };
  const missing=Object.keys(coverage).filter(k=>!coverage[k]);
  const fault=[hw?.systemStatus,hw?.systemFanStatus,hw?.powerStatus].includes(2)||
    arrays.some(a=>[11,12].includes(a.raidStatus))||
    drives.some(d=>[4,5].includes(d.diskStatus)||[3,4].includes(d.diskHealthStatus)||['Critical','Failing'].includes(d.smart));
  const warning=arrays.some(a=>a.raidStatus!==1)||report?.tone==='warn'||
    drives.some(d=>d.diskTemperature>=50||d.diskHealthStatus===2||d.diskBadSector>0||d.smart==='Warning');
  const state=p=>p?.ok===true?'Up':p?.ok===false?'Down':'Unknown';
  const down=api?.ok===false||smb?.ok===false;
  const gap=missing.length>0||!api?.ok||!smb?.ok||margin==null;
  const risk=margin!=null&&margin<0||valid&&free===0;
  const tone=fault||risk||down?'bad':warning||valid&&free/total<.08?'warn':gap?'off':'ok';
  const gib=n=>n.toLocaleString('en-US',{maximumFractionDigits:1})+' GiB';
  const headline=fault?'Hardware fault':down?'Probe failed':valid&&free===0?'Share full':margin==null?'Reserve unknown':
    margin===0?'At reserve':gib(Math.abs(margin))+(margin<0?' below':' above')+' reserve';
  return {name,tone,headline,missing,driveCount:drives.length,
    badge:fault?'Hardware fault':down?'Probe failed':risk?'Below reserve':missing.length?(7-missing.length)+'/7 checks':warning?'Check volume':margin==null?'No reserve data':'Reserve met',
    value:valid?gib(free)+' free':'Space unknown',
    state:[margin==null?'unknown':risk?'below':'met',state(api),state(smb),fault?'fault':warning?'check':'none',missing.join(',')],
    rows:[['Free / reserve',(valid?gib(free):'Unknown')+' / '+(margin==null?'Unknown':gib(reserve))],
      ['DSM web / SMB port',state(api)+' / '+state(smb)],
      ['Hardware coverage',(7-missing.length)+'/7 checks · '+(hw?'SNMP':report?'Home Assistant':'No report')]],
    note:(missing.length?'Missing '+missing.join(', ')+'. ':'')+
      (fault?'Inspect the hardware readings in Storage and DSM.':down?'Check connectivity in Network before assuming an outage.':
      risk?'Writes may run out of space. Review verified backups before cleanup.':
      warning?'Check the volume and drive details in Storage.':gap?'Check the monitoring source and DSM.':'Check drive temperatures and RAID in Storage.'),
    target:'storage'};
}

function createCommandMap(make,button,navigate,open){
  const root=make('section','lab-map');
  root.setAttribute('aria-label','Infrastructure map');
  const scene=make('div','lab-scene'), canvas=make('canvas'), controls=make('div','lab-controls');
  canvas.setAttribute('aria-hidden','true');
  const choices=make('div','lab-choices'), panel=make('div','lab-detail');
  const source=make('span'), heading=make('h2'), summary=make('strong'), readings=make('dl'), note=make('p');
  const actions=make('div','lab-actions'), changes=make('div','lab-changes');
  let nodes=[],selected=2,chosen=false,angle=0,hit=[],drag,previous,latest;
  const key='maze-visit-v1';
  try{previous=JSON.parse(localStorage.getItem(key));}catch{}
  function save(){
    if(latest){
      previous=latest;latest=null;
      try{localStorage.setItem(key,JSON.stringify(previous));}catch{}
    }
  }
  window.addEventListener('pagehide',save);
  const detail=button('','',()=>navigate(nodes[selected].target));
  const extra=button('','',()=>{
    if(selected<2)open(selected===0?1:0);
    else {
      const card=document.querySelectorAll('#nas-view .nas-card')[selected-2];
      if(!card)return;
      const drives=card.querySelector('details');
      if(drives)drives.open=true;
      card.tabIndex=-1;card.focus({preventScroll:true});card.scrollIntoView({block:'center'});
    }
  });
  actions.append(detail,extra);
  panel.append(source,heading,summary,readings,note,actions);
  function turn(v){angle=Math.max(-.33,Math.min(.33,v));draw();}
  controls.append(make('b','','Infrastructure'),make('span','','3D'));
  for(const [label,icon,fn] of [['Rotate left','↶',()=>turn(angle-.11)],['Reset view','⌂',()=>turn(0)],['Rotate right','↷',()=>turn(angle+.11)]]){
    const b=button('',icon,fn);b.title=label;b.setAttribute('aria-label',label);controls.append(b);
  }
  const tiles=Array.from({length:4},(_,i)=>{
    const b=button('','',()=>select(i));
    b.append(make('b'),make('span'),make('small'));choices.append(b);return b;
  });
  scene.append(controls,canvas,choices,make('small','','Select equipment or drag to rotate · Logical groups, illustrative links'));
  root.append(scene,panel,changes);
  function select(i){selected=i;chosen=true;paint();}
  canvas.onpointerdown=e=>{
    drag={x:e.clientX,a:angle};canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!drag)return;
    const dx=e.clientX-drag.x;
    if(Math.abs(dx)>4)drag.moved=true;
    if(drag.moved)turn(drag.a+dx/canvas.clientWidth*1.6);
  };
  canvas.onpointercancel=()=>drag=null;
  canvas.onpointerup=e=>{
    if(drag&&!drag.moved){
      const r=canvas.getBoundingClientRect(), x=(e.clientX-r.left)*720/r.width,y=(e.clientY-r.top)*250/r.height;
      const i=hit.findIndex(([a,b,h])=>Math.abs(x-a)<78&&y>b-h-39&&y<b+44);
      if(i>=0)select(i);
    }
    drag=null;
  };
  function paint(){
    const n=nodes[selected];
    tiles.forEach((b,i)=>{
      b.dataset.tone=nodes[i].tone;b.setAttribute('aria-pressed',String(i===selected));
      b.firstChild.textContent=nodes[i].name;b.children[1].textContent=nodes[i].value;
      b.lastChild.textContent=nodes[i].badge;
    });
    panel.dataset.tone=n.tone;
    heading.textContent=n.name;
    summary.textContent=n.headline;
    note.textContent=n.note;
    readings.replaceChildren(...n.rows.map(([k,v])=>{
      const line=make('div');line.append(make('dt','',k),make('dd','',v));return line;
    }));
    detail.textContent='Open '+({servers:'Servers',storage:'Storage',network:'Network'})[n.target]+' →';
    extra.textContent=selected<2?'Gauge details':'Inspect NAS';
    draw();
  }
  function update({gauges,sections,stamp,devices,demo}){
    if(!devices)return;
    nodes=[1,0].map(i=>{
      const g=gauges[i],hot=gauges[2],group=sections[i];
      const tone=!i&&['bad','warn'].includes(hot.tone)?hot.tone:g.tone;
      return {name:i?'Network':'Hosts',value:g.value+(i?' passing':' reporting'),tone,target:group.target,
        badge:i?(g.share==null?'No sample':g.share===1?'All passed':'Check probes'):'Peak '+hot.value,
        headline:g.share==null?'No fresh sample':g.value+(i?' probes passing':' hosts reporting'),
        rows:i?group.rows.slice(0,4).map(([k,v])=>[k.replace(/^net-/,''),v]):
          [['Hottest sensor',hot.value],...group.rows.slice(0,3).map(([k,v])=>[k,v])],
        state:[g.share==null?'unknown':g.share===1?'all':'partial',i?'':hot.tone],
        note:i?'Probes test reachability. Check failed endpoints in Network.':'Reporting measures freshness. Inspect CPU, RAM and heat in Servers.'};
    }).concat(devices.map(inspectNas));
    if(!chosen){
      const critical=nodes.findIndex(n=>n.tone==='bad');
      selected=critical>=0?critical:2;
    }
    source.textContent=stamp;
    const state=nodes.map(n=>n.state);
    const base=demo?[['all',''],state[1],['met',...state[2].slice(1)],state[3]]:previous?.state;
    const delta=[];
    if(Array.isArray(base))state.forEach((values,i)=>values.forEach((v,j)=>{
      const old=base[i]?.[j];
      if(typeof old!=='string'||old===v)return;
      const label=i<2?['checks','temperature'][j]:['reserve','DSM','SMB','hardware alerts','missing checks'][j];
      delta.push(nodes[i].name+' '+label+' · '+(old||'none')+' → '+(v||'none'));
    }));
    changes.replaceChildren(make('b','',demo?'Example changes since 09:00':base?'Since '+new Date(previous.at).toLocaleString():'Since your last visit'),
      make('span','',!base?'Your first snapshot will be saved on this device.':delta.join('  •  ')||'No changes in these four groups.'));
    if(!demo&&gauges.some(g=>g.share!=null))latest={state,at:Date.now()};
    paint();
  }
  function draw(){drawLab(canvas,nodes,selected,angle,hit);}
  return {root,update,save};
}

// Project the Overview or a single dependency path with the same camera and materials.
function drawLab(canvas,nodes,selected,angle,hit){
    if(!nodes.length)return;
    const c=canvas.getContext('2d');
    if(!c)return;
    const scale=2;
    const pair=nodes.length===2;
    canvas.width=(pair?440:720)*scale;canvas.height=250*scale;c.scale(scale,scale);
    if(pair)c.translate(-140,0);
    const colors={ok:'#a7efb3',warn:'#ffc077',bad:'#ff808d',off:'#adbad2'};
    const project=(x,z,y)=>[360+x*Math.cos(angle)-z*Math.sin(angle),165+.43*(x*Math.sin(angle)+z*Math.cos(angle))-y*.9];
    function path(points,fill,stroke,width=1){
      c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
      if(fill){c.closePath();c.fillStyle=fill;c.fill();}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
    }
    const pos=pair?[[-109,0],[109,0]]:[[-255,10],[-85,0],[85,28],[255,-18]];
    for(let i=-480;i<=480;i+=24){
      path([project(i,-410,0),project(i,410,0)],null,'#547ca62b');
      path([project(-510,i,0),project(510,i,0)],null,'#547ca62b');
    }
    for(let i=1;i<pos.length;i++){
      const [x,z]=pos[i-1],[a,b]=pos[i];
      for(const d of [-6,0,6]){
        const track=[[x,z],[x+66,z],[a-66,b],[a,b]].map(([u,v])=>project(u,v+d,0));
        path(track,null,'#071321',4);path(track,null,d?'#447a9b':'#8eefff',1.7);
      }
    }
    hit.length=0;
    pos.forEach(([x,z],i)=>{
      const kind=nodes[i].kind??i;
      const [cx,cy]=project(x,z,0),accent=colors[nodes[i].tone]||'#73e5ff',h=[66,122,75,75,81][kind];
      hit.push([cx,cy,h]);
      const theta=angle+.44, cos=Math.cos(theta),sin=Math.sin(theta);
      const p=(u,v,w)=>[cx+u*cos-v*sin,cy+.43*(u*sin+v*cos)-w*.9];
      function box(a,b,y,w,d,t,front,top,side,edge='#8ac9ff45'){
        const base=[[a,b],[a+w,b],[a+w,b+d],[a,b+d]];
        const low=base.map(q=>p(...q,y)),high=base.map(q=>p(...q,y+t));
        path([low[1],low[2],high[2],high[1]],side,edge,.7);
        path([low[2],low[3],high[3],high[2]],front,edge,.7);
        path(high,top,edge,.7);
      }
      c.shadowColor=accent;c.shadowBlur=i===selected?28:9;
      box(-59,-49,-5,118,98,5,'#0a213c','#0e2539','#0b152a',accent);
      c.shadowBlur=0;
      box(-56,-46,0,112,92,4,i===selected?accent:'#24405b','#1a314a','#152b43');
      const shell=(u,v,y,w,d,t)=>box(u,v,y,w,d,t,'#1e3650','#607e9e','#102139');
      const light=(u,v,y,w,t,col)=>box(u,v,y,w,1,t,col,col,col,null);
      if(kind===0){
        for(const a of [-44,42]){
          shell(a,-25,10,4,4,71);
          light(a,-23,74,4,4,accent);
        }
        shell(-51,-30,6,102,60,28);
        box(-44,-26,34,88,52,4,'#254265','#3e6181','#182d42');
        for(let k=-31;k<=31;k+=5)path([p(k,-14,38),p(k,11,38)],null,'#132e48',1.6);
        for(let k=-43;k<=25;k+=12){
          light(k,30,13,9,9,'#071728');light(k+2,31,19,5,2,'#99eaff');
        }
        light(36,30,15,8,5,accent);
      }else if(kind===1){
        for(const a of [1,-47]){
          const count=a>0?6:8;
          shell(a,-30,6,44,60,14*count+6);
          for(let j=0;j<count;j++){
            const y=10+14*j;
            box(a+3,30,y,38,3,11,'#081426','#427498','#0e263b');
            for(let k=0;k<7;k++)light(a+6+k*3,33,y+3,1.2,5,'#345771');
            light(a+32,33,y+4,5,3,j%3?'#72caff':accent);
          }
        }
      }else if(kind===4){
        shell(-29,-19,5,58,38,5);
        shell(-7,-7,10,14,14,20);
        shell(-58,-10,24,116,16,65);
        light(-54,6,29,108,56,'#071728');
        light(-47,7,72,94,6,accent);
        for(let j=0;j<3;j++){
          light(-46,7,38+j*11,6,5,accent);
          light(-34,7,38+j*11,48+j*12,5,'#507694');
        }
      }else{
        shell(-44,-33,6,88,66,70);
        const count=Math.min(8,nodes[i].driveCount),pitch=68/count;
        if(!count)light(-38,33,12,65,56,'#132335');
        for(let k=0;k<count;k++){
          const a=-39+k*pitch;
          box(a,33,11,pitch-2,4,60,'#0c1a2b','#4a6888','#152839');
          light(a+2,37,15,pitch-6,12,'#36516c');
          for(let y=32;y<59;y+=4)light(a+3,37,y,pitch-7,1.6,'#284360');
          light(a+3,37,64,Math.min(5,pitch-6),2,'#85ccfa');
        }
        for(let k=0;k<4;k++)light(34,33,60-k*7,5,3,k? '#6f99c3':accent);
        for(let k=-21;k<22;k+=5)path([p(44,k,19),p(44,k,56)],null,'#375373',1.7);
      }
      const y=Math.max(18,cy-h*.9-(kind===0?47:29));
      c.fillStyle=accent;c.beginPath();c.arc(cx,y,4,0,Math.PI*2);c.fill();
      c.strokeStyle=accent;c.beginPath();c.arc(cx,y,i===selected?10:7,0,Math.PI*2);c.stroke();
    });
}
