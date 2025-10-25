import axios from 'axios'
import { logError } from './helpers/log'

let server = null
function serverUrl() {
  if (!server) {
    // *
    if (window.location.hostname.indexOf('localhost') >= 0) {
      server = `http://${window.location.hostname}:3000`
    } else {
      server = 'https://oknd4vu4wl.execute-api.us-east-2.amazonaws.com/default/'
    }
    // */
    // server = 'https://oknd4vu4wl.execute-api.us-east-2.amazonaws.com/default'
  }
  return server
}

export async function loadGames() {
  try {
    const result = await axios.get(`${serverUrl()}/games`)
    return result.data
  } catch (e) {
    throw new Error('Could not load games from server', e)
  }
}

export async function loadGame(tag) {
  try {
    const result = await axios.get(`${serverUrl()}/games/${tag}`)
    return result.data
  } catch (e) {
    throw new Error('Could not load game from server', e)
  }
}

export async function loadDream(gameTag, dreamTag) {
  try {
    const result = await axios.get(`${serverUrl()}/games/${gameTag}/dreams/${dreamTag}`)
    return result.data
  } catch (e) {
    throw new Error('Could not load dream from server', e)
  }
}

export async function loadChapter(gameTag, chapterTag) {
  try {
    const result = await axios.get(`${serverUrl()}/games/${gameTag}/chapters/${chapterTag}`)
    return result.data
  } catch (e) {
    throw new Error('Could not load chapter from server', e)
  }
}

export async function newPlayer() {
  try {
    const result = await axios.get(`${serverUrl()}/players/new`)
    return result.data
  } catch (e) {
    throw new Error('Could not create new player', e)
  }
}

export async function loadState(playerId, gameTag) {
  try {
    const result = await axios.get(`${serverUrl()}/players/${playerId}/state/${gameTag}`)
    return result.data
  } catch (e) {
    throw new Error('Could not load player state', e)
  }
}

export async function saveState(playerId, gameTag, state) {
  try {
    const result = await axios.post(`${serverUrl()}/players/${playerId}/state/${gameTag}`, state)
    return (result.status === 200)
  } catch (e) {
    logError(`api.saveState() could not store player state: ${e}`)
    return false
  }
}

export async function resetState(playerId, gameTag) {
  // logDebug(`api.resetState() ${playerId}/state/${gameTag}`)
  try {
    const result = await axios.delete(`${serverUrl()}/players/${playerId}/state/${gameTag}`)
    return result.data
  } catch (e) {
    logError(`api.resetState() could not reset player state: ${e}`)
    return null
  }
}
