const IS_DEV = process.env.APP_VARIANT === 'development';
const IS_PREVIEW = process.env.APP_VARIANT === 'preview';

const getUniqueIdentifier = () => {
  if (IS_DEV) {
    return 'com.makego.mobile.dev';
  }

  if (IS_PREVIEW) {
    return 'com.makego.mobile.preview';
  }

  return 'com.makego.mobile';
};

const getAppName = () => {
  if (IS_DEV) {
    return 'mobile (Dev)';
  }

  if (IS_PREVIEW) {
    return 'mobile (Preview)';
  }

  return 'mobile';
};

export default ({ config }) => ({
  ...config,
  name: getAppName(),
  ios: {
    ...config.ios,
    bundleIdentifier: getUniqueIdentifier(),
  },
  android: {
    ...config.android,
    package: getUniqueIdentifier(),
  },
});
