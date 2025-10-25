export function logInfo(text) {
  console.log(text)
}

export function logDebug(text) {
  if (debugEnabled()) {
    console.log(`DEBUG: ${text}`)
  }
}

export function logError(error) {
  console.error(`ERROR: ${error}`)
  if (error.stack) {
    console.error(error.stack)
  }
}

let _debugEnabled = null

export function debugEnabled() {
  if (!_debugEnabled) {
    _debugEnabled = window.location.search.indexOf('debug') >= 0
  }
  return _debugEnabled
}
