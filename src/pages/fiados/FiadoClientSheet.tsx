import { View, Text, Pressable, ScrollView, StyleSheet, Modal } from 'react-native';
import { FC } from '@shared/config';
import { Close } from '@shared/ui';
import { type Fiado, type FiadoGroup } from '@entities/fiado';

function money(n: number): string {
  return `S/${n.toFixed(2)}`;
}
function dateLabel(ts: number): string {
  return new Date(ts).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });
}

type Props = {
  group: FiadoGroup | null;
  onClose: () => void;
  onPay: (f: Fiado) => void;
  onEdit: (f: Fiado) => void;
  onDelete: (f: Fiado) => void;
};

/**
 * Drill-down for one client (the QA "click the name" view): lists every movement
 * chronologically with its product and date, shows the accumulated debt, and lets
 * the user mark each one paid, edit it, or delete it.
 */
export function FiadoClientSheet({ group, onClose, onPay, onEdit, onDelete }: Props) {
  return (
    <Modal visible={group != null} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
      </View>
      <View style={styles.sheet}>
        <View style={styles.handleRow}>
          <View style={styles.handle} />
        </View>

        {group && (
          <>
            <View style={styles.headerRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{group.person}</Text>
                <Text style={styles.subtitle}>
                  {group.pending.length === 0
                    ? 'Sin deudas pendientes'
                    : `Debe ${money(group.totalOwed)} · ${group.pending.length} ${
                        group.pending.length === 1 ? 'apunte' : 'apuntes'
                      }`}
                </Text>
              </View>
              <Pressable onPress={onClose} style={styles.closeBtn}>
                <Close />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 28, gap: 10 }}>
              {group.fiados.map((f) => (
                <View key={f.id} style={[styles.item, f.paid && { opacity: 0.6 }]}>
                  <View style={styles.itemTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemProduct}>{f.product || 'Fiado'}</Text>
                      <Text style={styles.itemDate}>
                        {f.paid
                          ? `Pagó ${f.paidAt ? dateLabel(f.paidAt) : ''}`.trim()
                          : dateLabel(f.timestamp)}
                      </Text>
                    </View>
                    <Text style={[styles.itemAmount, f.paid && { color: FC.greenScore }]}>
                      {money(f.amount)}
                    </Text>
                  </View>

                  {!f.paid && (
                    <View style={styles.actions}>
                      <Pressable onPress={() => onPay(f)} style={[styles.actionBtn, styles.payBtn]}>
                        <Text style={styles.payBtnText}>Pagó</Text>
                      </Pressable>
                      <Pressable onPress={() => onEdit(f)} style={[styles.actionBtn, styles.ghostBtn]}>
                        <Text style={styles.ghostBtnText}>Editar</Text>
                      </Pressable>
                      <Pressable onPress={() => onDelete(f)} style={[styles.actionBtn, styles.ghostBtn]}>
                        <Text style={[styles.ghostBtnText, { color: FC.red }]}>Borrar</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              ))}
            </ScrollView>
          </>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15,20,25,0.45)' },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: '85%',
    backgroundColor: FC.bg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  handleRow: { alignItems: 'center', paddingVertical: 10 },
  handle: { width: 36, height: 4, borderRadius: 999, backgroundColor: FC.border },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  title: { fontSize: 20, fontWeight: '800', color: FC.ink, letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: FC.inkSoft, fontWeight: '600', marginTop: 2 },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: FC.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  item: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: FC.border,
    padding: 14,
    gap: 10,
  },
  itemTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  itemProduct: { fontSize: 15, fontWeight: '700', color: FC.ink },
  itemDate: { fontSize: 12, color: FC.inkSoft, marginTop: 2, fontWeight: '500' },
  itemAmount: { fontSize: 16, fontWeight: '800', color: FC.ink, letterSpacing: -0.3 },
  actions: { flexDirection: 'row', gap: 8 },
  actionBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payBtn: { backgroundColor: FC.greenTint },
  payBtnText: { fontSize: 13, fontWeight: '700', color: FC.green },
  ghostBtn: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: FC.border },
  ghostBtnText: { fontSize: 13, fontWeight: '700', color: FC.ink },
});
