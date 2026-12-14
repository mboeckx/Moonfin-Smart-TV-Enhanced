// The fork's screensaver selection: the backdrop picked, the titles held back and what a key does.
//   node --conditions=browser src/ui/components/shell/saver/selection.check.mjs
import assert from 'node:assert/strict'
import { batchOrder, forgetRecentlyShown, freshFirst, pickBackdrop, rememberShown, saverKeyAction } from './selection.js'

const film = { Id: 'f', BackdropImageTags: ['t0', 't1', 't2'] }
assert.deepEqual(pickBackdrop(film, false), { id: 'f', index: 0, tag: 't0' }, 'without shuffle it is always the first')
const seen = new Set()
for (let i = 0; i < 200; i++) seen.add(pickBackdrop(film, true).index)
assert.deepEqual([...seen].sort(), [0, 1, 2], 'shuffle spreads over every backdrop')
assert.deepEqual(pickBackdrop({ Id: 'e', ParentBackdropItemId: 's', ParentBackdropImageTags: ['p0'] }, true), { id: 's', index: 0, tag: 'p0' })
assert.equal(pickBackdrop({ Id: 'x' }, true), null)
assert.equal(pickBackdrop(null, true), null)

forgetRecentlyShown()
rememberShown('b')
assert.deepEqual(freshFirst([{ Id: 'a' }, { Id: 'b' }, { Id: 'c' }]).map((x) => x.Id), ['a', 'c', 'b'], 'recent titles go behind')

assert.deepEqual(batchOrder(true, (v) => v[0], ['DateCreated'], ['Descending'], [30]), { SortBy: 'Random', SortOrder: 'Ascending', startIndex: 0 })
assert.deepEqual(batchOrder(false, (v) => v[0], ['DateCreated'], ['Descending'], [30]), { SortBy: 'DateCreated', SortOrder: 'Descending', startIndex: 30 })

assert.equal(saverKeyAction(13, { shown: true, acts: true }), 'play')
assert.equal(saverKeyAction(13, { shown: false, acts: true }), 'wake', 'OK before a title shows only wakes')
assert.equal(saverKeyAction(13, { shown: true, acts: false }), null, 'over the player OK only wakes')
assert.equal(saverKeyAction(404, { shown: true, acts: true }), 'green')
assert.equal(saverKeyAction(405, { shown: true, acts: true }), 'yellow')
assert.equal(saverKeyAction(404, { shown: false, acts: true }), null, 'before a title shows the colour keys only wake')
assert.equal(saverKeyAction(38, { shown: true, acts: true }), null)
console.log('saver selection ok')
