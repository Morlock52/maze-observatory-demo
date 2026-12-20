// Share capacities are GiB. Hardware and network checks are independent of capacity.
function renderNas(root,devices,stamp,page){
  root.hidden=page!=='overview'&&page!=='storage';
  if(root.hidden)return;
  const finite=Number.isFinite;
  const number=(n,d=1)=>n.toLocaleString('en-US',{maximumFractionDigits:d});
  const size=n=>number(n)+' GiB';
  function el(tag,cls,text){
    const item=document.createElement(tag);
    if(cls)item.className=cls;
    if(text!=null)item.textContent=text;
    return item;
  }
  const opened=new Set(Array.from(root.querySelectorAll('.nas-disks[open]'),d=>d.closest('article').querySelector('h3').textContent));
  const focused=document.activeElement.closest?.('.nas-card')?.querySelector('h3')?.textContent;
  const top=el('div','nas-top'), grid=el('div','nas-grid');
  const link=el('a','',page==='storage'?'Fix it →':'Storage →');
  link.href=page==='storage'?'#fix-it':'#storage';
  top.append(el('h2','','NAS storage'),el('span','',stamp),link);
  for(const {name,total,free,reserve,api,smb,tls,hardware,trend,report} of devices){
    const card=el('article','nas-card'), head=el('div','nas-head');
    const valid=finite(total)&&total>0&&finite(free)&&free>=0&&free<=total;
    const margin=valid&&finite(reserve)&&reserve>=0?free-reserve:null;
    const tone=!valid?'':free===0||margin<0?'bad':margin==null?'':free/total<.08?'warn':'ok';
    const state=!valid?'Space unknown':free===0?'Full':margin==null?'Reserve unknown':margin<0?'Below reserve':tone==='warn'?'Low space':'Reserve met';
    card.dataset.capacity=tone;
    const icon=el('span','nas-unit');
    icon.setAttribute('aria-hidden','true');
    icon.innerHTML='<svg viewBox="0 0 60 48" fill="none" stroke="currentColor" stroke-linejoin="round"><path fill="currentColor" fill-opacity=".2" d="M3 11 17 3h39l-13 8z"/><path fill="currentColor" fill-opacity=".08" d="M43 11 56 3v33l-13 8z"/><rect x="3" y="11" width="40" height="33" rx="3"/><path stroke-width="2" d="M10 20h26M10 28h26M10 36h26"/><path stroke-width="3" d="M10 20h4M10 28h4M10 36h4"/></svg>';
    head.append(icon,el('h3','',name),el('b','nas-state',state));
    const space=el('div','nas-space'),bar=el('div','nas-track');
    const pct=valid?(1-free/total)*100:null;
    space.append(el('strong','',valid?size(free)+' free':'Free space unavailable'),
      el('span','',valid?number(pct)+'% used':'Check storage metrics'));
    bar.setAttribute('aria-hidden','true');
    if(valid){
      const fill=el('i');
      fill.style.width=pct+'%';
      bar.append(fill);
      if(margin!=null&&reserve<=total){
        const marker=el('span');
        marker.style.left=(100-reserve/total*100)+'%';
        bar.append(marker);
      }
    }
    const used=el('div','nas-used',valid?size(total-free)+' used of '+size(total):'Total capacity unavailable');
    const gap=el('div','nas-margin',margin==null?'Reserve unavailable':size(reserve)+' reserve · '+(margin===0?'at limit':size(Math.abs(margin))+(margin<0?' short':' above')));
    const list=el('dl','nas-checks');
    function row(label,value,tone){
      const item=el('div'),valueEl=el('dd','',value);
      if(tone)valueEl.dataset.tone=tone;
      item.append(el('dt','',label),valueEl);
      list.append(item);
    }
    for(const [label,p] of [['DSM web',api],['SMB port',smb]]){
      const ms=p?.ok&&finite(p.ms)?' · '+number(p.ms)+' ms':'';
      row(label,p?.ok?'Up'+ms:p?.ok===false?'Down':'Unknown',p?.ok?'ok':p?.ok===false?'bad':'');
    }
    row('DSM certificate',!finite(tls)?'Unknown':tls<=0?'Expired':tls<1?'< 1 day left':Math.floor(tls)+(tls<2?' day left':' days left'),finite(tls)&&tls<21?'warn':'');
    const hw=hardware?.up===1?hardware:null;
    const temp=n=>finite(n)?number(n)+' °C':'Unknown';
    const names=obj=>Object.keys(obj||{}).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
    const arrays=names(hw?.arrays);
    const raidLabels=['','Normal','Repairing','Migrating','Expanding','Deleting','Creating','Syncing','Checking parity','Assembling','Cancelling','Degraded','Crashed or read-only','Scrubbing','Creating volume','Removing volume','Adding cache','Removing cache','Resuming expansion','Converting pool','Migrating SHR'];
    const raidCodes=arrays.map(id=>hw.arrays[id].raidStatus);
    const failed=raidCodes.some(code=>code===11||code===12);
    const normal=arrays.length&&raidCodes.every(code=>code===1);
    row('RAID',!arrays.length?'Unknown':failed?'Fault':normal?'Normal':'Check details',failed?'bad':normal?'ok':'');
    const disks=hw?.drives||report?.drives,ids=names(disks);
    const hot=ids.map(id=>disks[id].diskTemperature).filter(finite);
    const peak=hot.length?Math.max(...hot):null;
    const issue=ids.some(id=>{
      const d=disks[id];
      return d.diskStatus>=4||d.diskHealthStatus>=2||d.diskBadSector>0||['Warning','Critical','Failing'].includes(d.smart);
    });
    if(!hw?.drives&&report?.smart)row('Drive SMART',report.smart,report.smartTone);
    else row('Drives',issue?'Check drives':ids.length?ids.length+' reporting':'Unknown',issue?'bad':'');
    row('Hottest drive',temp(peak),peak>=50?'warn':'');
    for(const [label,value] of [['System',hw?.systemStatus],['Cooling fan',hw?.systemFanStatus],['Power',hw?.powerStatus]]){
      row(label,value===1?'Normal':value===2?'Fault':'Unknown',value===2?'bad':'');
    }
    row('System temperature',temp(hw?.temperature??report?.temperature));
    card.append(head,space,bar,used,gap,list);
    if(arrays.length||ids.length){
      const details=el('details','nas-disks');
      details.open=opened.has(name);
      details.append(el('summary','',(arrays.length?'RAID and drives':'Drive readings')+' · '+(hw?.drives?'SNMP':arrays.length?'SNMP + Home Assistant':'Home Assistant')));
      const add=(id,state,reading,tone)=>{
        const line=el('div','nas-disk');
        line.dataset.tone=tone;
        line.append(el('b','',id),el('span','',state),el('strong','',reading));
        details.append(line);
      };
      for(const id of arrays){
        const code=hw.arrays[id].raidStatus;
        add(id,raidLabels[code]||'Unknown','RAID',code===11||code===12?'bad':code===1?'':'warn');
      }
      for(const id of ids){
        const d=disks[id];
        const status=['','Normal','Initialized','Not initialized','Partition failure','Crashed'][d.diskStatus];
        const health=['','Normal','Warning','Critical','Failing'][d.diskHealthStatus];
        const parts=d.smart?['SMART '+d.smart]:[status||'Status unknown','Health '+(health||'unknown')];
        if(d.diskBadSector>0)parts.push(d.diskBadSector+' bad sectors');
        const bad=d.diskStatus>=4||d.diskHealthStatus>=3||['Critical','Failing'].includes(d.smart);
        const warn=d.diskTemperature>=50||d.diskBadSector>0||d.diskHealthStatus===2||d.smart==='Warning';
        add(id,parts.join(' · '),temp(d.diskTemperature),bad?'bad':warn?'warn':'');
      }
      card.append(details);
    }
    if(report){
      const volume=el('div','nas-volume',report.volume);
      volume.dataset.tone=report.tone;
      card.append(volume,el('div','nas-note',report.note));
    }
    if(!hw)card.append(el('div','nas-note',(hardware?.up===0?'SNMP check failed. ':'No current SNMP report. ')+
      'Check RAID and drives in DSM Storage Manager.'));
    else if(!arrays.length||!hw.drives||!ids.length||hot.length!==ids.length||ids.some(id=>!finite(disks[id].diskHealthStatus)||!finite(disks[id].diskStatus))||[hw.systemStatus,hw.systemFanStatus,hw.powerStatus,hw.temperature].some(v=>!finite(v)))
      card.append(el('div','nas-note','Partial SNMP report. Check missing readings in DSM.'));
    const rate=trend?.rate,days=trend?.days;
    let forecast='Routine growth unavailable';
    const remaining=days>365?'≈ '+number(days/365)+' years':days<1?'< 1 day':days===1?'1 day':number(Math.ceil(days))+' days';
    if(finite(rate))forecast=number(Math.abs(rate),3)+' GiB/day '+(rate<0?'freed':'used')+' · '+
      (finite(days)&&days>=0?remaining+' to full':'No reliable fill date');
    card.append(el('div','nas-trend',forecast));
    grid.append(card);
  }
  const refocus=root.querySelector('a')===document.activeElement;
  root.replaceChildren(top,grid,el('div','nas-key','The line marks the minimum free space to keep on each share. Forecasts use routine growth over seven days.'));
  if(focused)Array.from(grid.children).find(c=>c.querySelector('h3').textContent===focused)?.querySelector('summary')?.focus({preventScroll:true});
  if(refocus)link.focus({preventScroll:true});
}
