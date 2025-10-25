import Narrator from './narrator'
import Inventory from './inventory'
import State from './state'
import Book from './book'

import { executeDreamSteps } from './dream'
import { processGameInstruction } from './instruction'
import { processObject } from './object'
import { executeDreamAction } from './action'

import { logError, logDebug } from '../helpers/log'
import { evaluateConditional } from './conditional'

export class Game {

  constructor(playerId, tag, config, api) {

    this.tag = tag
    this.api = api

    this.playerId = playerId
    this.title = config.title
    this.image = null
    this.dreams = []
    this.objects = []

    this.narrator = new Narrator(this)
    this.inventory = new Inventory()
    this.state = new State()
    this.book = new Book()
    this.steps = config.steps
  }

  async start() {

    // run the starting instructions for the game
    this.steps.forEach(it => {
      if (it.narrate) {
        this.narrator.say(it.narrate)
      } else if (it.dream) {
        this.dreams.push(it.dream)
      } else if (it.chapter) {
        this.book.addChapter(it.chapter)
      } else if (it.instruction) {
        processGameInstruction(this, it.instruction)
      } else if (it.object) {
        processObject(this, it.object)
      } else if (it.conditional) {
        // skip
      } else {
        logError(`game.start() invalid step ${JSON.stringify(it)}`)
      }
    })

    // then load state
    await loadPlayerGameState(this)

    // then process the conditionals
    this.steps.forEach(it => {
      if (it.conditional) {
        const result = evaluateConditional(this, it.conditional)
        if (result.matched) {
          executeSteps(this, result.steps)
        }
      }
    })

    // and, go!
    this.mode = GameModes.AWAKE
    this.previousDreamTag = null
    this.actions = availableActions(this)
    return {
      transition: GameTransitions.START_GAME,
      title: this.title,
      image: this.image,
      narration: this.narrator.text,
      actions: this.actions
    }
  }

  async processAction(tag) {
    logDebug(`processAction() ${tag}`)
    const action = this.actions.find(a => { return a.tag === tag })
    const actionResult = (action.execute != null) ? action.execute(this) : executeDreamAction(this, action)

    let response = {
      transition: actionResult.transition,
      title: null,
      image: null
    }

    switch (response.transition) {
      case GameTransitions.ENTER_DREAM:
        this.mode = GameModes.DREAM
        if (actionResult.tag) {
          this.dream = await loadDream(this, actionResult.tag)
        } else {
          this.dream = await nextDream(this)
        }
        response.title = this.dream.title
        executeDreamSteps(this, this.dream.steps, response)
        break

      case GameTransitions.EXIT_DREAM:
      case GameTransitions.DIE_FROM_DREAM:
        this.previousDreamTag = this.dream.tag
        this.mode = GameModes.AWAKE
        response.image = this.image
        response.title = this.title
        /* TODO - display game starting narration again?
        this.steps.forEach(it => {
          if (it.narrate) {
            this.narrator.say(it.narrate)
          }
        })
        */
        savePlayerGameState(this)
        break

      case GameTransitions.READ_CHAPTER:
        let chapter = await nextChapter(this)
        response.title = chapter.title
        executeSteps(this, chapter.steps)

        this.book.markChapterAsRead(chapter.tag)
        savePlayerGameState(this)
        break

      case GameTransitions.REMEMBER:
        const updated = this.inventory.updatedItems
        if (updated.length === 1) {
          response.title = updated[0].title
          this.narrator.say(updated[0].narration)
        } else {
          // TODO - figure out a title when multiple items are being rememebered
          response.title = GameText.BLANK

          updated.forEach(item => {
            this.narrator.say(item.title)
            this.narrator.say(item.narration)
            this.narrator.say(GameText.BLANK)
          })
        }
        break

      default:
        response.title = actionResult.title

    }

    this.actions = availableActions(this, actionResult, response)

    response.actions = this.actions
    response.narration = this.narrator.text

    return response
  }

