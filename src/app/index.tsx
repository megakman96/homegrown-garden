import { Platform } from 'react-native';
import { Redirect } from 'expo-router';
import { pb } from '@/lib/pb';
import LandingPage from '@/components/LandingPage';

export default function Index() {
  if (pb.authStore.isValid) {
    return <Redirect href="/(tabs)" />;
  }
  // On web, show the public marketing landing page instead of a bare login wall.
  if (Platform.OS === 'web') {
    return <LandingPage />;
  }
  return <Redirect href="/(auth)/login" />;
}
