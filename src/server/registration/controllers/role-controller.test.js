import * as crypto from 'crypto'

import {
  addRoleNameController,
  showAddRoleNameController
} from '#server/registration/controllers/role-controller.js'
import { MemoryRegistrationsStore } from '#server/registration/store/memory-store.js'

describe('role-controller', () => {
  let store
  let userId
  let relationshipId
  let mockH

  function buildRequest({ payload, flashed } = {}) {
    return {
      params: { userId, relationshipId },
      query: {},
      payload,
      registrationsStore: store,
      yar: { flash: vi.fn().mockReturnValue(flashed) },
      logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() }
    }
  }

  function rolePayload(fields) {
    return {
      csrfToken: crypto.randomUUID(),
      userId,
      relationshipId,
      roleName: 'bng completer',
      roleStatus: 'complete',
      ...fields
    }
  }

  beforeEach(async () => {
    store = new MemoryRegistrationsStore()
    userId = crypto.randomUUID()
    relationshipId = crypto.randomUUID()
    await store.putRegistration(userId, { userId, email: 'tester@example.com' })
    await store.putRelationship(userId, relationshipId, {
      relationshipId,
      organisationName: 'Defra',
      relationshipRole: 'Employee'
    })
    mockH = {
      redirect: vi.fn().mockReturnValue('redirected'),
      view: vi.fn().mockReturnValue('rendered')
    }
  })

  describe('addRoleNameController', () => {
    test('Should store the numeric code when numeric role status is ticked', async () => {
      await addRoleNameController.handler(
        buildRequest({ payload: rolePayload({ numericRoleStatus: 'true' }) }),
        mockH
      )

      const relationship = await store.getRelationship(userId, relationshipId)
      expect(relationship.roleName).toBe('bng completer')
      expect(relationship.roleStatus).toBe('3')
    })

    test('Should store the status word when numeric role status is not ticked', async () => {
      await addRoleNameController.handler(
        buildRequest({ payload: rolePayload() }),
        mockH
      )

      const relationship = await store.getRelationship(userId, relationshipId)
      expect(relationship.roleStatus).toBe('complete')
    })
  })

  describe('showAddRoleNameController', () => {
    test('Should tick numeric role status by default', async () => {
      await showAddRoleNameController.handler(buildRequest(), mockH)

      expect(mockH.view.mock.calls[0][1].numericRoleStatus).toBe(true)
    })

    test('Should keep numeric role status unticked after a failed submit that left it unticked', async () => {
      const flashed = {
        formValues: rolePayload({ roleName: '' }),
        formErrors: {}
      }

      await showAddRoleNameController.handler(buildRequest({ flashed }), mockH)

      expect(mockH.view.mock.calls[0][1].numericRoleStatus).toBe(false)
    })

    test('Should keep numeric role status ticked after a failed submit that left it ticked', async () => {
      const flashed = {
        formValues: rolePayload({ roleName: '', numericRoleStatus: 'true' }),
        formErrors: {}
      }

      await showAddRoleNameController.handler(buildRequest({ flashed }), mockH)

      expect(mockH.view.mock.calls[0][1].numericRoleStatus).toBe(true)
    })
  })
})
