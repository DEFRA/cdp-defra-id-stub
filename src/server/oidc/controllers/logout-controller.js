/**
 * Defra ID's end session endpoint. Like the real one, it takes its parameters
 * in the query of a GET or the body of a form POST, which Defra ID recommends
 * when sending id_token_hint, as the id token can make a URL too long. The
 * state is passed back to the post_logout_redirect_uri.
 */
const logoutController = {
  handler: (request, h) => {
    request.logger.info(`Logging out`)

    // Clear authenticated user from session
    request.yar.clear('authenticated_user')

    const params =
      request.method === 'post' ? request.payload ?? {} : request.query
    const { post_logout_redirect_uri: redirect, state } = params

    if (!redirect || !state) {
      return h.redirect(redirect)
    }

    const redirectUrl = new URL(redirect)
    redirectUrl.searchParams.set('state', state)
    return h.redirect(redirectUrl.toString())
  }
}

export { logoutController }
