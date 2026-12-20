// Self-contained fictional lab. The same measurements drive the cards, dialogs and reports.
const directory = {
  Operations: ['Overview','Fix it','Ops','Everyday','Wall'],
  Security: ['Defense','Access & Threat Monitoring'],
  Applications: ['Apps','Marquee','Watch','Live TV','Photos','Books','Games'],
  Workspace: ['Home','Automation','Productivity','Remote'],
  Infrastructure: ['Network','Containers','Servers','Storage','Service Reliability & Recovery']
};
const access='access-&-threat-monitoring', recovery='service-reliability-&-recovery';
const pages=Object.entries(directory).flatMap(([group,names])=>names.map(name=>({
  group,name,id:name.toLowerCase().replaceAll(' ','-')
})));
const names=Object.fromEntries(pages.map(p=>[p.id,p.name]));
const hosts=[
  ['North','32% CPU','62% RAM · 42% disk used · 53°C'],
  ['South','12% CPU','33% RAM · 28% disk used · 45°C'],
  ['Studio','47% CPU','70% RAM · 64% disk used · 68°C'],
  ['Relay','6% CPU','38% RAM · 21% disk used · 39°C']
];
const probes=[
  ['Web','12/12','Slowest response 270 ms'],
  ['DNS','3/4','Secondary resolver timed out','warn'],
  ['Local ping','8/8','Slowest response 6 ms'],
  ['Internet ping','4/4','Slowest response 56 ms']
];
const nasDevices=[
  {name:'Archive',total:2000,free:68,reserve:100,api:{ok:true,ms:42},smb:{ok:true,ms:8},tls:62,
   report:{volume:'Volume 1 needs attention · 4 of 4 SMART checks normal',tone:'warn',note:'Below reserve. Review Archive capacity in Fix it.'},
   hardware:{up:1,temperature:43,systemStatus:1,systemFanStatus:1,powerStatus:1,
     arrays:{'Pool 1':{raidStatus:1},'Volume 1':{raidStatus:1}},
     drives:Object.fromEntries([36,39,38,37].map((diskTemperature,i)=>['Drive '+(i+1),{diskStatus:1,diskHealthStatus:1,diskTemperature}]))},trend:{rate:2,days:34}},
  {name:'Vault',total:2000,free:960,reserve:200,api:{ok:true,ms:31},smb:{ok:true,ms:6},tls:76,
   report:{volume:'Volume 1 normal · 6 of 6 SMART checks normal',tone:'ok',note:'Keep at least 200 GiB free for scheduled imports.'},
   hardware:{up:1,temperature:40,systemStatus:1,systemFanStatus:1,powerStatus:1,
     arrays:{'Pool 1':{raidStatus:1},'Volume 1':{raidStatus:1}},
     drives:Object.fromEntries([33,34,36,34,35,33].map((diskTemperature,i)=>['Drive '+(i+1),{diskStatus:1,diskHealthStatus:1,diskTemperature}]))},trend:{rate:4,days:240}}
];
const volumes=[
  ['Archive','96.6%','68 of 2,000 GiB free · 100 GiB reserve','bad'],
  ['Studio','64%','180 of 500 GiB free · 64 GiB reserve'],
  ['Vault','52%','960 of 2,000 GiB free · 200 GiB reserve']
];
const issues=[
  ['Archive capacity','32 GiB below reserve','Two signals point to the same volume. Check export sizes and verify a restore before clearing any files.','bad','storage'],
  ['DNS timeout','1 of 4 checks failed','Only the secondary resolver timed out. Compare its response with the primary before changing any settings.','warn','network']
];
const collectors=[
  ['Host metrics','4/4','One exporter per host'],['Container metrics','4/4','All four runtimes sampled'],
  ['Log collectors','3/3','Newest batch 18 seconds ago'],['CrowdSec','2/2','Two decision feeds reporting']
];
const defense=[
  collectors[3],['Web parse errors','0.3%','3 of 1,000 log entries unreadable in the last hour'],
  ['DNS blocked','14%','280 of 2,000 requests filtered today'],['Edge health','100%','10 of 10 gateway checks passed']
];
const routes=[
  ['User redirects','8/8','All signed-out requests reached sign-in'],
  ['Admin redirects','3/3','All admin routes required sign-in'],
  ['Policy recorded','11/11','Access rules assigned to every route'],
  ['TLS over 21 days','11/11','First certificate expires in 38 days']
];
const reliability=[
  ['Targets reporting','13/13','All monitoring sources sampled'],
  ['Witnesses up','3/3','Observers agree on the active node'],routes[3],
  ['Restore tests','3/3','All restored archives passed checksum tests']
];
const blocks=[
  ['Gallery · 09:19','Rate limit','Repeated sign-in attempts · temporary hold'],
  ['Reader · 09:07','Request blocked','Unexpected form content · review rule match'],
  ['Cinema · 08:53','Request blocked','Unrecognized client · no session opened']
].map(row=>[...row,'info']);
const jobs=[
  ['Metrics',6,246],['Logbook',3,182],['Probe',2,91],['Catalog',5,372],['Transcode',34,874],
  ['Indexer',4,306],['Stream',9,514],['Marquee',7,512],['Guide',1,180],['Reader',2,91],
  ['Gateway',3,128],['Sync',6,285],['Photo worker',9,700],['Requests',2,142],['Calendar',1,64],
  ['Nightly export',0,0],['Thumbnail rebuild',0,0]
];
const containers=jobs.map(([name,cpu,ram],i)=>[name,cpu?cpu+'% CPU':'Scheduled',cpu?ram+' MiB · '+hosts[i%4][0]:'Last run completed · exit 0',cpu?'ok':'off']);
const workerStats=[['cAdvisor','4/4','All runtimes reporting'],['Studio CPU','47%','Five-minute average'],['Studio RAM','70%','Working set'],['Marquee RAM','50%','512 MiB of 1,024 MiB']];
const summary=[['Hosts reporting','4/4','All sampled within 3 minutes'],['Probes passing','27/28','1 DNS timeout','warn'],['Hottest sensor','68°C','Studio'],['Archive used','96.6%','68 GiB free','bad']];
const reserves=['Reserve met','2/3','Archive is below its reserve','bad'];
const hostLoad=[summary[0],['Highest CPU · 5 min','47%','Studio'],['Highest RAM use','70%','Studio'],summary[2]];
const forecast=[
  ['Archive','34 days','2 GiB/day · reserve already breached','bad'],
  ['Studio','90 days','2 GiB/day · 58 days to reserve'],
  ['Vault','240 days','4 GiB/day · 190 days to reserve']
];
// Metric, supporting rows, destination, optional scale for temperatures.
const instruments={
  overview:['Lab at a glance',[summary[0],hosts,'servers'],[summary[1],probes,'network'],[summary[2],hosts,'servers',110],[summary[3],volumes,'storage']],
  ops:['Monitoring coverage',...collectors.map((m,i)=>[m,collectors,['servers','containers',recovery,'defense'][i]])],
  defense:['Detection and filtering',...defense.map(m=>[m,defense,access])],
  [access]:['Pocket ID and access checks',...routes.map(m=>[m,routes,'defense'])],
  [recovery]:['Service checks and failover',...reliability.map(m=>[m,reliability,'ops'])],
  network:['Network checks',...probes.map(m=>[m,probes,recovery])],
  containers:['Container resources',...workerStats.map(m=>[m,workerStats,'servers'])],
  servers:['Host pressure',...hostLoad.map(m=>[m,hosts,'containers',m===summary[2]?110:100])],
  storage:['Capacity and reserves',...volumes.map(([n,v,d,t])=>[[n+' used',v,d.split(' · ')[0],t],volumes,'fix-it']),[reserves,volumes,'fix-it']]
};

