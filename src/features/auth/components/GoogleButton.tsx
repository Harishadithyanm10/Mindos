import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { SpringPressable } from '@/components/common/SpringPressable';
import { AppText } from '@/components/ui/AppText';
import { signInWithGoogleProvider } from '@/features/auth/services/googleSignIn';
import { ensureUserProfile } from '@/services/firebase/firestore';

function BlackGoogleIcon({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M21.805 10.023H12.24v3.954h5.497c-.236 1.27-.956 2.347-2.037 3.068v2.548h3.297c1.928-1.775 3.04-4.39 3.04-7.49 0-.705-.064-1.39-.232-2.08Z"
        fill="#14121D"
      />
      <Path
        d="M12.24 22c2.757 0 5.069-.914 6.758-2.473l-3.297-2.548c-.914.613-2.083.975-3.461.975-2.662 0-4.916-1.797-5.72-4.213H3.11v2.63C4.788 19.707 8.248 22 12.24 22Z"
        fill="#14121D"
      />
      <Path
        d="M6.52 13.741A5.995 5.995 0 0 1 6.205 12c0-.603.106-1.19.315-1.741V7.629H3.11A9.996 9.996 0 0 0 2 12c0 1.613.386 3.139 1.11 4.371l3.41-2.63Z"
        fill="#14121D"
      />
      <Path
        d="M12.24 6.046c1.5 0 2.845.516 3.904 1.528l2.928-2.928C17.302 2.996 14.99 2 12.24 2 8.248 2 4.788 4.293 3.11 7.629l3.41 2.63c.804-2.416 3.058-4.213 5.72-4.213Z"
        fill="#14121D"
      />
    </Svg>
  );
}

export function GoogleButton({ compact = false }: { compact?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const press = async () => {
    setBusy(true);
    setError(null);
    try {
      const user = await signInWithGoogleProvider();
      if (user) await ensureUserProfile(user);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Google sign-in failed. Try again.');
    } finally {
      setBusy(false);
    }
  };

  if (compact) {
    return (
      <View style={styles.compactWrap}>
        <SpringPressable
          accessibilityRole="button"
          accessibilityLabel="Continue with Google"
          disabled={busy}
          onPress={() => void press()}
          scaleTo={0.93}
        >
          <View style={[styles.circleBtn, { opacity: busy ? 0.6 : 1 }]}>
            <BlackGoogleIcon size={22} />
          </View>
        </SpringPressable>
        {error ? (
          <AppText tone="danger" accessibilityRole="alert" style={styles.errorText}>
            {error}
          </AppText>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.pillWrap}>
      <SpringPressable
        accessibilityRole="button"
        accessibilityLabel="Continue with Google"
        disabled={busy}
        onPress={() => void press()}
        scaleTo={0.97}
      >
        <View style={[styles.pillBtn, { opacity: busy ? 0.6 : 1 }]}>
          <BlackGoogleIcon size={20} />
          <AppText style={styles.pillLabel}>
            {busy ? 'Signing in...' : 'Continue with Google'}
          </AppText>
        </View>
      </SpringPressable>
      {error ? (
        <AppText tone="danger" accessibilityRole="alert" style={styles.errorText}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  compactWrap: { alignItems: 'center', gap: 8 },
  circleBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  pillWrap: { gap: 8, marginTop: 10 },
  pillBtn: {
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  pillLabel: {
    color: '#14121D',
    fontWeight: '700',
    fontSize: 14,
  },
  errorText: {
    fontSize: 12,
    textAlign: 'center',
  },
});
