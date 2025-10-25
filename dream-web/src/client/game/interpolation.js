
import { logError } from '../helpers/log'

export function interpolateText(game, text) {
  if (text.indexOf('#') >= 0) {
    let interpolations = parseInterpolation(text)
    interpolations.forEach(interpolation => {
      text = text.replace(interpolation.text, resolveInterpolation(game, interpolation))
    })
  }
  return text
}

function parseInterpolation(text) {
  let from = 0
  let result = []
  while (from >= 0) {
    from = text.indexOf('#', (from + 1))
    if (from >= 0) {
      let to = text.indexOf(' ', from)
      if (to < from) { // the interpolation is at the end of the sentence
        to = text.length
      }
      result.push({
        text: trimPunctuation(text.substring(from, to))
      })
    }
  }
  result.forEach(interpolation => {
    interpolation.value = interpolation.text.substring(1)
    if (interpolation.value.indexOf('.') > 0) {
      interpolation.value = interpolation.value.split('.')
    }
  })
  return result
}

function trimPunctuation(text) {
  if (text.endsWith('.') ||
          text.endsWith('?') ||
          text.endsWith(',') ||
          text.endsWith('!') ||
          text.endsWith(';')) {
    return text.substring(0, (text.length - 1))
  }
  return text
}

function resolveInterpolation(game, interpolation) {
  // logDebug(`resolveInterpolation() ${JSON.stringify(interpolation)}`)

  if (Array.isArray(interpolation.value)) {
    switch (interpolation.value[0]) {
      case 'chapters':
        return resolveChapterInterpolation(game, interpolation)
      case 'state':
        return resolveStateInterpolation(game, interpolation)
      case 'inventory':
        return resolveInventoryInterpolation(game, interpolation)
      default:
        // attempt to interpolate based on a game object
        const object = game.getGameObject(interpolation.value[0])
        if (object) {
          const value = object[interpolation.value[1]]
          if (!value) {
            logError(`resolveInterpolation() invalid game object property:${interpolation.value[2]}`)
            return interpolation.text
          }
          if (Array.isArray(value)) {
            if (value.length > 1) {
              return value.join('\n')
            } else {
              return value[0].toString()
            }
          }
          return value.toString()
        }
        logError(`resolveInterpolation() invalid interpolation value ${JSON.stringify(interpolation.value)}`)
        return interpolation.text
    }
  } else {
    logError(`resolveInterpolation() TODO implement resolution of non-object ${interpolation.value}`)
    return interpolation.text
  }
}

function resolveChapterInterpolation(game, interpolation) {
  const chapter = game.book.getChapter(interpolation.value[1])
  if (!chapter) {
    logError(`resolveChapterInterpolation() invalid chapter tag:${interpolation.value[1]}`)
    return interpolation.text
  }
  return chapter.read
}

function resolveStateInterpolation(game, interpolation) {
  const state = game.getStateEager(interpolation.value[1])
  if (!state) {
    logError(`resolveStateInterpolation() invalid state key:${interpolation.value[1]}`)
    return interpolation.text
  }
  return state
}

function resolveInventoryInterpolation(game, interpolation) {
  const item = game.inventory.get(interpolation.value[1])
  if (item) {
    const value = item[interpolation.value[2]]
    if (!value) {
      logError(`resolveInventoryInterpolation() invalid inventory item value:${interpolation.value[2]}`)
      return interpolation.text
    }
    return value.toString()
  } else {
    logError(`resolveInventoryInterpolation() invalid inventory item tag:${interpolation.value[1]}`)
    return interpolation.text
  }
}
