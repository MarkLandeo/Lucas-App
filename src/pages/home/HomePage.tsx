import { useMemo } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { FC } from '@shared/config';
import { HomeHeader } from '@widgets/HomeHeader';
import { BusinessCard, HouseholdCard, ProfitCard, FiadosCard, QuickStats } from '@widgets/BalanceCards';
import { ActionBar } from '@widgets/ActionBar';
import { useUserStore } from '@entities/user';
import { useBalanceStore } from '@entities/balance';
import { useTodayStats, useHouseholdStats, ENTRY_TYPES } from '@entities/transaction';
import { useFiadoStore } from '@entities/fiado';
import { useRegisterStore } from '@features/register-transaction';

const GASTO_CASA = ENTRY_TYPES.find((t) => t.id === 'gasto_casa')!;

export function HomePage() {
  const navigation = useNavigation<{ navigate: (s: string) => void }>();
  const user = useUserStore((s) => s.user);
  const balances = useBalanceStore((s) => s.balances);
  const resetHousehold = useBalanceStore((s) => s.resetHousehold);
  // "Caja" / "Casa" are lifetime balances; "de hoy" comes from today's history.
  const { salesToday, profitToday } = useTodayStats();
  const { monthWithdrawn, monthSpent } = useHouseholdStats();
  // Select the raw array (a stable reference) and derive with useMemo. Returning
  // `.filter(...)` straight from the selector makes a new array on every snapshot,
  // which under zustand v5 + React 19's useSyncExternalStore is seen as a constant
  // change and loops renders until the app crashes. (Same pattern as summaryStats.)
  const fiados = useFiadoStore((s) => s.fiados);
  const { pendingCount, fiadosOwed } = useMemo(() => {
    const pending = fiados.filter((f) => !f.paid);
    return {
      pendingCount: pending.length,
      fiadosOwed: pending.reduce((sum, f) => sum + f.amount, 0),
    };
  }, [fiados]);
  const open = useRegisterStore((s) => s.open);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.root}>
      <HomeHeader user={user} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <BusinessCard businessBalance={balances.business} salesToday={salesToday} />
        <HouseholdCard
          householdBalance={balances.household}
          monthWithdrawn={monthWithdrawn}
          monthSpent={monthSpent}
          onSpend={() => open('manual', { entryType: GASTO_CASA })}
          onReset={resetHousehold}
        />
        <ProfitCard profit={profitToday} />
        <FiadosCard
          totalOwed={fiadosOwed}
          count={pendingCount}
          onPress={() => navigation.navigate('Fiados')}
        />
        <QuickStats />
      </ScrollView>
      <ActionBar onAnotar={() => open('voice')} onPhoto={() => open('photo')} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: FC.bg },
  content: {
    paddingHorizontal: 18,
    paddingBottom: 108,
    gap: 12,
  },
});
