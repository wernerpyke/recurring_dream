import fs from 'fs'
import { promisify } from 'util'

import { logDebug, logError } from './log'

export async function readGamesFile() {
  const path = `${process.env.ROOT_FOLDER}/content/games.json`

  const canAccess = promisify(fs.access)
  const read = promisify(fs.readFile)

  try {
    await canAccess(path)
  } catch (e) {
    logError(`readContentFile() cannot access ${path}`)
    return null
  }

  const text = await read(path, 'utf8')
  return text
}

export async function readGameFile(tag) {
  return readContentFile(`${tag}/main.txt`)
}

export async function readDreamFile(gameTag, dreamFile) {
  return readContentFile(`${gameTag}/dreams/${dreamFile}.txt`)
}

export async function readBookFile(gameTag, chapterTag) {
  return readContentFile(`${gameTag}/chapters/${chapterTag}.txt`)
}

export function createPlayerFolder(playerId) {
  const path = `${process.env.ROOT_FOLDER}/state/${playerId}`
  if (fs.existsSync(path)) {
    return false
  } else {
    fs.mkdirSync(path, { recursive: true })
    return true
  }
}

export function writeStateFile(playerId, gameTag, contents) {
  const path = `${process.env.ROOT_FOLDER}/state/${playerId}/${gameTag}.json`
  fs.writeFileSync(path, contents, 'utf8')
}

export function readStateFile(playerId, gameTag) {
  const path = `${process.env.ROOT_FOLDER}/state/${playerId}/${gameTag}.json`
  if (fs.existsSync(path)) {
    return fs.readFileSync(path, 'utf8')
  } else {
    return null
  }
}

async function readContentFile(tag) {
  const path = `${process.env.ROOT_FOLDER}/content/${tag}`
  const canAccess = promisify(fs.access)
  const read = promisify(fs.readFile)

  try {
    await canAccess(path)
  } catch (e) {
    logError(`readContentFile() cannot access ${path}`)
    return null
  }

  let text = await read(path, 'utf8')

  let lines = text.split('\n')
  logDebug(`readContentFile() ${tag} returns ${lines.length} lines`)
  return lines
}