// Each group contains a service name, latest reading, explanation, optional severity and related page.
const groups={
  overview:{'Network & edge':probes,'Hosts & storage':[...hosts,...volumes],'Stack health':collectors,'Recovery':reliability},
  'fix-it':{'Open incidents':issues,'Recovery history':[['Gateway check','09:18','Recovered after one retry','info'],['Preview queue','08:35','All waiting thumbnails processed','info']]},
  ops:{'Monitoring sources':collectors,'Log delivery':[['Gateway','18 s ago','Newest access event'],['Studio','24 s ago','Newest application event'],['Relay','31 s ago','Newest routing event']],'Background workers':containers.slice(-4)},
  everyday:{'Everyday tools':[['Cinema','2 streams','Resume a movie or check playback','ok','watch'],['Album','84 collections','Browse the photo library','ok','photos'],['Bookshelf','312 books','Pick up a saved title','ok','books'],['Planner','4 tasks','Review today’s work','ok','productivity']],'Household':[['Home panel','12 devices','Review rooms and sensors','ok','home'],['Schedules','6 enabled','Review upcoming jobs','ok','automation']]},
  wall:{'Lab wall':[...summary,...issues]},
  defense:{'Security sensors':defense,'Recent blocks':blocks,'Configuration backups':[['Gateway','Verified','Restore matched the saved configuration'],['Identity','Verified','Test sign-in succeeded after restore']]},
  [access]:{'Access policies':routes,'Recent blocks':blocks,'Permission review':[['Guest access','0 grants','No guest access outstanding'],['Operators','2 grants','Both reviewed this week'],['Public services','3 routes','Read-only previews allowed']]},
  apps:{'Watch & listen':[['Cinema','2 streams','One local and one remote','ok','watch'],['Airwave','18 channels','All guide entries available','ok','live-tv'],['Marquee','3 requests','Follow the media queue','ok','marquee']],'Libraries':[['Album','84 collections','All originals indexed','ok','photos'],['Reader','312 titles','All metadata present','ok','books'],['Arcade','4 players','One game in progress','ok','games']],'Home & productivity':[['Planner','4 tasks','Due today','ok','productivity'],['Studio desk','1 session','View remote access','ok','remote']]},
  marquee:{'Media requests':[['Moonlit Harbor','Ready','Available in Cinema','ok','watch'],['Ice Garden','Encoding','64% complete · 11 minutes left'],['The Last Kite','Queued','Waiting for an encoder']],'Background workers':containers.slice(3,6)},
  watch:{'Watch':[['Cinema','2 streams','16 Mbps combined · no buffering'],['Listening room','1 listener','Direct audio playback'],['Library','486 films','Last scan finished at 09:22']],'Coming up':[['Moonlit Harbor','Tonight','Feature film · 106 minutes'],['Cloud Islands','Tomorrow','Episode 4 · 48 minutes']]},
  'live-tv':{'Live TV':[['Airwave','18 channels','All channels have guide data'],['Tuner pool','1 of 3 busy','Two tuners available'],['Recording','42 min','Nature journal · 18 minutes left']],'Schedule':[['Coastline','11:00','One tuner reserved for 45 minutes'],['Night sky','20:30','One tuner reserved for 60 minutes']]},
  photos:{'Photo library':[['Album','84 collections','12,480 photos indexed'],['Imports','16 photos','Added in the last day'],['Previews','100%','All thumbnails generated']],'Protection':[['Originals','Verified','Vault copy checked this morning','ok',recovery],['Sharing','2 links','Both expire in five days']]},
  books:{'Bookshelf':[['Reader','312 books','All titles indexed'],['Audiobooks','64 titles','Chapters available offline']],'Continue reading':[['The Glass Coast','68%','Chapter 12 · synchronized'],['Atlas of Clouds','32%','Chapter 5 · synchronized']]},
  games:{'Game servers':[['Orbital','4 of 12','Players online · 22 ms latency'],['Grove','0 of 8','Ready for players']],'World saves':[['Orbital backup','09:15','Save verified · 406 MiB'],['Grove backup','08:00','Save verified · 92 MiB']]},
  home:{'Rooms':[['Kitchen','21°C','Humidity 42% · three devices'],['Workshop','19°C','Humidity 47% · five devices'],['Garden','14°C','Humidity 64% · four devices']],'Home controls':[['Bridge','12/12','All devices responding'],['Schedules','6 enabled','Next scene at sunset','ok','automation']]},
  automation:{'Scheduled runs':[['Light scenes','4 enabled','Next scene at sunset'],['Garden timer','1 enabled','Next watering at 18:00'],['Photo import','1 enabled','Next scan at 10:00']],'Recent runs':[['Morning lights','06:30','Four lights updated'],['Album scan','09:00','16 new items indexed','ok','photos']]},
  productivity:{'Workspace':[['Planner','4 tasks','Due today · none overdue'],['Notes','126 pages','All edits synchronized'],['File sync','3 devices','No pending uploads']],'Calendar':[['Studio review','11:30','30 minutes reserved'],['Design session','15:00','60 minutes reserved']]},
  remote:{'Remote desktops':[['Studio','Connected','One active desktop · 24 ms round trip'],['North','Ready','No active connections']],'Completed sessions':[['Design desk','38 min','Ended at 09:12'],['Workshop desk','12 min','Ended at 08:04']]},
  network:{'Network checks':probes,'Internet connection':[['Download','82 Mbps','Incoming traffic · 500 Mbps link'],['Upload','14 Mbps','Outgoing traffic · 100 Mbps link'],['Latency','18 ms','Median of the last five probes']],'Resolvers':[['Primary','11 ms','Successful lookup'],['Secondary','Timeout','See the grouped DNS warning','warn','fix-it']]},
  containers:{'Monitoring':containers.slice(0,3),'Media':containers.slice(3,9),'Infrastructure':containers.slice(9,15),'Scheduled jobs':containers.slice(15)},
  servers:{'All hosts':hosts,'Monitoring sources':collectors,'Power':[['Battery','94%','Estimated runtime 42 minutes'],['Load','218 W','Combined draw across four hosts']]},
  storage:{'Free space by volume':volumes,'Days until full':forecast,'Largest folders on Archive':[['Films','1,020 GiB','Review verified duplicates first','info'],['Captures','590 GiB','Inspect completed exports','info'],['Projects','322 GiB','Keep active work in place','info']],'Cleanup history':[['Preview cache','12 GiB','Measured gain yesterday','info'],['Staging','8 GiB','Temporary exports cleared last week','info']]},
  [recovery]:{'Service reliability':reliability,'Failover readiness':[['Mode','Manual','Operator approval required'],['Standby','Ready','Replication lag 7 seconds'],['Snapshot','16 min old','Next snapshot at 09:44']],'Test restores':[['Configuration','06:15','Checksum matched'],['Library','07:00','Checksum matched'],['Projects','08:30','Checksum matched']]}
};

