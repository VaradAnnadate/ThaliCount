import React, { useState } from 'react';
import {
  ActivityIndicator,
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
import { Colors, MIN_TOUCH_TARGET, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/context/auth';

type AuthMode = 'signin' | 'signup';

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
            <View style={styles.logoCircle}>
              <AppIcon name="restaurant" size={32} color={Colors.white} />
            </View>
            <Text style={styles.title}>ThaliCount</Text>
            <Text style={styles.subtitle}>
              {isSignUp
                ? 'Create your account to mark your daily meals.'
                : 'Sign in to tell the kitchen whether you will eat.'}
            </Text>
          </View>

          {!isConfigured ? (
            <View style={styles.bannerWarning}>
              <AppIcon name="warning" size={20} color={Colors.noReply} />
              <Text style={styles.bannerWarningText}>
                Supabase credentials are missing. Copy .env.example to .env and add your project URL and publishable key, then restart Expo.
              </Text>
            </View>
          ) : null}

          <View style={styles.card}>
            {isSignUp ? (
              <View style={styles.field}>
                <Text style={styles.label}>Full name</Text>
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Priya Sharma"
                  placeholderTextColor={Colors.secondary}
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
                placeholderTextColor={Colors.secondary}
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
                  placeholderTextColor={Colors.secondary}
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
                    size={22}
                    color={Colors.secondary}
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
                  placeholderTextColor={Colors.secondary}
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
                <AppIcon name="check_circle" size={20} color={Colors.primary} />
                <Text style={styles.successText}>{successMessage}</Text>
              </View>
            ) : null}

            {displayError ? (
              <View style={styles.errorBox}>
                <AppIcon name="error_outline" size={20} color={Colors.notComing} />
                <Text style={styles.errorText}>{displayError}</Text>
              </View>
            ) : null}

            <Pressable
              accessibilityRole="button"
              disabled={submitting}
              onPress={() => void handleSubmit()}
              style={({ pressed }) => [
                styles.submitButton,
                pressed && styles.submitPressed,
                submitting && styles.submitDisabled,
              ]}>
              {submitting ? (
                <ActivityIndicator color={Colors.white} />
              ) : (
                <Text style={styles.submitText}>
                  {isSignUp ? 'Create account' : 'Sign in'}
                </Text>
              )}
            </Pressable>

            <Pressable
              accessibilityRole="button"
              disabled={submitting}
              onPress={() => switchMode(isSignUp ? 'signin' : 'signup')}
              style={styles.toggleButton}>
              <Text style={styles.toggleText}>
                {isSignUp
                  ? 'Already have an account? '
                  : 'New to ThaliCount? '}
                <Text style={styles.toggleTextBold}>
                  {isSignUp ? 'Sign in' : 'Create account'}
                </Text>
              </Text>
            </Pressable>

            {session && profileError ? (
              <View style={styles.recoveryRow}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void refreshProfile()}
                  style={styles.secondaryButton}>
                  <Text style={styles.secondaryButtonText}>Retry profile</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void signOut()}
                  style={styles.secondaryButton}>
                  <Text style={styles.secondaryButtonText}>Sign out</Text>
                </Pressable>
              </View>
            ) : null}
          </View>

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
    gap: Spacing.lg,
  },
  header: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  title: {
    ...Typography.title,
    fontSize: 28,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.secondary,
    textAlign: 'center',
    maxWidth: 300,
  },
  bannerWarning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.noReplyLight,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#E5CFA0',
  },
  bannerWarningText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.noReply,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  field: {
    gap: Spacing.xs + 2,
  },
  label: {
    ...Typography.bodyMedium,
  },
  input: {
    minHeight: MIN_TOUCH_TARGET,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    fontSize: 16,
    color: Colors.text,
  },
  passwordRow: {
    position: 'relative',
    justifyContent: 'center',
  },
  passwordInput: {
    paddingRight: 56,
  },
  eyeButton: {
    position: 'absolute',
    right: 0,
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.md,
    padding: Spacing.sm + 4,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  successText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.primary,
    fontWeight: '500',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.notComingLight,
    borderRadius: Radius.md,
    padding: Spacing.sm + 4,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.notComing,
    fontWeight: '500',
  },
  submitButton: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xs,
  },
  submitPressed: {
    backgroundColor: Colors.primaryPressed,
  },
  submitDisabled: {
    opacity: 0.7,
  },
  submitText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  toggleButton: {
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleText: {
    fontSize: 15,
    color: Colors.secondary,
  },
  toggleTextBold: {
    color: Colors.primary,
    fontWeight: '600',
  },
  recoveryRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  secondaryButton: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
  },
  footerNote: {
    ...Typography.caption,
    textAlign: 'center',
    lineHeight: 20,
  },
});
