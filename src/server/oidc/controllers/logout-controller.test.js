import { logoutController } from '#server/oidc/controllers/logout-controller.js'

const postLogoutRedirectUri = 'http://localhost:3000/login/signed-out'

// What a service sends to sign out, as Defra ID's end session endpoint gets it
const signOutParams = {
  id_token_hint: 'id-token',
  post_logout_redirect_uri: postLogoutRedirectUri,
  state: 'state-1'
}

describe('logoutController', () => {
  let mockH

  const buildRequest = ({ method, query = {}, payload }) => ({
    method,
    query,
    payload,
    yar: { clear: vi.fn() },
    logger: { info: vi.fn() }
  })

  beforeEach(() => {
    mockH = { redirect: vi.fn() }
  })

  test.each([
    [
      'a GET with the parameters in the query',
      { method: 'get', query: signOutParams }
    ],
    [
      'a form POST with the parameters in the body',
      { method: 'post', payload: signOutParams }
    ]
  ])(
    'signs the user out and returns them with the state, for %s',
    (_, requestParts) => {
      const request = buildRequest(requestParts)

      logoutController.handler(request, mockH)

      expect(request.yar.clear).toHaveBeenCalledWith('authenticated_user')
      expect(mockH.redirect).toHaveBeenCalledWith(
        `${postLogoutRedirectUri}?state=state-1`
      )
    }
  )

  test('returns the user to the redirect URI unchanged when no state is sent', () => {
    const request = buildRequest({
      method: 'get',
      query: { post_logout_redirect_uri: postLogoutRedirectUri }
    })

    logoutController.handler(request, mockH)

    expect(mockH.redirect).toHaveBeenCalledWith(postLogoutRedirectUri)
  })

  test('reads nothing from the query of a POST', () => {
    const request = buildRequest({
      method: 'post',
      query: signOutParams,
      payload: { post_logout_redirect_uri: postLogoutRedirectUri }
    })

    logoutController.handler(request, mockH)

    expect(mockH.redirect).toHaveBeenCalledWith(postLogoutRedirectUri)
  })
})
