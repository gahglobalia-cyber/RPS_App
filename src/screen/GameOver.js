import {
  Image,
  ImageBackground,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React from 'react';
import {useNavigation, useRoute} from '@react-navigation/native';
import {SafeAreaView} from 'react-native-safe-area-context';
import LottieView from 'lottie-react-native';
import {fs, hp, ms, wp} from '../utility/Responsive';
import Colors from '../utility/Colors';

const GameOver = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const {yourScore, opponentScore} = route.params;

  return (
    <SafeAreaView style={styles.mainContianer}>
      <ImageBackground
        source={require('../assets/images/background.png')}
        style={styles.ibgStyle}>
        <Text style={styles.title}>Game Over</Text>
        <Text style={styles.wintTxt}>
          {yourScore > opponentScore
            ? 'You Win'
            : yourScore < opponentScore
            ? 'You Lose'
            : 'Match Drow'}
        </Text>
        <LottieView
          source={
            yourScore > opponentScore
              ? require('../assets/json/VI9uZzcnFj.json')
              : yourScore < opponentScore
              ? require('../assets/json/7rdPuat2Tq.json')
              : require('../assets/json/RlhxUIjjqo.json')
          }
          style={{width: '100%', height: '50%'}}
          autoPlay
        />
        <Text style={styles.score}>Your Score: {yourScore}</Text>
        <Text style={styles.score}>Opponent Score: {opponentScore}</Text>

        <TouchableOpacity
          onPress={() => navigation.replace('Home')}
          activeOpacity={0.7}>
          <ImageBackground
            source={require('../assets/images/CTA.png')}
            style={styles.CTA}>
            <Text style={styles.buttonText}>Go To Home</Text>
          </ImageBackground>
        </TouchableOpacity>
      </ImageBackground>
    </SafeAreaView>
  );
};

export default GameOver;

const styles = StyleSheet.create({
  ibgStyle: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  mainContianer: {
    flex: 1,
  },
  title: {
    fontSize: fs(40),
    fontWeight: 'bold',
    color: Colors.textLight,
    marginVertical: hp(10),
    textAlign: 'center',
  },
  score: {
    fontSize: fs(20),
    color: Colors.textLight,
    textAlign: 'center',
  },
  wintTxt: {
    fontSize: fs(34),
    fontWeight: 'bold',
    color: Colors.textLight,
    textAlign: 'center',
  },
  CTA: {
    height: hp(70),
    marginTop: hp(96),
    alignItems: 'center',
    paddingTop: hp(24),
    marginHorizontal: wp(32),
  },
  buttonText: {
    fontSize: fs(16),
    lineHeight: hp(20),
    fontWeight: '500',
    color: Colors.textLight,
  },
});
