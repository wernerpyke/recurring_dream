export function showModal(config) {

  let content = config.content ? config.content : ''

  let modal = document.createElement('div')
  modal.innerHTML =
    `<div id="modal" class="modal">
        <div id="modal-container" class="container">
            <div class="row">
                <div id="modal-title" class="column">
                  <h5>${config.title}</h5>
                </div>
                <div id="modal-close" class="column">
                  <button>&times;</button>
                </div>
            </div>
            <div class="row">
              <div id="modal-content" class="column">
                ${content}
              </div>
            </div>
            <div class="row">
              <div id="modal-actions" class="column">
              ACTIONS GO HERE
              </div>
            </div>
            <div class="row">
              <div id="modal-footer" class="column">
                ${config.footer}
              </div>
            </div>
        </div>
    </div>`
  modal = modal.firstChild

  const app = document.getElementById('app-container')
  app.appendChild(modal)

  if (config.actions) {
    buildActionsList(config.actions)
  }

  let close = document.getElementById('modal-close')
  close.onclick = closeModal
}

export function updateModal(config) {
  if (config.content) {
    const container = document.getElementById('modal-content')
    container.innerHTML = config.content
    /*
    if (typeof config.content === 'string') {

    } else {
      container.appendChild(config.content)
    }
    */
  }
  if (config.actions) {
    if (typeof config.actions === 'string') {
      const actionsContainer = document.getElementById('modal-actions')
      actionsContainer.innerHTML = config.actions
    } else if (Array.isArray(config.actions)) {
      buildActionsList(config.actions)
    }
  }
}

export function closeModal() {
  const modal = document.getElementById('modal')
  modal.parentElement.removeChild(modal)
}

function buildActionsList(actions) {
  let actionsList = '<ul style="list-style: none;">'
  for (let action of actions) {
    actionsList = `${actionsList}<li><button id="${action.id}" class="action-light">${action.title}</button></li>`
  }
  actionsList = `${actionsList}</ul>`

  const actionsContainer = document.getElementById('modal-actions')
  actionsContainer.innerHTML = actionsList

  for (let action of actions) {
    const button = document.getElementById(action.id)
    button.onclick = action.onclick
  }
}
