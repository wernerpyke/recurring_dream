import * as a from './animation'
import { GameText } from '../client/game/game'
import { debugEnabled } from '../client/helpers/log'

const NARRATION_INTERVAL = 20
// In the interpreter (server-side) a | denotes a blank line in a string literal
const NARRATION_BLANK = '|'
const NARRATION_BLANKS = /\|/g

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

export async function show(text, className = 'narration-text') {
  if (debugEnabled()) {
    return showImmediate(text, className)
  }

  text = fixLeadingWhitespaceForIndentation(text)

  return new Promise(resolve => {
    let narration = document.getElementById('narration')
    narration.innerHTML = ''
    if (narration.className !== className) {
      narration.className = className
    }
    let timer = setInterval(() => {
      if (Array.isArray(text)) {
        narrateArray(text, narration, timer, resolve)
      } else {
        text = narrateText(text, narration, timer, resolve)
      }
    }, NARRATION_INTERVAL)
  })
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

function narrateText(text, narration, timer, resolve) {
  text = narrateChar(narration, text)
  if (text.length === 0) {
    clearInterval(timer)
    resolve()
  }
  return text
}

function narrateArray(text, narration, timer, resolve) {
  let line = text[0]

  if (line === GameText.BLANK) {
    line = '' // will cause </br> below
  } else {
    line = narrateChar(narration, line)
  }

  if (line.length > 0) {
    text[0] = line
  } else {
    text.shift()
    if (text.length > 0) {
      narration.innerHTML += '</br>'
    } else {
      clearInterval(timer)
      resolve()
    }
  }
}

function narrateChar(narration, text) {
  let c = text.substring(0, 1)

  if (c === NARRATION_BLANK) { // yuck - see fixLeadingWhiteSpaceInString() below
    narration.innerHTML += '&nbsp;'
  } else {
    narration.innerHTML += c
  }

  return text.substring(1)
}

function fixLeadingWhitespaceForIndentation(text) {
  // very important !!
  // replacing ' ' with '&nbsp;' throughout the entire string
  // solves correctly for indenting quoted speech at the start of the line
  // but breaks text wrapping inside the narration Div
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
