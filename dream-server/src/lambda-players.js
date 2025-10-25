import * as s3 from './helpers/s3'
import { randomPlayerId } from './helpers/random'
import { logInfo } from './helpers/log'

const EMPTY_PLAYER_STATE = {
  dreams: [],
  chapters: [],
  inventory: [],
  state: []
}

export function handlePlayerProxy(proxy, method, body) {
  const parts = proxy.split('/')
  switch (parts.length) {
    case 1:
      if (parts[0] === 'new') { // players/new
        return newPlayer()
      } else {
        throw new Error(`Invalid proxy path: unrecognised ${parts[0]}`)
      }

    case 3:
      const playerId = parts[0]
      const gameTag = parts[2]
      switch (method) {
        case 'POST':
          // players/:playerId/state/:gameTag
          const state = JSON.parse(body)
          return storePlayerState(playerId, gameTag, state)
        case 'DELETE':
          return resetPlayerState(playerId, gameTag)
        default:
          // players/:playerId/state/:gameTag
          return getPlayerState(playerId, gameTag)
      }

    default:
      throw new Error(`Invalid proxy path: ${parts.length} parts`)
  }
}

async function newPlayer() {
  let player = {
    playerId: null
  }

  let created = false
  while (!created) {
    player.playerId = randomPlayerId(player.playerId)
    logInfo(`lambda-players.newPlayer() attempting playerId:${player.playerId}`)
    created = await s3.createPlayerFolder(player)
  }

  logInfo(`lambda-players.newPlayer() created playerId:${player.playerId}`)

  return player
}

async function getPlayerState(playerId, gameTag) {
  logInfo(`lambda-players.getPlayerState() playerId:${playerId} gameTag:${gameTag}`)
  const state = await s3.getPlayerState(playerId, gameTag)
  if (state) {
    return JSON.parse(state)
  } else {
    return EMPTY_PLAYER_STATE
  }
}

async function storePlayerState(playerId, gameTag, state) {
  logInfo(`lambda-players.storePlayerState() playerId:${playerId} gameTag:${gameTag}`)
  await s3.storePlayerState(playerId, gameTag, state)
  return {
    stored: 'ok'
  }
}

async function resetPlayerState(playerId, gameTag) {
  logInfo(`lambda-players.resetPlayerState() playerId:${playerId} gameTag:${gameTag}`)
  await s3.storePlayerState(playerId, gameTag, EMPTY_PLAYER_STATE)
  return EMPTY_PLAYER_STATE
}
