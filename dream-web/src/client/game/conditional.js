import { logError } from '../helpers/log'

export function evaluateConditional(game, conditional) {
  let result = {
    matched: false,
    steps: null
  }

  if (Array.isArray(conditional.tag)) {

    switch (conditional.tag[0]) {
      case 'chapters':
        result = evaluateChapterConditional(game, conditional)
        break
      case 'inventory':
        result = evaluateInventoryConditional(game, conditional)
        break
      case 'state':
        result = evaluateStateConditional(game, conditional)
        break
      default:
        // try to get a game object
        const object = game.getGameObject(conditional.tag[0])
        if (!object) {
          logError(`evaluateConditional() invalid game object tag:${conditional.tag[0]}`)
          return result
        }
        const value = object[conditional.tag[1]]
        result = applyConditionalOperator(value, conditional)
        return result
    }

    // logDebug(`evaluateConditional() ${JSON.stringify(conditional.tag)} returns:${result.matched}`)
    return result
  }

  // basic conditional
  result = applyConditionalOperator(game.getState(conditional.tag), conditional)

  // logDebug(`evaluateConditional() ${JSON.stringify(conditional.tag)} returns:${result.matched}`)
  return result
}

function evaluateChapterConditional(game, conditional) {
  // logDebug(`evaluateChapterConditional ${JSON.stringify(conditional)}`)
  let result = {
    matched: false
  }
  const chapter = game.book.getChapter(conditional.tag[1])
  if (!chapter) {
    logError(`evaluateChapterConditional() invalid chapter tag:${conditional.tag[1]}`)
    return result
  }
  const value = chapter.read
  result = applyConditionalOperator(value, conditional)
  // logDebug(`evaluateChapterConditional ${JSON.stringify(conditional)} RETURNS ${JSON.stringify(result)}`)
  return result
}

function evaluateStateConditional(game, conditional) {
  // logDebug(`evaluateStateConditional ${JSON.stringify(conditional)}`)
  let result = {
    matched: false
  }
  const tag = conditional.tag[1]
  const value = game.getState(tag, true)
  result = applyConditionalOperator(value, conditional)

  return result
}

function evaluateInventoryConditional(game, conditional) {
  // logDebug(`evaluateInventoryConditional() ${JSON.stringify(conditional)}`)
  let result = {
    matched: false
  }
  switch (conditional.tag[1]) {
    case 'contains':
      const contains = game.inventory.contains(conditional.tag[2])
      result = applyConditionalOperator(contains, conditional)
      break
    default:
      const itemTag = conditional.tag[1]
      const item = game.inventory.get(itemTag)
      if (item) {
        const propertyToGet = conditional.tag[2]
        const itemProperty = item[propertyToGet]
        result = applyConditionalOperator(itemProperty, conditional)
      } else {
        logError(`evaluateInventoryConditional() invalid inventory item tag ${itemTag}`)
      }
  }
  return result
}

function applyConditionalOperator(compare, conditional) {
  let result = {
    matched: false,
    steps: null
  }
  if (conditional.value) {
    // logDebug(`applyConditionalOperator() compare:${compare} to:${to} operator:${conditional.operator}`)

    switch (conditional.operator) {
      case 'less_than':
        result.matched = (compare < conditional.value)
        break
      case 'greater_than':
        result.matched = (compare > conditional.value)
        break
      case 'not':
        result.matched = (compare !== conditional.value)
        break
      default:
        result.matched = (compare === conditional.value)
    }

    if (result.matched) {
      result.steps = conditional.steps
    }

  } else if (conditional.cases) {

    for (let c of conditional.cases) {
      if (compare === c.value) {
        result.matched = true
        result.steps = c.steps
        break
      }
    }

    if (!result.matched) {
      // look for default/null case
      for (let c of conditional.cases) {
        if (!c.value) {
          result.matched = true
          result.steps = c.steps
          break
        }
      }
    }

  }

  return result
}
