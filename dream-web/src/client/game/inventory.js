import { logDebug } from '../helpers/log'

export default class Inventory {

  constructor() {
    this.map = new Map()
    this.updatedItemTags = new Set()
  }

  set(tag, item) {
    logDebug(`Inventory.set() tag:${tag} item:${JSON.stringify(item)}`)
    this.map.set(tag, item)
  }

  get(tag) {
    return this.map.get(tag)
  }

  contains(tag) {
    return this.map.has(tag)
  }

  clear() {
    this.map.clear()
  }

  get tags() {
    return [...this.map.keys()]
  }

  get items() {
    return [...this.map.values()]
  }

  markItemAsUpdated(tag) {
    this.updatedItemTags.add(tag)
  }

  get hasBeenUpdated() {
    return this.updatedItemTags.size > 0
  }

  get updatedItems() {
    let updated = []
    this.updatedItemTags.forEach(tag => {
      updated.push(this.get(tag))
    })
    this.updatedItemTags.clear()
    return updated
  }
}
