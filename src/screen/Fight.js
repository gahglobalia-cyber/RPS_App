import {
  Animated,
  Image,
  ImageBackground,
  TouchableOpacity,
  Text,
  View,
  StyleSheet,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Colors from '../utility/Colors';
import {useNavigation} from '@react-navigation/native';
import {useEffect, useRef, useState} from 'react';
import {wp, hp, fs, ms} from '../utility/Responsive';
import Sound from 'react-native-sound';

const HAND_MOVES = ['Rock', 'Paper', 'Scissor'];
const ROUND_DURATION_MS = 15000;
const ROUND_DURATION_S = 15;
const INITIAL_ATTEMPTS = 5;

const Fight = () => {
  const navigation = useNavigation();

  // UI state
  const [showMove, setShowMove] = useState('Rock');
  const [opponentMove, setOpponentMove] = useState('Rock');
  const [timerCount, setTimerCount] = useState(ROUND_DURATION_S);
  const [attempt, setAttempt] = useState(INITIAL_ATTEMPTS);
  const [userScore, setUserScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);
  const [roundResult, setRoundResult] = useState('');
  const [isDisabled, setIsDisabled] = useState(false);

  // refs for animations & timers
  const progressAnim = useRef(new Animated.Value(1)).current;
  const timerIntervalRef = useRef(null);
  const resultAnim = useRef(new Animated.Value(0)).current;
  const snakeAnimUser = useRef(new Animated.Value(0)).current;
  const snakeAnimOpponent = useRef(new Animated.Value(0)).current;
  const gameOverTimeout = useRef(null);

  // keep refs for latest score and attempt values
  const attemptRef = useRef(attempt);
  const userScoreRef = useRef(userScore);
  const opponentScoreRef = useRef(opponentScore);

  useEffect(() => {
    attemptRef.current = attempt;
  }, [attempt]);

  useEffect(() => {
    userScoreRef.current = userScore;
  }, [userScore]);

  useEffect(() => {
    opponentScoreRef.current = opponentScore;
  }, [opponentScore]);

  // start first attempt on mount
  useEffect(() => {
    startNewAttempt();
    return () => {
      // cleanup
      clearInterval(timerIntervalRef.current);
      clearTimeout(gameOverTimeout.current);
      progressAnim.stopAnimation();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Helpers to keep attemptRef in sync ---
  const updateAttempt = newVal => {
    attemptRef.current = newVal;
    setAttempt(newVal);
  };

  // --- Start / reset round ---
  const startNewAttempt = () => {
    clearInterval(timerIntervalRef.current);
    progressAnim.stopAnimation();

    setTimerCount(ROUND_DURATION_S);
    progressAnim.setValue(1);
    setIsDisabled(false);
    setRoundResult('');

    timerIntervalRef.current = setInterval(() => {
      setTimerCount(prev => {
        if (prev <= 1) {
          clearInterval(timerIntervalRef.current);
          progressAnim.stopAnimation();
          handleTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    Animated.timing(progressAnim, {
      toValue: 0,
      duration: ROUND_DURATION_MS,
      useNativeDriver: false,
    }).start();
  };

  // --- When timer expires ---
  const handleTimeUp = () => {
    setIsDisabled(true);
    setOpponentScore(prev => prev + 1);
    showResultAnimation('You Lose!');
    const currentAttempts = attemptRef.current;
    if (currentAttempts > 1) {
      updateAttempt(currentAttempts - 1);
      setTimeout(() => startNewAttempt(), 1100);
    } else {
      updateAttempt(0);
      setTimeout(() => gameOver(), 1100);
    }
  };

  // --- Game over navigation ---
  const gameOver = () => {
    setIsDisabled(true);
    if (gameOverTimeout.current) return;
    gameOverTimeout.current = setTimeout(() => {
      const finalUserScore = userScoreRef.current;
      const finalOpponentScore = opponentScoreRef.current;

      console.log('GameOver', finalUserScore, finalOpponentScore);

      navigation.replace('GameOver', {
        yourScore: finalUserScore,
        opponentScore: finalOpponentScore,
      });

      gameOverTimeout.current = null;
    }, 600);
  };

  // --- Result animation ---
  const showResultAnimation = result => {
    setRoundResult(result);
    resultAnim.setValue(0);
    Animated.sequence([
      Animated.spring(resultAnim, {
        toValue: 1,
        friction: 5,
        tension: 100,
        useNativeDriver: true,
      }),
      Animated.timing(resultAnim, {
        toValue: 0,
        duration: 700,
        delay: 700,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // --- Check winner ---
  const checkWinner = (user, opponent) => {
    if (user === opponent) return 'Draw';
    if (
      (user === 'Rock' && opponent === 'Scissor') ||
      (user === 'Paper' && opponent === 'Rock') ||
      (user === 'Scissor' && opponent === 'Paper')
    ) {
      return 'User';
    }
    return 'Opponent';
  };

  // --- Hand shake animation ---
  const snakeAnimation = (handAnim, onEnd) => {
    Animated.sequence([
      Animated.loop(
        Animated.sequence([
          Animated.timing(handAnim, {
            toValue: 1,
            duration: 150,
            useNativeDriver: true,
          }),
          Animated.timing(handAnim, {
            toValue: -1,
            duration: 150,
            useNativeDriver: true,
          }),
        ]),
        {iterations: 3},
      ),
      Animated.timing(handAnim, {
        toValue: 0,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start(onEnd);
  };

  // --- Play sound ---
  const playSound = () => {
    const whoosh = new Sound('sound.mp3', Sound.MAIN_BUNDLE, error => {
      if (error) {
        console.log('Sound load failed', error);
        return;
      }
      whoosh.play(success => {
        if (!success) console.log('Playback failed');
      });
    });
  };

  // --- User pressed a move ---
  const PressBts = move => {
    if (isDisabled || attemptRef.current === 0) return;

    setIsDisabled(true);
    clearInterval(timerIntervalRef.current);
    progressAnim.stopAnimation();

    const newOpponentMove =
      HAND_MOVES[Math.floor(Math.random() * HAND_MOVES.length)];

    snakeAnimation(snakeAnimUser);
    playSound();
    snakeAnimation(snakeAnimOpponent, () => {
      setShowMove(move);
      setOpponentMove(newOpponentMove);

      const winner = checkWinner(move, newOpponentMove);

      if (winner === 'User') {
        setUserScore(prev => prev + 1);
        showResultAnimation('You Win!');
      } else if (winner === 'Opponent') {
        setOpponentScore(prev => prev + 1);
        showResultAnimation('You Lose!');
      } else {
        showResultAnimation('Draw!');
      }

      setTimeout(() => {
        setShowMove('Rock');
        setOpponentMove('Rock');
      }, 900);

      const currentAttempts = attemptRef.current;
      if (currentAttempts > 1) {
        updateAttempt(currentAttempts - 1);
        setTimeout(() => startNewAttempt(), 1100);
      } else {
        updateAttempt(0);
        setTimeout(() => gameOver(), 1100);
      }
    });
  };

  // animations
  const rotateUser = snakeAnimUser.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-10deg', '10deg'],
  });
  const rotateOpponent = snakeAnimOpponent.interpolate({
    inputRange: [-1, 1],
    outputRange: ['10deg', '-10deg'],
  });
  const heightInterpolate = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, hp(300)],
  });

  return (
    <SafeAreaView style={styles.mainContainer}>
      <ImageBackground
        source={require('../assets/images/background.png')}
        style={styles.imageBackground}>
        {/* Timer (vertical) */}
        <View style={styles.verticalBarContainer}>
          <View style={styles.verticalBarBackground}>
            <Animated.View
              style={[styles.verticalBarFill, {height: heightInterpolate}]}
            />
          </View>
          <Text style={styles.verticalTimer}>{timerCount}s</Text>
        </View>

        {/* Score */}
        <View style={styles.scoreContainer}>
          <Text style={styles.scoreText}>{opponentScore}</Text>
          <Text style={styles.vsText}>VS</Text>
          <Text style={styles.scoreText}>{userScore}</Text>
        </View>

        {/* Attempts */}
        <View style={styles.attemptCounter}>
          <Text style={styles.attemptText}>Attempts Left: {attempt}</Text>
        </View>

        {/* Round Result */}
        {roundResult !== '' && (
          <Animated.View
            style={[
              styles.resultContainer,
              {
                opacity: resultAnim,
                transform: [
                  {
                    scale: resultAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.3, 1],
                    }),
                  },
                ],
              },
            ]}>
            <Text
              style={[
                styles.resultText,
                roundResult === 'You Win!'
                  ? {color: '#00FF66'}
                  : roundResult === 'You Lose!'
                  ? {color: '#FF4444'}
                  : {color: '#FFD700'},
              ]}>
              {roundResult}
            </Text>
          </Animated.View>
        )}

        {/* Hands */}
        <View style={styles.handContaioner}>
          <Animated.Image
            style={[styles.handImage, {transform: [{rotate: rotateOpponent}]}]}
            source={
              opponentMove === 'Paper'
                ? require('../assets/images/opponentPaper.png')
                : opponentMove === 'Rock'
                ? require('../assets/images/opponentRock.png')
                : require('../assets/images/opponentScissor.png')
            }
          />
          <Animated.Image
            style={[styles.handImage, {transform: [{rotate: rotateUser}]}]}
            source={
              showMove === 'Paper'
                ? require('../assets/images/yourPaper.png')
                : showMove === 'Rock'
                ? require('../assets/images/yourRock.png')
                : require('../assets/images/yourScissor.png')
            }
          />
        </View>

        {/* Buttons */}
        <View style={styles.playIconContaioner}>
          <TouchableOpacity
            disabled={isDisabled || attempt === 0}
            onPress={() => PressBts('Paper')}
            style={[
              styles.playContaioner,
              {marginBottom: hp(24)},
              (isDisabled || attempt === 0) && {opacity: 0.5},
            ]}>
            <Image
              style={styles.playBtn}
              source={require('../assets/images/Paper.png')}
            />
          </TouchableOpacity>

          <View style={{flexDirection: 'row', alignSelf: 'center'}}>
            <TouchableOpacity
              disabled={isDisabled || attempt === 0}
              onPress={() => PressBts('Rock')}
              style={[
                styles.playContaioner,
                (isDisabled || attempt === 0) && {opacity: 0.5},
              ]}>
              <Image
                style={styles.playBtn}
                source={require('../assets/images/Rock.png')}
              />
            </TouchableOpacity>

            <TouchableOpacity
              disabled={isDisabled || attempt === 0}
              onPress={() => PressBts('Scissor')}
              style={[
                styles.playContaioner,
                (isDisabled || attempt === 0) && {opacity: 0.5},
              ]}>
              <Image
                style={styles.playBtn}
                source={require('../assets/images/Scissor.png')}
              />
            </TouchableOpacity>
          </View>
        </View>
      </ImageBackground>
    </SafeAreaView>
  );
};

export default Fight;

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: Colors.backgroundLight,
  },
  imageBackground: {
    flex: 1,
  },
  handContaioner: {
    alignItems: 'center',
    justifyContent: 'space-between',
    flex: 1,
  },
  handImage: {
    height: hp(370),
    width: wp(225),
  },
  playIconContaioner: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: hp(16),
    alignItems: 'center',
  },
  playContaioner: {
    height: wp(68),
    width: wp(68),
    backgroundColor: Colors.backgroundDark,
    borderRadius: ms(48),
    marginHorizontal: wp(48),
    justifyContent: 'center',
    alignItems: 'center',
  },
  playBtn: {
    height: wp(48),
    width: wp(48),
  },
  verticalBarContainer: {
    position: 'absolute',
    left: wp(16),
    top: '50%',
    transform: [{translateY: -hp(150)}],
    alignItems: 'flex-start',
  },
  verticalBarBackground: {
    width: wp(20),
    height: hp(300),
    borderRadius: ms(12),
    backgroundColor: Colors.backgroundLight,
    justifyContent: 'flex-end',
  },
  verticalBarFill: {
    width: '100%',
    backgroundColor: Colors.primary,
    borderRadius: ms(12),
  },
  verticalTimer: {
    marginTop: hp(8),
    color: Colors.textLight,
    fontSize: fs(16),
    fontWeight: '600',
    overflow: 'hidden',
  },
  scoreContainer: {
    position: 'absolute',
    right: wp(16),
    top: '45%',
    alignItems: 'center',
  },
  vsText: {
    marginVertical: hp(12),
    color: Colors.textLight,
    fontSize: fs(16),
    fontWeight: '600',
  },
  scoreText: {
    color: Colors.textLight,
    fontSize: fs(16),
    fontWeight: '600',
  },
  attemptCounter: {
    position: 'absolute',
    top: hp(24),
    alignSelf: 'flex-start',
    left: wp(16),
  },
  attemptText: {
    color: Colors.textLight,
    fontSize: fs(18),
    fontWeight: '700',
  },
  resultContainer: {
    position: 'absolute',
    top: '45%',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  resultText: {
    fontSize: fs(28),
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: {width: 2, height: 2},
    textShadowRadius: 8,
  },
});
