import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/AppIcon';
import { Card, PillButton, SegmentedControl } from '@/components/ui';
import { Colors, Fonts, MIN_TOUCH_TARGET, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/context/auth';

type AuthMode = 'signin' | 'signup';

const AUTH_SEGMENTS: { id: AuthMode; label: string }[] = [
  { id: 'signin', label: 'Sign in' },
  { id: 'signup', label: 'Create account' },
];

export default function LoginScreen() {
  const { signIn, signUp, isConfigured, profileError, session, refreshProfile, signOut } = useAuth();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isSignUp = mode === 'signup';

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setSuccessMessage(null);
    setConfirmPassword('');
  };

  const handleSubmit = async () => {
    const trimmedEmail = email.trim();
    const trimmedName = fullName.trim();

    if (isSignUp && !trimmedName) {
      setError('Please enter your full name.');
      return;
    }
    if (!trimmedEmail || !password) {
      setError('Please enter both your email and password.');
      return;
    }
    if (isSignUp) {
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setError(null);
    setSuccessMessage(null);
    setSubmitting(true);
    try {
      if (isSignUp) {
        const result = await signUp(trimmedName, trimmedEmail, password);
        if (result.error) {
          setError(result.error);
        } else if (result.needsEmailConfirmation) {
          setMode('signin');
          setPassword('');
          setConfirmPassword('');
          setSuccessMessage(
            'Account created! Please check your email to confirm your address, then sign in.'
          );
        }
      } else {
        const result = await signIn(trimmedEmail, password);
        if (result.error) {
          setError(result.error);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = error ?? profileError;

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <View style={styles.logoMark}>
              <AppIcon name="restaurant" size={26} color={Colors.onInk} />
            </View>
            <Text style={styles.title}>ThaliCount</Text>
            <Text style={styles.subtitle}>
              {isSignUp
                ? 'Create your account to mark your daily meals.'
                : 'Tell the kitchen whether you will eat today.'}
            </Text>
          </View>

          {!isConfigured ? (
            <Card delayIndex={0} style={styles.warningCard}>
              <View style={styles.bannerRow}>
                <AppIcon name="warning" size={18} color={Colors.noReply} />
                <Text style={styles.warningText}>
                  Supabase credentials are missing. Copy .env.example to .env and add your project URL and publishable key, then restart Expo.
                </Text>
              </View>
            </Card>
          ) : null}

          <Card delayIndex={1} style={styles.card}>
            <SegmentedControl
              items={AUTH_SEGMENTS}
              value={mode}
              onChange={switchMode}
              disabled={submitting}
              accessibilityLabel="Choose sign in or create account"
            />

            {isSignUp ? (
              <View style={styles.field}>
                <Text style={styles.label}>Full name</Text>
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Priya Sharma"
                  placeholderTextColor={Colors.faint}
                  autoCapitalize="words"
                  autoComplete="name"
                  textContentType="name"
                  returnKeyType="next"
                  editable={!submitting}
                  style={styles.input}
                />
              </View>
            ) : null}

            <View style={styles.field}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@company.com"
                placeholderTextColor={Colors.faint}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                returnKeyType="next"
                editable={!submitting}
                style={styles.input}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.passwordRow}>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder={isSignUp ? 'At least 6 characters' : 'Enter your password'}
                  placeholderTextColor={Colors.faint}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete={isSignUp ? 'new-password' : 'password'}
                  textContentType={isSignUp ? 'newPassword' : 'password'}
                  returnKeyType={isSignUp ? 'next' : 'done'}
                  onSubmitEditing={isSignUp ? undefined : () => void handleSubmit()}
                  editable={!submitting}
                  style={[styles.input, styles.passwordInput]}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  onPress={() => setShowPassword((prev) => !prev)}
                  style={styles.eyeButton}>
                  <AppIcon
                    name={showPassword ? 'visibility_off' : 'visibility'}
                    size={20}
                    color={Colors.muted}
                  />
                </Pressable>
              </View>
            </View>

            {isSignUp ? (
              <View style={styles.field}>
                <Text style={styles.label}>Confirm password</Text>
                <TextInput
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Re-enter your password"
                  placeholderTextColor={Colors.faint}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="new-password"
                  textContentType="newPassword"
                  returnKeyType="done"
                  onSubmitEditing={() => void handleSubmit()}
                  editable={!submitting}
                  style={styles.input}
                />
              </View>
            ) : null}

            {successMessage ? (
              <View style={styles.successBox}>
                <View style={[styles.msgDot, { backgroundColor: Colors.coming }]} />
                <Text style={styles.successText}>{successMessage}</Text>
              </View>
            ) : null}

            {displayError ? (
              <View style={styles.errorBox}>
                <View style={[styles.msgDot, { backgroundColor: Colors.notComing }]} />
                <Text style={styles.errorText}>{displayError}</Text>
              </View>
            ) : null}

            <PillButton
              label={isSignUp ? 'Create account' : 'Sign in'}
              variant="ink"
              fullWidth
              loading={submitting}
              onPress={() => void handleSubmit()}
              style={styles.submitBtn}
            />

            {session && profileError ? (
              <View style={styles.recoveryRow}>
                <PillButton
                  label="Retry"
                  variant="subtle"
                  onPress={() => void refreshProfile()}
                  style={styles.flex}
                />
                <PillButton
                  label="Sign out"
                  variant="outline"
                  onPress={() => void signOut()}
                  style={styles.flex}
                />
              </View>
            ) : null}
          </Card>

          <Text style={styles.footerNote}>
            New accounts start as Employee. Kitchen staff roles are assigned by an admin.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.md,
    gap: Spacing.md,
  },
  header: {
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  logoMark: {
    width: 56,
    height: 56,
    borderRadius: Radius.inner + 2,
    backgroundColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    ...Typography.screenTitle,
  },
  subtitle: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 21,
    color: Colors.faint,
    textAlign: 'center',
    maxWidth: 290,
  },
  warningCard: {
    backgroundColor: Colors.noReplyBg,
    borderColor: 'rgba(133, 88, 10, 0.2)',
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  warningText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 13.5,
    lineHeight: 19,
    color: Colors.noReply,
  },
  card: {
    gap: Spacing.md,
  },
  field: {
    gap: 6,
  },
  label: {
    fontFamily: Fonts.semiBold,
    fontSize: 12.5,
    color: Colors.muted,
    marginLeft: 12,
  },
  input: {
    minHeight: MIN_TOUCH_TARGET + 2,
    backgroundColor: Colors.well,
    borderWidth: 1,
    borderColor: Colors.hairline,
    borderRadius: Radius.pill,
    paddingHorizontal: 18,
    fontFamily: Fonts.medium,
    fontSize: 15,
    color: Colors.ink,
  },
  passwordRow: {
    position: 'relative',
    justifyContent: 'center',
  },
  passwordInput: {
    paddingRight: 52,
  },
  eyeButton: {
    position: 'absolute',
    right: 4,
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: Colors.comingBg,
    borderRadius: Radius.inner,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: Colors.notComingBg,
    borderRadius: Radius.inner,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  msgDot: {
    width: 7,
    height: 7,
    borderRadius: Radius.pill,
    marginTop: 6,
  },
  successText: {
    flex: 1,
    fontFamily: Fonts.semiBold,
    fontSize: 13.5,
    lineHeight: 19,
    color: Colors.coming,
  },
  errorText: {
    flex: 1,
    fontFamily: Fonts.semiBold,
    fontSize: 13.5,
    lineHeight: 19,
    color: Colors.notComing,
  },
  submitBtn: {
    marginTop: 4,
  },
  recoveryRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  footerNote: {
    fontFamily: Fonts.medium,
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.faint,
    textAlign: 'center',
    paddingHorizontal: Spacing.md,
  },
});
