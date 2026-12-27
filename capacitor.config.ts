import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ma.mizan.tracker',
  appName: 'Mizan',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    iosScheme: 'capacitor',
  },
  ios: {
    contentInset: 'never',
    preferredContentMode: 'mobile',
    backgroundColor: '#F7F5F0',
  },
  plugins: {
    LocalNotifications: {
      iconColor: '#1A5C57',
    },
  },
};

export default config;
