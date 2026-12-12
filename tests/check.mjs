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
await call('register',auth);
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
assert.equal(Object.keys((await call('init')).saved).length,0);
await call('logout',{});
token=(await call('init')).token;
await call('login',auth);
assert.equal((await call('init')).saved[id].rating,5);
token='invalid';
await call('remove&id='+id,{},400);
token=(await call('init')).token;
assert.equal((await call('init')).saved[id].rating,5);
await call('remove&id='+id,{});
assert.equal(Object.keys((await call('init')).saved).length,0);
console.log('OK: session, accounts, filter, note, isolation, CSRF, delete');
