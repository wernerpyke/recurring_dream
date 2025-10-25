import { GameTransitions } from './game'
import { isParseableObject, isParseableValue, parseObject, parseValue } from '../helpers/parsable'
import { processSetInstruction } from './instruction'
import { resolveObject } from './object'
import { interpolateText } from './interpolation'
import { evaluateConditional } from './conditional'
import { resolveAction } from './action'
import { logError, logDebug } from '../helpers/log'

export function executeDreamSteps(game, steps, response) {
  // logDebug(`executeDreamSteps() ${JSON.stringify(steps)}`)
  for (let step of steps) {
    if (step.narrate) {
      game.narrator.say(step.narrate)
    } else if (step.instruction) {
      processDreamInstruction(game, step.instruction, response)
    } else if (step.conditional) {
      processDreamConditional(game, step.conditional, response)
    } else if (step.action) {
      const action = resolveAction(game, step.action.tag)
      if (!response.actions) { response.actions = [] }
      response.actions.push(action)
    }
  }
}

export function processDreamInstruction(game, instruction, response) {
  // logDebug(`processDreamInstruction() ${JSON.stringify(instruction)}`)
  switch (instruction.tag) {
    case 'exit':
      response.transition = GameTransitions.EXIT_DREAM
      return
    case 'die':
      response.transition = GameTransitions.DIE_FROM_DREAM
      return
    case 'read':
      game.book.markChapterAsReadable(parseObject(instruction.value))
      return
    case 'enter':
      response.transition = GameTransitions.ENTER_DREAM
      response.tag = instruction.value
      return
    case 'set':
      let value = instruction.set.value

      if (isParseableObject(value)) {
        value = resolveObject(game, parseObject(value))
      } else if (isParseableValue(value)) {
        value = parseValue(value)
      }

      processSetInstruction(game, instruction.set, value)
      return
    case 'debug':
      const debug = interpolateText(game, instruction.value)
      logDebug(`
        ${debug}
      `)
      break
    default:
      logError(`processDreamInstruction() invalid instruction tag ${instruction.tag}`)
  }
}

export function processDreamConditional(game, conditional, response) {
  // logDebug(`processDreamConditional() ${JSON.stringify(conditional)}`)
  const result = evaluateConditional(game, conditional)
  if (result.matched) {
    executeDreamSteps(game, result.steps, response)
  }
}
