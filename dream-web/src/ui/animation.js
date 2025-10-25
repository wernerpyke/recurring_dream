import { debugEnabled } from '../client/helpers/log'

const FADE_INCREMENT = debugEnabled() ? 0.1 : 0.05
const FADE_INTERVAL = debugEnabled() ? 10 : 50
const DARK_LIGHT_INTERVAL = debugEnabled() ? 10 : 20

export async function fadeOut(element) {
  // console.log(`animate.fadeOut() ${element.id}`)
  return new Promise(resolve => {
    let style = element.style
    let opacity = 1

    let timer = setInterval(() => {
      opacity -= FADE_INCREMENT
      if (opacity > 0) {
        style.opacity = opacity
      } else {
        style.opacity = 0
        clearInterval(timer)
        resolve()
      }
    }, FADE_INTERVAL)
  })

}

export async function fadeIn(element) {
  // console.log(`animate.fadeIn() ${element.id}`)
  return new Promise(resolve => {
    let style = element.style
    let opacity = 0
    let timer = setInterval(() => {
      opacity += FADE_INCREMENT
      if (opacity <= 1) {
        style.opacity = opacity
      } else {
        style.opacity = 1
        clearInterval(timer)
        resolve()
      }
    }, FADE_INTERVAL)
  })
}

export function toMode(element, toMode, resolve) {
  let fromMode = element.getAttribute('mode')
  if (fromMode === toMode) {
    resolve()
    return
  }

  let fromBg = WHITE
  let fromText = BLACK
  switch (fromMode) {
    case MODES.DARK:
      fromBg = BLACK
      fromText = WHITE
      break
    case MODES.DEAD:
      fromBg = RED
      fromText = WHITE
      break
  }

  let toBg = WHITE
  let toText = BLACK
  switch (toMode) {
    case MODES.DARK:
      toBg = BLACK
      toText = WHITE
      break
    case MODES.DEAD:
      toBg = RED
      toText = WHITE
      break
  }

  const style = element.style
  style.backgroundColor = `rgb(${fromBg.red},${fromBg.green},${fromBg.blue})`
  style.color = `rgb(${fromText.red},${fromText.green},${fromText.blue})`
  element.setAttribute('mode', toMode)

  const steps = 51 // (255 / 5)
  const bgInc = {
    red: (toBg.red - fromBg.red) / steps,
    green: (toBg.green - fromBg.green) / steps,
    blue: (toBg.blue - fromBg.blue) / steps
  }
  const textInc = {
    red: (toText.red - fromText.red) / steps,
    green: (toText.green - fromText.green) / steps,
    blue: (toText.blue - fromText.blue) / steps
  }

  const bg = { red: fromBg.red, green: fromBg.green, blue: fromBg.blue }
  const text = { red: fromText.red, green: fromText.green, blue: fromText.blue }

  let i = 0
  let done = false
  const timer = setInterval(() => {
    i++

    bg.red = Math.round(fromBg.red + (bgInc.red * i))
    bg.green = Math.round(fromBg.green + (bgInc.green * i))
    bg.blue = Math.round(fromBg.blue + (bgInc.blue * i))
    text.red = Math.round(fromText.red + (textInc.red * i))
    text.green = Math.round(fromText.green + (textInc.green * i))
    text.blue = Math.round(fromText.blue + (textInc.blue * i))

    // TODO - the below if check might be too brutish
    if ((bg.red === toBg.red) &&
        (bg.green === toBg.green) &&
        (bg.blue === toBg.blue)) {

      bg.red = toBg.red
      bg.green = toBg.green
      bg.blue = toBg.blue

      text.red = toText.red
      text.green = toText.green
      text.blue = toText.blue

      done = true
    }

    style.backgroundColor = `rgb(${bg.red},${bg.green},${bg.blue})`
    style.color = `rgb(${text.red},${text.green},${text.blue})`

    if (done) {
      clearInterval(timer)
      resolve()
    }
  }, DARK_LIGHT_INTERVAL)

}

export const MODES = {
  LIGHT: 'light',
  DARK: 'dark',
  DEAD: 'dead'
}

const BLACK = { red: 0, green: 0, blue: 0 } // [0, 0, 0]
const WHITE = { red: 255, green: 255, blue: 255 } // [255, 255, 255]
const RED = { red: 112, green: 8, blue: 4 } // [112, 8, 4]

/*
export function toDark(element, resolve) {
  let style = element.style
  let i = 0
  let timer = setInterval(() => {
    if (i < 255) {
      const iv = 255 - i
      style.backgroundColor = `rgb(${iv},${iv},${iv})`
      style.color = `rgb(${i},${i},${i})`
      i += 5
    } else {
      clearInterval(timer)
      resolve()
    }
  }, DARK_LIGHT_INTERVAL)
}
*/

/*
export function toLight(element, resolve) {
  // TODO - there is a bug here
  // when animating from 'dead' to 'awake'
  // the backgroundColor first blips through rgb(0,0,0)
  // the fix is to make a more generic animateColor(bgFrom, bgTo, textFrom, textTo)
  const style = element.style
  let i = 0
  const timer = setInterval(() => {
    if (i < 255) {
      const iv = 255 - i
      style.backgroundColor = `rgb(${i},${i},${i})`
      style.color = `rgb(${iv},${iv},${iv})`
      i += 5
    } else {
      clearInterval(timer)
      resolve()
    }
  }, DARK_LIGHT_INTERVAL)
}
*/

/*
export function toDead(element, resolve) {
  const style = element.style
  const fromColor = [0, 0, 0]
  const toColor = [112, 8, 4]

  const increment = (255 / 5)
  const redIncrement = (toColor[0] - fromColor[0]) / increment
  const greenIncrement = (toColor[1] - fromColor[1]) / increment
  const blueIncrement = (toColor[2] - fromColor[2]) / increment

  const bgColor = [fromColor[0], fromColor[1], fromColor[2]]

  let i = 0
  let done = false
  const timer = setInterval(() => {
    i++

    bgColor[0] = Math.round(fromColor[0] + (redIncrement * i))
    bgColor[1] = Math.round(fromColor[1] + (greenIncrement * i))
    bgColor[2] = Math.round(fromColor[2] + (blueIncrement * i))

    if (bgColor[0] >= toColor[0]) {
      bgColor[0] = toColor[0]
      bgColor[1] = toColor[1]
      bgColor[2] = toColor[2]
      done = true
    }
    style.backgroundColor = `rgb(${bgColor[0]},${bgColor[1]},${bgColor[2]})`

    if (done) {
      clearInterval(timer)
      resolve()
    }
  }, DARK_LIGHT_INTERVAL)

}
*/
