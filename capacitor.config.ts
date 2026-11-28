import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.badgergander.ontap',
  appName: 'Badgergander On Tap',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    // Uncomment the line below if you prefer the Fire TV app to load your live
    // GitHub Pages site directly (updates automatically without rebuilding the APK):
    // url: 'https://ewills195.github.io/Badgergander-On-Tap-Display/',
  },
  android: {
    backgroundColor: '#090d16',
    allowMixedContent: false,
  },
};

export default config;
