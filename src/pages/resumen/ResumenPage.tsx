import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FC } from '@shared/config';
import { ScreenHeader } from '@widgets/ScreenHeader';
import { useMonthlyFinancials, useCategoryBreakdown } from '@entities/transaction';

function money(n: number): string {
  return `S/${n.toFixed(2)}`;
}

function monthLabel(): string {
  const s = new Date().toLocaleDateString('es-PE', { month: 'long', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function ResumenPage() {
  const fin = useMonthlyFinancials();
  const { slices, total } = useCategoryBreakdown();
  const profitPositive = fin.profit >= 0;
  const hasHome = fin.homeWithdrawn > 0 || fin.homeSpent > 0;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.root}>
      <ScreenHeader title="Resumen" subtitle="Tu mes en números" />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <Text style={styles.month}>{monthLabel()}</Text>

        {/* Financial indicator — separate from the usage score */}
        <View style={styles.card}>
          <Text style={styles.cardEyebrow}>NEGOCIO ESTE MES</Text>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>💵 Ingresos (ventas)</Text>
            <Text style={[styles.rowValue, { color: FC.greenScore }]}>+{money(fin.income)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>🛒 Egresos (gastos y mercadería)</Text>
            <Text style={[styles.rowValue, { color: FC.ink }]}>−{money(fin.businessExpenses)}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.profitLabel}>Ganancia del negocio</Text>
            <Text style={[styles.profitValue, { color: profitPositive ? FC.greenScore : FC.red }]}>
              {profitPositive ? '+' : '−'}
              {money(Math.abs(fin.profit))}
            </Text>
          </View>
          <Text style={styles.hint}>
            {profitPositive
              ? 'Vas en verde: ganaste más de lo que gastaste.'
              : 'Cuidado: gastaste más de lo que vendiste este mes.'}
          </Text>
        </View>

        {hasHome && (
          <View style={styles.cardSoft}>
            <Text style={styles.cardEyebrow}>TU CASA ESTE MES</Text>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>🏠 Retirado para la casa</Text>
              <Text style={styles.rowValueSoft}>{money(fin.homeWithdrawn)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>🏡 Gastado de la casa</Text>
              <Text style={styles.rowValueSoft}>{money(fin.homeSpent)}</Text>
            </View>
          </View>
        )}

        {/* Category breakdown */}
        <Text style={styles.sectionEyebrow}>EN QUÉ GASTAS</Text>
        {slices.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🧾</Text>
            <Text style={styles.emptyTitle}>Aún no hay gastos este mes</Text>
            <Text style={styles.emptySub}>
              Cuando anotes un gasto y elijas en qué fue, aquí verás el resumen por categoría.
            </Text>
          </View>
        ) : (
          <View style={styles.card}>
            {slices.map((s, i) => (
              <View
                key={s.category.id}
                style={[
                  styles.catRow,
                  i < slices.length - 1 && { borderBottomWidth: 1, borderBottomColor: FC.borderSoft },
                ]}
              >
                <View style={styles.catTop}>
                  <Text style={styles.catName}>
                    {s.category.emoji} {s.category.label}
                  </Text>
                  <Text style={styles.catAmount}>{money(s.total)}</Text>
                </View>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${Math.max(4, Math.round(s.share * 100))}%`, backgroundColor: s.category.color },
                    ]}
                  />
                </View>
                <Text style={styles.catShare}>{Math.round(s.share * 100)}% de tus gastos</Text>
              </View>
            ))}
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>TOTAL GASTADO</Text>
              <Text style={styles.totalValue}>{money(total)}</Text>
            </View>
          </View>
        )}

        <View style={styles.tip}>
          <Text>💡</Text>
          <Text style={styles.tipText}>
            Esto es distinto a tu Score: el Score mide tu constancia anotando; esto mide tu plata.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: FC.bg },
  content: { paddingHorizontal: 18, paddingBottom: 28, gap: 12 },
  month: { fontSize: 13, fontWeight: '700', color: FC.inkSoft, paddingHorizontal: 4, marginTop: 2 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    borderColor: FC.border,
  },
  cardSoft: {
    backgroundColor: FC.yellow,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#FDE68A',
  },
  cardEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: FC.inkMuted,
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  rowLabel: { fontSize: 13.5, color: FC.inkSoft, fontWeight: '500', flex: 1 },
  rowValue: { fontSize: 15, fontWeight: '700', letterSpacing: -0.3 },
  rowValueSoft: { fontSize: 14, fontWeight: '700', color: '#854d0e' },
  divider: { height: 1, backgroundColor: FC.borderSoft, marginVertical: 8 },
  profitLabel: { fontSize: 14.5, fontWeight: '700', color: FC.ink },
  profitValue: { fontSize: 20, fontWeight: '800', letterSpacing: -0.6 },
  hint: { fontSize: 12, color: FC.inkSoft, fontWeight: '500', marginTop: 8 },
  sectionEyebrow: {
    fontSize: 12,
    fontWeight: '700',
    color: FC.inkSoft,
    letterSpacing: 0.3,
    paddingHorizontal: 4,
    marginTop: 6,
  },
  catRow: { paddingVertical: 11, gap: 7 },
  catTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  catName: { fontSize: 14, fontWeight: '600', color: FC.ink },
  catAmount: { fontSize: 14, fontWeight: '700', color: FC.ink, letterSpacing: -0.3 },
  barTrack: {
    height: 8,
    backgroundColor: FC.borderSoft,
    borderRadius: 999,
    overflow: 'hidden',
  },
  barFill: { height: 8, borderRadius: 999 },
  catShare: { fontSize: 11, color: FC.inkMuted, fontWeight: '500' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: FC.border,
  },
  totalLabel: { fontSize: 12, fontWeight: '700', color: FC.inkSoft, letterSpacing: 0.3 },
  totalValue: { fontSize: 16, fontWeight: '800', color: FC.ink, letterSpacing: -0.3 },
  empty: {
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingVertical: 36,
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: FC.border,
  },
  emptyEmoji: { fontSize: 38 },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: FC.ink, textAlign: 'center' },
  emptySub: { fontSize: 12.5, color: FC.inkSoft, textAlign: 'center', lineHeight: 18 },
  tip: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: FC.greenTint,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  tipText: { flex: 1, fontSize: 12.5, color: FC.green, fontWeight: '500', lineHeight: 18 },
});
