import * as s3 from './helpers/s3'
import * as g from './games'
import { parseContentLines } from './parser/parser'
import { interpretGameBlocks, interpretDreamBlocks, interpretChapterBlocks } from './parser/interpreter'
import { logDebug, logError } from './helpers/log'

export function handleGameProxy(proxy) {
  const parts = proxy.split('/')
  if (parts.length !== 3) {
    return getGame(proxy)
  }

  switch (parts[1]) {
    case 'dreams':
      return getDream(parts[0], parts[2])
    case 'chapters':
      return getChapter(parts[0], parts[2])
    default:
      throw new Error(`Invalid proxy path ${proxy}`)
  }

}

export async function getGames() {
  try {
    let games = await g.getGames(s3.readGamesFile)
    return games
  } catch (e) {
    logError(e)
    throw new Error('Could not load games')
  }
}

async function getGame(gameTag) {

  logDebug(`lambda-games.getGame() ${gameTag}`)
  const lines = await s3.readContentLines(`${gameTag}/main.txt`)

  const parser = parseContentLines(lines)
  if (parser.errors) {
    parser.errors.forEach(error => {
      logError(`lambda-games.getGame() parser error line:${error.lineNumber} ${error.error}`)
    })
    return parser
  }

  const game = interpretGameBlocks(gameTag, parser.blocks)
  if (game.errors) {
    game.errors.forEach(error => {
      logError(`lambda-games.getGame() interpreter error ${error}`)
    })
  }

  return game
}

async function getDream(gameTag, dreamTag) {
  logDebug(`lambda-games.getDream() ${gameTag} ${dreamTag}`)

  const games = await g.getGames(s3.readGamesFile)
  const file = g.getDreamFile(games, gameTag, dreamTag)
  if (!file) {
    throw new Error(`Invalid dream ${dreamTag}`)
  }

  const lines = await s3.readContentLines(`${gameTag}/dreams/${file}.txt`)

  const parser = parseContentLines(lines)
  if (parser.errors) {
    parser.errors.forEach(error => {
      logError(`lambda-games.getDream() parser error line:${error.lineNumber} ${error.error}`)
    })
    return parser
  }

  const dream = interpretDreamBlocks(dreamTag, parser.blocks)
  if (dream.errors) {
    dream.errors.forEach(error => {
      logError(`lambda-games.getDream() interpreter error ${error}`)
    })
  }

  return dream
}

async function getChapter(gameTag, chapterTag) {
  logDebug(`lambda-games.getChapter() ${gameTag} ${chapterTag}`)

  const lines = await s3.readContentLines(`${gameTag}/chapters/${chapterTag}.txt`)

  const parser = parseContentLines(lines)
  if (parser.errors) {
    parser.errors.forEach(error => {
      logError(`lambda-games.getChapter() parser error line:${error.lineNumber} ${error.error}`)
    })
    return parser
  }

  const chapter = interpretChapterBlocks(chapterTag, parser.blocks)
  if (chapter.errors) {
    chapter.errors.forEach(error => {
      logError(`lambda-games.getChapter() interpreter error ${error}`)
    })
  }

  return chapter

}
