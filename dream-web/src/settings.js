import * as uiModal from './ui/modal'

const restartInstructions = '<p>Select a story to restart.</p>'
let actions = null

export function showSettings(client) {

  actions = []
  for (let game of client.games) {
    actions.push({
      id: `settings-reset-${game.tag}`,
      title: game.title,
      onclick: () => {
        resetPlayerGame(client, game)
      }
    })
  }

  uiModal.showModal({
    title: 'Restart',
    content: restartInstructions,
    actions: actions,
    footer: client.playerId
  })
}

function resetPlayerGame(client, game) {
  if (confirm(`Restart ${game.title}?`)) {
    doRestart(client, game)
  }
}

function doRestart(client, game) {
  const restarting = `<p>Restarting ${game.title}</p>`
  const spinner = '<div style="width: 100%; text-align: center"><img src="/images/loading.gif"/></div>'
  uiModal.updateModal({
    content: restarting,
    actions: spinner
  })
  client.reset(game.tag)
    .then(() => {
      uiModal.updateModal({
        content: `<p>${game.title} has been restarted.</p>`,
        actions: actions
      })
    })
}
