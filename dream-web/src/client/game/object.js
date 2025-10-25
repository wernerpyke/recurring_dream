export function processObject(game, object) {
  let o = {
    tag: object.tag,
    title: object.title,
    narration: null
  }

  if (object.steps) {
    for (let step of object.steps) {
      if (step.narrate) {
        if (!o.narration) { o.narration = [] }
        o.narration.push(step.narrate)
      }
    }
  }

  game.objects.push(o)
}

export function resolveObject(game, tag) {
  let match = null

  // first try to resolve the object within the current dream
  if (game.dream && game.dream.objects) {
    match = game.dream.objects.find(object => { return object.tag === tag })
  }

  if (match) {
    return match
  }

  // then try to resolve it as a dream
  match = game.dreams.find(dream => { return dream.tag === tag })
  if (match) {
    return match
  }

  // finally, try to match it to a game object
  match = game.getGameObject(tag)
  if (match) {
    return match
  }

  logError(`resolveObject() umatched object tag:${tag}`)
  return null
}
