import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Platform, Share, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, Notice, Screen } from '@/components/ui/controls';
import { useSession } from '@/features/auth/session';
import { displayCode } from '@/features/groups/validation';
import { useHouseholds } from '@/features/groups/use-households';
import { useAction } from '@/hooks/use-action';
import { useTheme } from '@/hooks/use-theme';

export default function GroupDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useSession();
  const { households, error, retry } = useHouseholds(id ?? '');
  const group = households?.[0];
  const code = group ? displayCode(group.invite_code) : '';
  const theme = useTheme();
  const share = useAction();

  return (
    <Screen>
      <Button label="Back to households" secondary onPress={() => router.dismissTo('/')} />
      {error ? (
        <Card>
          <Notice text={error} />
          <Button label="Retry" onPress={retry} />
        </Card>
      ) : !households ? (
        <ActivityIndicator color={theme.accent} accessibilityLabel="Loading household" />
      ) : !group ? (
        <Notice text="This household is unavailable or you don’t have access." />
      ) : (
        <>
          <ThemedText type="subtitle">{group.name}</ThemedText>
          <Card>
            <ThemedText type="smallBold" themeColor="textSecondary">INVITE CODE</ThemedText>
            <ThemedText selectable type="code" style={{ fontSize: 20, lineHeight: 30, fontWeight: '800' }}>
              {code}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">Anyone with this code can join. Share it privately.</ThemedText>
            {Platform.OS !== 'web' && (
              <Button label="Share invite code" pending={share.pending} onPress={() => share.run(async () => {
                await Share.share({ message: 'Join ' + group.name + ' on Doko with code ' + code });
              }, 'Can’t share right now. Select the code to copy it.')} />
            )}
            <Notice text={share.error} />
          </Card>
          <ThemedText style={{ fontWeight: '700', fontSize: 20 }}>Members ({group.group_members.length})</ThemedText>
          <Card>
            {[...group.group_members].sort((a, b) => a.joined_at.localeCompare(b.joined_at)).map(member => (
              <View key={member.user_id} style={{ gap: 4 }}>
                <ThemedText>
                  {member.user_id === session?.user.id ? 'You' : 'Member ' + member.user_id.slice(0, 6)}
                  {' · '}{member.role === 'owner' ? 'Owner' : 'Member'}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Joined {new Date(member.joined_at).toLocaleDateString()}
                </ThemedText>
              </View>
            ))}
            <Button label="Refresh members" secondary onPress={retry} />
          </Card>
        </>
      )}
    </Screen>
  );
}
