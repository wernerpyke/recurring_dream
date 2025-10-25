import Block from './block'

export function parseContentLines(lines) {
  return new Parser(lines)
}

class Parser {

  constructor(textLines) {
    this._errors = []

    let lines = []
    for (let i = 0; i < textLines.length; i++) {
      const text = textLines[i]
      let result = parseLine((i + 1), text)

      if (result.type) {
        lines.push(result)
      } else if (result.error) {
        this._errors.push(result)
      }
    }

    if (this.errors.length > 0) {
      return
    }

    this._blocks = []
    let block = new Block()
    for (let line of lines) {
      // console.log(`PARSER - GO ${line.number}`)
      if (!block.addLine(line)) {
        // console.log(`PARSER - DID NOT ADD LINE`)
        // console.log(block.errors)
        this._errors = this._errors.concat(block.errors)
        break
      } else if (block.closed) {
        if (block.valid) {
          this._blocks.push(block)
        }
        block = new Block()
      }
    }
  }

  get blocks() {
    return this._blocks
  }

  get errors() {
    if (this._errors.length > 0) {
      return this._errors
    } else {
      return false
    }
  }

}

function parseLine(lineNumber, text) {
  const trimmed = text.trim()

  if (trimmed.length === 0) {
    return {} // empty line
  } else if (trimmed === '}') {
    return {
      number: lineNumber,
      type: 'block-end'
    }
  } else if (trimmed.indexOf('//') === 0) {
    return {} // comment
  }

  const instruction = trimmed.substring(0, 1)
  const next = (trimmed.length > 1) ? trimmed.substring(1, 2) : null
  // console.log(`${lineNumber} instruction:${instruction} next:${next} ss:>${trimmed.substring(1, 1)}< from:>${trimmed}<`)
  const line = {
    number: lineNumber,
    type: null,
    text: trimmed.substring(1).trim()
  }

  switch (instruction) {
    case '@':
      line.type = 'object'
      checkForNewBlock(line)
      break
    case '$':
      line.type = 'action'
      if (next === ' ') { // auto-generate tag in Block createAction()
        line.suppressTag = true
      }
      checkForNewBlock(line)
      break
    case '?':
      line.type = 'conditional'
      checkForNewBlock(line)
      break
    case '!':
      line.type = 'instruction'
      checkForNewBlock(line)
      break
    case '.':
      if (next === '.') { // special case to handle the literal '...'
        line.type = 'literal'
        line.text = text
      } else {
        line.type = 'instruction'
        checkForNewBlock(line)
      }
      break
    case '|': // literal blank line
      line.type = 'literal'
      line.text = text
      break
    default:
      // check for a child block of a conditional
      // i.e. the cases of a switch statement
      // note that the normal checkForNewBlock() does not work here
      // since the first character is already removed from line.text as const instruction above
      if (trimmed.endsWith('{')) {
        line.newBlock = true
        line.type = 'new-block'
        line.text = trimmed.substring(0, (trimmed.length - 1)).trim()
      } else {
        line.type = 'literal'
        line.text = text
      }
      break
  }

  return line
}

export function isParseableGetSet(line) {
  const text = line.text
  return (text.indexOf('=') > 0) ||
      (text.indexOf('!=') > 0) ||
      (text.indexOf('>>') > 0) ||
      (text.indexOf('<<') > 0) ||
      (text.indexOf(' + ') > 0) ||
      (text.indexOf(' - ') > 0) ||
      (text.indexOf(' < ') > 0) ||
      (text.indexOf(' > ') > 0)
}

export function parseGetSet(line) {
  let result = {
    tag: null,
    operator: 'to',
    value: null
  }
  let tagEndIndex = 0
  let valueStartIndex = 0

  const text = line.text
  if (text.indexOf('!=') > 0) {
    result.operator = 'not'
    tagEndIndex = text.indexOf('!=')
    valueStartIndex = tagEndIndex + 2
  } else if (text.indexOf('>>') > 0) {
    result.operator = 'append'
    tagEndIndex = text.indexOf('>>')
    valueStartIndex = tagEndIndex + 2
  } else if (text.indexOf('<<') > 0) {
    result.operator = 'prepend'
    tagEndIndex = text.indexOf('<<')
    valueStartIndex = tagEndIndex + 2
  } else if (text.indexOf(' + ') > 0) {
    result.operator = 'add'
    tagEndIndex = text.indexOf(' + ')
    valueStartIndex = tagEndIndex + 3
  } else if (text.indexOf(' - ') > 0) {
    result.operator = 'subtract'
    tagEndIndex = text.indexOf(' - ')
    valueStartIndex = tagEndIndex + 3
  } else if (text.indexOf(' < ') > 0) {
    result.operator = 'less_than'
    tagEndIndex = text.indexOf(' < ')
    valueStartIndex = tagEndIndex + 3
  } else if (text.indexOf(' > ') > 0) {
    result.operator = 'greater_than'
    tagEndIndex = text.indexOf(' > ')
    valueStartIndex = tagEndIndex + 3
  } else {
    tagEndIndex = text.indexOf('=')
    valueStartIndex = tagEndIndex + 1
  }

  result.tag = text.substring(0, tagEndIndex).trim()
  result.tag = parseTagParts(result.tag)

  result.value = text.substring(valueStartIndex).trim()

  return result
}

export function parseTagParts(tag) {
  if (tag.indexOf('.') > 0) {
    return tag.split('.')
  }
  return tag
}

/*
export function isParseableValue(text) {
  const lower = text.trim().toLowerCase()
  switch (lower) {
    case 'y':
    case 'yes':
    case 'n':
    case 'no':
    case 'true':
    case 'false':
      return true
    default:
      return isNumber(text)
  }
}
*/

export function parseValue(text) {
  if (!text) {
    return null
  }

  const lower = text.trim().toLowerCase()
  switch (lower) {
    case 'y':
    case 'yes':
    case 'true':
      return true
    case 'n':
    case 'no':
    case 'false':
      return false
    default:
      if (/^\d+$/.test(text)) {
        // value is a number
        return parseInt(text)
      } else {
        return text
      }
  }
}

function checkForNewBlock(line) {
  if (line.text.endsWith('{')) {
    line.newBlock = true
    line.text = line.text.substring(0, (line.text.length - 1)).trim()
  }
}
