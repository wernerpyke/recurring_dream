import { isParseableObject, parseObject, isParseableValue, parseValue } from '../helpers/parsable'
import { interpolateText } from './interpolation'
import { resolveObject } from './object'
import { logError, logInfo } from '../helpers/log'

export function processGameInstruction(game, instruction, resolvedValue = null) {
  switch (instruction.tag) {
    case 'set':
      processSetInstruction(game, instruction.set, resolvedValue)
      break
    case 'debug':
      const debug = interpolateText(game, instruction.value)
      logInfo(`
        ${debug}
      `)
      break
    default:
      logError(`Game.processGameInstruction() invalid instruction tag ${instruction.tag}`)
  }
}

export function processSetInstruction(game, set, resolvedValue = null) {
  if (!resolvedValue) {
    resolvedValue = set.value
    if (isParseableObject(resolvedValue)) {
      resolvedValue = resolveObject(game, parseObject(resolvedValue))
    } else if (isParseableValue(resolvedValue)) {
      resolvedValue = parseValue(resolvedValue)
    }
  }

  // logDebug(`processSetInstruction() ${JSON.stringify(set.tag)} to ${resolvedValue}`)

  if (!Array.isArray(set.tag)) {
    // logDebug(`instruction.processSetInstruction() SET STATE ${set.tag}=${resolvedValue}`)
    game.setState(set.tag, resolvedValue)
    return
  }

  // TODO - build a better dot traversal
  switch (set.tag[0]) {
    case 'game':
      processGameSetInstruction(game, set, resolvedValue)
      break
    case 'state':
      processStateInstruction(game, set, resolvedValue)
      break
    case 'inventory':
      processInventorySetInstruction(game, set, resolvedValue)
      break
    case 'dreams':
      const dream = resolveObject(game, parseObject(set.tag[1]))
      if (dream) {
        // dream.available = resolvedValue
        dream[set.tag[2]] = resolvedValue
        // logDebug(`processSetInstruction() dreams.${dream.tag}[${set.tag[2]}]=${resolvedValue}`)
      } else {
        logError(`processSetInstruction() could not find dream for ${JSON.stringify(set)}`)
      }
      break
    default:
      processGameObjectSetInstruction(game, set, resolvedValue)
  }

}

function processGameSetInstruction(game, set, resolvedValue) {
  // logDebug(`processGameSetInstruction() ${JSON.stringify(set.tag)} to ${resolvedValue}`)
  if (set.tag[1] === 'state') {
    const tag = set.tag[2]
    game.setState(tag, resolvedValue, true)
  } else {
    game[set.tag[1]] = resolvedValue
  }
}

function processStateInstruction(game, set, resolvedValue) {
  // logDebug(`processStateInstruction() ${JSON.stringify(set.tag)} to ${resolvedValue}`)
  const tag = set.tag[1]
  game.setState(tag, resolvedValue, true)
}

function processInventorySetInstruction(game, set, resolvedValue) {
  // logDebug(`processInventorySetInstruction() ${JSON.stringify(set.tag)} to ${resolvedValue}`)
  const itemTag = parseObject(set.tag[1])
  if (set.tag.length === 2) {
    game.inventory.set(itemTag, resolvedValue)
    game.inventory.markItemAsUpdated(itemTag)
  } else {
    const item = game.inventory.get(itemTag)
    if (!item) {
      logError(`processInventorySetInstruction() invalid inventory item tag:${itemTag}`)
      return
    }
    const propertyToSet = set.tag[2]
    switch (propertyToSet) {
      case 'tag':
        logError(`processInventorySetInstruction() cannot set tag property of item ${itemTag}`)
        break
      case 'narration':
        item.narration = applySetOperator(set.operator, item.narration, resolvedValue)
        game.inventory.markItemAsUpdated(item.tag)
        break
      default:
        const currentValue = item[propertyToSet]
        const newValue = applySetOperator(set.operator, currentValue, resolvedValue)
        item[propertyToSet] = newValue
        game.inventory.markItemAsUpdated(item.tag)
    }
  }
}

function processGameObjectSetInstruction(game, set, resolvedValue) {
  // logDebug(`processGameObjectSetInstruction() ${JSON.stringify(set.tag)} to ${resolvedValue}`)
  const object = game.getGameObject(set.tag[0])
  if (!object) {
    logError(`processGameObjectSetInstruction() could not find game object for ${JSON.stringify(set)}`)
    return
  }
  const propertyToSet = set.tag[1]
  switch (propertyToSet) {
    case 'tag':
      logError(`processGameObjectSetInstruction() cannot set tag property of item ${itemTag}`)
      break
    case 'narration':
      object.narration = applySetOperator(set.operator, object.narration, resolvedValue)
      break
    default:
      const currentValue = object[propertyToSet]
      const newValue = applySetOperator(set.operator, currentValue, resolvedValue)
      object[propertyToSet] = newValue
  }
}

function applySetOperator(operator, to, value) {
  // logDebug(`applySetOperator() operator:${JSON.stringify(operator)} to:${to} value:${JSON.stringify(value)}`)

  if (!to) {
    // to is currently undefined
    return value
  }

  if (Array.isArray(to)) {

    switch (operator) {
      case 'add':
      case 'append':
        to.push(value)
        return to
      case 'prepend':
        to.unshift(value)
        return to
      case 'subtract':
        logError(`applySetOperator() TODO implement support for Array subtract operator ${operator}`)
        return [ value ]
      default:
        return [ value ]
    }

  } else {

    switch (operator) {
      case 'append':
      case 'add':
        return to + value
      case 'subtract':
        return to - value
      case 'prepend':
        return value + to
      default:
        return value
    }

  }
}
