/*

A School that is honestly committed to being good is focused on trying to make this possible:
• Some lightness of being in the context of a fractured and dangerous world (what a recent Mail and Guardian described in the following way: “In an age of egoism, demagoguery and hate, love is an act of revolution. But for us to love, we must learn again to hope”)
• The ability to see and find beauty amidst ugliness, meanness and suffering
• Care about something much bigger than our own individual needs and ambitions
• The understanding that relationships are all
• Laughter
• A desire to engage carefully, maturely and wisely with South Africa and a broad range of socio-political imperatives
• Justin Cartwright’s novel, To Heaven By Water, argues that “life, it turns out, is a process of wising up…it is not a solid, practical thing to be endured, but something that should transport you”

*/

import 'babel-polyfill'

import Client from './client/client'
import { GameTransitions, GameActions } from './client/game/game'
import * as ui from './ui/ui'
import * as uiImage from './ui/image'
import { showSettings } from './settings'
import { logError } from './client/helpers/log'

const AppText = {
  TITLE: 'In dreams', // 'Recurring Dream',
  errors: {
    NO_CONNECTION: 'Please check your internet connection'
  }
}

const client = new Client({
  displayResponse: displayResponse,
  displayError: displayError,
  displayLoadingIndicator: ui.showLoading,
  clearLoadingIndicator: ui.hideLoading
})

ui.setPageTitle(AppText.TITLE)

loadGames()

function loadGames() {
  ui.showLoading()

  client.loadGames()
    .then((games) => {

      games.forEach(game => {
        game.action = () => {
          startGame(game.tag)
        }
      })

      uiImage.load(uiImage.AppImages.LOGO)
        .then(image => {
          ui.hideLoading()
          ui.display({
            title: AppText.TITLE,
            image: image,
            actions: games
          })
            .then(() => {
              if (client.canReset) {
                ui.showControlAction(uiImage.AppImages.SETTINGS, () => {
                  showSettings(client)
                })
              }
            })
        })
        .catch(e => {
          logError(e)
          displayError(AppText.errors.NO_CONNECTION)
        })
    })
    .catch(e => {
      logError(e)
      displayError(AppText.errors.NO_CONNECTION)
    })
}

function startGame(tag) {
  ui.clear().then(() => {
    ui.showLoading()
    client.loadGame(tag)
      .then(() => {
        client.start()
          .then(response => {
            ui.hideLoading()
            displayResponse(response)
          })
          .catch(e => {
            logError(e)
            displayError(`Could not start ${tag}`)
          })
      })
      .catch(e => {
        logError(e)
        displayError(`Could not load ${tag}`)
      })
  })
}

function exitGame() {
  ui.clear().then(() => {
    loadGames()
  })
}

function displayResponse(response) {
  // attach handlers to the actions
  // in the response
  if (response.actions) {
    response.actions.forEach(action => {

      switch (action.tag) {
        case GameActions.SLEEP:
          action.title = '~~~'
          action.image = uiImage.GameImages.SLEEP
          break
        case GameActions.REMEMBER:
          action.title = '...'
          action.image = uiImage.GameImages.REMEMBER
          break
        default:
      }

      action.action = () => {
        ui.clear().then(() => {
          client.processAction(action.tag)
        })
      }
    })
  }

  // transition as necessary
  switch (response.transition) {
    case GameTransitions.START_GAME:
      ui.display(response)
        .then(() => {
          ui.showControlAction(uiImage.AppImages.CLOSE, exitGame)
        })
      break
    case GameTransitions.ENTER_DREAM:
      ui.clearControlAction()
      ui.goDark().then(() => {
        ui.display(response)
      })
      break
    case GameTransitions.EXIT_DREAM:
      ui.narrate(response.narration).then(() => {
        completeDreamExit(response)
      })
      break
    case GameTransitions.DIE_FROM_DREAM:
      ui.narrate(response.narration).then(() => {
        ui.delay(ui.EXIT_DREAM_DELAY).then(() => {
          ui.goDead().then(() => {
            completeDreamExit(response)
          })
        })
      })
      break
    case GameTransitions.READ_CHAPTER:
      ui.clearControlAction()
      ui.read(response)
      break
    default:
      ui.display(response)
  }
}

function completeDreamExit(response) {
  ui.delay(ui.EXIT_DREAM_DELAY).then(() => {
    ui.goLight().then(() => {
      ui.display({
        title: response.title,
        image: response.image,
        actions: response.actions
      })
        .then(() => {
          ui.showControlAction(uiImage.AppImages.CLOSE, exitGame)
        })
    })
  })
}

function displayError(message) {
  ui.hideLoading()
  ui.showError(message)
}
