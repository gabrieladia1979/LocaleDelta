import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {compare,delta} from './index.js'

test('variable order and whitespace', () => {
  assert.deepEqual(compare({a:'{{ x }} {{y}}'},{a:'{{y}} {{x}}'}),[])
})
test('repeated variables', () => {
  assert.deepEqual(compare({a:'{{x}}{{x}}'},{a:'{{x}}'})[0].expected,['x','x'])
})
test('nested keys and JSON Pointer escaping', () => {
  assert.deepEqual(compare({'a/b':{'~':''}},{}),[{path:'/a~1b',code:'missing'}])
  assert.equal(compare({'a/b':{'~':''}},{'a/b':{}})[0].path,'/a~1b/~0')
})
test('empty, extra, shape', () => {
  assert.deepEqual(compare({a:'a',c:{}},{a:' ',b:'b',c:'c'}).map(i=>i.code),['empty','extra','shape'])
})
test('invalid inputs', () => {
  for (const v of [[],null,'foo',{x:1},{x:[]}]) assert.throws(()=>compare({},v))
})
test('inherited names', () => {
  assert.equal(compare({constructor:'a'}, {})[0].code,'missing')
})
test('changed variable errors remain visible', () => {
  const old = compare({a:'{{id}}'},{a:'{{foo}}'})
  const now = compare({a:'{{id}}'},{a:'{{bar}}'})
  assert.deepEqual(delta(now,old),now)
})
function cli(...args) {
  return spawnSync(process.execPath,['cli.js','examples/en.json',...args],{encoding:'utf8',cwd:new URL('.',import.meta.url)})
}
test('CLI clean',()=>assert.equal(cli('examples/fixed.json').status,0))
test('CLI invalid file',()=>assert.equal(cli('absent.json').status,2))
test('CLI reports only new issues',()=>{
  const result = cli('examples/es.json','--base','examples/en.json','examples/previous.json','--json')
  assert.equal(result.status,1)
  const data = JSON.parse(result.stdout)
  assert.equal(data.ignored,1)
  assert.deepEqual(data.issues,[{path:'/account/hello',code:'variables',expected:['name'],actual:['nombre']}])
})
test('single braces, positional variables and unicode',()=>{
  assert.deepEqual(compare({x:'{0} {año}'},{x:'{año} {0}'},'single'),[])
  assert.deepEqual(compare({x:'{0} {año}'},{x:'{{0}}'},'single')[0].expected,['0','año'])
})
test('syntax isolation',()=>{
  assert.deepEqual(compare({x:'{id}'},{x:'hello'}),[])
  assert.throws(()=>compare({}, {}, 'unsupported'))
})
test('CLI baseline uses selected syntax',()=>{
  assert.equal(cli('examples/previous.json','--base','examples/en.json','examples/previous.json','--single').status,0)
})
test('CLI markdown report escapes key text',async()=>{
  const dir = new URL('.', import.meta.url)
  const fs = await import('node:fs')
  const path = await import('node:path')
  const temp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp','locale-delta-'))
  const source = path.join(temp,'source.json')
  const target = path.join(temp,'target.json')
  fs.writeFileSync(source,JSON.stringify({'a|b\nc<html>`d': '{{name}}'}))
  fs.writeFileSync(target,JSON.stringify({'a|b\nc<html>`d': '{{other}}'}))
  const result = spawnSync(process.execPath,['cli.js',source,target,'--markdown'],{encoding:'utf8',cwd:dir})
  assert.equal(result.status,1)
  assert.match(result.stdout,/Ignored pre-existing issues: 0/)
  assert.match(result.stdout,/a\\\|b<br>c&lt;html&gt;&#96;d/)
  assert.match(result.stdout,/variables/)
  assert.doesNotMatch(result.stdout,/{{other}}/)
})
