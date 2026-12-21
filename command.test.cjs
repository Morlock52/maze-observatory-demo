const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const assert=require('node:assert/strict');
const {inspectNas,nasDevices}=runInNewContext(['data.js','command.js'].map(f=>readFileSync(__dirname+'/'+f,'utf8')).join('\n')+'\n;({inspectNas,nasDevices})');
const [low,ok]=nasDevices;
assert.equal(inspectNas(low).headline,'32 GiB below reserve');
assert.equal(inspectNas(low).tone,'bad');
assert.equal(inspectNas(ok).tone,'ok');
const absent={...ok,hardware:null,report:null};
assert.equal(inspectNas(absent).tone,'off');
assert.equal(inspectNas(absent).missing.length,7);
assert.equal(inspectNas({...absent,api:{ok:false}}).headline,'Probe failed');
assert.equal(inspectNas({...absent,report:{temperature:40,drives:{a:{smart:'Normal',diskTemperature:32}}}}).missing.length,4);
assert.equal(inspectNas({...ok,hardware:{...ok.hardware,up:0}}).missing.length,7);
assert.equal(inspectNas({...ok,hardware:{...ok.hardware,arrays:{array:{raidStatus:11}}}}).tone,'bad');
for(const key of ['systemStatus','powerStatus','systemFanStatus']){
  assert.equal(inspectNas({...ok,hardware:{...ok.hardware,[key]:2}}).tone,'bad');
  assert.equal(inspectNas({...ok,hardware:{...ok.hardware,[key]:0}}).missing.length,1);
}
assert.equal(inspectNas({...ok,hardware:{...ok.hardware,drives:{a:{diskHealthStatus:3}}}}).tone,'bad');
assert.equal(inspectNas({...ok,free:null}).headline,'Reserve unknown');
assert.equal(inspectNas({...ok,free:ok.reserve}).headline,'At reserve');
console.log('Capacity, service checks, hardware faults and incomplete reports passed');
