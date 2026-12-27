import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppIcon } from '@/components/AppIcon';
import { Card, CardHairline, PillButton } from '@/components/ui';
import { Colors, Fonts, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/context/auth';

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfileView() {
  const { profile, session, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const isKitchen = profile?.role === 'kitchen';
  const roleLabel = isKitchen ? 'Kitchen staff' : 'Employee';
  const displayName = profile?.full_name ?? session?.user.email ?? 'User';
  const initials = getInitials(displayName);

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

  return (
    <ScrollView
      style={styles.container}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      alwaysBounceVertical={false}>
      <Card delayIndex={0} style={styles.heroCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <Text style={styles.name}>{displayName}</Text>
        {session?.user.email ? <Text style={styles.email}>{session.user.email}</Text> : null}

        <View style={styles.rolePill}>
          <View
            style={[
              styles.roleDot,
              { backgroundColor: isKitchen ? Colors.noReply : Colors.coming },
            ]}
          />
          <Text style={styles.roleText}>{roleLabel}</Text>
        </View>
      </Card>

      <Card delayIndex={1} style={styles.infoCard}>
        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <AppIcon name="schedule" size={18} color={Colors.ink} />
          </View>
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoTitle}>Daily lock time</Text>
            <Text style={styles.infoSubtitle}>
              Meal choices lock every morning at 7:00 AM India time (IST).
            </Text>
          </View>
        </View>

        <CardHairline />

        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>
            <AppIcon name="info" size={18} color={Colors.ink} />
          </View>
          <View style={styles.infoTextWrap}>
            <Text style={styles.infoTitle}>Role & access</Text>
            <Text style={styles.infoSubtitle}>
              {isKitchen
                ? 'You have access to live counts, staff lists, and served records.'
                : 'New accounts start as Employee. Kitchen access is assigned by an admin.'}
            </Text>
          </View>
        </View>
      </Card>

      <Card delayIndex={2} padded={false} style={styles.actionWrap}>
        <PillButton
          label="Sign out"
          variant="danger"
          icon="logout"
          fullWidth
          loading={signingOut}
          onPress={handleSignOut}
        />
      </Card>

      <Text style={styles.version}>ThaliCount · v1.0</Text>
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
    paddingBottom: Spacing.lg,
  },
  heroCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    gap: Spacing.sm,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: Radius.pill,
    backgroundColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  avatarText: {
    fontFamily: Fonts.bold,
    fontSize: 26,
    color: Colors.onInk,
    letterSpacing: -0.5,
  },
  name: {
    ...Typography.day,
    fontSize: 22,
    textAlign: 'center',
  },
  email: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.faint,
    textAlign: 'center',
  },
  rolePill: {
    marginTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Colors.well,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.pill,
  },
  roleDot: {
    width: 7,
    height: 7,
    borderRadius: Radius.pill,
  },
  roleText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.ink,
  },
  infoCard: {
    gap: Spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.inner,
    backgroundColor: Colors.well,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoTextWrap: {
    flex: 1,
    gap: 2,
  },
  infoTitle: {
    ...Typography.cardTitle,
  },
  infoSubtitle: {
    fontFamily: Fonts.medium,
    fontSize: 13.5,
    lineHeight: 19,
    color: Colors.faint,
  },
  actionWrap: {
    padding: 8,
  },
  version: {
    fontFamily: Fonts.medium,
    fontSize: 12.5,
    color: Colors.faint,
    textAlign: 'center',
    marginTop: Spacing.xs,
  },
});
