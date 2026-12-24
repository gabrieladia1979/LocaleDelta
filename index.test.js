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
test('formatted i18next variables still count as names', () => {
  // {{amount, currency}} names amount; dropping it is a missing variable, not clean output.
  assert.deepEqual(compare({a:'Pay {{amount, currency}} now'},{a:'Pay now'}),
    [{path:'/a',code:'variables',expected:['amount'],actual:[]}])
  assert.deepEqual(compare({a:'{{ amount , currency }}'},{a:'{{amount}}'}),[])
  assert.deepEqual(compare({a:'{{total, number, ::percent}} {{total}}'},{a:'{{total}}{{total}}'}),[])
  // The formatter's own words are not names, and a change of formatter is not a change of names.
  assert.deepEqual(compare({a:'{{amount, currency}}'},{a:'{{amount, number}}'}),[])
  // Text that only looks like a variable stays text.
  assert.deepEqual(compare({a:'Use {curly} words'},{a:'Use {curly} words'}),[])
})
