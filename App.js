import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>💪 Elite Fitness</Text>
      <Text style={styles.text}>Добро пожалувати!</Text>
      <Text style={styles.text}>Додаток завантажується...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#00ff87',
    marginBottom: 20,
  },
  text: {
    fontSize: 16,
    color: '#f1f5f9',
    marginBottom: 10,
  },
});
