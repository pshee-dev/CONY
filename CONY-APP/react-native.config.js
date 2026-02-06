module.exports = {
  project: {
    ios: {},
    android: {},
  },
  assets: ['./src/assets/fonts/'],
  dependencies: {
    '@react-native-community/art': {
      platforms: {
        android: null, // Android에서 autolinking 비활성화
        ios: null, // iOS에서 autolinking 비활성화
      },
    },
  },
};
