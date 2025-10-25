import { logError } from '../helpers/log'
import { GameTransitions } from './game'
import { processDreamInstruction, processDreamConditional } from './dream'

export function executeDreamAction(game, action) {
  action = resolveAction(game, action.tag)

  // logDebug(`executeDreamAction() ${JSON.stringify(action, null, 2)}`)
  let response = {
    transition: GameTransitions.CONTINUE,
    actions: null
  }

  action.steps.forEach(step => {
    if (step.narrate) {
      game.narrator.say(step.narrate)
    } else if (step.instruction) {
      processDreamInstruction(game, step.instruction, response)
    } else if (step.conditional) {
      processDreamConditional(game, step.conditional, response)
    } else if (step.action) {
      if (!response.actions) { response.actions = [] }
      response.actions.push(resolveAction(game, step.action.tag))
    }
  })
  return response
}

export function resolveAction(game, tag) {
  let match = game.dream.actions.find(action => { return action.tag === tag })
  if (match) {
    return match
  } else {
    logError(`resolveAction() umatched action tag:${tag}`)
    return { tag: tag, title: tag }
  }
}
