import { toRoleStatusCode } from '#server/registration/helpers/role-status.js'

describe('#toRoleStatusCode', () => {
  test.each([
    ['incomplete', '1'],
    ['pending', '2'],
    ['complete', '3'],
    ['rejected', '4'],
    ['blocked', '5'],
    ['removed', '6'],
    ['offboarded', '7']
  ])('Should map %s to %s', (roleStatus, code) => {
    expect(toRoleStatusCode(roleStatus)).toBe(code)
  })

  test('Should keep a status that is not in the list', () => {
    expect(toRoleStatusCode('custom')).toBe('custom')
  })

  test('Should not map an inherited object key', () => {
    expect(toRoleStatusCode('constructor')).toBe('constructor')
  })
})
