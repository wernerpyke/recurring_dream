export default class State {
  constructor() {
    this.map = new Map()
  }

  set(tag, value) {
    this.map.set(tag, value)
  }

  get(tag) {
    return this.map.get(tag)
  }

  get items() {
    let items = []
    for (const [key, value] of this.map) {
      items.push({
        tag: key,
        value: value
      })
    }
    return items
  }
}
