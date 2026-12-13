import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const cookies=new Map();
let token;
async function call(action, body, status=200){
    const response=await fetch('http://127.0.0.1:8127/api.php?action='+action,{
        headers:{Cookie:[...cookies.values()].join('; '),'X-Token':token||''},
        method:body?'POST':'GET',body:JSON.stringify(body)
    });
    for(const c of response.headers.getSetCookie())cookies.set(c.split('=')[0],c.split(';')[0]);
    const data=await response.json();
    assert.equal(response.status,status,data.error);
    return data;
}
token=(await call('init')).token;
assert.equal((await call('init')).token,token);
const auth={name:randomUUID().slice(0,15),password:randomUUID()};
const pair={kind:'model',ids:['org/a','org/b'],demo:true,note:'Model notum'};
await call('comparisonSave',pair,401);
await call('comparisonRemove',pair,401);
await call('register',auth);
await call('comparisonSave',{...pair,ids:['org/a','org/a']},400);
await call('comparisonSave',{...pair,ids:['org/a','../invalid']},400);
await call('comparisonSave',pair);
const comparisons=await call('comparisonSave',{...pair,note:'Güncel not'});
assert.equal(Object.keys(comparisons).length,1);
const datasets={kind:'dataset',ids:['org/a','org/b','org/c'],note:'Veri notum'};
await call('comparisonSave',datasets);
const second={...auth,name:randomUUID().slice(0,14)};
const list=(await call('models&demo=1&q=whisper&lang=tr')).items;
assert.equal(list.length,2);
const id=list[0].id;
await call('save&id='+id,{note:'İlk kayıt'});
await call('save&id='+id,{note:'İkinci',rating:5});
assert.equal((await call('init')).saved[id].note,'İkinci');
await call('logout',{});
token=(await call('init')).token;
await call('register',second);
assert.equal(Object.keys((await call('init')).comparisons).length,0);
assert.equal(Object.keys((await call('init')).saved).length,0);
await call('logout',{});
token=(await call('init')).token;
await call('login',auth);
const restored=Object.values((await call('init')).comparisons);
assert.deepEqual(restored.map(c=>c.note),['Güncel not','Veri notum']);
assert.deepEqual(restored[1].ids,datasets.ids);
await call('comparisonRemove',pair);
assert.equal(Object.values((await call('init')).comparisons)[0].note,datasets.note);
assert.equal((await call('init')).saved[id].rating,5);
token='invalid';
await call('remove&id='+id,{},400);
token=(await call('init')).token;
assert.equal((await call('init')).saved[id].rating,5);
await call('remove&id='+id,{});
assert.equal(Object.keys((await call('init')).saved).length,0);
console.log('OK: session, accounts, filter, note, isolation, CSRF, delete');
