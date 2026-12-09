// A small Jest look-alike for the fork's self-checks, so the tests written for the Enact app run as
// *.check.mjs files under node:assert. Covers describe, test, beforeEach, afterEach, expect's
// common matchers and jest.fn. Call `await run('name')` at the end of a check file.
import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'

const suites = []
const stack = []
const current = () => stack[stack.length - 1] || null

export const describe = (name, body) => {
  const parent = current()
  const suite = { name: parent ? `${parent.name} › ${name}` : name, before: [...(parent ? parent.before : [])], after: [...(parent ? parent.after : [])] }
  stack.push(suite)
  try {
    body()
  } finally {
    stack.pop()
  }
}

const topBefore = []
const topAfter = []
export const beforeEach = (fn) => (current() ? current().before.push(fn) : topBefore.push(fn))
export const afterEach = (fn) => (current() ? current().after.push(fn) : topAfter.push(fn))

export const test = (name, fn) => {
  const suite = current()
  suites.push({ name: suite ? `${suite.name} › ${name}` : name, fn, before: suite ? suite.before.slice() : [], after: suite ? suite.after.slice() : [] })
}
export const it = test

const subset = (actual, expected) => {
  if (expected && expected.__anything) return actual !== undefined && actual !== null
  if (expected && expected.__containing) return subset(actual, expected.__containing)
  if (expected === null || typeof expected !== 'object') return isDeepStrictEqual(actual, expected)
  if (Array.isArray(expected)) {
    return Array.isArray(actual) && actual.length === expected.length && expected.every((e, i) => subset(actual[i], e))
  }
  if (actual === null || typeof actual !== 'object') return false
  return Object.keys(expected).every((k) => subset(actual[k], expected[k]))
}

// Jest's toEqual leaves out undefined properties.
const clean = (v) => {
  if (Array.isArray(v)) return v.map(clean)
  if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) {
    const out = {}
    for (const k of Object.keys(v)) if (v[k] !== undefined) out[k] = clean(v[k])
    return out
  }
  return v
}

const matchers = (actual, negate) => {
  const check = (ok, message) => {
    if (negate ? ok : !ok) assert.fail(`${negate ? 'not ' : ''}${message}`)
  }
  const show = (v) => {
    try {
      return JSON.stringify(v)
    } catch {
      return String(v)
    }
  }
  const calls = () => {
    if (!actual || !actual.mock) assert.fail('expected a jest.fn')
    return actual.mock.calls
  }
  return {
    toBe: (e) => check(Object.is(actual, e), `expected ${show(actual)} to be ${show(e)}`),
    toEqual: (e) => check(isDeepStrictEqual(clean(actual), clean(e)), `expected ${show(actual)} to equal ${show(e)}`),
    toStrictEqual: (e) => check(isDeepStrictEqual(actual, e), `expected ${show(actual)} to strictly equal ${show(e)}`),
    toMatchObject: (e) => check(subset(actual, e), `expected ${show(actual)} to match ${show(e)}`),
    toBeNull: () => check(actual === null, `expected ${show(actual)} to be null`),
    toBeUndefined: () => check(actual === undefined, `expected ${show(actual)} to be undefined`),
    toBeDefined: () => check(actual !== undefined, 'expected a value'),
    toBeTruthy: () => check(Boolean(actual), `expected ${show(actual)} to be truthy`),
    toBeFalsy: () => check(!actual, `expected ${show(actual)} to be falsy`),
    toBeGreaterThan: (e) => check(actual > e, `expected ${actual} > ${e}`),
    toBeGreaterThanOrEqual: (e) => check(actual >= e, `expected ${actual} >= ${e}`),
    toBeLessThan: (e) => check(actual < e, `expected ${actual} < ${e}`),
    toBeLessThanOrEqual: (e) => check(actual <= e, `expected ${actual} <= ${e}`),
    toContain: (e) => check(actual != null && actual.indexOf(e) >= 0, `expected ${show(actual)} to contain ${show(e)}`),
    toHaveLength: (n) => check(actual != null && actual.length === n, `expected length ${n}, got ${actual && actual.length}`),
    toThrow: () => {
      let threw = false
      try {
        actual()
      } catch {
        threw = true
      }
      check(threw, 'expected a throw')
    },
    toHaveBeenCalled: () => check(calls().length > 0, 'expected a call'),
    toHaveBeenCalledTimes: (n) => check(calls().length === n, `expected ${n} calls, got ${calls().length}`),
    toHaveBeenCalledWith: (...args) =>
      check(calls().some((c) => subset(c, args)), `expected a call with ${show(args)}, got ${show(calls())}`),
    toHaveBeenLastCalledWith: (...args) => {
      const all = calls()
      check(all.length > 0 && subset(all[all.length - 1], args), `expected the last call with ${show(args)}, got ${show(all)}`)
    },
  }
}

export const expect = (actual) => {
  const m = matchers(actual, false)
  m.not = matchers(actual, true)
  m.resolves = new Proxy({}, { get: (_, k) => async (...a) => matchers(await actual, false)[k](...a) })
  m.rejects = new Proxy({}, {
    get: (_, k) => async (...a) => {
      try {
        await actual
      } catch (err) {
        return k === 'toThrow' ? undefined : matchers(err, false)[k](...a)
      }
      assert.fail('expected a rejection')
    },
  })
  return m
}
expect.anything = () => ({ __anything: true })
expect.objectContaining = (shape) => ({ __containing: shape })

export const jest = {
  fn: (impl) => {
    let implementation = impl || (() => undefined)
    const once = []
    const mockFn = function (...args) {
      mockFn.mock.calls.push(args)
      const run = once.length ? once.shift() : implementation
      return run.apply(this, args)
    }
    mockFn.mock = { calls: [] }
    mockFn.mockImplementation = (f) => ((implementation = f), mockFn)
    mockFn.mockImplementationOnce = (f) => (once.push(f), mockFn)
    mockFn.mockReturnValue = (v) => mockFn.mockImplementation(() => v)
    mockFn.mockReturnValueOnce = (v) => mockFn.mockImplementationOnce(() => v)
    mockFn.mockResolvedValue = (v) => mockFn.mockImplementation(() => Promise.resolve(v))
    mockFn.mockResolvedValueOnce = (v) => mockFn.mockImplementationOnce(() => Promise.resolve(v))
    mockFn.mockRejectedValue = (v) => mockFn.mockImplementation(() => Promise.reject(v))
    mockFn.mockClear = () => ((mockFn.mock.calls = []), mockFn)
    return mockFn
  },
}

// Runs every test in order and exits non-zero when one fails.
export const run = async (label) => {
  let failed = 0
  for (const t of suites) {
    try {
      for (const f of [...topBefore, ...t.before]) await f()
      await t.fn()
      for (const f of [...t.after, ...topAfter]) await f()
    } catch (err) {
      failed++
      console.error(`FAIL ${t.name}\n  ${(err && err.message) || err}`)
    }
  }
  if (failed) {
    console.error(`${label}: ${failed} of ${suites.length} failed`)
    process.exit(1)
  }
  console.log(`${label} ok (${suites.length})`)
}

// The app's older modules import their neighbours without the .js extension, which Vite resolves
// and Node doesn't. Call this before importing one (dynamically, since static imports load first).
export const allowExtensionlessImports = async () => {
  const { registerHooks } = await import('node:module')
  registerHooks({
    resolve(spec, ctx, next) {
      if ((spec.startsWith('.') || spec.startsWith('file:')) && !/\.(m?js|jsx|json)$/.test(spec)) spec += '.js'
      return next(spec, ctx)
    },
  })
}
