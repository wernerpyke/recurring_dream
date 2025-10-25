export function logInfo(text) {
  console.log(text)
}

export function logDebug(text) {
  if (isDebugEnabled()) {
    console.log('\x1b[36m%s\x1b[0m', text)
  }
}

export function logError(error) {
  console.error('\x1b[31m%s\x1b[0m', error)
  if (error.stack) {
    console.error(error.stack)
  }
}

let debugEnabled = null

function isDebugEnabled() {
  if (!debugEnabled) {
    debugEnabled = false

    process.argv.forEach(arg => {
      if (arg === '-d') {
        debugEnabled = true
      }
    })
  }
  return debugEnabled
}
