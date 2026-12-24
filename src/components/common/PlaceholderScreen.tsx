import { StyleSheet, Text, View } from "react-native";

type PlaceholderScreenProps = {
  title: string;
};

export default function PlaceholderScreen({
  title,
}: PlaceholderScreenProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>This screen is ready for implementation.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
  },
  description: {
    marginTop: 8,
    color: "#666",
    textAlign: "center",
  },
});
