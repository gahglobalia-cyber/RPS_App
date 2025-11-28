import React, {useEffect, useState, useRef} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Modal,
  ScrollView,
  ImageBackground,
  Image,
  Alert,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Colors from '../utility/Colors';
import {wp, hp, fs} from '../utility/Responsive';
import {useUDPDiscovery} from './UDPDiscovery';
import {useNavigation} from '@react-navigation/native';

const MultiplayerUI = () => {
  const navigation = useNavigation();

  const [peers, setPeers] = useState({});
  const [modalVisible, setModalVisible] = useState(false);
  const [selfIP, setSelfIP] = useState(null);

  const [incomingRequest, setIncomingRequest] = useState(null);
  const [outgoingRequestTo, setOutgoingRequestTo] = useState(null);
  const [waitingForOpponent, setWaitingForOpponent] = useState(false); // NEW: waiting modal

  const selfIPRef = useRef(null);
  const outgoingRequestRef = useRef(null); // track current outgoing request

  const {startListening, startAnnouncing, sendMessage, destroy} =
    useUDPDiscovery({
      port: 7777,
      onMessage: ({data, rinfo}) => {
        if (!selfIPRef.current) selfIPRef.current = rinfo.address;

        // Announce peers
        if (data.type === 'announce') {
          setPeers(prev => ({
            ...prev,
            [rinfo.address]: {name: data.name, last: Date.now()},
          }));
        }

        // Incoming game request
        else if (
          data.type === 'game-request' &&
          rinfo.address !== selfIPRef.current
        ) {
          setIncomingRequest({from: rinfo.address});
        }

        // Request accepted
        else if (
          data.type === 'game-accept' &&
          outgoingRequestRef.current === rinfo.address
        ) {
          setWaitingForOpponent(false); // close waiting modal
          navigation.navigate('FightMultiplayer', {
            myIP: selfIPRef.current,
            opponentIP: rinfo.address,
          });
          setOutgoingRequestTo(null);
          outgoingRequestRef.current = null;
        }

        // Request rejected
        else if (
          data.type === 'game-reject' &&
          outgoingRequestRef.current === rinfo.address
        ) {
          setWaitingForOpponent(false); // close waiting modal
          setOutgoingRequestTo(null);
          outgoingRequestRef.current = null;
        }
      },
    });

  useEffect(() => {
    startListening();
    startAnnouncing({name: 'Device-' + Math.floor(Math.random() * 1000)});
    setSelfIP(selfIPRef.current);
    return () => destroy();
  }, []);

  const peerList = Object.entries(peers)
    .map(([ip, info]) => ({ip, ...info}))
    .filter(peer => peer.ip !== selfIPRef.current);

  const handleSelectPeer = peer => {
    if (outgoingRequestRef.current) return; // only one request at a time

    setOutgoingRequestTo(peer.ip);
    outgoingRequestRef.current = peer.ip;
    sendMessage({type: 'game-request'}, peer.ip);
    setModalVisible(false);
    setWaitingForOpponent(true); // show waiting modal
  };

  // Handle incoming request
  useEffect(() => {
    if (incomingRequest) {
      Alert.alert(
        'Game Request',
        `Device ${incomingRequest.from} wants to play!`,
        [
          {
            text: 'Reject',
            style: 'cancel',
            onPress: () => {
              sendMessage({type: 'game-reject'}, incomingRequest.from);
              setIncomingRequest(null);
            },
          },
          {
            text: 'Accept',
            onPress: () => {
              sendMessage({type: 'game-accept'}, incomingRequest.from);
              navigation.navigate('FightMultiplayer', {
                myIP: selfIPRef.current,
                opponentIP: incomingRequest.from,
              });
              setIncomingRequest(null);
            },
          },
        ],
        {cancelable: false},
      );
    }
  }, [incomingRequest]);

  return (
    <SafeAreaView style={{flex: 1, backgroundColor: Colors.backgroundLight}}>
      <ImageBackground
        source={require('../assets/images/background.png')}
        style={{flex: 1}}>
        <ScrollView
          contentContainerStyle={{flexGrow: 1, justifyContent: 'space-evenly'}}>
          {/* Opponent */}
          <TouchableOpacity
            style={{alignItems: 'center'}}
            onPress={() => setModalVisible(true)}>
            <Image
              style={{width: wp(85), height: hp(100)}}
              source={require('../assets/images/user1.png')}
            />
            <Text
              style={{
                fontSize: fs(32),
                color: Colors.primary,
                fontWeight: '700',
              }}>
              Opponent
            </Text>
            <Text
              style={{
                fontSize: fs(16),
                color: Colors.textLight,
                fontWeight: '700',
              }}>
              {peerList.length > 0 ? 'Tap to select' : 'No peers found'}
            </Text>
          </TouchableOpacity>

          {/* VS */}
          <Text
            style={{
              fontSize: fs(56),
              color: Colors.primary,
              textAlign: 'center',
              marginVertical: hp(10),
            }}>
            VS
          </Text>

          {/* You */}
          <View style={{alignItems: 'center'}}>
            <Image
              style={{width: wp(85), height: hp(100)}}
              source={require('../assets/images/user2.png')}
            />
            <Text
              style={{
                fontSize: fs(32),
                color: Colors.primary,
                fontWeight: '700',
              }}>
              You
            </Text>
            {selfIPRef.current && (
              <Text
                style={{
                  fontSize: fs(16),
                  color: Colors.textLight,
                  fontWeight: '700',
                }}>
                {selfIPRef.current}
              </Text>
            )}
          </View>

          {/* Opponent Selection Modal */}
          <Modal
            visible={modalVisible}
            animationType="slide"
            transparent={true}>
            <View
              style={{
                flex: 1,
                justifyContent: 'center',
                backgroundColor: 'rgba(0,0,0,0.5)',
              }}>
              <View
                style={{
                  backgroundColor: '#fff',
                  marginHorizontal: 20,
                  borderRadius: 12,
                  padding: 20,
                  maxHeight: '70%',
                }}>
                <Text
                  style={{
                    fontSize: fs(20),
                    fontWeight: 'bold',
                    marginBottom: 10,
                    textAlign: 'center',
                  }}>
                  Select Opponent
                </Text>
                <FlatList
                  data={peerList}
                  keyExtractor={item => item.ip}
                  renderItem={({item}) => (
                    <TouchableOpacity
                      style={{
                        padding: 10,
                        marginVertical: 5,
                        backgroundColor: '#eee',
                        borderRadius: 10,
                        alignItems: 'center',
                      }}
                      onPress={() => handleSelectPeer(item)}>
                      <Text
                        style={{
                          fontSize: fs(16),
                          fontWeight: '600',
                          color: Colors.primary,
                        }}>
                        {item.ip}
                      </Text>
                    </TouchableOpacity>
                  )}
                  ListEmptyComponent={
                    <Text style={{textAlign: 'center', marginTop: 20}}>
                      No peers found
                    </Text>
                  }
                />
                <TouchableOpacity
                  style={{
                    padding: 10,
                    marginTop: 10,
                    backgroundColor: Colors.primary,
                    borderRadius: 10,
                    alignItems: 'center',
                  }}
                  onPress={() => setModalVisible(false)}>
                  <Text
                    style={{
                      color: '#fff',
                      fontSize: fs(16),
                      fontWeight: '600',
                    }}>
                    Close
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>

          {/* Waiting Modal */}
          <Modal
            visible={waitingForOpponent}
            transparent={true}
            animationType="fade">
            <View
              style={{
                flex: 1,
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: 'rgba(0,0,0,0.5)',
              }}>
              <View
                style={{
                  backgroundColor: '#fff',
                  padding: 20,
                  borderRadius: 12,
                  alignItems: 'center',
                }}>
                <Text style={{fontSize: fs(18), fontWeight: 'bold'}}>
                  Waiting for opponent...
                </Text>
              </View>
            </View>
          </Modal>
        </ScrollView>
      </ImageBackground>
    </SafeAreaView>
  );
};

export default MultiplayerUI;
