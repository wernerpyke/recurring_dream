import AWS from 'aws-sdk'
import { logDebug, logError } from './log'

AWS.config.update({ region: 'us-east-2' })
const S3 = new AWS.S3()

export async function readGamesFile() {
  logDebug(`s3.readGamesFile()`)
  return new Promise((resolve, reject) => {
    const object = contentBucketObject('games.json')
    S3.getObject(object, (error, data) => {
      if (error) {
        reject(error)
      } else {
        const text = data.Body.toString()
        resolve(text)
      }
    })
  })
}

export async function readContentLines(path) {
  logDebug(`s3.readContentLines() ${path}`)

  return new Promise((resolve, reject) => {
    const object = contentBucketObject(path)

    S3.getObject(object, (error, data) => {
      if (error) {
        reject(error)
      } else {
        const text = data.Body.toString()
        resolve(text.split('\n'))
      }
    })

  })
}

export async function createPlayerFolder(player) {
  const object = playerBucketObject(player.playerId)

  return new Promise((resolve, reject) => {

    S3.getObject(object, (error, data) => {

      if (!error) {
        // the player folder already exists
        logDebug(`s3.createPlayerFolder() EXISTING ${object.Key}`)
        resolve(false)
      } else {
        logDebug(`s3.createPlayerFolder() AVAILABLE ${object.Key}`)

        // create the player.json file
        player.createdAt = (new Date()).toUTCString()

        object.Body = JSON.stringify(player, null, 2)

        logDebug(`s3.createPlayerFolder() storing ${object.Key}`)
        S3.putObject(object, (error, data) => {
          if (error) {
            logError(error)
            reject(new Error(`Could not store ${object.Key}`))
          } else {
            resolve(true)
          }
        })

      }

    })

  })
}

export async function getPlayerState(playerId, gameTag) {

  return new Promise((resolve, reject) => {

    checkPlayerExists(playerId, reject, () => {
      const object = playerBucketObject(playerId, gameTag)
      S3.getObject(object, (error, data) => {
        if (error) {
          if (error.code === 'NoSuchKey') {
            resolve(null)
          } else {
            reject(error)
          }
        } else {
          resolve(data.Body.toString())
        }
      })
    })

  })
}

export async function storePlayerState(playerId, gameTag, state) {

  return new Promise((resolve, reject) => {

    checkPlayerExists(playerId, reject, () => {

      const object = playerBucketObject(playerId, gameTag)
      object.Body = JSON.stringify(state, null, 2)
      S3.putObject(object, (error, data) => {
        if (error) {
          logError(error)
          reject(new Error(`Could not store ${object.Key}`))
        } else {
          resolve()
        }
      })

    })
  })
}

function checkPlayerExists(playerId, reject, resolve) {
  S3.getObject(playerBucketObject(playerId), (error, data) => {
    if (error) {
      reject(new Error(`Invalid playerId:${playerId}`))
    } else {
      resolve()
    }
  })
}

function contentBucketObject(path) {
  return {
    Bucket: 'recurringdream-storage',
    Key: `content/${path}`
  }
}

function playerBucketObject(playerId, gameTag = null) {
  if (gameTag) {
    return {
      Bucket: 'recurringdream-storage',
      Key: `players/${playerId}/${gameTag}.json`
    }
  } else {
    return {
      Bucket: 'recurringdream-storage',
      Key: `players/${playerId}/player.json`
    }
  }
}
