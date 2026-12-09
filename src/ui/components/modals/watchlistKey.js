import $L from '../../../services/i18n.js'
import { api } from '../../../services/jellyfinApi.js'
import { getApiForItem } from '../../../services/connectionPool.js'
import { toggleWatchlist, watchlistMessage, watchlistTarget } from '../../../services/watchlistPlaylist.js'
import { isSeerrOnlyItem } from '../../../utils/seerrTarget.js'
import { toast } from '../../../state/store.js'

// The green key on a card puts its film or series on the watchlist, or takes it off (fork). An
// episode or season card stands for its series. A press while one change is still out is dropped.
let busy = false

export const cardWatchlistTarget = (item) => (item && !isSeerrOnlyItem(item) ? watchlistTarget(item) : null)

export const toggleCardWatchlist = (item) => {
  const target = cardWatchlistTarget(item)
  if (!target) return false
  if (busy) return true
  busy = true
  const server = getApiForItem(item) || api
  toggleWatchlist(server, target)
    .then((result) => toast(watchlistMessage(result, target, $L)))
    .catch((err) => {
      console.warn('[watchlist] change failed', err)
      toast(watchlistMessage(null, target, $L))
    })
    .then(() => (busy = false))
  return true
}
