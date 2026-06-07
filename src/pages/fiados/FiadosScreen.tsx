import { useMemo, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { FC } from '@shared/config';
import { ChevronLeft, ChevronRight } from '@shared/ui';
import { useFiadoStore, groupFiadosByPerson, type Fiado } from '@entities/fiado';
import { useBalanceStore } from '@entities/balance';
import { useHistoryStore } from '@entities/transaction';
import { EditFiadoModal } from '@features/edit-fiado';
import { FiadoClientSheet } from './FiadoClientSheet';

function money(n: number): string {
  return `S/${n.toFixed(2)}`;
}

function dateLabel(ts: number): string {
  return new Date(ts).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });
}

export function FiadosScreen() {
  const navigation = useNavigation();
  const fiados = useFiadoStore((s) => s.fiados);
  const markPaid = useFiadoStore((s) => s.markPaid);
  const removeFiado = useFiadoStore((s) => s.removeFiado);
  const addFiado = useFiadoStore((s) => s.addFiado);
  const applyEntry = useBalanceStore((s) => s.applyEntry);
  const addTransaction = useHistoryStore((s) => s.addTransaction);

  const [showForm, setShowForm] = useState(false);
  const [person, setPerson] = useState('');
  const [amount, setAmount] = useState('');
  const [product, setProduct] = useState('');
  // Drill-down (which client is open) + the single fiado being edited.
  const [detailKey, setDetailKey] = useState<string | null>(null);
  const [editing, setEditing] = useState<Fiado | null>(null);

  const { groups, pendingGroups, paid, totalOwed } = useMemo(() => {
    const all = groupFiadosByPerson(fiados);
    const pend = all.filter((g) => g.pending.length > 0);
    return {
      groups: all,
      pendingGroups: pend,
      paid: fiados.filter((f) => f.paid),
      totalOwed: pend.reduce((sum, g) => sum + g.totalOwed, 0),
    };
  }, [fiados]);

  // Re-derived from `groups` each render so the open sheet reflects pay/edit/delete.
  const detailGroup = detailKey ? groups.find((g) => g.key === detailKey) ?? null : null;

  function handleAdd() {
    const n = parseFloat(amount) || 0;
    if (!person.trim() || n <= 0) {
      Alert.alert('Falta info', 'Escribe el nombre y un monto válido.');
      return;
    }
    addFiado({ person: person.trim(), amount: n, product: product.trim() || undefined });
    setPerson('');
    setAmount('');
    setProduct('');
    setShowForm(false);
  }

  function handlePay(f: Fiado) {
    Alert.alert('¿Ya te pagó?', `${f.person} pagó ${money(f.amount)}. Se anota como venta.`, [
      { text: 'Todavía no', style: 'cancel' },
      {
        text: 'Sí, ya pagó',
        onPress: () => {
          // A paid fiado becomes a real sale (cash in).
          applyEntry('venta', f.amount);
          addTransaction({
            type: 'venta',
            amount: f.amount,
            note: `Fiado pagado: ${f.person}${f.product ? ` (${f.product})` : ''}`,
          });
          markPaid(f.id);
        },
      },
    ]);
  }

  function handleDelete(f: Fiado) {
    Alert.alert('Borrar fiado', `¿Borrar el fiado de ${f.person}?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Borrar', style: 'destructive', onPress: () => removeFiado(f.id) },
    ]);
  }

  // Editing opens a second sheet; close the drill-down first so they don't stack.
  function handleEdit(f: Fiado) {
    setDetailKey(null);
    setEditing(f);
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn} hitSlop={10}>
          <ChevronLeft />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Fiados</Text>
          <Text style={styles.subtitle}>Quién te debe</Text>
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <View style={styles.totalCard}>
          <Text style={styles.totalEyebrow}>TE DEBEN EN TOTAL</Text>
          <Text style={styles.totalValue}>{money(totalOwed)}</Text>
          <Text style={styles.totalSub}>
            {pendingGroups.length === 0
              ? 'Nadie te debe ahora mismo'
              : `${pendingGroups.length} ${pendingGroups.length === 1 ? 'persona' : 'personas'} con deuda`}
          </Text>
        </View>

        {showForm ? (
          <View style={styles.formCard}>
            <Text style={styles.formLabel}>¿A quién le fiaste?</Text>
            <TextInput
              value={person}
              onChangeText={setPerson}
              placeholder="ej: doña Rosario"
              placeholderTextColor={FC.inkMuted}
              style={styles.input}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.formLabel}>Monto</Text>
                <TextInput
                  value={amount}
                  onChangeText={(v) => setAmount(v.replace(/[^0-9.]/g, ''))}
                  placeholder="0.00"
                  placeholderTextColor={FC.inkMuted}
                  keyboardType="decimal-pad"
                  style={styles.input}
                />
              </View>
              <View style={{ flex: 1.4 }}>
                <Text style={styles.formLabel}>¿Qué fiaste? (opcional)</Text>
                <TextInput
                  value={product}
                  onChangeText={setProduct}
                  placeholder="ej: azúcar"
                  placeholderTextColor={FC.inkMuted}
                  style={styles.input}
                />
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
              <Pressable onPress={() => setShowForm(false)} style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>Cancelar</Text>
              </Pressable>
              <Pressable onPress={handleAdd} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Anotar fiado</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable onPress={() => setShowForm(true)} style={styles.addBtn}>
            <Text style={styles.addBtnText}>＋ Anotar un fiado</Text>
          </Pressable>
        )}

        {pendingGroups.length > 0 && (
          <>
            <Text style={styles.sectionEyebrow}>POR COBRAR</Text>
            <View style={styles.card}>
              {pendingGroups.map((g, i) => (
                <Pressable
                  key={g.key}
                  onPress={() => setDetailKey(g.key)}
                  style={({ pressed }) => [
                    styles.row,
                    i < pendingGroups.length - 1 && { borderBottomWidth: 1, borderBottomColor: FC.borderSoft },
                    pressed && { backgroundColor: FC.borderSoft },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowName}>{g.person}</Text>
                    <Text style={styles.rowDetail}>
                      {g.pending.length === 1
                        ? [g.pending[0].product, dateLabel(g.pending[0].timestamp)]
                            .filter(Boolean)
                            .join(' · ')
                        : `${g.pending.length} apuntes sin pagar`}
                    </Text>
                  </View>
                  <Text style={styles.rowAmount}>{money(g.totalOwed)}</Text>
                  <ChevronRight />
                </Pressable>
              ))}
            </View>
            <Text style={styles.hint}>Toca un cliente para ver, cobrar o editar sus fiados.</Text>
          </>
        )}

        {paid.length > 0 && (
          <>
            <Text style={styles.sectionEyebrow}>YA PAGARON</Text>
            <View style={styles.card}>
              {paid.slice(0, 20).map((f, i) => (
                <View
                  key={f.id}
                  style={[
                    styles.row,
                    i < Math.min(paid.length, 20) - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: FC.borderSoft,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowName, { color: FC.inkSoft }]}>{f.person}</Text>
                    <Text style={styles.rowDetail}>
                      {[f.product, f.paidAt ? `pagó ${dateLabel(f.paidAt)}` : null]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  </View>
                  <Text style={[styles.rowAmount, { color: FC.greenScore }]}>{money(f.amount)}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        {fiados.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>📒</Text>
            <Text style={styles.emptyTitle}>Aún no tienes fiados</Text>
            <Text style={styles.emptySub}>
              Anótalos por voz: "Lucas, fié 10 de azúcar a doña Rosario", o con el botón de arriba.
            </Text>
          </View>
        )}
      </ScrollView>

      <FiadoClientSheet
        group={detailGroup}
        onClose={() => setDetailKey(null)}
        onPay={handlePay}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
      <EditFiadoModal fiado={editing} onClose={() => setEditing(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: FC.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 999,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: FC.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 20, fontWeight: '800', color: FC.ink, letterSpacing: -0.5 },
  subtitle: { fontSize: 12.5, color: FC.inkSoft, fontWeight: '500' },
  content: { paddingHorizontal: 18, paddingBottom: 28, gap: 12 },
  totalCard: {
    backgroundColor: FC.green,
    borderRadius: 20,
    padding: 18,
    gap: 2,
  },
  totalEyebrow: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.8)', letterSpacing: 0.5 },
  totalValue: { fontSize: 34, fontWeight: '800', color: '#fff', letterSpacing: -1 },
  totalSub: { fontSize: 12.5, color: 'rgba(255,255,255,0.85)', fontWeight: '500' },
  addBtn: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: FC.border,
    borderStyle: 'dashed',
    paddingVertical: 14,
    alignItems: 'center',
  },
  addBtnText: { fontSize: 14, fontWeight: '700', color: FC.green },
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: FC.border,
    padding: 14,
    gap: 8,
  },
  formLabel: { fontSize: 12, fontWeight: '600', color: FC.inkSoft, marginBottom: 4 },
  input: {
    borderWidth: 1.5,
    borderColor: FC.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: FC.ink,
    backgroundColor: FC.bg,
  },
  sectionEyebrow: {
    fontSize: 12,
    fontWeight: '700',
    color: FC.inkSoft,
    letterSpacing: 0.3,
    paddingHorizontal: 4,
    marginTop: 4,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: FC.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowName: { fontSize: 14.5, fontWeight: '700', color: FC.ink },
  rowDetail: { fontSize: 11.5, color: FC.inkSoft, marginTop: 1, fontWeight: '500' },
  rowAmount: { fontSize: 15, fontWeight: '800', color: FC.ink, letterSpacing: -0.3 },
  payBtn: {
    backgroundColor: FC.greenTint,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  payBtnText: { fontSize: 12.5, fontWeight: '700', color: FC.green },
  hint: { fontSize: 11.5, color: FC.inkMuted, fontWeight: '500', paddingHorizontal: 4 },
  empty: {
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingVertical: 40,
    gap: 8,
  },
  emptyEmoji: { fontSize: 42 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: FC.ink, textAlign: 'center' },
  emptySub: { fontSize: 12.5, color: FC.inkSoft, textAlign: 'center', lineHeight: 18 },
  secondaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: FC.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { fontSize: 13, fontWeight: '600', color: FC.ink },
  primaryBtn: {
    flex: 1.4,
    height: 46,
    borderRadius: 12,
    backgroundColor: FC.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});
