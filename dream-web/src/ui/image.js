import * as uiAnimate from './animation'

export const AppImages = {
  LOGO: 'app-logo.png',
  SETTINGS: 'button-settings.png',
  CLOSE: 'button-close.png',
  ERROR: 'button-error.png'
}

export const GameImages = {
  SLEEP: 'button-ellipses.png',
  REMEMBER: 'button-star.png'
}

export async function show(image) {
  const container = document.getElementById('image')
  if (container.firstChild) {
    await uiAnimate.fadeOut(container)
    while (container.firstChild) {
      container.removeChild(container.firstChild)
    }
  } else {
    container.style.opacity = '0'
  }

  if (typeof image === 'string') {
    image = await load(image)
  }

  return new Promise(resolve => {
    let img = document.createElement('img')
    img.src = image.src
    container.appendChild(img)
    uiAnimate.fadeIn(container)
      .then(() => {
        resolve()
      })
  })
}

export async function load(uri) {
  return new Promise((resolve, reject) => {
    let loaded = new Image()
    loaded.onload = () => {
      resolve(loaded)
    }
    loaded.onerror = () => {
      reject(new Error(`Could not load ${uri}`))
    }
    loaded.src = `/images/${uri}`
  })
}

export async function hide() {
  const container = document.getElementById('image')
  if (container.firstChild) {
    await uiAnimate.fadeOut(container)
    while (container.firstChild) {
      container.removeChild(container.firstChild)
    }
  }
}
