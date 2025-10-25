import * as a from './animation'
import { GameText } from '../client/game/game'

export async function show(text, className = 'narration-text') {
  let title = document.getElementById('title')
  if (title.innerText && title.innerText.trim().length > 0) {
    await a.fadeOut(title)
  }
  title.style.opacity = '0'
  if (title.className !== className) {
    title.className = className
  }

  if (text === GameText.BLANK) {
    title.innerText = ''
  } else {
    title.innerText = text
    await a.fadeIn(title)
  }
}

export async function hide() {
  const title = document.getElementById('title')
  if (title.innerText && title.innerText.trim().length > 0) {
    await a.fadeOut(title)
    title.innerText = ''
  }
  title.style.opacity = '1'
}
