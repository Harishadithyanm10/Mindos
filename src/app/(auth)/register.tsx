import { useRef, useState } from "react";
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
import { InlineMessage } from "@/components/ui/InlineMessage";
import { AuthTextField } from "@/features/auth/components/AuthTextField";
import { GoogleButton } from "@/features/auth/components/GoogleButton";
import { useAuthStore } from "@/stores/authStore";
import { useThemeColors } from "@/theme/useThemeColors";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirm?: string;
}

export default function RegisterScreen() {
  const register = useAuthStore((state) => state.register);
  const clearError = useAuthStore((state) => state.clearError);
  const isSubmitting = useAuthStore((state) => state.isSubmitting);
  const authError = useAuthStore((state) => state.error);
  const { colors } = useThemeColors();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const submitting = useRef(false);

  const resetFeedback = () => {
    setFieldErrors({});
    clearError();
  };

  const handleRegister = async () => {
    if (submitting.current || isSubmitting) return;
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedName = displayName.trim();
    resetFeedback();

    const errors: FieldErrors = {};
    if (normalizedName.length < 2) {
      errors.name = "Enter a name with at least 2 characters.";
    }
    if (!emailPattern.test(normalizedEmail)) {
      errors.email = "Enter a valid email address.";
    }
    if (password.length < 6) {
      errors.password = "Choose a password with at least 6 characters.";
    }
    if (password !== confirmPassword) {
      errors.confirm = "Your passwords do not match.";
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    submitting.current = true;
    try {
      await register(normalizedName, normalizedEmail, password);
    } finally {
      submitting.current = false;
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
      <Svg pointerEvents="none" width="100%" height={200} style={styles.topSvg}>
        <Defs>
          <RadialGradient id="regOrb1" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor="#A98BF5" stopOpacity="0.8" />
            <Stop offset="100%" stopColor="#2A1F4D" stopOpacity="0.1" />
          </RadialGradient>
          <RadialGradient id="regOrb2" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor="#F5C518" stopOpacity="0.85" />
            <Stop offset="100%" stopColor="#5C4408" stopOpacity="0.1" />
          </RadialGradient>
        </Defs>
        <Circle cx="12%" cy="30%" r="34" fill="url(#regOrb1)" />
        <Circle cx="78%" cy="56%" r="44" fill="url(#regOrb2)" />
      </Svg>

      <View style={styles.topBanner}>
        <AppLogo size={38} showWordmark />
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
          <AppText
            accessibilityRole="header"
            style={[styles.heading, { color: colors.primary }]}
          >
            Get Started
          </AppText>

          <View style={styles.formGap}>
            <AuthTextField
              label="Full Name"
              value={displayName}
              onChangeText={(value) => {
                setDisplayName(value);
                resetFeedback();
              }}
              error={fieldErrors.name}
              placeholder="Enter Full Name"
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
              editable={!isSubmitting}
              sheetBg={colors.surface}
            />
            <AuthTextField
              label="Email"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                resetFeedback();
              }}
              error={fieldErrors.email}
              placeholder="Enter Email"
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              editable={!isSubmitting}
              sheetBg={colors.surface}
            />
            <AuthTextField
              label="Password"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                resetFeedback();
              }}
              error={fieldErrors.password}
              placeholder="Enter Password"
              autoComplete="new-password"
              textContentType="newPassword"
              secureTextEntry={!isPasswordVisible}
              onToggleSecure={() =>
                setIsPasswordVisible((visible) => !visible)
              }
              returnKeyType="next"
              editable={!isSubmitting}
              sheetBg={colors.surface}
            />
            <AuthTextField
              label="Confirm Password"
              value={confirmPassword}
              onChangeText={(value) => {
                setConfirmPassword(value);
                setFieldErrors({});
              }}
              error={fieldErrors.confirm}
              placeholder="Confirm Password"
              autoComplete="new-password"
              textContentType="newPassword"
              secureTextEntry={!isPasswordVisible}
              onToggleSecure={() =>
                setIsPasswordVisible((visible) => !visible)
              }
              returnKeyType="done"
              onSubmitEditing={() => void handleRegister()}
              editable={!isSubmitting}
              sheetBg={colors.surface}
            />

            {authError ? <InlineMessage message={authError} /> : null}

            <AppButton
              title={isSubmitting ? "Creating account..." : "Sign up  →"}
              fullWidth
              size="lg"
              style={styles.pillBtn}
              loading={isSubmitting}
              onPress={() => void handleRegister()}
            />

            <View style={styles.dividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
              <AppText tone="muted" style={styles.dividerText}>
                sign up with
              </AppText>
              <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            </View>

            <GoogleButton compact />

            <View style={styles.footerRow}>
              <AppText tone="muted" style={styles.footerText}>
                Already have an account?
              </AppText>
              <Link href="/(auth)/login" asChild>
                <Pressable accessibilityRole="link">
                  <AppText style={{ color: colors.primary, fontSize: 13, fontWeight: "700" }}>
                    Sign in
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
    height: 98,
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
    paddingTop: 26,
    paddingBottom: 28,
  },
  heading: {
    fontSize: 28,
    lineHeight: 36,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 18,
  },
  formGap: {
    gap: 14,
    width: "100%",
    maxWidth: 400,
    alignSelf: "center",
  },
  pillBtn: { borderRadius: 999, marginTop: 4 },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 4,
  },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: 12 },
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
  },
  footerText: { fontSize: 13 },
});
