import { useQuery } from '@tanstack/react-query';
import { fetchCurrentUser } from '../features/users/api';

export function useCurrentUser() {
  return useQuery({
    queryKey: ['me'],
    queryFn: fetchCurrentUser,
    retry: false,
  });
}
