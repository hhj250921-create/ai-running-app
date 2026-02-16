import { useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";

export default function ExploreDetail() {
  const { id } = useLocalSearchParams();
  return (
    <View>
      <Text>선택한 코스 ID: {id}</Text>
    </View>
  );
}
