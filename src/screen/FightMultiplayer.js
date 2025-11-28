import React, {useEffect, useReducer, useRef, useMemo} from 'react';
import {
  SafeAreaView,
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
  ImageBackground,
  Image,
  Animated,
} from 'react-native';
import {useRoute, useNavigation} from '@react-navigation/native';
import {useUDPDiscovery} from './UDPDiscovery';
import {hp, wp} from '../utility/Responsive';
import Colors from '../utility/Colors';
import {ms} from 'react-native-size-matters';

const MAX_ROUNDS = 5;
const ROUND_TIME = 15; // seconds

// ----------------- reducer -----------------
const initialState = {
  round: 1,
  myMove: null,
  opponentMove: null,
  displayOpponentMove: 'Rock',
  roundResult: null,
  myScore: 0,
  opponentScore: 0,
  timer: ROUND_TIME,
  statusText: 'Waiting for round start...',
};

function reducer(state, action) {
  switch (action.type) {
    case 'START_ROUND':
      return {
        ...state,
        round: action.round,
        myMove: null,
        opponentMove: null,
        displayOpponentMove: 'Rock',
        roundResult: null,
        timer: ROUND_TIME,
        statusText: 'Choose your move ✊✋✌️',
      };
    case 'SET_MY_MOVE':
      return {
        ...state,
        myMove: action.move,
        statusText: 'Waiting for opponent ⏳',
      };
    case 'SET_OPP_MOVE':
      return {
        ...state,
        opponentMove: action.move,
        statusText: 'Opponent selected ✅',
      };
    case 'SET_DISPLAY_OPP':
      return {...state, displayOpponentMove: action.move};
    case 'SET_RESULT':
      return {...state, roundResult: action.result, statusText: action.result};
    case 'INC_MY_SCORE':
      return {...state, myScore: state.myScore + 1};
    case 'INC_OPP_SCORE':
      return {...state, opponentScore: state.opponentScore + 1};
    case 'TICK':
      return {...state, timer: action.timer};
    case 'SET_STATUS':
      return {...state, statusText: action.text};
    default:
      return state;
  }
}

