import * as Cookie from 'js-cookie'

import { Game, GameActions } from './game/game'
import { logError, logDebug } from './helpers/log'

const api = require('./api')

export default class Client {

  constructor(uiHandler) {
    this.uiHandler = uiHandler
    this.game = null
    this.games = null
    this.playerId = null

    let c = Cookie.getJSON()
    if (c && c.playerId) {
      this.playerId = c.playerId
    }
  }

  async loadGames() {
    this.games = await api.loadGames()
    return this.games
  }

  async loadGame(tag) {
    if (!this.playerId) {
      const player = await api.newPlayer()
      this.playerId = player.playerId
      Cookie.set('playerId', this.playerId)
      logDebug(`Client.loadGame() new playerId:${this.playerId}`)
    } else {
      logDebug(`Client.loadGame() existing playerId:${this.playerId}`)
    }

    let loaded = await api.loadGame(tag)
    if (loaded.errors) {
      loaded.errors.forEach(error => {
        logError(`Client.loadGame() error line:${error.lineNumber} ${error.error}`)
      })
      throw new Error('Game configuration contains errors')
    }
    this.game = new Game(this.playerId, tag, loaded, api)
  }

  async start() {
    let response = await this.game.start()
    return this.mapResponseUris(response)
  }

  async reset(gameTag) {
    // let response =
    await api.resetState(this.playerId, gameTag)
    /*
    Cookie.set('playerId', null)
    this.playerId = null
    */
  }

  get canReset() {
    return this.playerId !== null
  }

  processAction(tag) {
    let actionRequiresLoading = false
    switch (tag) {
      case GameActions.SLEEP:
      case GameActions.READ_CHAPTER:
        actionRequiresLoading = true
        break
      default:
    }

    if (actionRequiresLoading) {
      this.uiHandler.displayLoadingIndicator()
    }

    this.game.processAction(tag)
      .then(response => {

        if (actionRequiresLoading) {
          this.uiHandler.clearLoadingIndicator()
        }

        response = this.mapResponseUris(response)

        this.uiHandler.displayResponse(response)
      })
      .catch(e => {
        if (actionRequiresLoading) {
          this.uiHandler.clearLoadingIndicator()
        }

        logError(`Client.processAction() caught ${e}`)
        console.log(e.stack)
        this.uiHandler.displayError(`Could not process action:${tag}`)
      })
  }

  mapResponseUris(response) {
    if (response.image) {
      // TODO is this a good place to do this?
      response.image = `${this.game.tag}/${response.image}`
    }
    return response
  }

}
