import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider, useAuthSession } from '../../src/context/AuthContext'

const authMocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  subscribeToAuthChanges: vi.fn(),
  hasAdminClaim: vi.fn(),
  getUserDocument: vi.fn(),
  authListener: null as null | ((user: {
    uid: string
    email: string | null
    displayName: string | null
    photoURL: string | null
  } | null) => void),
}))

vi.mock('../../src/context/ApplicationContext', () => ({
  useCurrentUserQuery: () => ({ getCurrentUser: authMocks.getCurrentUser }),
  useAuthStateSubscription: () => ({
    subscribeToAuthChanges: authMocks.subscribeToAuthChanges,
  }),
  useAdminClaimQuery: () => ({ hasAdminClaim: authMocks.hasAdminClaim }),
  useUserProfileQuery: () => ({ getUserDocument: authMocks.getUserDocument }),
}))

function AuthProbe() {
  const { isAdmin, verifyAdminClaim } = useAuthSession()

  return (
    <>
      <span>{isAdmin ? 'admin' : 'not-admin'}</span>
      <button onClick={() => void verifyAdminClaim('user-1')}>
        Verify admin
      </button>
    </>
  )
}

describe('AuthProvider admin claim session cache', () => {
  beforeEach(() => {
    authMocks.getCurrentUser.mockReset()
    authMocks.subscribeToAuthChanges.mockReset().mockImplementation(
      (listener: typeof authMocks.authListener) => {
        authMocks.authListener = listener
        return vi.fn()
      },
    )
    authMocks.hasAdminClaim.mockReset().mockResolvedValue(true)
    authMocks.getUserDocument.mockReset().mockResolvedValue(null)
    authMocks.authListener = null
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('reuses the check during a session and clears it on sign-out', async () => {
    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    )

    const user = {
      uid: 'user-1',
      email: 'admin@example.com',
      displayName: 'Admin',
      photoURL: null,
    }

    await act(async () => {
      authMocks.authListener?.(user)
    })
    await waitFor(() => expect(screen.getByText('admin')).toBeTruthy())
    fireEvent.click(screen.getByRole('button', { name: 'Verify admin' }))
    await waitFor(() => expect(authMocks.hasAdminClaim).toHaveBeenCalledOnce())

    await act(async () => {
      authMocks.authListener?.(null)
      authMocks.authListener?.(user)
    })
    await waitFor(() => expect(authMocks.hasAdminClaim).toHaveBeenCalledTimes(2))
  })
})
