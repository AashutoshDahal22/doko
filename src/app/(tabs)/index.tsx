import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Brand, Button, Card, Notice, Screen } from '@/components/ui/controls';
import { useSession } from '@/features/auth/session';
import { useHouseholds } from '@/features/groups/use-households';
import { useTheme } from '@/hooks/use-theme';

export default function Home() {
  const { households, error, retry } = useHouseholds();
  const session = useSession();
  const theme = useTheme();

  return (
    <Screen>
      <Brand />
      <View style={styles.hero}>
        <ThemedText type="subtitle" style={styles.heading}>Your households</ThemedText>
        <ThemedText style={styles.description}>Create a space for your home or join with an invite code.</ThemedText>
        <View style={styles.actions}>
          <Button label="Create household" onPress={() => router.push('/household')} />
          <Button secondary label="Join with code" onPress={() =>
            router.push({ pathname: '/household', params: { mode: 'join' } })} />
        </View>
      </View>
      {error ? (
        <Card>
          <Notice text={error} />
          <Button secondary label="Retry" onPress={retry} />
        </Card>
      ) : !households ? (
        <ActivityIndicator color={theme.accent} accessibilityLabel="Loading households" />
      ) : households.length === 0 ? (
        <Card>
          <ThemedText type="smallBold">No households yet</ThemedText>
          <ThemedText themeColor="textSecondary">Households you create or join will appear here.</ThemedText>
        </Card>
      ) : households.map(group => {
        const count = group.group_members.length;
        const owner = group.group_members.some(m => m.user_id === session?.user.id && m.role === 'owner');
        return (
          <Pressable key={group.id} accessibilityRole="button" accessibilityLabel={group.name}
            style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
            onPress={() => router.push({ pathname: '/groups/[id]', params: { id: group.id } })}>
            <Card>
              <View style={styles.row}>
                <View style={{ flex: 1, gap: 4 }}>
                  <ThemedText style={styles.name}>{group.name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {owner ? 'Owner' : 'Member'} · {count} {count === 1 ? 'person' : 'people'}
                  </ThemedText>
                </View>
                <ThemedText style={{ fontSize: 26, color: theme.accent }}>›</ThemedText>
              </View>
            </Card>
          </Pressable>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { padding: 22, backgroundColor: '#114C40', borderRadius: 26, gap: 10 },
  heading: { color: '#FFFFFF', fontWeight: '700', lineHeight: 38, letterSpacing: -1 },
  description: { color: '#D0E8DC' },
  actions: { gap: 10, marginTop: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontSize: 20, fontWeight: '700' },
});
