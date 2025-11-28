// utils/scaling.js
import {Dimensions, Platform} from 'react-native';
import DeviceInfo from 'react-native-device-info';

// 🧩 Get device dimensions
const {width: SCREEN_WIDTH, height: SCREEN_HEIGHT} = Dimensions.get('window');

// 📐 Base Figma frame size (adjust according to your design)
const BASE_WIDTH = 430;
const BASE_HEIGHT = 932;

// 🖥️ Detect if the device is a tablet
const isTablet = DeviceInfo.isTablet();

// 📱 Update width/height on orientation change
Dimensions.addEventListener('change', ({window}) => {
  global.SCREEN_WIDTH = window.width;
  global.SCREEN_HEIGHT = window.height;
});

// 🔸 Width-based scaling (for horizontal margins, paddings, font sizes)
export const wp = size => (SCREEN_WIDTH / BASE_WIDTH) * size;

// 🔸 Height-based scaling (for vertical spacing, heights)
export const hp = size => (SCREEN_HEIGHT / BASE_HEIGHT) * size;

// 🔸 Moderate scale (so scaling isn’t too aggressive)
export const ms = (size, factor = 0.5) => size + (wp(size) - size) * factor;

// 🔸 Font scaling helper (slightly smoother on tablets)
export const fs = size => ms(size, isTablet ? 0.3 : 0.5);

// 🔸 Export screen info for conditional layouts
export const SCREEN = {
  width: SCREEN_WIDTH,
  height: SCREEN_HEIGHT,
  isTablet,
};

export default {
  wp,
  hp,
  ms,
  fs,
  SCREEN,
};
