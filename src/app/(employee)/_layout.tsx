import { NativeTabs } from 'expo-router/native-tabs';

import { Colors, Fonts } from '@/constants/theme';

export default function EmployeeTabsLayout() {
  return (
    <NativeTabs
      backgroundColor={Colors.card}
      tintColor={Colors.ink}
      indicatorColor={Colors.well}
      iconColor={{ default: Colors.faint, selected: Colors.ink }}
      labelStyle={{
        default: { color: Colors.faint, fontFamily: Fonts.semiBold },
        selected: { color: Colors.ink, fontFamily: Fonts.bold },
      }}
      labelVisibilityMode="labeled">
      <NativeTabs.Trigger name="book">
        <NativeTabs.Trigger.Icon sf="fork.knife" md="restaurant" />
        <NativeTabs.Trigger.Label>Book</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="my-days">
        <NativeTabs.Trigger.Icon sf="calendar" md="calendar_month" />
        <NativeTabs.Trigger.Label>My days</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Icon sf="person.fill" md="person" />
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
