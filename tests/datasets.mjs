import assert from 'node:assert/strict';
const base='http://127.0.0.1:8127/api.php?action=';
const cookies=new Map();
async function request(action,token,body,status=200){
    const r=await fetch(base+action,{method:body?'POST':'GET',headers:{Cookie:[...cookies.values()].join('; '),'X-Token':token||''},body:JSON.stringify(body)});
    for(const line of r.headers.getSetCookie())cookies.set(line.split('=')[0],line.split(';')[0]);
    assert.equal(r.status,status);
    return r.json();
}
const {token}=await request('init');
const id='openai/gsm8k';
await request('datasetSave&id='+id,'bad',{note:'x'},400);
for(const action of ['save','remove','datasetSave','datasetRemove']){
    await request(action+'&id='+id,token,{},401);
}
await request('register',token,{name:crypto.randomUUID().slice(0,15),password:crypto.randomUUID()});
await request('datasetSave&id=../bad',token,{},400);
await request('datasetSave&id='+id,token,{note:'Türkçe deneme'});
const state=await request('init');
assert.equal(state.datasets[id].note,'Türkçe deneme');
assert.equal(state.saved[id],undefined);
await request('datasetRemove&id='+id,token,{});
assert.equal((await request('init')).datasets[id],undefined);
console.log('OK: dataset notes, validation, CSRF, removal');
