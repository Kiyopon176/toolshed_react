import { useAuth } from '../context/AuthContext';
import { useFetch } from './useFetch';
import { authService } from '../services/authService';

/** Private profile document (users/{uid}) with extra fields such as home district. */
export function useUserProfile() {
  const { user } = useAuth();
  const uid = user?.uid;
  return useFetch(() => authService.getProfile(uid), [uid], { enabled: Boolean(uid) });
}
