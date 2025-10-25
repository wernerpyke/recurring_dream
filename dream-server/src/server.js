import { readGamesFile, readGameFile, readDreamFile, readBookFile, createPlayerFolder, writeStateFile, readStateFile } from './helpers/file'
import { parseContentLines } from './parser/parser'
import { interpretGameBlocks, interpretDreamBlocks, interpretChapterBlocks } from './parser/interpreter'
import * as g from './games'
import { randomPlayerId } from './helpers/random'
import { logDebug, logError } from './helpers/log'

const express = require('express')

const server = express()
logDebug('Start server')

// delay
server.use((req, res, next) => {
  if (req.method !== 'OPTIONS') {
    logError(`app.js - delay, TODO remove in prod - ${req.method} ${req.url}`)
    setTimeout(next, 500)
  } else {
    next()
  }
})

// CORSS
server.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*')
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept')
  res.header('Access-Control-Allow-Methods', 'OPTIONS, HEAD, GET, POST, DELETE')
  next()
})

// JSON POST body processor
server.use(express.json())

// Routes
server.get('/players/new', newPlayer)
server.get('/players/:playerId/state/:gameTag', getPlayerState)
server.post('/players/:playerId/state/:gameTag', storePlayerState)
server.delete('/players/:playerId/state/:gameTag', resetPlayerState)
server.get('/games', getGames)
server.get('/games/:gameTag/dreams/:dreamTag', getDream)
server.get('/games/:gameTag/chapters/:chapterTag', getChapter)
server.get('/games/:gameTag', getGame)

server.listen(3000, () => {
  logDebug(`Server listening on port 3000`)
})

async function newPlayer(req, res) {
  let playerId = randomPlayerId(null)
  while (!createPlayerFolder(playerId)) {
    playerId = randomPlayerId(playerId)
  }
  const player = {
    playerId: playerId
  }

  logDebug(`server.newPlayer() playerId:${playerId}`)

  res.json(player)
}

async function getPlayerState(req, res) {
  const gameTag = req.params.gameTag
  const playerId = req.params.playerId

  let state = readStateFile(playerId, gameTag)
  if (state) {
    state = JSON.parse(state)
  } else {
    state = EMPTY_PLAYER_STATE
  }

  logDebug(`server.getPlayerState() playerId:${playerId} gameTag:${gameTag} returns ${JSON.stringify(state)}`)

  res.json(state)
}

async function storePlayerState(req, res) {
  const gameTag = req.params.gameTag
  const playerId = req.params.playerId

  let state = req.body
  state = JSON.stringify(state, null, 2)

  logDebug(`server.storePlayerState() playerId:${playerId} gameTag:${gameTag}
    ${state}
  `)

  writeStateFile(playerId, gameTag, state)

  res.status(200).json({ success: true })
}

async function resetPlayerState(req, res) {
  const gameTag = req.params.gameTag
  const playerId = req.params.playerId

  let state = JSON.stringify(EMPTY_PLAYER_STATE)
  writeStateFile(playerId, gameTag, state)

  res.status(200).json(EMPTY_PLAYER_STATE)
}

async function getGames(req, res) {
  try {
    let games = await g.getGames(readGamesFile)
    res.json(games)
  } catch (e) {
    logError(e)
    respondWithErrors(res, 'Could not load games')
  }
}

async function getDream(req, res) {
  const gameTag = req.params.gameTag
  const dreamTag = req.params.dreamTag
  logDebug(`server.getDream() tag:${gameTag} dream:${dreamTag}`)

  const games = await g.getGames(readGamesFile)
  let dreamFile = g.getDreamFile(games, gameTag, dreamTag)
  if (!dreamFile) {
    respondWithErrors(res, `Invalid dream ${dreamTag}`)
    return
  }

  const content = await readDreamFile(gameTag, dreamFile)
  if (!content) {
    respondWithErrors(res, `Invalid dream ${dreamTag}`)
    return
  }

  const parser = parseContentLines(content)
  if (parser.errors) {
    parser.errors.forEach(error => {
      logError(`server.getDream() parser error line:${error.lineNumber} ${error.error}`)
    })
    respondWithErrors(res, parser.errors)
    return
  }

  const dream = interpretDreamBlocks(dreamTag, parser.blocks)
  if (dream.errors) {
    dream.errors.forEach(error => {
      logError(`server.getDream() interpreter error ${error}`)
    })
    respondWithErrors(res, dream.errors)
    return
  }

  res.json(dream)
}

async function getChapter(req, res) {
  const gameTag = req.params.gameTag
  const chapterTag = req.params.chapterTag
  logDebug(`server.getChapter() tag:${gameTag} chapter:${chapterTag}`)

  const content = await readBookFile(gameTag, chapterTag)
  if (!content) {
    respondWithErrors(res, `Invalid chapter ${chapterTag}`)
    return
  }

  const parser = parseContentLines(content)
  if (parser.errors) {
    parser.errors.forEach(error => {
      logError(`server.getChapter() parser error line:${error.lineNumber} ${error.error}`)
    })
    respondWithErrors(res, parser.errors)
    return
  }

  const chapter = interpretChapterBlocks(chapterTag, parser.blocks)
  if (chapter.errors) {
    chapter.errors.forEach(error => {
      logError(`server.getChapter() interpreter error ${error}`)
    })
    respondWithErrors(res, chapter.errors)
    return
  }

  res.json(chapter)
}

async function getGame(req, res) {
  const gameTag = req.params.gameTag
  logDebug(`server.getGame() tag:${gameTag}`)

  const content = await readGameFile(gameTag)
  if (!content) {
    respondWithErrors(res, `Invalid game ${gameTag}`)
    return
  }

  const parser = parseContentLines(content)
  if (parser.errors) {
    parser.errors.forEach(error => {
      logError(`server.getGame() parser error line:${error.lineNumber} ${error.error}`)
    })
    respondWithErrors(res, parser.errors)
    return
  }

  const game = interpretGameBlocks(gameTag, parser.blocks)
  if (game.errors) {
    game.errors.forEach(error => {
      logError(`server.getGame() interpreter error ${error}`)
    })
    respondWithErrors(res, game.errors)
    return
  }

  logDebug(`server.getGame() returns ${JSON.stringify(game, null, 2)}`)

  res.json(game)
}

function respondWithErrors(res, errors) {
  if (Array.isArray(errors)) {
    res.json({ errors: errors })
  } else {
    res.json({ errors: [ errors ] })
  }
}

const EMPTY_PLAYER_STATE = {
  dreams: [],
  chapters: [],
  inventory: [],
  state: []
}
