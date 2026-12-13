const IS_DEV = process.env.APP_VARIANT === "development";
const IS_PREVIEW = process.env.APP_VARIANT === "preview";

const getUniqueIdentifier = () => {
  if (IS_DEV) {
    return "com.makego.mobile.dev";
  }

  if (IS_PREVIEW) {
    return "com.makego.mobile.preview";
  }

  return "com.makego.mobile";
};

// Each build gets its own scheme, so sharing to MakeGo from another app (and
// login redirects) open the build that was shared to, not another one.
const getScheme = () => {
  if (IS_DEV) {
    return "makego-dev";
  }

  if (IS_PREVIEW) {
    return "makego-preview";
  }

  return "makego";
};

const getAppName = () => {
  if (IS_DEV) {
    return "MakeGo (Dev)";
  }

  if (IS_PREVIEW) {
    return "MakeGo (Preview)";
  }

  return "MakeGo";
};

export default ({ config }) => ({
  ...config,
  name: getAppName(),
  scheme: getScheme(),
  ios: {
    ...config.ios,
    bundleIdentifier: getUniqueIdentifier(),
  },
  android: {
    ...config.android,
    package: getUniqueIdentifier(),
  },
});
