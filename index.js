const record = value => value !== null && typeof value === 'object' && !Array.isArray(value)
function validate(value, path = '') {
  if (record(value)) {
    for (const [key, child] of Object.entries(value)) validate(child, pointer(path,key))
  } else if (!path || typeof value !== 'string') {
    throw new Error('Expected an object with string leaves at ' + (path || 'root'))
  }
}
const pointer = (parent,key) => parent + '/' + key.replaceAll('~','~0').replaceAll('/','~1')

function tokens(message, syntax) {
  if (syntax === 'single') {
    return Array.from(message.matchAll(/(?<!\{)\{([\p{L}_0-9][\p{L}\p{N}_.-]*)\}(?!\})/gu), match => match[1]).sort()
  }
  // i18next writes a formatted variable as {{name, format, ...}}. Only the name
  // is a variable: dropping the whole token is a missing name, and a different
  // format is not a different name.
  return Array.from(message.matchAll(/(?<!\{)\{\{\s*([\p{L}_][\p{L}\p{N}_.-]*)\s*(?:,[^{}]*)?\}\}(?!\})/gu), match => match[1]).sort()
}

export function compare(source, translation, syntax = 'double') {
  if (!['single','double'].includes(syntax)) throw new Error('Unknown variable syntax')
  validate(source)
  validate(translation)
  const issues = []
  function walk(a,b,path) {
    if (record(a) !== record(b)) {
      issues.push({path,code:'shape'})
    } else if (record(a)) {
      for (const key of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
        const next = pointer(path,key)
        if (!Object.hasOwn(a,key)) issues.push({path:next,code:'extra'})
        else if (!Object.hasOwn(b,key)) issues.push({path:next,code:'missing'})
        else walk(a[key],b[key],next)
      }
    } else if (a.trim() && !b.trim()) {
      issues.push({path,code:'empty'})
    } else {
      const expected = tokens(a,syntax), actual = tokens(b,syntax)
      if (JSON.stringify(expected) !== JSON.stringify(actual))
        issues.push({path,code:'variables',expected,actual})
    }
  }
  walk(source,translation,'')
  return issues
}

export function delta(current, previous) {
  const known = new Set(previous.map(issue => JSON.stringify(issue)))
  return current.filter(issue => !known.has(JSON.stringify(issue)))
}
