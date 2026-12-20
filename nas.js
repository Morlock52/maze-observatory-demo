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
    row('RAID',hardware?.raid||'Unknown',hardware?.raidTone);
    if(!hardware&&report?.smart)row('Drive SMART',report.smart,report.smartTone);
    else row('Drives',hardware?.drives||'Unknown',hardware?.driveTone);
    row('System · fan · power',hardware?.system||'Unknown',hardware?.systemTone);
    card.append(head,space,bar,used,gap,list);
    if(report){
      const volume=el('div','nas-volume',report.volume);
      volume.dataset.tone=report.tone;
      card.append(volume,el('div','nas-note',report.note));
    }
    if(!hardware)card.append(el('div','nas-note','No SNMP report. Check '+(report?'RAID':'RAID and drives')+' in DSM Storage Manager.'));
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
  if(refocus)link.focus({preventScroll:true});
}
