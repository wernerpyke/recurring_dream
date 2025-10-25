import 'babel-polyfill'
import { handleGameProxy, getGames } from './lambda-games'
import { handlePlayerProxy } from './lambda-players'
import { logError } from './helpers/log'

exports.getGamesHandler = async (event) => {
  try {

    if (event.pathParameters) {
      const result = await handleGameProxy(event.pathParameters.proxy)

      if (result.errors) {
        return proxyErrorResponse(result.errors)
      } else {
        return proxyResponse(result)
      }

    } else {
      const games = await getGames()
      return proxyResponse(games)
    }

  } catch (e) {
    logError(`getGamesHandler() caught ${e.message}`)
    console.log(e.stack)
    return proxyErrorResponse(e.message)
  }
}

exports.getPlayersHandler = async (event) => {
  if (!event.pathParameters) {
    return proxyErrorResponse('Invalid request: does not include path parameters')
  }

  try {
    const result = await handlePlayerProxy(event.pathParameters.proxy, event.httpMethod, event.body)
    if (result.errors) {
      return proxyErrorResponse(result.errors)
    } else {
      return proxyResponse(result)
    }

  } catch (e) {
    logError(`getPlayersHandler() caught ${e.message}`)
    console.log(e.stack)
    return proxyErrorResponse(e.message)
  }
}

function proxyResponse(result) {
  return {
    statusCode: 200,
    headers: {
      'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,x-requested-with',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST,GET,OPTIONS'
    },
    body: JSON.stringify(result)
  }
}

function proxyErrorResponse(errors) {
  if (Array.isArray(errors)) {
    return proxyResponse({ errors: errors })
  } else {
    return proxyResponse({ errors: [ errors ] })
  }
}
