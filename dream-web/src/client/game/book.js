import { logError } from '../helpers/log'

export default class Book {

  constructor() {
    this.chapters = []
  }

  addChapter(config) {
    this.chapters.push({
      tag: config.tag,
      title: config.title,
      lines: null,
      instructions: null,
      read: false,
      available: false
    })
  }

  markChapterAsReadable(tag) {
    const chapter = this.chapters.find(chapter => {
      return chapter.tag === tag
    })
    if (chapter) {
      chapter.available = true
      chapter.read = false
    } else {
      logError(`Book.markChapterAsReadable() invalid tag:${tag}`)
    }
  }

  markChapterAsRead(tag) {
    const chapter = this.chapters.find(chapter => {
      return chapter.tag === tag
    })
    if (chapter) {
      chapter.available = true
      chapter.read = true
    } else {
      logError(`Book.markChapterAsRead() invalid tag:${tag}`)
    }
  }

  getChapter(tag) {
    const chapter = this.chapters.find(chapter => {
      return chapter.tag === tag
    })
    return chapter
  }

  reset() {
    this.chapters.forEach(chapter => {
      chapter.available = false
      chapter.read = false
    })
  }

  get hasUnreadChapters() {
    let unread = this.chapters.find(chapter => {
      return chapter.available && !chapter.read
    })
    return unread != null
  }

  get unreadChapters() {
    return this.chapters.filter(chapter => {
      return chapter.available && !chapter.read
    })
  }
}
