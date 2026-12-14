import { PLAYLIST_SORT_ORDER, SORT_DIR_ASC } from './playlistSortFilter.js'

// How a playlist was last shown, remembered per playlist on this TV (fork): its sort, and posters
// or the list. Filters are not kept, so a playlist never opens with titles hidden.
const KEY = 'moonfin_playlist_sort'
const LIMIT = 200

const read = () => {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || '{}')
    return all && typeof all === 'object' ? all : {}
  } catch (e) {
    return {}
  }
}

// `view` is '' until the viewer picks one, and autoView decides.
export const savedPlaylistSort = (id) => {
  const saved = (id && read()[id]) || {}
  return {
    sortBy: typeof saved.sortBy === 'string' ? saved.sortBy : PLAYLIST_SORT_ORDER,
    sortDirection: saved.sortDirection || SORT_DIR_ASC,
    view: saved.view === 'posters' || saved.view === 'list' ? saved.view : '',
  }
}

// Posters suit a playlist of films and shows; songs keep the list.
export const autoView = (items) => ((items || []).length > 0 && items.every((item) => item.MediaType !== 'Audio') ? 'posters' : 'list')

// `patch` holds sortBy and sortDirection, or view. An entry back at every default is forgotten,
// and the oldest entries go once more than LIMIT playlists are remembered.
export const rememberPlaylistPrefs = (id, patch) => {
  if (!id) return
  const all = read()
  const next = { ...savedPlaylistSort(id), ...patch }
  delete all[id]
  if (next.sortBy !== PLAYLIST_SORT_ORDER || next.sortDirection !== SORT_DIR_ASC || next.view) all[id] = next
  const ids = Object.keys(all)
  ids.slice(0, Math.max(0, ids.length - LIMIT)).forEach((old) => delete all[old])
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch (e) {
    // A full store only means the choice isn't remembered.
  }
}

export const rememberPlaylistSort = (id, sortBy, sortDirection) => rememberPlaylistPrefs(id, { sortBy, sortDirection })
