jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: { configure: jest.fn(), hasPlayServices: jest.fn(), signIn: jest.fn(), signOut: jest.fn(), getTokens: jest.fn() },
  statusCodes: { SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED', IN_PROGRESS: 'IN_PROGRESS', PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE' },
}));
jest.mock('react-native-webview', () => ({ WebView: 'WebView' }));
jest.mock('./src/services/firebaseConfig', () => ({
  auth: {}, GoogleAuthProvider: Object.assign(jest.fn(), { credential: jest.fn() }),
  signInWithCredential: jest.fn(), signInWithPopup: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

jest.mock('./src/features/auth/services/otpService', () => ({ otpService: {
  sendPhoneOtp: jest.fn(async () => ({ message: 'sent' })),
  verifyPhoneOtp: jest.fn(async () => ({
    verified: true,
    registrationProof: 'mock-registration-proof-0123456789abcdef0123456789abcdef0123456789ab',
    registrationProofExpiresIn: 300,
  })),
  sendEmailOtp: jest.fn(async () => ({ message: 'sent' })),
  verifyEmailOtp: jest.fn(async () => ({ verified: true })),
} }));

// Render icon labels in unit tests without loading native font assets.
jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  const { Text } = require('react-native');
  const Icon = ({ name, ...props }) => React.createElement(Text, props, name);
  return { Ionicons: Icon, MaterialIcons: Icon, FontAwesome: Icon, Feather: Icon };
});

// Disconnect real singleton sockets opened by component tests before Jest tears down its environment.
// Leave per-test Socket.IO mocks and connection/reconnect assertions intact.
afterEach(() => {
  const socketModule = require.cache[require.resolve('./src/services/socket/socketService')];
  socketModule?.exports.socketService?.disconnect();
});
