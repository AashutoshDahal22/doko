import { ThemedText } from '@/components/themed-text';
import { Button, Card, Notice, Screen } from '@/components/ui/controls';
import { logout } from '@/features/auth/service';
import { useSession } from '@/features/auth/session';
import { useAction } from '@/hooks/use-action';

export default function Profile() {
  const session = useSession();
  const { run, error, pending } = useAction();
  return (
    <Screen>
      <ThemedText type="subtitle">Profile</ThemedText>
      <Card>
        <ThemedText type="smallBold" themeColor="textSecondary">Signed in as</ThemedText>
        <ThemedText selectable>{session?.user.email}</ThemedText>
      </Card>
      <Notice text={error} />
      <Button label="Log out" pending={pending} onPress={() => run(logout, 'Could not log out. Try again.')} />
    </Screen>
  );
}
