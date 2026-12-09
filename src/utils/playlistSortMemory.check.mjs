// node --conditions=browser src/utils/playlistSortMemory.check.mjs
import { describe, test, expect, beforeEach, run } from '../../scripts/miniJest.mjs'

const store = {}
globalThis.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => (store[k] = String(v)),
  removeItem: (k) => delete store[k],
}
const { savedPlaylistSort, rememberPlaylistSort, rememberPlaylistPrefs, autoView } = await import('./playlistSortMemory.js')

describe('playlist sort memory', () => {
  beforeEach(() => Object.keys(store).forEach((k) => delete store[k]))

  test('a playlist never sorted opens in its own order', () => {
    expect(savedPlaylistSort('p1')).toEqual({ sortBy: 'playlistOrder', sortDirection: 'ascending', view: '' })
  })

  test('each playlist keeps its own sort', () => {
    rememberPlaylistSort('p1', 'name', 'descending')
    rememberPlaylistSort('p2', 'premiereDate', 'ascending')
    expect(savedPlaylistSort('p1')).toMatchObject({ sortBy: 'name', sortDirection: 'descending' })
    expect(savedPlaylistSort('p2')).toMatchObject({ sortBy: 'premiereDate', sortDirection: 'ascending' })
  })

  test('going back to the playlist order forgets the entry', () => {
    rememberPlaylistSort('p1', 'name', 'ascending')
    rememberPlaylistSort('p1', 'playlistOrder', 'ascending')
    expect(JSON.parse(store.moonfin_playlist_sort)).toEqual({})
  })

  test('the view is kept beside the sort', () => {
    rememberPlaylistSort('p1', 'name', 'ascending')
    rememberPlaylistPrefs('p1', { view: 'list' })
    expect(savedPlaylistSort('p1')).toEqual({ sortBy: 'name', sortDirection: 'ascending', view: 'list' })
  })

  test('films and shows start on posters, songs on the list', () => {
    expect(autoView([{ MediaType: 'Video' }, { MediaType: 'Video' }])).toBe('posters')
    expect(autoView([{ MediaType: 'Video' }, { MediaType: 'Audio' }])).toBe('list')
    expect(autoView([])).toBe('list')
  })

  test('a broken store reads as nothing saved', () => {
    store.moonfin_playlist_sort = '{nope'
    expect(savedPlaylistSort('p1').sortBy).toBe('playlistOrder')
  })
})

await run('playlistSortMemory')
