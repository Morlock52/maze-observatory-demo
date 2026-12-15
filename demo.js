installLabMotion(document.querySelector('.mz-page-bars'));
const hosts=[['North','CPU 32% · RAM 62%','Root disk 42% used · 53°C'],['South','CPU 12% · RAM 33%','Root disk 28% used · 45°C'],['Studio','CPU 47% · RAM 70%','Root disk 64% used · 68°C'],['Relay','CPU 6% · RAM 38%','Root disk 21% used · 39°C']];
const probes=[['HTTP','12/12 passed','Slowest response 270 ms'],['DNS','3/4 passed','Secondary resolver timed out'],['Internet','4/4 passed','Slowest response 56 ms'],['LAN','8/8 passed','Slowest response 6 ms']];
const storage=[['Archive','68 GiB free of 2,000 GiB','32 GiB below the 100 GiB reserve'],['Studio','280 GiB free of 500 GiB','216 GiB above the 64 GiB reserve']];
const sections=[['Host measurements',hosts],['Network tests',probes],['Host temperatures',hosts],['Storage reserves',storage]].map(([label,rows],target)=>({label,rows,target,link:'View report'}));
const gauges=[
  ['Hosts reporting','4/4',1,'Sample under 3 min','ok'],
  ['Probes passing','27/28',27/28,'1 DNS timeout','warn'],
  ['Hottest sensor','68°C',68/110,'Studio','ok'],
  ['Archive used','96.6%',.966,'68 GiB free','bad']
].map(([name,value,share,note,tone])=>({name,value,share,note,tone}));
const meters=gauges.map(g=>{
  const item=document.createElement('button');
  item.className='mi-dial';item.dataset.tone=g.tone;
  item.innerHTML='<div class="mi-meter"><svg aria-hidden="true" viewBox="0 0 120 112"><defs></defs><path stroke-width="3" stroke-dasharray="1 4" d="M20 93A54 54 0 1 1 100 93"/><path stroke-width="6" opacity=".16" d="M26 87A46 46 0 1 1 94 87"/><path class="mi-line" stroke-linecap="round" pathLength="100" stroke-width="6" d="M26 87A46 46 0 1 1 94 87"/></svg><b></b></div><strong></strong><span></span>';
  item.querySelector('.mi-line').setAttribute('stroke-dasharray','100 100');
  item.querySelector('.mi-line').style.strokeDashoffset=100-g.share*100;
  for(const [tag,value] of [['b',g.value],['strong',g.name],['span',g.note]])item.querySelector(tag).textContent=value;
  document.querySelector('.mi-body').append(item);
  return item;
});
const report=document.querySelector('#records');
function navigate(i){
  const section=sections[i];
  report.hidden=false;
  report.querySelector('h2').textContent=section.label;
  report.querySelector('div').replaceChildren(...section.rows.map(parts=>{
    const row=document.createElement('div');row.className='obs-row';
    ['strong','b','span'].forEach((tag,j)=>{const n=document.createElement(tag);n.textContent=parts[j];row.append(n);});
    return row;
  }));
  report.querySelector('button').focus();report.scrollIntoView({block:'center'});
  report.querySelector('button').onclick=()=>{report.hidden=true;meters[i].focus();};
}
const lab=createObservatory({hero:document.querySelector('#mz-hero'),meters,image:'observatory.webp',navigate});
lab.route('overview');lab.update({gauges,sections,stamp:'Sample · 09:30'});
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>meters[b.dataset.open].click());
const theme=document.querySelector('#theme');
theme.onclick=()=>{theme.textContent=document.body.classList.toggle('day')?'Dark theme':'Light theme';};

const samples=[20,24,34,18,26,23,40,31,49,62,57,38,70,83,59,45,49,36,52,61,55,36,40,47];
const chart=document.createElementNS('http://www.w3.org/2000/svg','svg');
chart.setAttribute('viewBox','0 0 480 100');
chart.setAttribute('preserveAspectRatio','none');
chart.setAttribute('role','img');
chart.setAttribute('aria-label','Studio CPU usage from 03:45 to 09:30. Peak 83%. Latest 47%.');
const body=document.querySelector('.history tbody');
samples.forEach((value,i)=>{
  const time=new Date((15+i)*900000).toISOString().slice(11,16);
  const bar=document.createElementNS(chart.namespaceURI,'rect');
  for(const [name,v] of Object.entries({x:20*i+1,y:100-value,width:17,height:value,rx:2}))bar.setAttribute(name,v);
  const label=document.createElementNS(chart.namespaceURI,'title');
  label.textContent=time+' · '+value+'%';
  bar.append(label);chart.append(bar);
  const row=body.insertRow();
  row.insertCell().textContent=time;
  row.insertCell().textContent=value+'%';
});
document.querySelector('.mf-visual').append(chart);
