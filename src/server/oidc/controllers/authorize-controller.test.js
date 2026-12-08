import { authorizeController } from '#server/oidc/controllers/authorize-controller.js'
import { renderLoginPage } from '#server/oidc/helpers/render-login-page.js'
import { loginValidation } from '#server/oidc/helpers/schemas/login-validation.js'
import { newSession } from '#server/oidc/helpers/session-store.js'
import { findAllUsers, findUser } from '#server/oidc/helpers/users.js'
import { findRelationships } from '#server/registration/helpers/find-relationships.js'

vi.mock('#server/oidc/helpers/render-login-page.js', () => ({
  renderLoginPage: vi.fn()
}))

vi.mock('#server/oidc/helpers/session-store.js', () => ({
  getSessionByToken: vi.fn(),
  newSession: vi.fn(),
  sessions: {}
}))

vi.mock('#server/oidc/helpers/users.js', () => ({
  findAllUsers: vi.fn(),
  findUser: vi.fn()
}))

vi.mock('#server/registration/helpers/find-relationships.js', () => ({
  findRelationships: vi.fn()
}))

const cachedUser = { userId: 'user-1', email: 'cached@example.com' }
const chosenUser = { userId: 'user-2', email: 'chosen@example.com' }

// What a service sends to sign in, as Defra ID's authorize endpoint gets it
const signInQuery = {
  client_id: 'client-test',
  response_type: 'code',
  redirect_uri: 'http://localhost:3000/login/return',
  state: 'state-1',
  scope: 'openid offline_access'
}

describe('authorizeController', () => {
  let mockRequest
  let mockH

  beforeEach(() => {
    mockRequest = {
      path: '/cdp-defra-id-stub/authorize',
      url: {},
      query: {},
      registrationsStore: {},
      yar: {
        get: vi.fn(),
        set: vi.fn(),
        flash: vi.fn()
      },
      logger: {
        error: vi.fn(),
        warn: vi.fn(),
        info: vi.fn(),
        debug: vi.fn()
      }
    }

    mockH = {
      response: vi.fn().mockReturnThis(),
      redirect: vi.fn(),
      view: vi.fn(),
      code: vi.fn().mockReturnThis()
    }

    vi.clearAllMocks()

    findAllUsers.mockResolvedValue([cachedUser, chosenUser])
    findUser.mockResolvedValue(chosenUser)
    findRelationships.mockResolvedValue([])
    newSession.mockReturnValue({ sessionId: 'test-session-id' })

    // The request line carries what the query does, as the login page's links do
    setQuery({})
  })

  // Adds to the request's query and keeps its request line in step
  const setQuery = (extra) => {
    mockRequest.query = { ...signInQuery, ...extra }
    mockRequest.url.search = '?' + new URLSearchParams(mockRequest.query)
  }

  test('Should show the login page when no user is cached', async () => {
    mockRequest.yar.get.mockReturnValue(undefined)

    await authorizeController.handler(mockRequest, mockH)

    expect(renderLoginPage).toHaveBeenCalledTimes(1)
    expect(mockH.redirect).not.toHaveBeenCalled()
  })

  test('Should sign the cached user in when no prompt is given', async () => {
    mockRequest.yar.get.mockReturnValue(cachedUser.email)

    await authorizeController.handler(mockRequest, mockH)

    expect(renderLoginPage).not.toHaveBeenCalled()
    expect(mockH.redirect).toHaveBeenCalledWith(
      'http://localhost:3000/login/return?code=test-session-id&state=state-1'
    )
  })

  test('Should show the login page when prompt is login and a user is cached', async () => {
    mockRequest.yar.get.mockReturnValue(cachedUser.email)
    setQuery({ prompt: 'login' })

    await authorizeController.handler(mockRequest, mockH)

    expect(renderLoginPage).toHaveBeenCalledTimes(1)
    expect(mockH.redirect).not.toHaveBeenCalled()
  })

  test('Should carry prompt on to the login page links when prompt is login', async () => {
    mockRequest.yar.get.mockReturnValue(cachedUser.email)
    setQuery({ prompt: 'login' })

    await authorizeController.handler(mockRequest, mockH)

    const loginPageUrl = renderLoginPage.mock.calls[0][1]
    expect(loginPageUrl).toContain('prompt=login')
  })

  test('Should sign the chosen user in when prompt is login and a user is picked', async () => {
    mockRequest.yar.get.mockReturnValue(cachedUser.email)
    setQuery({ prompt: 'login', user: chosenUser.email })

    await authorizeController.handler(mockRequest, mockH)

    expect(renderLoginPage).not.toHaveBeenCalled()
    expect(findUser).toHaveBeenCalledWith(
      chosenUser.email,
      mockRequest.registrationsStore
    )
    expect(mockRequest.yar.set).toHaveBeenCalledWith(
      'authenticated_user',
      chosenUser.email
    )
    expect(mockH.response).not.toHaveBeenCalled()
    expect(mockH.redirect).toHaveBeenCalledWith(
      'http://localhost:3000/login/return?code=test-session-id&state=state-1'
    )
  })

  test('Should accept prompt in the login query', () => {
    const validationResult = loginValidation.validate({
      ...signInQuery,
      prompt: 'login'
    })

    expect(validationResult.error).toBeUndefined()
  })
})