  exit() {
    // TODO is this still valid?
    return {
      narration: this.narrator.text,
      transition: GameTransitions.EXIT_GAME
    }
  }

  setState(key, value, persisted = false) {
    if (persisted) {
      logDebug(`Game.setState() persisted ${key}=${value}`)
      this.state.set(key, value)
    } else if (this.dream) {
      if (!this.dream.state) {
        this.dream.state = new Map()
      }
      logDebug(`Game.setState() dream ${key}=${value}`)
      this.dream.state.set(key, value)
    } else {
      logError(`Game.setState() cannot set transient state outside of a Dream`)
    }
  }

  getState(key, persisted = false) {
    if (persisted) {
      logDebug(`Game.getState() persisted ${key}=${this.state.get(key)}`)
      return this.state.get(key)
    }

    if (this.dream && this.dream.state) {
      logDebug(`Game.getState() dream ${key}=${this.dream.state.get(key)}`)
      return this.dream.state.get(key)
    }

    logError(`Game.getState() invalid ${key}`)
    return null
  }

  getStateEager(key) {
    let result = this.state.get(key)
    if (!result) {
      if (this.dream.state) {
        result = this.dream.state.get(key)
      }
    }
    return result
  }

  getGameObject(tag) {
    for (let object of this.objects) {
      if (object.tag === tag) {
        return object
      }
    }
    return null
  }

  reset() {
    this.inventory.clear()
    this.book.reset()

    this.api.resetState(this)
    // TODO - there is a bug here
    // we need to re-execute game.steps in Game()
    // but cannot do that in this.start()
    // since this.start() is called each time the game starts, even when state is not reloaded
    return this.start()
  }
}

function executeSteps(game, steps) {
  for (let step of steps) {
    if (step.narrate) {
      game.narrator.say(step.narrate)
    } else if (step.instruction) {
      processGameInstruction(game, step.instruction)
    } else if (step.conditional) {
      if (evaluateConditional(game, step.conditional).matched) {
        executeSteps(step.steps)
      }
    }
  }
}

async function loadPlayerGameState(game) {
  const state = await game.api.loadState(game.playerId, game.tag)
  if (state.errors) {
    state.errors.forEach((error) => {
      logError(error)
    })
    throw new Error(`Could not load state for player ${game.playerId}`)
  }

  state.dreams.forEach(stateDream => {
    const dream = game.dreams.find(d => {
      return d.tag === stateDream.tag
    })
    if (dream) {
      // logDebug(`Game.loadPlayerGameState() setting dream:${dream.tag} from state:${stateDream.available}`)
      dream.available = stateDream.available
    } else {
      logError(`Game.loadPlayerGameState() invalid dream tag:${stateDream.tag}`)
    }
  })

  state.inventory.forEach(stateItem => {
    game.inventory.set(stateItem.tag, stateItem)
    // if the inventory item is also a game object then
    // synchronise the game object and the inventory item
    const object = game.getGameObject(stateItem.tag)
    if (object) {
      for (let property in stateItem) {
        const value = stateItem[property]
        if (value && object[property]) {
          // logDebug(`Game.loadPlayerGameState() sync ${stateItem.tag}[${prop}] from:${object[prop]} to:${value}`)
          object[property] = value
        }
      }
    }
  })

  if (state.state) {
    state.state.forEach(stateItem => {
      game.state.set(stateItem.tag, stateItem.value)
    })
  }

  state.chapters.forEach(stateChapter => {
    const chapter = game.book.chapters.find(c => {
      return c.tag === stateChapter.tag
    })
    if (chapter) {
      chapter.available = stateChapter.available
      chapter.read = stateChapter.read
    } else {
      logError(`Game.loadPlayerGameState() invalid chapter tag:${stateChapter.tag}`)
    }
  })
}

