import { logDebug, logError } from '../helpers/log'
import { isParseableGetSet, parseGetSet, parseValue, parseTagParts } from './parser'

export default class Block {

  constructor(literalIndentation = '    ') {
    this.type = null
    this.tag = null

    this.literalIndentation = literalIndentation

    this.status = 'empty'
    this.errors = null

    this.currentChild = null
    this.steps = []

    this.children = {
      push: (block) => {

        switch (block.type) {
          case 'create-conditional':
            const conditional = block.conditional
            conditional.steps = block.steps
            this.steps.push({ conditional: conditional })
            break
          case 'create-action':
            this.steps.push({
              action: { tag: block.tag, title: block.title, steps: block.steps }
            })
            break
          case 'create-object':
            // this case handles the creation of @object with a block
            this.steps.push({
              object: { tag: block.tag, title: block.title, steps: block.steps }
            })
            break
          case 'block':
            if (this.type === 'create-conditional') {
              this.conditional.cases.push({
                value: parseValue(block.value),
                steps: block.steps
              })
            } else {
              logError(`Block.children() cannot add child to ${this.type}`)
            }
            break
          default:
            logDebug(`Block.children() skipping block with type:${block.type}`)
        }
      }
    }

  }

  addLine(line) {
    if (this.currentChild) {
      return addLineToChild(this, line)
    }

    if (line.newBlock && this.status !== 'empty') { // child block
      logDebug(`${this.literalIndentation}Block NEW CHILD BLOCK ${line.type} ${line.text}`)
      this.currentChild = new Block(`${this.literalIndentation}    `)
      return addLineToChild(this, line)
    }

    // logDebug(`${this.literalIndentation}Block.addLine() ${line.number} ${line.type} newBlock:${line.newBlock} >${line.text}<`)

    switch (line.type) {
      case 'object':
        if (this.status === 'empty') {
          return createObject(this, line)
        } else if (this.type === 'create-game') {
          return addGameObject(this, line)
        } else {
          return addError(this, line, `Cannot create object inside block ${this.type}`)
        }

      case 'action':
        if (this.status === 'empty') {
          return createAction(this, line)
        } else if (this.status === 'open') {
          return addAction(this, line)
        } else {
          return addError(this, line, `Cannot add action to block ${this.type} with status ${this.status}`)
        }

      case 'instruction':
        if (this.status === 'open') {
          return addInstruction(this, line)
        } else {
          return addError(this, line, `Cannot add instruction to block ${this.type} with status ${this.status}`)
        }

      case 'conditional':
        if (this.status === 'empty') {
          return createConditional(this, line)
        } else {
          return addError(this, line, `Cannot create a conditional from block ${this.type} with status ${this.status}`)
        }

      case 'literal':
        if (this.status === 'open') {
          return addLiteral(this, line)
        } else {
          return addError(this, line, `Cannot add literal to block ${this.type} with status ${this.status}`)
        }

      case 'new-block':
        if (line.text && line.text.length > 0) {
          this.value = line.text
        } else {
          this.value = null
        }
        this.type = 'block'
        this.status = 'open'
        return true
      case 'block-end':
        this.status = 'closed'
        return true
      default:
        return addError(this, line, `Invalid line type ${line.type}`)
    }
  }

  get closed() {
    return this.status === 'closed'
  }

  get valid() {
    /*
    logDebug(`${this.literalIndentation}Block type:${this.type} tag:${this.tag} title:${this.title}`)
    this.steps.forEach(step => {
      logDebug(`${this.literalIndentation}${JSON.stringify(step, null, 2)}`)
    })
    */

    /*
    if (this.children) {
      this.children.forEach(child => {
        if (!child.valid) {
          return false
        }
      })
    }
    */

    return !this.errors
  }

}

