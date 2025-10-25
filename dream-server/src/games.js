import { logInfo } from './helpers/log'

let _games = null
export async function getGames(gamesLoader) {
  // *
  if (!_games) {
    logInfo('games.getGames() loading games')
    let text = await gamesLoader()
    _games = JSON.parse(text)
  } else {
    logInfo('games.getGames() returns cached games')
  }
  return _games
  // */
  // let text = await gamesLoader()
  // return JSON.parse(text)
}

export function getDreamFile(games, gameTag, dreamTag) {
  const game = games.find(g => {
    return g.tag === gameTag
  })
  if (game) {
    const dream = game.dreams.find(d => {
      return d.tag === dreamTag
    })
    if (dream) {
      return dream.file
    }
  }
  return null
}
