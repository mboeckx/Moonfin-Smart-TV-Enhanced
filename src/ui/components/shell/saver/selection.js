// The fork's screensaver additions that don't draw: Shuffle Whole Library's random draw with the
// titles shown this session held back, a random one of a title's backdrops, and what a key press
// does while a title is on screen.

// Titles shown lately, kept for as long as the app runs, so shuffling the whole library doesn't
// bring the same one back within a session.
const RECENT_LIMIT = 150
const recentlyShown = []

export const rememberShown = (id) => {
  if (!id) return
  const at = recentlyShown.indexOf(id)
  if (at !== -1) recentlyShown.splice(at, 1)
  recentlyShown.push(id)
  if (recentlyShown.length > RECENT_LIMIT) recentlyShown.shift()
}

export const forgetRecentlyShown = () => {
  recentlyShown.length = 0
}

// Fresh titles first. A small library runs out of them, so the recent ones fill in behind rather
// than leaving the screen empty.
export const freshFirst = (items) => {
  const fresh = items.filter((item) => recentlyShown.indexOf(item.Id) === -1)
  const recent = items.filter((item) => recentlyShown.indexOf(item.Id) !== -1)
  return fresh.concat(recent)
}

// The backdrop to show for an item: a random one of its own when it has several and `randomIndex`
// is on, otherwise the first, falling back to its parent's. The tag goes in the url so the server
// lets the TV cache the picture.
export const pickBackdrop = (item, randomIndex) => {
  if (!item) return null
  const own = item.BackdropImageTags || []
  if (own.length > 0) {
    const index = randomIndex ? Math.floor(Math.random() * own.length) : 0
    return { id: item.Id, index, tag: own[index] }
  }
  const parent = item.ParentBackdropImageTags || []
  if (item.ParentBackdropItemId && parent.length > 0) {
    const index = randomIndex ? Math.floor(Math.random() * parent.length) : 0
    return { id: item.ParentBackdropItemId, index, tag: parent[index] }
  }
  return null
}

// What the sort asks for: shuffle wants a random draw from the whole library from the top, the
// original way a sort by date added or rating read near one end.
export const batchOrder = (shuffle, pickOne, fields, orders, offsets) =>
  shuffle
    ? { SortBy: 'Random', SortOrder: 'Ascending', startIndex: 0 }
    : { SortBy: pickOne(fields), SortOrder: pickOne(orders), startIndex: pickOne(offsets) }

// OK, and the green and yellow keys as Samsung and LG remotes send them (utils/keys.js names the
// colour keys only for Tizen).
const ENTER_KEY = 13
const GREEN_KEY = 404
const YELLOW_KEY = 405

// What a key press does while the screensaver is up. `shown` is whether a title is on screen,
// `acts` whether OK and the colour keys may act here (not over the player). 'play' runs the OK
// Button setting on the title, 'wake' only clears the screensaver (OK with nothing on screen),
// 'green' and 'yellow' hand the title to the app and keep the screensaver up, and null leaves the
// press to wake the screensaver as any key does.
export const saverKeyAction = (keyCode, { shown, acts }) => {
  if (!acts) return null
  if (keyCode === GREEN_KEY || keyCode === YELLOW_KEY) return shown ? (keyCode === GREEN_KEY ? 'green' : 'yellow') : null
  if (keyCode !== ENTER_KEY) return null
  return shown ? 'play' : 'wake'
}
