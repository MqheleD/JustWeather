import React from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'



export default function Homescreen(){
  return(
  <SafeAreaView style={styles.container}>
    <View style={styles.topBar}>
      <View style={styles.locationContainer}>
        <Text style={styles.locationName}>Matsapha</Text>
      </View>
      <View  style={styles.settingsContainer}>
        <TouchableOpacity>
          
        </TouchableOpacity>
      </View>
    </View>
  </SafeAreaView>)
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black'
  },
  topBar:{
    margin: 0,
    padding: 'auto'
  },
  locationContainer:{
  },
  locationName:{
    color: "#fff"
  }
})