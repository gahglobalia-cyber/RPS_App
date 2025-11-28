import {PermissionsAndroid, Platform} from 'react-native';

export async function requestNetworkPermissions() {
  if (Platform.OS !== 'android') return true;

  try {
    // Only include permissions that exist on the current SDK version.
    const maybePerms = [
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
      PermissionsAndroid.PERMISSIONS.ACCESS_WIFI_STATE,
      PermissionsAndroid.PERMISSIONS.CHANGE_WIFI_MULTICAST_STATE,
    ];

    // INTERNET doesn’t require runtime request — it’s granted automatically if in Manifest
    const validPerms = maybePerms.filter(Boolean);

    const granted = await PermissionsAndroid.requestMultiple(validPerms);

    const allGranted = validPerms.every(
      perm => granted[perm] === PermissionsAndroid.RESULTS.GRANTED,
    );

    if (!allGranted) {
      console.log('❌ Some permissions denied:', granted);
    } else {
      console.log('✅ All network permissions granted');
    }

    return allGranted;
  } catch (err) {
    console.warn('⚠️ Permission request error:', err);
    return false;
  }
}
