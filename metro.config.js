const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// 이미지 확장자 인식 허용
config.resolver.assetExts.push("jpg", "jpeg", "png");

// ❗중요: alias는 코드에서 import에는 쓰되, require 이미지엔 쓰지 않음
config.resolver.alias = {
  "@": __dirname,
};

module.exports = config;