// Twenty-four quarter-hour readings per series, ending at 09:30.
const trends={
  overview:['Studio CPU','%', [20,24,34,18,26,23,40,31,49,62,57,38,70,83,59,45,49,36,52,61,55,36,40,47]],
  'fix-it':['Homepage response time','ms',[42,39,38,43,46,50,53,82,67,47,35,47,47,42,46,52,60,62,54,49,58,45,42,41]],
  ops:['Reporting targets','targets',[12,12,13,13,13,13,13,12,12,12,13,13,13,13,13,13,13,13,13,13,13,13,13,13]],
  everyday:['Shortcut opens','opens',[0,0,0,0,1,0,0,0,0,0,0,2,3,0,1,0,3,5,2,4,5,3,2,1]],
  wall:['Lab power draw','W',[148,139,136,149,155,151,152,144,137,148,143,155,195,226,215,200,190,203,183,189,202,218,224,218]],
  defense:['DNS requests blocked','%',[12,8,7,13,22,7,7,10,14,15,11,22,24,17,12,11,8,10,13,16,11,19,17,14]],
  [access]:['Successful sign-ins','sign-ins',[0,0,0,0,0,1,0,0,0,0,0,1,1,3,1,2,3,2,4,5,1,2,1,3]],
  apps:['Application requests','requests',[14,11,12,23,41,45,39,25,32,22,18,48,60,88,74,73,64,76,56,51,70,62,66,82]],
  marquee:['Items awaiting encoding','items',[4,4,3,2,2,1,0,0,0,0,2,2,3,4,4,2,1,1,0,0,1,2,2,1]],
  watch:['Active streams','streams',[1,1,1,0,0,0,0,0,0,0,0,0,1,1,2,1,1,3,2,2,1,1,2,2]],
  'live-tv':['Tuners in use','tuners',[0,0,0,0,1,1,1,1,0,0,0,0,0,1,1,1,2,2,1,1,0,1,1,1]],
  photos:['Photos indexed','photos',[0,0,0,0,0,3,5,0,0,0,0,0,0,0,0,0,2,3,1,0,1,1,0,0]],
  books:['Reading time','min',[0,0,0,0,0,0,0,0,0,0,0,4,15,11,0,0,3,14,15,3,0,0,2,8]],
  games:['Players online','players',[2,1,1,1,1,1,0,0,0,0,0,0,1,1,1,2,2,3,2,3,5,6,5,4]],
  home:['Workshop temperature','°C',[16,16,16,16,15,15,16,16,16,15,15,16,17,18,19,19,20,21,21,20,20,19,19,19]],
  automation:['Completed actions','actions',[0,0,0,1,0,1,0,0,0,0,1,4,0,2,0,1,0,3,0,2,3,1,0,1]],
  productivity:['Edits synchronized','edits',[0,0,0,0,0,0,0,0,0,0,0,0,1,3,4,1,2,0,0,3,7,6,3,2]],
  remote:['Desktop round trip','ms',[33,32,28,25,28,32,34,29,22,19,23,39,28,26,27,24,21,29,35,32,29,26,22,24]],
  network:['Incoming traffic','Mbps',[12,22,15,11,27,16,21,15,54,66,35,27,45,54,72,68,89,86,120,97,94,67,72,82]],
  containers:['Transcode CPU','%',[2,2,3,2,3,5,1,2,0,0,0,0,33,57,46,48,52,35,24,26,44,52,31,34]],
  servers:['Studio memory used','%',[54,53,52,53,51,49,52,50,50,49,57,69,72,79,76,75,67,66,64,65,68,71,70,70]],
  storage:['Archive free space','GiB',[74,74,74,73,73,73,73,72,72,72,71,71,71,70,70,69,69,69,68,68,68,68,68,68]],
  [recovery]:['Web checks passing','%',[100,100,100,100,100,100,100,100,100,100,100,100,100,100,100,100,100,100,100,100,100,100,98,100]]
};
const guidance={
  overview:'Counts cover the checks below. A failed probe and a low storage reserve each open one incident. Select the model or a dial to examine the readings.',
  'fix-it':'Three signals describe two incidents. Capacity and reserve warnings share a single storage cause. Review the evidence before acting.',
  network:'Compare local and internet pings before blaming the connection. The resolver timeout affects name lookups even though the internet responds.',
  storage:'Forecasts divide free space by the last seven days of routine growth, excluding bulk imports. A reserve breach can happen before a disk fills.',
  containers:'CPU is a share of one core. Memory is the working set. A scheduled job with a successful exit is expected to stop.',
  servers:'CPU is averaged over five minutes. Check memory and temperature together before moving a workload.',
  defense:'Blocks are enforcement events. A high block count alone does not mean a service is down.',
  [access]:'Check whether each route requires the expected sign-in. Match a blocked request to its application and time.',
  [recovery]:'Reporting confirms monitoring coverage. A test restore and its checksum establish whether a backup is usable.',
  ops:'An available metrics collector can still report a failed service. Check the last log arrival separately.',
  remote:'Active connections are separate from the durations of completed sessions.'
};

const feeds=[
  ['Download','Mbps',trends.network[2]],
  ['Upload','Mbps',[3,2,2,1,4,6,3,3,4,6,8,6,3,7,12,8,5,3,6,10,9,14,12,14]],
  ['Internet ping','ms',[26,27,25,26,23,19,18,20,21,22,23,25,30,24,26,27,23,21,23,22,20,18,17,18]],
  ['Local ping','ms',[2,2,3,3,4,2,3,3,3,1,2,2,3,4,5,4,3,4,4,3,3,3,5,6]],
  ['Primary DNS','ms',[9,11,12,9,13,14,11,9,11,14,19,15,11,10,9,14,12,10,11,10,12,14,12,11]]
];
