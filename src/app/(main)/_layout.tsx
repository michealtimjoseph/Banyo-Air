import { Tabs } from 'expo-router';
import { C, Icon, type IconName } from '@/features/ui';
import { useStore } from '@/state/store';

const tabIcon = (name: IconName) => function TabIcon({ focused }: { focused: boolean }) { return <Icon name={name} color={focused ? C.primary : C.muted} size={22} />; };
export default function MainLayout() {
  const { data, account } = useStore();
  const unread = data.alerts.filter(a => !a.acknowledged).length;
  const inspections = account?.role === 'maintenance' ? data.maintenance.filter(record => record.inspection && record.status === 'Pending').length : 0;
  return <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: C.primary, tabBarInactiveTintColor: C.muted, tabBarStyle: { backgroundColor: C.card, borderTopColor: C.border }, tabBarLabelStyle: { fontSize: 10, fontWeight: '600' } }}>
    <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('home-outline') }} />
    <Tabs.Screen name="history" options={{ title: 'History', tabBarIcon: tabIcon('stats-chart-outline') }} />
    <Tabs.Screen name="alerts" options={{ title: 'Alerts', tabBarIcon: tabIcon('notifications-outline'), tabBarBadge: unread || undefined }} />
    <Tabs.Screen name="maintenance" options={{ title: 'Maintenance', tabBarIcon: tabIcon('construct-outline'), tabBarBadge: inspections || undefined }} />
    <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: tabIcon('settings-outline') }} />
    <Tabs.Screen name="boost" options={{ href: null }} />
    <Tabs.Screen name="simulation" options={{ href: null }} />
    <Tabs.Protected guard={account?.role === 'administrator'}><Tabs.Screen name="users" options={{ href: null }} /></Tabs.Protected>
  </Tabs>;
}
