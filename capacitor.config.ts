import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.badgergander.ontap',
  appName: 'Badgergander On Tap',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    url: 'https://ewills195.github.io/Badgergander-On-Tap-Display/',
  },
  android: {
    backgroundColor: '#090d16',
    allowMixedContent: false,
  },
};

export default config;
