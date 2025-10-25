import * as a from './animation'
import { GameText } from '../client/game/game'
import { debugEnabled } from '../client/helpers/log'

const NARRATION_INTERVAL = 20
const NARRATION_LONG_INTERVAL = 400
// In the interpreter (server-side) a | denotes a blank line in a string literal
const NARRATION_BLANK = '|'
const NARRATION_BLANKS = /\|/g

export async function show(text, className = 'narration-text') {
  if (debugEnabled()) {
    return showImmediate(text, className)
  }

  text = fixLeadingWhitespaceForIndentation(text)
  return new Promise(resolve => {
    if (Array.isArray(text)) {
      narrateArray(text, resolve, className)
    } else {
      narrate(text, resolve, className)
    }
  })
}

export async function hide() {
  const narration = document.getElementById('narration')
  if (narration.firstChild) {
    await a.fadeOut(narration)
    while (narration.firstChild) {
      narration.removeChild(narration.firstChild)
    }
  }
  narration.style.opacity = 1
}

export async function showImmediate(text, className = 'narration-text') {
  text = fixLeadingWhitespaceForIndentation(text)

  if (Array.isArray(text)) {
    text = text.join('</br>')
  }
  let narration = document.getElementById('narration')
  narration.style.opacity = 0
  if (narration.className !== className) {
    narration.className = className
  }

  // See fixLeadingWhiteSpaceInString() below
  text = text.replace(NARRATION_BLANKS, '&nbsp;')

  narration.innerHTML = text
  await a.fadeIn(narration)
}

function narrateArray(array, resolve, className) {
  const text = array.shift()
  narrate(text, () => {

    if (array.length > 0) {
      narrateArray(array, resolve, className)
    } else {
      resolve()
    }

  })
}

function narrate(text, resolve, className) {
  const element = document.getElementById('narration')
  if (element.className !== className) {
    element.className = className
  }

  let interval = NARRATION_INTERVAL
  if (text === '...') {
    interval = NARRATION_LONG_INTERVAL
  }

  const timer = setInterval(() => {
    if ((text.length === 0) || (text === GameText.BLANK)) {
      element.innerHTML += '</br>'
      clearInterval(timer)
      resolve()
      return
    }

    let c = text.substring(0, 1)
    text = text.substring(1)
    if (c === NARRATION_BLANK) { // yuck - see fixLeadingWhiteSpaceInString() below
      element.innerHTML += '&nbsp;'
    } else {
      element.innerHTML += c
    }

  }, interval)
}

function fixLeadingWhitespaceForIndentation(text) {
  if (Array.isArray(text)) {

    let fixed = []
    text.forEach(t => {
      fixed.push(fixLeadingWhiteSpaceInString(t))
    })
    return fixed

  } else {
    return fixLeadingWhiteSpaceInString(text)
  }
}

function fixLeadingWhiteSpaceInString(string) {
  /*
  Very important !!
  Replacing ' ' with '&nbsp;' throughout the entire string solves correctly for indenting quoted speech at the start of the line but breaks text wrapping inside the narration Div
  Therefore, only replace ' ' with '&nbsp;' for leading whitespace, not the whole string
  */
  if (string.charAt(0) !== ' ') {
    return string
  }

  let fixed = ''
  let doReplace = true
  for (let c of string) {
    if (doReplace && (c === ' ')) {
      fixed += NARRATION_BLANK
    } else {
      doReplace = false
      fixed += c
    }
  }
  return fixed
}
