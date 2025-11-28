import {Image, ImageBackground, StyleSheet, Text, View} from 'react-native';
import React, {useEffect} from 'react';
import {SafeAreaView} from 'react-native-safe-area-context';
import Colors from '../utility/Colors';
import {scale, verticalScale} from 'react-native-size-matters';
import {useNavigation} from '@react-navigation/native';

const Splach = () => {
  const navigation = useNavigation();
  useEffect(() => {
    setTimeout(() => {
      navigation.replace('Home');
    }, 3000);
  }, []);

  return (
    <SafeAreaView style={styles.mainContaioner}>
      <ImageBackground
        source={require('../assets/images/background.png')}
        style={styles.imageBackground}>
        <Image
          style={styles.logo}
          source={require('../assets/images/Logo.png')}
        />
        <Text style={styles.text}>R - P - S</Text>
      </ImageBackground>
    </SafeAreaView>
  );
};

export default Splach;

const styles = StyleSheet.create({
  mainContaioner: {
    flex: 1,
    backgroundColor: Colors.backgroundLight,
  },
  imageBackground: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    height: scale(172),
    width: scale(216),
  },
  text: {
    fontSize: scale(52),
    fontWeight: '700',
    color: Colors.textLight,
    textAlign: 'center',
    marginTop: verticalScale(16),
  },
});
