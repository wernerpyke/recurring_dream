export function randomPlayerId(playerId) {

  if (playerId) {
    playerId = playerId.split('-')
    if (playerId.length === 3) {
      // randomly choose one of the parts to increment
      const i = randomInteger(0, 2)
      let v = Number.parseInt(playerId[i])
      playerId[i] = (v + 1) % 999
      playerId = playerId.map(e => {
        return pad(e, 3)
      })
      return playerId.join('-')
    }
  }

  playerId = [randomInteger(0, 999), randomInteger(0, 999), randomInteger(0, 999)]
  playerId = playerId.map(e => {
    return pad(e, 3)
  })
  return playerId.join('-')
}

function randomInteger(min, max) {
  let random = Math.floor(Math.random() * ((+max + 1) - +min)) + +min
  return random
}

function pad(num, size) {
  let s = `${num}`
  while (s.length < size) s = `0${s}`
  return s
}
