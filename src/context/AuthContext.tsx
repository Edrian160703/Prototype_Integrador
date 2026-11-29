import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  useAdminClaimQuery,
  useAuthStateSubscription,
  useCurrentUserQuery,
  useUserProfileQuery,
} from "./ApplicationContext";
import type { AuthIdentity } from "../ports/authGateway";
import type { UserDocument } from "../types/user";

interface AuthSessionValue {
  user: AuthIdentity | null;
  loading: boolean;
  isAdmin: boolean;
  adminClaimLoading: boolean;
  verifyAdminClaim: (uid: string) => Promise<boolean>;
}

interface UserProfileReader {
  profile: UserDocument | null;
}

interface UserProfileRefresher {
  /** Vuelve a leer el documento de Firestore (por ejemplo, después de editar el perfil). */
  refreshProfile: () => Promise<void>;
}

const AuthSessionContext = createContext<AuthSessionValue | null>(null);
const UserProfileContext = createContext<UserProfileReader | null>(null);
const UserProfileRefreshContext = createContext<UserProfileRefresher | null>(
  null,
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { getCurrentUser } = useCurrentUserQuery();
  const { subscribeToAuthChanges } = useAuthStateSubscription();
  const { hasAdminClaim } = useAdminClaimQuery();
  const { getUserDocument } = useUserProfileQuery();
  const [user, setUser] = useState<AuthIdentity | null>(null);
  const [profile, setProfile] = useState<UserDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [adminAccess, setAdminAccess] = useState<{
    uid: string;
    authorized: boolean;
  } | null>(null);
  const activeUid = useRef<string | null>(null);
  const authSessionVersion = useRef(0);
  const adminClaimChecks = useRef(new Map<string, Promise<boolean>>());

  const verifyAdminClaim = useCallback(
    (uid: string): Promise<boolean> => {
      const sessionVersion = authSessionVersion.current;
      let verification = adminClaimChecks.current.get(uid);

      if (!verification) {
        verification = hasAdminClaim().catch((error: unknown) => {
          console.error(
            "No se pudieron verificar los permisos administrativos.",
            error,
          );
          throw error;
        });
        adminClaimChecks.current.set(uid, verification);
      }

      return verification
        .then((authorized) => {
          if (
            activeUid.current === uid &&
            authSessionVersion.current === sessionVersion
          ) {
            setAdminAccess({ uid, authorized });
          }
          return authorized;
        })
        .catch((error: unknown) => {
          if (
            activeUid.current === uid &&
            authSessionVersion.current === sessionVersion
          ) {
            setAdminAccess({ uid, authorized: false });
          }
          throw error;
        });
    },
    [hasAdminClaim],
  );

  const refreshProfile = useCallback(async () => {
    const currentUser = getCurrentUser();
    if (!currentUser) return;

    try {
      setProfile(await getUserDocument(currentUser.uid));
    } catch (error) {
      // Si falla la lectura se conserva el perfil que ya estaba en pantalla.
      console.error("No se pudo actualizar el perfil", error);
    }
  }, [getCurrentUser, getUserDocument]);

  useEffect(() => {
    // onAuthStateChanged ya restaura la sesión sola al recargar la página
    // (Firebase la guarda internamente); no hace falta leer/escribir localStorage.
    const unsubscribe = subscribeToAuthChanges(async (firebaseUser) => {
      const nextUid = firebaseUser?.uid ?? null;
      if (activeUid.current !== nextUid) {
        authSessionVersion.current += 1;
        for (const uid of adminClaimChecks.current.keys()) {
          if (uid !== nextUid) adminClaimChecks.current.delete(uid);
        }
        setAdminAccess(null);
      }
      activeUid.current = nextUid;
      setUser(firebaseUser);
      if (firebaseUser) {
        void verifyAdminClaim(firebaseUser.uid).catch(() => undefined);
      }
      setProfile(firebaseUser ? await getUserDocument(firebaseUser.uid) : null);
      setLoading(false);
    });
    return unsubscribe;
  }, [getUserDocument, subscribeToAuthChanges, verifyAdminClaim]);

  return (
    <AuthSessionContext.Provider
      value={{
        user,
        loading,
        adminClaimLoading: Boolean(user && adminAccess?.uid !== user.uid),
        isAdmin: Boolean(
          user && adminAccess?.uid === user.uid && adminAccess.authorized,
        ),
        verifyAdminClaim,
      }}
    >
      <UserProfileContext.Provider value={{ profile }}>
        <UserProfileRefreshContext.Provider value={{ refreshProfile }}>
          {children}
        </UserProfileRefreshContext.Provider>
      </UserProfileContext.Provider>
    </AuthSessionContext.Provider>
  );
}

export function useAuthSession(): AuthSessionValue {
  const context = useContext(AuthSessionContext);
  if (!context)
    throw new Error("useAuthSession must be used within an AuthProvider.");
  return context;
}

export function useUserProfile(): UserProfileReader {
  const context = useContext(UserProfileContext);
  if (!context)
    throw new Error("useUserProfile must be used within an AuthProvider.");
  return context;
}

export function useRefreshUserProfile(): UserProfileRefresher {
  const context = useContext(UserProfileRefreshContext);
  if (!context)
    throw new Error(
      "useRefreshUserProfile must be used within an AuthProvider.",
    );
  return context;
}