// ----------------- component -----------------
const FightMultiplayer = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const {opponentIP, myIP} = route?.params || {};

  const [state, dispatch] = useReducer(reducer, initialState);
  const {
    round,
    myMove,
    opponentMove,
    displayOpponentMove,
    roundResult,
    myScore,
    opponentScore,
    timer,
    statusText,
  } = state;

  const timerRef = useRef(null);
  const handshakeTimeout = useRef(null);
  const gameOverRef = useRef(false);
  const lastProcessedRoundRef = useRef(0); // avoid processing stale events
  const selfIPRef = useRef(myIP || null);

  // animations
  const shakeUser = useRef(new Animated.Value(0)).current;
  const shakeOpponent = useRef(new Animated.Value(0)).current;
  const resultAnim = useRef(new Animated.Value(0)).current;

  // elect host deterministically (simple): lower string IP acts as host
  const isHost = useMemo(() => {
    if (!myIP || !opponentIP) return false;
    try {
      return String(myIP) < String(opponentIP);
    } catch {
      return false;
    }
  }, [myIP, opponentIP]);

  // ---------- UDP ----------
  const {startListening, sendMessage, destroy} = useUDPDiscovery({
    port: 7777,
    onMessage: ({data, rinfo}) => {
      // set self ip if not present
      if (!selfIPRef.current) selfIPRef.current = myIP || rinfo.address;

      // ignore messages that don't come from opponentIP (simple safety)
      if (opponentIP && rinfo.address !== opponentIP) return;

      // Accept only if for current or next round; ignore stale rounds
      const {type, round: msgRound, move} = data || {};

      if (!msgRound || typeof msgRound !== 'number') return;

      // ignore messages for rounds older than last processed
      if (msgRound < lastProcessedRoundRef.current) return;

      if (type === 'roundStart') {
        // start the round when receive round start
        // only act if this round is >= current round
        if (msgRound >= lastProcessedRoundRef.current) {
          lastProcessedRoundRef.current = msgRound;
          dispatch({type: 'START_ROUND', round: msgRound});
          stopTimer();
          startRoundTimer();
        }
      } else if (type === 'move') {
        // accept move only if it's for current round and round not resolved
        if (msgRound === lastProcessedRoundRef.current && !roundResult) {
          dispatch({type: 'SET_OPP_MOVE', move});
        }
      }
    },
  });

  // ---------- lifecycle ----------
  useEffect(() => {
    startListening();

    // Host triggers round start for round 1
    if (isHost) {
      // small delay to let listener start
      setTimeout(() => {
        broadcastRoundStart(1);
        lastProcessedRoundRef.current = 1;
        dispatch({type: 'START_ROUND', round: 1});
        startRoundTimer();
      }, 250);
    } else {
      // Non-host: show waiting for host
      dispatch({
        type: 'SET_STATUS',
        text: 'Waiting for host to start round...',
      });
    }

    return () => {
      destroy();
      stopTimer();
      clearTimeout(handshakeTimeout.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // whenever both moves are present and round unresolved -> reveal
  useEffect(() => {
    if (myMove && opponentMove && !roundResult) {
      // stop timer and do handshake animation then resolve
      stopTimer();
      startHandShakeAnimation();
    }
  }, [myMove, opponentMove, roundResult]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- messaging helpers ----------
  const broadcastRoundStart = nextRound => {
    // send a roundStart packet to opponent so the client can sync timers
    try {
      sendMessage({type: 'roundStart', round: nextRound}, opponentIP);
    } catch (e) {
      // ignore send error - UDP can fail silently
    }
  };

  const sendMyMove = move => {
    try {
      sendMessage({type: 'move', move, round}, opponentIP);
    } catch (e) {
      // ignore; we still rely on client-side logic
    }
  };

  // ---------- timer ----------
  const startRoundTimer = () => {
    stopTimer();
    dispatch({type: 'TICK', timer: ROUND_TIME});
    timerRef.current = setInterval(() => {
      dispatch(prev => {
        // we can't use reducer callback here, so dispatch TICK with computed time
        dispatch({type: 'TICK', timer: Math.max(0, state.timer - 1)});
      });
      // simpler approach: use local decrement
    }, 1000);

    // safer: use setTimeout chain to avoid setInterval drift and referencing stale state
    // Clear interval approach above kept for readability but we will replace it by explicit chain below
    // Clean up old interval:
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    // start a controlled countdown using recursive timeouts that are stored in timerRef
    let remaining = ROUND_TIME;
    dispatch({type: 'TICK', timer: remaining});
    const tick = () => {
      remaining -= 1;
      dispatch({type: 'TICK', timer: remaining});
      if (remaining <= 0) {
        handleTimeout();
        return;
      }
      timerRef.current = setTimeout(tick, 1000);
    };
    timerRef.current = setTimeout(tick, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  // ---------- user actions ----------
  const onPressMove = move => {
    if (myMove || roundResult) return;
    dispatch({type: 'SET_MY_MOVE', move});
    sendMyMove(move);
  };

  // ---------- handshake & resolve ----------
  const startHandShakeAnimation = () => {
    const seq = [
      Animated.timing(shakeUser, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.timing(shakeUser, {
        toValue: -1,
        duration: 120,
        useNativeDriver: true,
      }),
    ];
    const userAnim = Animated.loop(Animated.sequence(seq), {iterations: 3});
    const oppAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(shakeOpponent, {
          toValue: 1,
          duration: 120,
          useNativeDriver: true,
        }),
        Animated.timing(shakeOpponent, {
          toValue: -1,
          duration: 120,
          useNativeDriver: true,
        }),
      ]),
      {iterations: 3},
    );

    userAnim.start();
    oppAnim.start();

    dispatch({type: 'SET_STATUS', text: 'Revealing result...'});

    handshakeTimeout.current = setTimeout(() => {
      userAnim.stop();
      oppAnim.stop();
      dispatch({type: 'SET_DISPLAY_OPP', move: opponentMove || 'Rock'});
      resolveRound(opponentMove);
    }, 900);
  };

  const getWinner = (mine, theirs) => {
    if (!mine || !theirs) {
      if (mine && !theirs) return 'You Win 🎉';
      if (!mine && theirs) return 'You Lose 😢';
      return 'Draw 🤝';
    }
    if (mine === theirs) return 'Draw 🤝';
    if (
      (mine === 'Rock' && theirs === 'Scissors') ||
      (mine === 'Paper' && theirs === 'Rock') ||
      (mine === 'Scissors' && theirs === 'Paper')
    ) {
      return 'You Win 🎉';
    }
    return 'You Lose 😢';
  };

  const resolveRound = oppChoice => {
    // guard double-resolve
    if (roundResult) return;

    const result = getWinner(myMove, oppChoice || 'Rock');
    dispatch({type: 'SET_RESULT', result});
    if (result === 'You Win 🎉') dispatch({type: 'INC_MY_SCORE'});
    else if (result === 'You Lose 😢') dispatch({type: 'INC_OPP_SCORE'});

    // animate result badge
    Animated.sequence([
      Animated.spring(resultAnim, {
        toValue: 1,
        friction: 5,
        tension: 80,
        useNativeDriver: true,
      }),
      Animated.timing(resultAnim, {
        toValue: 0,
        duration: 700,
        delay: 700,
        useNativeDriver: true,
      }),
    ]).start();

    // mark last processed round so late incoming moves don't get applied
    lastProcessedRoundRef.current = round;

    // after a short delay, go to next round or end game; host will broadcast next round start
    setTimeout(() => {
      if (round < MAX_ROUNDS) {
        const nextRound = round + 1;
        if (isHost) {
          broadcastRoundStart(nextRound);
        }
        dispatch({type: 'START_ROUND', round: nextRound});
        lastProcessedRoundRef.current = nextRound;
        if (!isHost) {
          // non-host will start timer on receiving roundStart from host, but if host is unreliable,
          // start local timer as fallback after slight delay so game continues
          setTimeout(() => {
            if (lastProcessedRoundRef.current === nextRound) startRoundTimer();
          }, 400);
        } else {
          startRoundTimer();
        }
      } else {
        // game over
        gameOverRef.current = true;
        dispatch({type: 'SET_STATUS', text: 'Game Over 🏁'});
        stopTimer();
        setTimeout(() => {
          navigation.navigate('GameOver', {
            myScore: state.myScore,
            opponentScore: state.opponentScore,
          });
        }, 900);
      }
    }, 1100);
  };

  const handleTimeout = () => {
    // if already resolved, ignore
    if (roundResult) return;

    // determine outcome on timeout
    if (myMove && !opponentMove) {
      // opponent didn't move
      dispatch({type: 'SET_DISPLAY_OPP', move: 'Rock'});
      dispatch({type: 'SET_RESULT', result: 'You Win 🎉'});
      dispatch({type: 'INC_MY_SCORE'});
    } else if (!myMove && opponentMove) {
      dispatch({type: 'SET_DISPLAY_OPP', move: opponentMove});
      dispatch({type: 'SET_RESULT', result: 'You Lose 😢'});
      dispatch({type: 'INC_OPP_SCORE'});
    } else {
      // both didn't move or both null
      dispatch({type: 'SET_DISPLAY_OPP', move: 'Rock'});
      dispatch({type: 'SET_RESULT', result: 'Draw 🤝'});
    }

    // ensure last processed
    lastProcessedRoundRef.current = round;

    // schedule next round or end
    setTimeout(() => {
      if (round < MAX_ROUNDS) {
        const nextRound = round + 1;
        if (isHost) broadcastRoundStart(nextRound);
        dispatch({type: 'START_ROUND', round: nextRound});
        lastProcessedRoundRef.current = nextRound;
        if (isHost) startRoundTimer();
      } else {
        gameOverRef.current = true;
        dispatch({type: 'SET_STATUS', text: 'Game Over 🏁'});
        setTimeout(() => {
          navigation.navigate('GameOver', {
            myScore: state.myScore,
            opponentScore: state.opponentScore,
          });
        }, 900);
      }
    }, 1000);
  };

  // ---------- styles/anim helpers ----------
  const rotateUser = shakeUser.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-10deg', '10deg'],
  });
  const rotateOpponent = shakeOpponent.interpolate({
    inputRange: [-1, 1],
    outputRange: ['10deg', '-10deg'],
  });

  // ---------- render ----------
  return (
    <ImageBackground
      source={require('../assets/images/background.png')}
      style={{flex: 1}}>
      <SafeAreaView style={{flex: 1}}>
        {/* header */}
        <View style={styles.header}>
          <Text style={styles.scoreText}>🧍 You: {myScore}</Text>
          <Text style={styles.roundText}>
            Round {round}/{MAX_ROUNDS}
          </Text>
          <Text style={styles.scoreText}>🤖 Opponent: {opponentScore}</Text>
        </View>

        {/* timer */}
        <View style={{alignItems: 'center', marginTop: 8}}>
          <Text
            style={{
              color: timer <= 5 ? '#FF4444' : '#fff',
              fontSize: 20,
              fontWeight: '700',
            }}>
            ⏱ {timer}s
          </Text>
        </View>

        {/* status */}
        <View style={{alignItems: 'center', marginTop: 10}}>
          <Text style={styles.statusText}>{statusText}</Text>
        </View>

        {/* hands */}
        <View style={styles.handContainer}>
          <Animated.Image
            style={[styles.handImage, {transform: [{rotate: rotateOpponent}]}]}
            source={
              displayOpponentMove === 'Paper'
                ? require('../assets/images/opponentPaper.png')
                : displayOpponentMove === 'Rock'
                ? require('../assets/images/opponentRock.png')
                : require('../assets/images/opponentScissor.png')
            }
          />
          <Animated.Image
            style={[styles.handImage, {transform: [{rotate: rotateUser}]}]}
            source={
              myMove === 'Paper'
                ? require('../assets/images/yourPaper.png')
                : myMove === 'Rock' || !myMove
                ? require('../assets/images/yourRock.png')
                : require('../assets/images/yourScissor.png')
            }
          />
        </View>

        {/* controls */}
        <View style={styles.playIconContainer}>
          <TouchableOpacity
            disabled={!!myMove || !!roundResult}
            onPress={() => onPressMove('Paper')}
            style={[
              styles.playContainer,
              {marginBottom: hp(24), opacity: myMove ? 0.5 : 1},
            ]}>
            <Image
              style={styles.playBtn}
              source={require('../assets/images/Paper.png')}
            />
          </TouchableOpacity>

          <View style={{flexDirection: 'row', alignSelf: 'center'}}>
            <TouchableOpacity
              disabled={!!myMove || !!roundResult}
              onPress={() => onPressMove('Rock')}
              style={[styles.playContainer, {opacity: myMove ? 0.5 : 1}]}>
              <Image
                style={styles.playBtn}
                source={require('../assets/images/Rock.png')}
              />
            </TouchableOpacity>

            <TouchableOpacity
              disabled={!!myMove || !!roundResult}
              onPress={() => onPressMove('Scissors')}
              style={[styles.playContainer, {opacity: myMove ? 0.5 : 1}]}>
              <Image
                style={styles.playBtn}
                source={require('../assets/images/Scissor.png')}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* result */}
        {roundResult && (
          <Animated.View
            style={{
              position: 'absolute',
              top: '48%',
              left: 0,
              right: 0,
              alignItems: 'center',
              opacity: resultAnim,
              transform: [{scale: resultAnim}],
            }}>
            <Text
              style={{
                fontSize: 30,
                fontWeight: 'bold',
                color:
                  roundResult === 'You Win 🎉'
                    ? '#00FF66'
                    : roundResult === 'You Lose 😢'
                    ? '#FF4444'
                    : '#FFD700',
              }}>
              {roundResult}
            </Text>
          </Animated.View>
        )}
      </SafeAreaView>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: wp(24),
    marginTop: hp(16),
  },
  scoreText: {color: '#fff', fontSize: 18, fontWeight: '600'},
  roundText: {color: '#FFD700', fontSize: 18, fontWeight: '600'},
  handContainer: {
    alignItems: 'center',
    justifyContent: 'space-between',
    flex: 1,
  },
  handImage: {height: hp(370), width: wp(225)},
  playIconContainer: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: hp(16),
    alignItems: 'center',
  },
  playContainer: {
    height: wp(68),
    width: wp(68),
    backgroundColor: Colors.backgroundDark,
    borderRadius: ms(48),
    marginHorizontal: wp(48),
    justifyContent: 'center',
    alignItems: 'center',
  },
  playBtn: {height: wp(48), width: wp(48)},
  statusText: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default FightMultiplayer;
