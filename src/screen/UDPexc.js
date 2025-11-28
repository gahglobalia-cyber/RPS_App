import React, {useEffect, useState, useRef} from 'react';
import {
  SafeAreaView,
  Text,
  FlatList,
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import {useUDPDiscovery} from './UDPDiscovery';

export default function UDPexc() {
  const [peers, setPeers] = useState({});
  const [messages, setMessages] = useState([]);
  const [selectedPeer, setSelectedPeer] = useState(null);

  const [myMove, setMyMove] = useState(null);
  const [opponentMove, setOpponentMove] = useState(null);
  const [roundResult, setRoundResult] = useState(null);
  const [countdown, setCountdown] = useState(null);

  const selfIPRef = useRef(null);

  const {startListening, startAnnouncing, sendMessage, destroy} =
    useUDPDiscovery({
      port: 7777,
      onMessage: ({data, rinfo}) => {
        if (!selfIPRef.current) selfIPRef.current = rinfo.address;

        if (data.type === 'announce') {
          setPeers(prev => ({
            ...prev,
            [rinfo.address]: {name: data.name, last: Date.now()},
          }));
        } else if (data.type === 'move') {
          if (rinfo.address !== selfIPRef.current) {
            setOpponentMove(data.move);
            setMessages(prev => [
              ...prev,
              {text: 'Opponent made their move (hidden)', from: rinfo.address},
            ]);
          }
        }
      },
    });

  useEffect(() => {
    startListening();
    startAnnouncing({name: 'Device-' + Math.floor(Math.random() * 1000)});
    return () => destroy();
  }, []);

  const peerList = Object.entries(peers).map(([ip, info]) => ({ip, ...info}));

  const choices = ['Rock', 'Paper', 'Scissors'];

  // when user selects a move
  const handleMove = move => {
    if (myMove) return; // prevent double play
    setMyMove(move);
    sendMessage({type: 'move', move});
    setMessages(prev => [...prev, {text: `You chose ${move}`, from: 'Me'}]);
  };

  // ✅ trigger countdown only when both moves are ready
  useEffect(() => {
    if (myMove && opponentMove && !countdown && !roundResult) {
      startCountdown();
    }
  }, [myMove, opponentMove]);

  const startCountdown = () => {
    setCountdown(3);
    let value = 3;
    const timer = setInterval(() => {
      value -= 1;
      if (value > 0) {
        setCountdown(value);
      } else {
        clearInterval(timer);
        setCountdown(null);
        resolveResult();
      }
    }, 1000);
  };

  const getWinner = (mine, theirs) => {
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

  const resolveResult = () => {
    if (!myMove || !opponentMove) return;

    const result = getWinner(myMove, opponentMove);
    setRoundResult(result);

    setMessages(prev => [
      ...prev,
      {text: `Opponent chose ${opponentMove}`, from: 'Opponent'},
      {text: `Result: ${result}`, from: 'System'},
    ]);

    // Reset after a few seconds
    setTimeout(() => {
      setMyMove(null);
      setOpponentMove(null);
      setRoundResult(null);
    }, 3000);
  };

  return (
    <SafeAreaView style={{flex: 1, padding: 10}}>
      <Text style={styles.title}>UDP Rock Paper Scissors</Text>

      <Text style={styles.subtitle}>Discovered Peers:</Text>
      <View style={styles.selectIp}>
        <FlatList
          data={peerList}
          keyExtractor={item => item.ip}
          horizontal
          ItemSeparatorComponent={() => <View style={{width: 20}} />}
          renderItem={({item}) => (
            <TouchableOpacity
              style={[
                styles.selectedbutton,
                {
                  backgroundColor:
                    selectedPeer?.ip === item.ip ? 'green' : 'lightgrey',
                },
              ]}
              onPress={() => setSelectedPeer(item)}>
              <Text
                style={[
                  styles.selectedText,
                  {
                    color: selectedPeer?.ip === item.ip ? 'white' : undefined,
                  },
                ]}>
                {item.ip}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      <Text style={styles.subtitle}>Game Log:</Text>
      <ScrollView style={{flex: 1, marginVertical: 5}}>
        {messages.map((msg, idx) => (
          <View
            key={idx}
            style={[
              styles.msgItem,
              {
                alignSelf:
                  msg.from === 'Me'
                    ? 'flex-end'
                    : msg.from === 'System'
                    ? 'center'
                    : 'flex-start',
                backgroundColor:
                  msg.from === 'Me'
                    ? '#d1ffd6'
                    : msg.from === 'System'
                    ? '#f9e79f'
                    : '#fff',
              },
            ]}>
            <Text>{msg.text}</Text>
            <Text style={{fontSize: 10, color: '#555'}}>{msg.from}</Text>
          </View>
        ))}
      </ScrollView>

      {/* Move selection buttons */}
      <View style={styles.buttonRow}>
        {choices.map(choice => (
          <TouchableOpacity
            key={choice}
            style={[
              styles.choiceButton,
              {
                backgroundColor:
                  myMove === choice ? '#2ecc71' : '#4a90e2',
                opacity: myMove ? 0.5 : 1,
              },
            ]}
            disabled={!!myMove}
            onPress={() => handleMove(choice)}>
            <Text style={styles.choiceText}>{choice}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Countdown overlay */}
      {countdown && (
        <View style={styles.countdownContainer}>
          <Text style={styles.countdownText}>{countdown}</Text>
        </View>
      )}

      {/* Result display */}
      {roundResult && (
        <Text style={styles.resultText}>Result: {roundResult}</Text>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 10,
  },
  subtitle: {fontSize: 16, marginVertical: 5, marginTop: 12},
  msgItem: {
    padding: 8,
    borderRadius: 6,
    marginVertical: 2,
    maxWidth: '80%',
  },
  selectedbutton: {
    backgroundColor: 'lightgrey',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 6,
  },
  selectedText: {fontSize: 14},
  selectIp: {marginBottom: 10},
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderColor: '#ccc',
  },
  choiceButton: {
    backgroundColor: '#4a90e2',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  choiceText: {color: 'white', fontSize: 16, fontWeight: 'bold'},
  resultText: {
    fontSize: 18,
    textAlign: 'center',
    fontWeight: '600',
    marginVertical: 8,
    color: '#333',
  },
  countdownContainer: {
    position: 'absolute',
    top: '40%',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  countdownText: {
    fontSize: 64,
    fontWeight: 'bold',
    color: '#ff4c4c',
  },
});