function createObject(block, line) {
  block.status = 'open'
  block.type = 'create-object'
  block.tag = chompWord(line)
  block.title = line.text

  logDebug(`${block.literalIndentation}Block.createObject() type:${block.type} tag:${block.tag} title:${block.title}`)

  if (block.tag === 'game') {
    block.type = 'create-game'
    block.title = line.text
  } else if (block.tag === 'dream') {
    block.type = 'create-dream'
    // See interpretGameBlocks.interpretGameBlocks
    // if the @dream is specified in the main game file then it has just the tag
    // therefore, don't pull out a tag now, just store the title
    block.title = line.text
  } else if (block.tag === 'chapter') {
    block.type = 'create-chapter'
    block.title = line.text
  }

  if (!block.title) {
    return addError(block, line, `No title for object ${block.tag}`)
  }

  // console.log(`createObject() tag:${block.object.tag} title:${block.object.title}`)

  return true
}

function createAction(block, line) {
  block.status = 'open'
  block.type = 'create-action'
  if (line.suppressTag) {
    block.tag = `action${line.number}`
  } else {
    block.tag = chompWord(line)
  }
  block.title = line.text

  logDebug(`${block.literalIndentation}Block.createAction() type:${block.type} tag:${block.tag} title:${block.title}`)

  return true
}

function createConditional(block, line) {
  let conditional = null

  if (isParseableGetSet(line)) {
    conditional = parseGetSet(line)
    conditional.value = parseValue(conditional.value)
  } else {
    conditional = {
      tag: parseTagParts(chompWord(line)),
      operator: 'to',
      cases: []
    }

    delete block.steps
  }

  if (!conditional) {
    return addError(block, line, 'Invalid conditional, not a valid get/set form')
  }

  block.status = 'open'
  block.type = 'create-conditional'
  block.tag = null
  block.conditional = conditional

  logDebug(`${block.literalIndentation}Block.createConditional() conditional:${JSON.stringify(conditional)}`)

  return true
}

function addGameObject(block, line) {
  let object = {
    type: chompWord(line),
    tag: null
  }

  switch (object.type) {
    case 'dream':
    case 'chapter':
      object.tag = chompWord(line)
      break
    default:
      // this case handles @object creation without a block, i.e. not a child
      // for the case that handles @object creation that is a block see addLineToChild()
      // where block.children.push(block.currentChild)
      object.tag = object.type
      delete object.type
  }

  if (line.text && (line.text.length > 0)) {
    object.title = line.text
  }

  logDebug(`addGameObject() ${block.type} ${JSON.stringify(object)}`)

  switch (object.type) {
    case 'dream':
      block.steps.push({ dream: { tag: object.tag } })
      break
    case 'chapter':
      block.steps.push({ chapter: { tag: object.tag, title: object.title } })
      break
    default:
      block.steps.push({ object: object })
  }

  return true
}

function addAction(block, line) {
  block.steps.push({
    action: {
      tag: chompWord(line)
    }
  })
  return true
}

function addInstruction(block, line) {

  let instruction = {
    tag: null
  }

  if (isParseableGetSet(line)) {
    // set variable
    instruction.tag = 'set'
    instruction.set = parseGetSet(line)
  } else {
    instruction.tag = chompWord(line)
  }

  switch (instruction.tag) {
    case 'enter':
      instruction.value = chompWord(line)
      // TODO - find a better way to do this
      instruction.value = instruction.value.replace('dreams.', '')
      break
    case 'read':
    case 'debug':
      instruction.value = line.text
      break
    default:
  }

  block.steps.push({ instruction: instruction })

  return true
}

function addLineToChild(block, line) {
  if (!block.currentChild.addLine(line)) {
    block.errors = block.currentChild.errors
    return false
  }

  if (block.currentChild.closed) {
    block.children.push(block.currentChild)
    block.currentChild = null
  }
  return true
}

function addLiteral(block, line) {
  if (line.text.indexOf(block.literalIndentation) === 0) {
    line.text = line.text.substring(block.literalIndentation.length)
  }
  block.steps.push({ narrate: line.text })
  return true
}

function addError(block, line, error) {
  logError(`addError() ${line.number} ${error}`)
  if (!block.errors) {
    block.errors = []
  }

  block.status = 'error'
  block.errors.push({
    lineNumber: line.number,
    error: error
  })
  return false
}

export function chompWord(line) {
  let space = line.text.indexOf(' ')
  if (space > 0) {
    let word = line.text.substring(0, space)
    line.text = line.text.substring((space + 1))
    return word
  } else {
    let word = line.text
    line.text = ''
    return word
  }

}