function savePlayerGameState(game) {
  let state = {
    dreams: [],
    chapters: [],
    inventory: [],
    state: []
  }
  game.dreams.forEach(dream => {
    state.dreams.push({
      tag: dream.tag,
      available: dream.available
    })
  })
  game.book.chapters.forEach(chapter => {
    state.chapters.push({
      tag: chapter.tag,
      available: chapter.available,
      read: chapter.read
    })
  })

  game.inventory.items.forEach(item => {
    state.inventory.push(item)
  })

  game.state.items.forEach(item => {
    state.state.push(item)
  })

  game.api.saveState(game.playerId, game.tag, state)
    .then(saved => {
      if (!saved) {
        // TODO error handling back to client
        logError(`Game.savePlayerGameState() failed`)
      }
    })
}

async function nextDream(game) {

  let availableDreams = game.dreams.filter(dream => {
    return dream.available
  })

  let dream = null
  switch (availableDreams.length) {
    case 0:
      logError('Game.nextDream() no dreams availabe')
      return null
    case 1:
      dream = availableDreams[0]
      break
    default:
      let i = Math.floor(Math.random() * availableDreams.length)
      dream = availableDreams[i]
  }

  const tag = dream.tag
  logDebug(`Game.nextDream() loading ${tag}`)
  dream = await game.api.loadDream(game.tag, tag)
  if (dream.errors) {
    dream.errors.forEach(error => {
      logError(`Game.nextDream() error ${JSON.stringify(error)}`)
    })
    throw new Error(`Could not load dream ${tag}`)
  }

  return dream
}

async function loadDream(game, tag) {
  logDebug(`Game.loadDream() loading ${tag}`)
  let dream = await game.api.loadDream(game.tag, tag)
  if (dream.errors) {
    dream.errors.forEach(error => {
      logError(`Game.loadDream() error ${JSON.stringify(error)}`)
    })
    throw new Error(`Could not load dream ${tag}`)
  }

  return dream
}

async function nextChapter(game) {
  let chapter = game.book.unreadChapters[0]
  logDebug(`Game.nextChapter() loading ${chapter.tag}`)
  chapter = await game.api.loadChapter(game.tag, chapter.tag)
  if (chapter.errors) {
    chapter.errors.forEach(error => {
      logError(`Game.nextChapter() error ${error}`)
    })
    throw new Error(`Could not load chapter ${chapter.tag}`)
  }
  return chapter
}

function availableActions(game, actionResult = null, actionResponse = null) {

  if (game.mode === GameModes.AWAKE) {
    let actions = []

    if (game.inventory.hasBeenUpdated) { // Remember takes priority of Read
      actions.push({
        tag: GameActions.REMEMBER,
        title: 'Remember',
        execute: (game) => {
          return { transition: GameTransitions.REMEMBER }
        }
      })
    } else if (game.book.hasUnreadChapters) {
      const chapter = game.book.unreadChapters[0]
      actions.push({
        tag: GameActions.READ_CHAPTER,
        title: chapter.title,
        execute: (game) => {
          return { transition: GameTransitions.READ_CHAPTER }
        }
      })
    }

    if (actions.length === 0) {
      actions.push({
        tag: GameActions.SLEEP,
        title: 'Sleep',
        execute: (game) => {
          return { transition: GameTransitions.ENTER_DREAM }
        }
      })
    }

    return actions
  }

  // asleep
  if (actionResult && actionResult.actions) {
    return actionResult.actions
  } else if (actionResponse && actionResponse.actions) {
    return actionResponse.actions
  } else {
    return null
  }
}

const GameModes = {
  AWAKE: 'awake',
  DREAM: 'dreaming'
}

export const GameActions = {
  SLEEP: 'game-sleep',
  READ_CHAPTER: 'game-read-chapter',
  REMEMBER: 'game-remember'
}

export const GameTransitions = {
  START_GAME: 'start_game',
  CONTINUE: 'continue',
  READ_CHAPTER: 'read_chapter',
  ENTER_DREAM: 'enter_dream',
  EXIT_DREAM: 'exit_dream',
  DIE_FROM_DREAM: 'die_from_dream',
  REMEMBER: 'remember',
  EXIT_GAME: 'exit_game'
}

export const GameText = {
  BLANK: 'game-text-blank'
}
