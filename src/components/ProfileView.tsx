import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppIcon } from '@/components/AppIcon';
import { Colors, MIN_TOUCH_TARGET, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/context/auth';

export function ProfileView() {
  const { profile, session, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const isKitchen = profile?.role === 'kitchen';
  const roleLabel = isKitchen ? 'Kitchen staff' : 'Employee';
  const roleIcon = isKitchen ? 'restaurant' : 'person';

  const handleSignOut = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out of ThaliCount?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          setSigningOut(true);
          try {
            await signOut();
          } finally {
            setSigningOut(false);
          }
        },
      },
    ]);
  };

  const initial = (profile?.full_name ?? session?.user.email ?? 'U').trim().charAt(0).toUpperCase();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      alwaysBounceVertical={false}>
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <Text style={styles.name}>{profile?.full_name ?? 'User'}</Text>
        {session?.user.email ? <Text style={styles.email}>{session.user.email}</Text> : null}

        <View style={[styles.roleBadge, isKitchen ? styles.roleKitchen : styles.roleEmployee]}>
          <AppIcon
            name={roleIcon}
            size={18}
            color={isKitchen ? Colors.noReply : Colors.primary}
          />
          <Text
            style={[
              styles.roleText,
              { color: isKitchen ? Colors.noReply : Colors.primary },
            ]}>
            {roleLabel}
          </Text>
        </View>
      </View>

      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <AppIcon name="schedule" size={20} color={Colors.secondary} />
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoTitle}>Daily lock time</Text>
            <Text style={styles.infoSubtitle}>
              Meal choices lock every morning at 7:00 AM India time (IST).
            </Text>
          </View>
        </View>
        <View style={styles.divider} />
        <View style={styles.infoRow}>
          <AppIcon name="info" size={20} color={Colors.secondary} />
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoTitle}>Account management</Text>
            <Text style={styles.infoSubtitle}>
              Contact your company admin to update your name, role, or password.
            </Text>
          </View>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        disabled={signingOut}
        onPress={handleSignOut}
        style={({ pressed }) => [
          styles.signOutButton,
          pressed && styles.pressed,
          signingOut && styles.disabled,
        ]}>
        {signingOut ? (
          <ActivityIndicator color={Colors.notComing} />
        ) : (
          <>
            <AppIcon name="logout" size={20} color={Colors.notComing} />
            <Text style={styles.signOutText}>Sign out</Text>
          </>
        )}
      </Pressable>

      <Text style={styles.version}>ThaliCount · MVP v1.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.md,
    gap: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.primary,
  },
  name: {
    ...Typography.title,
    textAlign: 'center',
  },
  email: {
    ...Typography.body,
    color: Colors.secondary,
    textAlign: 'center',
  },
  roleBadge: {
    marginTop: Spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
  },
  roleEmployee: {
    backgroundColor: Colors.primaryLight,
  },
  roleKitchen: {
    backgroundColor: Colors.noReplyLight,
  },
  roleText: {
    fontSize: 15,
    fontWeight: '600',
  },
  infoCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm + 4,
  },
  infoTextWrap: {
    flex: 1,
    gap: Spacing.xs,
  },
  infoTitle: {
    ...Typography.bodyMedium,
  },
  infoSubtitle: {
    ...Typography.caption,
    lineHeight: 20,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  signOutButton: {
    minHeight: MIN_TOUCH_TARGET,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  signOutText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.notComing,
  },
  pressed: {
    backgroundColor: Colors.notComingLight,
  },
  disabled: {
    opacity: 0.6,
  },
  version: {
    ...Typography.caption,
    textAlign: 'center',
    marginTop: Spacing.sm,
  },
});
