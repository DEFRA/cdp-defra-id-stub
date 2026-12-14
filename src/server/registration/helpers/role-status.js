// DEFRA ID enrolment status codes, in the order of the "Role Status" list on
// the add role page. DEFRA ID puts the code, not the word, in the token's
// roles claim ("relationshipId:roleName:3").
const roleStatusCodes = Object.freeze({
  incomplete: '1',
  pending: '2',
  complete: '3',
  rejected: '4',
  blocked: '5',
  removed: '6',
  offboarded: '7'
})

function toRoleStatusCode(roleStatus) {
  return Object.hasOwn(roleStatusCodes, roleStatus)
    ? roleStatusCodes[roleStatus]
    : roleStatus
}

export { roleStatusCodes, toRoleStatusCode }
