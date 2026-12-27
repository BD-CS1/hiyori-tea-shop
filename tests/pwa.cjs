'use strict';
// Run from the repository root with Node 20+. No live network or browser storage.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const read = file => fs.readFileSync('docs/' + file);
const sw = read('sw.js').toString();
const manifest = JSON.parse(read('manifest.webmanifest'));
const html = read('index.html').toString();
assert.equal(manifest.display, 'standalone');
assert.match(html, /rel="manifest" href="\.\/manifest\.webmanifest"/);
assert.match(html, /rel="apple-touch-icon" sizes="180x180"/);
assert.match(html, /src="pwa.js"/);
assert.ok(manifest.icons.some(icon => icon.purpose === 'maskable'));
for (const n of [192, 512]) assert.ok(manifest.icons.some(icon => icon.sizes === n+'x'+n && icon.purpose === 'any'));
for (const icon of [...manifest.icons, {src:'icons/apple-touch-icon.png', sizes:'180x180'}]) {
  const png = read(icon.src);
  assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20), icon.sizes);
}

async function test(scope) {
  const base = new URL('manifest.webmanifest', scope);
  for (const k of ['start_url','scope']) assert.equal(new URL(manifest[k], base).href, scope);
  const handlers = {};
  let claimed = false;
  const self = {registration:{scope}, clients:{claim(){claimed=true}},
    addEventListener(name, fn) {handlers[name]=fn}};
  const files = new Map();
  const url = path => new URL(path,scope).href;
  const cache = {
    async addAll(requests) {
      for (const request of requests) {
        assert.ok(request.url.startsWith(scope));
        assert.equal(request.cache,'reload');
        const path = request.url.slice(scope.length) || 'index.html';
        files.set(request.url, read(path));
      }
    },
    async keys() {return [...files.keys()].map(u => new Request(u))},
    async match(u) {
      if (files.has(u)) return new Response(files.get(u), {headers:{'content-type': u.endsWith('.mp3')?'audio/mpeg':'application/octet-stream'}});
    }
  };
  const prefix = 'hiyori-tea-shop::'+scope+'::';
  const keys = new Set([prefix+'old','hiyori-tea-shop::other::old','other-app']);
  const caches = {open(name){keys.add(name);return cache}, keys(){return [...keys]}, delete(name){return keys.delete(name)}};
  vm.runInNewContext(sw, {self,caches,URL,Request,Response,fetch(){throw Error('offline')}});
  async function send(type, fields={}) {
    let pending;
    handlers[type]({...fields,waitUntil(promise){pending=promise}});
    await pending;
  }
  function get(path, options) {
    let result;
    handlers.fetch({request:new Request(url(path),options),respondWith(p){result=p}});
    return result;
  }
  async function report(data) {
    let result;
    await send('message',{data,ports:[{postMessage(value){result=value}}]});
    return result;
  }

  await send('install');
  assert.equal(keys.size,4);
  await send('activate');
  assert.ok(claimed);
  assert.ok(!keys.has(prefix+'old') && keys.has('other-app') && keys.has('hiyori-tea-shop::other::old'));
  const status = await report('status');
  assert.ok(status.ready);
  assert.ok(read('pwa.js').includes(Buffer.from(status.version)));
  const all = fs.readdirSync('docs',{recursive:true}).filter(path =>
    fs.statSync('docs/'+path).isFile() && !['sw.js','.nojekyll'].includes(path));
  assert.equal(files.size,all.length);
  for (const path of [...all, './', './?source=home', 'index.html?resume=1']) {
    const response = await get(path.replaceAll('\\','/'));
    const expected = path.startsWith('./') || path.startsWith('index.html') ? 'index.html' : path;
    assert.deepEqual(Buffer.from(await response.arrayBuffer()),read(expected));
  }
  assert.equal(get('unknown.js'),undefined);
  assert.equal(get('https://example.net/base.js'),undefined);
  if (new URL(scope).pathname !== '/') assert.equal(get('/base.js'),undefined);
  assert.equal(get('./',{method:'POST'}),undefined);
  for (const file of ['sounds/rush.mp3','sounds/hiyori.mp3','sounds/tea.mp3']) {
    const bytes = read(file);
    for(const [range,from,to] of [['0-1',0,2],['100-',100,bytes.length],['-20',bytes.length-20,bytes.length]]) {
      const res = await get(file,{headers:{Range:'bytes='+range}});
      assert.equal(res.status,206);
      assert.equal(res.headers.get('Content-Range'),'bytes '+from+'-'+(to-1)+'/'+bytes.length);
      assert.deepEqual(Buffer.from(await res.arrayBuffer()),bytes.subarray(from,to));
    }
    assert.equal((await get(file,{headers:{Range:'bytes=99999999-'}})).status,416);
  }
  files.delete(url('art/night.webp'));
  assert.equal((await report('status')).ready,false);
  assert.equal((await report('repair')).ready,true);
  console.log('PASS',scope,files.size,'offline assets, manifest, icons, range requests, recovery and cache isolation');
}
(async()=>{
  await test('https://example.org/');
  await test('https://example.org/hiyori-tea-shop/');
})().catch(error=>{console.error(error);process.exitCode=1});
