import { interpolateText } from './interpolation'

export default class Narrator {
  constructor(game) {
    this.game = game
    this._text = null
  }

  get text() {
    let t = this._text
    this._text = null
    return t
  }

  clearText() {
    this._text = null
  }

  say(text) {
    if (!text) {
      return
    }

    if (Array.isArray(text)) {
      text.map(t => { this.say(t) })
    } else {
      text = interpolateText(this.game, text)
      if (!this._text) {
        this._text = []
      }
      this._text.push(text)
    }
  }
}
