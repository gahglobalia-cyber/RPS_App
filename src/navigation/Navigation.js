import {View, Text} from 'react-native';
import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Home from '../screen/Home';
import Splach from '../screen/Splach';
import Fight from '../screen/Fight';
import {NavigationContainer} from '@react-navigation/native';
import Multiplayer from '../screen/Multiplayer';
import GameOver from '../screen/GameOver';
import FightMultiplayer from '../screen/FightMultiplayer';
import UDPexc from '../screen/UDPexc';

const Navigation = () => {
  const Stack = createNativeStackNavigator();

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{headerShown: false}}>
        <Stack.Screen name="Splach" component={Splach} />
        <Stack.Screen name="Home" component={Home} />
        <Stack.Screen name="Fight" component={Fight} />
        <Stack.Screen name="Multiplayer" component={Multiplayer} />
        <Stack.Screen name="GameOver" component={GameOver} />
        <Stack.Screen name="FightMultiplayer" component={FightMultiplayer} />
        <Stack.Screen name="UDPexc" component={UDPexc} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default Navigation;
