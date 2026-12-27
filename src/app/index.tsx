import { useEffect } from 'react';
import { router } from 'expo-router';

import { LoadingView } from '@/components/StateViews';
import { useAuth } from '@/context/auth';

export default function IndexScreen() {
  const { session, profile, role, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;

    if (!session || !profile) {
      router.replace('/login');
    } else if (role === 'kitchen') {
      router.replace('/(kitchen)/counts');
    } else {
      router.replace('/(employee)/book');
    }
  }, [isLoading, profile, role, session]);

  return <LoadingView label="Loading ThaliCount..." />;
}
