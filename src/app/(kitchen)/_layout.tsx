import { NativeTabs } from 'expo-router/native-tabs';

import { Colors } from '@/constants/theme';

export default function KitchenTabsLayout() {
  return (
    <NativeTabs
      backgroundColor={Colors.card}
      tintColor={Colors.primary}
      indicatorColor={Colors.primaryLight}
      iconColor={{ default: Colors.secondary, selected: Colors.primary }}
      labelStyle={{
        default: { color: Colors.secondary },
        selected: { color: Colors.primary },
      }}
      labelVisibilityMode="labeled">
      <NativeTabs.Trigger name="counts">
        <NativeTabs.Trigger.Icon sf="chart.bar.fill" md="analytics" />
        <NativeTabs.Trigger.Label>Counts</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="records">
        <NativeTabs.Trigger.Icon sf="checklist" md="fact_check" />
        <NativeTabs.Trigger.Label>Records</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="account">
        <NativeTabs.Trigger.Icon sf="person.fill" md="person" />
        <NativeTabs.Trigger.Label>Account</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
