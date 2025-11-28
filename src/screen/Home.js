import {
  Image,
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React, {useEffect, useState} from 'react';
import {SafeAreaView} from 'react-native-safe-area-context';
import Colors from '../utility/Colors';
import {useNavigation} from '@react-navigation/native';
import {wp, hp, fs, ms} from '../utility/Responsive';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSpring,
} from 'react-native-reanimated';

const Home = () => {
  const navigation = useNavigation();
  const [isAnimation, setIsAnimation] = useState(false);

  const leftX = useSharedValue(-50);
  const rightX = useSharedValue(50);
  const blowOpacity = useSharedValue(0);

  useEffect(() => {
    leftX.value = withTiming(wp(10), {
      duration: 1600,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
    });

    rightX.value = withTiming(wp(-10), {
      duration: 1600,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
    });

    const timer = setTimeout(() => {
      setIsAnimation(true);
      blowOpacity.value = withTiming(1, {
        duration: 800,
        easing: Easing.out(Easing.cubic),
      });
    }, 1200);

    return () => clearTimeout(timer);
  }, []);

  const leftStyle = useAnimatedStyle(() => ({
    transform: [{translateX: leftX.value}],
  }));

  const rightStyle = useAnimatedStyle(() => ({
    transform: [{translateX: rightX.value}],
  }));

  const blowStyle = useAnimatedStyle(() => ({
    opacity: blowOpacity.value,
    transform: [
      {
        scale: blowOpacity.value === 0 ? 0.8 : 1,
      },
    ],
  }));

  return (
    <SafeAreaView style={styles.mainContainer}>
      <ImageBackground
        source={require('../assets/images/background.png')}
        style={styles.imageBackground}>
        <ScrollView>
          <Image
            style={styles.logo}
            source={require('../assets/images/Logo.png')}
          />
          <View style={styles.handContainer}>
            <Animated.Image
              style={[styles.handIcon, leftStyle]}
              source={require('../assets/images/handLeft.png')}
            />
            <Animated.Image
              style={[styles.blowImageStyle, blowStyle]}
              source={require('../assets/images/bload.png')}
            />
            <Animated.Image
              style={[styles.handIcon, rightStyle]}
              source={require('../assets/images/handRight.png')}
            />
          </View>

          <TouchableOpacity
            onPress={() => navigation.navigate('Multiplayer')}
            // onPress={() => navigation.navigate('UDPexc')}
            activeOpacity={0.7}>
            <ImageBackground
              source={require('../assets/images/CTA.png')}
              style={styles.CTA}>
              <Text style={styles.buttonText}>Start Find your opponent</Text>
            </ImageBackground>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate('Fight')}
            style={styles.playButtonContainer}
            activeOpacity={0.7}>
            <View style={styles.playButton}>
              <Image source={require('../assets/images/Play.png')} />
            </View>
            <Text style={styles.playButtonText}>Play With Robot</Text>
          </TouchableOpacity>
        </ScrollView>
      </ImageBackground>
    </SafeAreaView>
  );
};

export default Home;

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: Colors.backgroundLight,
  },
  imageBackground: {
    flex: 1,
  },
  logo: {
    height: hp(172),
    width: wp(216),
    alignSelf: 'center',
    marginTop: hp(120),
  },
  handContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: hp(110),
    justifyContent: 'center',
    width: '100%',
  },
  handIcon: {
    width: wp(219),
    height: hp(139),
  },
  CTA: {
    height: hp(70),
    marginHorizontal: wp(32),
    marginTop: hp(96),
    alignItems: 'center',
    paddingTop: hp(24),
  },
  buttonText: {
    fontSize: fs(16),
    lineHeight: hp(20),
    fontWeight: '500',
    color: Colors.textLight,
  },
  playButtonContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: hp(64),

    // borderColor:
  },
  playButton: {
    backgroundColor: Colors.backgroundLight,
    borderRadius: ms(24),
    paddingVertical: hp(8),
    paddingHorizontal: wp(32),
    borderWidth: 2,
    borderColor: '#232586',
  },
  playButtonText: {
    fontSize: fs(16),
    fontWeight: '500',
    color: Colors.textLight,
    marginTop: hp(8),
  },
  blowImageStyle: {
    width: wp(205),
    height: wp(140),
    resizeMode: 'contain',
    position: 'absolute',
  },
});
