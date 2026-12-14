import { getFromStorage, removeFromStorage, saveToStorage } from './storage.js'

// Library filters last only while the viewer stays in the library (fork). Upstream keeps them for
// good, per library; here reaching Home clears them, so a library opened from Home starts
// unfiltered, while a title's page and back keeps them.
// Not every platform's storage can list its keys, so the filter keys written are noted in a list
// of their own.
const FILTER_KEY_PREFIX = 'library_filters_'
const REGISTRY_KEY = 'library_filter_keys'

let pending = Promise.resolve()

export const noteLibraryFilterKey = (key) => {
  if (!key || key.indexOf(FILTER_KEY_PREFIX) !== 0) return pending
  pending = pending
    .then(async () => {
      const known = (await getFromStorage(REGISTRY_KEY)) || []
      const list = Array.isArray(known) ? known : []
      if (list.indexOf(key) < 0) await saveToStorage(REGISTRY_KEY, list.concat(key))
    })
    .catch(() => {})
  return pending
}

export const resetLibraryFilters = () => {
  pending = pending
    .then(async () => {
      const known = (await getFromStorage(REGISTRY_KEY)) || []
      if (!Array.isArray(known) || !known.length) return
      await Promise.all(known.map((key) => removeFromStorage(key)))
      await removeFromStorage(REGISTRY_KEY)
    })
    .catch((err) => console.warn('[library] could not clear saved filters', err))
  return pending
}
