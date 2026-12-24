import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Link } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { AppLogo } from "@/components/common/AppLogo";
import { AppButton } from "@/components/ui/AppButton";
import { AppText } from "@/components/ui/AppText";
import { Checkbox } from "@/components/ui/Checkbox";
import { AuthTextField } from "@/features/auth/components/AuthTextField";
import { GoogleButton } from "@/features/auth/components/GoogleButton";
import { useAuthStore } from "@/stores/authStore";
import { useThemeColors } from "@/theme/useThemeColors";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const login = useAuthStore((state) => state.login);
  const resetPassword = useAuthStore((state) => state.resetPassword);
  const clearError = useAuthStore((state) => state.clearError);
  const isSubmitting = useAuthStore((state) => state.isSubmitting);
  const authError = useAuthStore((state) => state.error);
  const { colors } = useThemeColors();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleLogin = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    setFormError(null);
    setNotice(null);
    clearError();

    if (!emailPattern.test(normalizedEmail)) {
      setFormError("Enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setFormError("Your password must be at least 6 characters.");
      return;
    }

    await login(normalizedEmail, password);
  };

  const handlePasswordReset = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    setFormError(null);
    setNotice(null);
    clearError();

    if (!emailPattern.test(normalizedEmail)) {
      setFormError("Enter your email address first.");
      return;
    }

    if (await resetPassword(normalizedEmail)) {
      setNotice("If an account exists for this email, a reset link has been sent.");
    }
  };

  return (
    <SafeAreaView edges={["top"]} style={[styles.safe, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={["#231B40", "#13111C", colors.background]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0.6 }}
        style={StyleSheet.absoluteFill}
      />
      <Svg pointerEvents="none" width="100%" height={220} style={styles.topSvg}>
        <Defs>
          <RadialGradient id="loginOrb1" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor="#A98BF5" stopOpacity="0.8" />
            <Stop offset="100%" stopColor="#2A1F4D" stopOpacity="0.1" />
          </RadialGradient>
          <RadialGradient id="loginOrb2" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor="#F5C518" stopOpacity="0.85" />
            <Stop offset="100%" stopColor="#5C4408" stopOpacity="0.1" />
          </RadialGradient>
        </Defs>
        <Circle cx="10%" cy="28%" r="38" fill="url(#loginOrb1)" />
        <Circle cx="76%" cy="58%" r="48" fill="url(#loginOrb2)" />
      </Svg>

      <View style={styles.topBanner}>
        <AppLogo size={42} showWordmark />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <AppText style={[styles.heading, { color: colors.primary }]}>
            Welcome Back
          </AppText>

          <View style={styles.formGap}>
            <AuthTextField
              label="Email"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                clearError();
                setFormError(null);
              }}
              placeholder="Enter Email"
              keyboardType="email-address"
              textContentType="emailAddress"
              returnKeyType="next"
              sheetBg={colors.surface}
            />
            <AuthTextField
              label="Password"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                clearError();
                setFormError(null);
              }}
              placeholder="Enter Password"
              textContentType="password"
              secureTextEntry={!isPasswordVisible}
              onToggleSecure={() =>
                setIsPasswordVisible((visible) => !visible)
              }
              returnKeyType="done"
              onSubmitEditing={() => void handleLogin()}
              sheetBg={colors.surface}
            />

            <View style={styles.optionsRow}>
              <Pressable
                onPress={() => setRememberMe((v) => !v)}
                style={styles.rememberRow}
              >
                <Checkbox
                  checked={rememberMe}
                  onToggle={() => setRememberMe((v) => !v)}
                  accessibilityLabel="Remember me"
                />
                <AppText tone="muted" style={styles.rememberText}>
                  Remember me
                </AppText>
              </Pressable>

              <Pressable
                onPress={handlePasswordReset}
                disabled={isSubmitting}
                style={styles.forgotBtn}
              >
                <AppText style={{ color: colors.secondary, fontSize: 12, fontWeight: "600" }}>
                  Forgot Password?
                </AppText>
              </Pressable>
            </View>

            {formError || authError ? (
              <AppText tone="danger" accessibilityRole="alert" style={styles.msg}>
                {formError ?? authError}
              </AppText>
            ) : null}
            {notice ? (
              <AppText tone="success" accessibilityRole="text" style={styles.msg}>
                {notice}
              </AppText>
            ) : null}

            <AppButton
              title="Sign in  →"
              fullWidth
              size="lg"
              style={styles.pillBtn}
              loading={isSubmitting}
              onPress={handleLogin}
            />

            <View style={styles.dividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
              <AppText tone="muted" style={styles.dividerText}>
                sign in with
              </AppText>
              <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            </View>

            <GoogleButton compact />

            <View style={styles.footerRow}>
              <AppText tone="muted" style={styles.footerText}>
                Don&apos;t have an account?
              </AppText>
              <Link href="/(auth)/register" asChild>
                <Pressable accessibilityRole="link">
                  <AppText style={{ color: colors.primary, fontSize: 13, fontWeight: "700" }}>
                    Sign up
                  </AppText>
                </Pressable>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  topSvg: { position: "absolute", top: 0, left: 0, right: 0 },
  topBanner: {
    height: 118,
    alignItems: "center",
    justifyContent: "center",
  },
  sheet: {
    flexGrow: 1,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: 24,
    paddingTop: 30,
    paddingBottom: 28,
  },
  heading: {
    fontSize: 28,
    lineHeight: 36,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 22,
  },
  formGap: {
    gap: 16,
    width: "100%",
    maxWidth: 400,
    alignSelf: "center",
  },
  optionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rememberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginLeft: -10,
  },
  rememberText: { fontSize: 12 },
  forgotBtn: { paddingVertical: 4 },
  msg: { fontSize: 13 },
  pillBtn: { borderRadius: 999, marginTop: 4 },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 6,
  },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: 12 },
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginTop: 12,
  },
  footerText: { fontSize: 13 },
});
