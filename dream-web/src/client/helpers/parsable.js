export function isParseableObject(text) {
  return (text.trim().indexOf('@') === 0)
}

export function parseObject(text) {
  let trimmed = text.trim()
  if (trimmed.indexOf('@') === 0) {
    return trimmed.substring(1)
  } else {
    return trimmed
  }
}

export function isParseableValue(text) {
  const lower = text.trim().toLowerCase()
  switch (lower) {
    case 'y':
    case 'yes':
    case 'n':
    case 'no':
    case 'true':
    case 'false':
      return true
    default:
      return isNumber(text)
  }
}

export function parseValue(text) {
  const lower = text.trim().toLowerCase()
  switch (lower) {
    case 'y':
    case 'yes':
    case 'true':
      return true
    case 'n':
    case 'no':
    case 'false':
      return false
    default:
      if (isNumber(text)) {
        return parseInt(text)
      } else {
        return text
      }
  }
}

function isNumber(value) {
  return /^\d+$/.test(value)
}
