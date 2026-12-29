const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// On the web, moti's animation library loads tslib's Node entry, which fails
// there ("Cannot destructure property '__extends'"). Its plain ES build works.
// Android and iOS are not affected.
config.resolver.resolveRequest = (context, moduleName, platform) =>
  platform === "web" && moduleName === "tslib"
    ? { type: "sourceFile", filePath: require.resolve("tslib/tslib.es6.js") }
    : context.resolveRequest(context, moduleName, platform);

module.exports = config;
