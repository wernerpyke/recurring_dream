export function interpretGameBlocks(gameTag, blocks) {
  let result = {
    tag: gameTag,
    title: null,
    errors: null
  }

  const game = findBlock(blocks, 'create-game')
  if (!game) {
    addError(result, 'Interpreter could not find @game block')
    return result
  }

  result.title = game.title
  result.steps = game.steps

  return result
}

export function interpretDreamBlocks(dreamTag, blocks) {
  let result = {
    tag: dreamTag,
    errors: null
  }

  let dream = findBlock(blocks, 'create-dream')
  if (!dream) {
    addError(result, 'Interpreter could not find @dream block')
    return result
  } else if (dream.errors && (dream.errors.length > 0)) {
    result.errors = dream.errors
    return result
  }

  /*
  let objects = interpretObjects(blocks)
  if (objects.errors) {
    result.errors = objects.errors
    return result
  }
  objects = objects.objects
  */

  const actions = interpretActions(blocks)

  return {
    tag: dreamTag,
    title: dream.title,
    actions: actions,
    // objects: objects,
    steps: dream.steps
  }
}

export function interpretChapterBlocks(chapterTag, blocks) {
  const block = blocks[0]
  return {
    tag: chapterTag,
    title: block.title,
    steps: block.steps
  }
}

function interpretActions(blocks) {

  let result = []
  for (let block of blocks) {

    let cloned = null
    if (block.type === 'create-action') { // stand-alone actions
      cloned = JSON.parse(JSON.stringify({
        tag: block.tag,
        title: block.title,
        steps: block.steps
      }))
      delete block.title
      delete block.steps

    } else if (block.action && block.action.title) { // nested actions
      cloned = JSON.parse(JSON.stringify({
        tag: block.action.tag,
        title: block.action.title,
        steps: block.action.steps
      }))
      delete block.action.title
      delete block.action.steps
    }

    let steps = null
    if (cloned) {
      result.push(cloned)
      steps = cloned.steps
    } else if (block.steps) {
      steps = block.steps
    } else if (block.conditional) {
      if (block.conditional.steps) {
        steps = block.conditional.steps
      } else if (block.conditional.cases) {
        steps = []
        for (let c of block.conditional.cases) {
          steps = steps.concat(c.steps)
        }
      }
    }

    if (steps && (steps.length > 0)) {
      // note, do not filter steps for only 'action' items
      // here since there my be 'action' items nested further down the tree
      result = result.concat(interpretActions(steps))
    }
  }
  return result
}

/*
function interpretObjects(blocks) {
  let result = {
    objects: [],
    errors: null
  }

  blocks.forEach(block => {
    const object = {
      tag: block.tag,
      title: block.title,
      narration: []
    }
    block.steps.forEach(step => {
      if (step.narrate) {
        object.narration.push(step.narrate)
      } else {
        addError(result, `Invalid todo in @object ${JSON.stringify(step)}`)
      }
    })
    result.objects.push(object)
  })
  return result
}
*/

function findBlock(blocks, type, tag = null) {
  for (let block of blocks) {
    if (block.type === type) {
      if (tag) {
        if (block.tag === tag) {
          return block
        }
      } else {
        return block
      }
    }
  }
}

function addError(object, error) {
  if (!object.errors) {
    object.errors = []
  }
  object.errors.push(error)
}
