import 'babel-polyfill'
import * as uiNarrate from './narration'
import * as uiAnimate from './animation'
import * as uiTitle from './title'
import * as uiImage from './image'

import { debugEnabled } from '../client/helpers/log'

export const EXIT_DREAM_DELAY = 2000
const LOADING_INDICATOR_DELAY = 500
const ACTION_DELAY = debugEnabled() ? 5 : 500 // 1000

export async function display(response) {

  if (response.title) {
    await uiTitle.show(response.title)
  }

  if (response.image) {
    await uiImage.show(response.image)
  }

  if (response.narration) {
    await narrate(response.narration)
  }

  if (response.actions) {
    await showActions(response.actions)
  }
}

export async function clear() {
  clearControlAction()
  clearActions()
  await uiNarrate.hide()
  await uiImage.hide()
}

export async function narrate(text) {
  if (text) {
    await uiNarrate.show(text)
  }
}

export async function read(response) {
  await uiImage.hide()
  await uiTitle.show(response.title, 'reading-text')
  await uiNarrate.showImmediate(response.narration, 'reading-text')
  await showActions(response.actions)
}

let loadingTimeout = null
export function showLoading() {
  loadingTimeout = setTimeout(() => {
    loadingTimeout = null
    setElementContent('controls', '<img src="/images/loading.gif"/>')
  }, LOADING_INDICATOR_DELAY)
}

export function hideLoading() {
  if (loadingTimeout) {
    clearTimeout(loadingTimeout)
    loadingTimeout = null
  } else {
    clearElementContent('controls')
  }
}

export function showControlAction(image, action) {
  let button = document.createElement('button')
  button.id = 'control_action'
  button.innerHTML = `<img src="/images/${image}"/>`
  button.onclick = action
  setElementContent('controls', button)
}

export function clearControlAction() {
  clearElementContent('controls')
}

export function showError(message) {
  showControlAction(uiImage.AppImages.ERROR, () => {
    alert(message)
  })
}

export async function delay(ms) {
  return new Promise(resolve => {
    // console.log(`ui.delay() ${ms}`)

    let resolved = false
    const timeout = setTimeout(() => {
      if (!resolved) {
        resolved = true
        // console.log('ui.delay() resolve on timeout')
        document.onclick = null
        resolve()
      }
    }, ms)

    document.onclick = () => {
      if (!resolved) {
        resolved = true
        // console.log('ui.delay() resolve on click')
        clearTimeout(timeout)
        document.onclick = null
        resolve()
      }
    }
  })
}

export async function goDark() {
  return new Promise(resolve => {
    const element = document.getElementById('app')
    Promise.all([
      uiImage.hide(),
      uiTitle.hide(),
      uiNarrate.hide()
    ]).then(() => {
      uiAnimate.toMode(element, uiAnimate.MODES.DARK, resolve)
    })
  })
}

export async function goLight() {
  return new Promise(resolve => {
    const element = document.getElementById('app')

    Promise.all([
      uiTitle.hide(),
      uiNarrate.hide()
    ]).then(() => {
      uiAnimate.toMode(element, uiAnimate.MODES.LIGHT, resolve)
    })

  })
}

export function goDead() {
  return new Promise(resolve => {
    let element = document.getElementById('app')
    uiAnimate.toMode(element, uiAnimate.MODES.DEAD, resolve)
  })
}

export function setPageTitle(title) {
  const element = document.getElementById('page-title')
  element.innerText = title
}

// -- helpers

async function showActions(actions) {
  if (appIsDisplayingNarration()) {
    await delay(ACTION_DELAY)
  }

  const actionClass = appIsDark() ? 'action-dark' : 'action-light'

  let container = document.getElementById('actions')
  while (container.firstChild) {
    container.removeChild(container.firstChild)
  }
  container.style.opacity = '0'

  actions.forEach(action => {
    let column = document.createElement('div')
    column.className = 'column action'
    let button = document.createElement('button')
    button.id = `action_${action.tag}`
    button.className = actionClass
    if (action.image) {
      button.innerHTML = `<img src="/images/${action.image}"/>`
    } else {
      button.innerText = action.title
    }
    button.onclick = action.action
    column.appendChild(button)
    container.appendChild(column)
  })
  await uiAnimate.fadeIn(container)
}

function clearActions() {
  clearElementContent('actions')
}

function appIsDark() {
  let app = document.getElementById('app')
  let mode = app.getAttribute('mode')
  return mode === 'dark'
}

function appIsDisplayingNarration() {
  let narration = document.getElementById('narration')
  return (narration.firstChild !== null)
}

function setElementContent(elementId, content) {
  let container = document.getElementById(elementId)
  while (container.firstChild) {
    container.removeChild(container.firstChild)
  }
  if (typeof content === 'string') {
    container.innerHTML = content
  } else {
    container.appendChild(content)
  }
}

function clearElementContent(elementId) {
  let container = document.getElementById(elementId)
  while (container.firstChild) {
    container.removeChild(container.firstChild)
  }
}
