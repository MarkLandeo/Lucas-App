import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FC } from '@shared/config';
import { CheckSmall, WarningCircle } from '@shared/ui';
import { ScreenHeader } from '@widgets/ScreenHeader';
import { ScoreRing } from '@widgets/ScoreRing';
import { LinearGradient } from '@widgets/BalanceCards';
import { useScore } from '@entities/transaction';

type FactorProps = { ok?: boolean; warn?: boolean; children: React.ReactNode };

function ScoreFactor({ ok, warn, children }: FactorProps) {
  return (
    <View style={styles.factor}>
      <View
        style={[
          styles.factorIcon,
          {
            backgroundColor: ok ? FC.greenTint : warn ? '#FEF3C7' : '#FEE2E2',
          },
        ]}
      >
        {ok ? (
          <CheckSmall color={FC.greenScore} />
        ) : (
          <WarningCircle color={warn ? FC.yellowDeep : FC.red} />
        )}
      </View>
      <Text style={styles.factorText}>{children}</Text>
    </View>
  );
}

export function ScorePage() {
  const { score, daysActive, hasGastos, separatesHousehold } = useScore();
  const level =
    score >= 91
      ? { label: 'Excelente', emoji: '⭐' }
      : score >= 71
      ? { label: 'Bueno', emoji: '🟢' }
      : score >= 41
      ? { label: 'Medio', emoji: '🟡' }
      : { label: 'Empezando', emoji: '🔴' };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.root}>
      <ScreenHeader title="Mi Score" subtitle="Así ven tu negocio las cajas de ahorro" />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <View style={styles.scoreCard}>
          <ScoreRing value={score} />
          <View style={styles.levelPill}>
            <Text style={styles.levelText}>
              {level.emoji} Nivel {level.label}
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <LinearGradient
              colors={[FC.red, FC.yellowDeep, FC.greenScore]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.progressFill, { width: `${score}%` }]}
            />
          </View>
          <View style={styles.scale}>
            <Text style={styles.scaleText}>0</Text>
            <Text style={styles.scaleText}>40</Text>
            <Text style={styles.scaleText}>70</Text>
            <Text style={styles.scaleText}>90</Text>
            <Text style={styles.scaleText}>100</Text>
          </View>
        </View>

        <Text style={styles.sectionEyebrow}>CÓMO ESTÁ TU NEGOCIO</Text>
        <View style={{ gap: 8 }}>
          <ScoreFactor ok={daysActive > 0} warn={daysActive === 0}>
            {daysActive > 0 ? (
              <>
                Llevas <Text style={styles.bold}>{daysActive} {daysActive === 1 ? 'día' : 'días'}</Text> anotando
              </>
            ) : (
              <>Aún no has anotado ningún día</>
            )}
          </ScoreFactor>
          <ScoreFactor ok={separatesHousehold} warn={!separatesHousehold}>
            {separatesHousehold ? (
              <>Separas bien tu caja del negocio y de tu casa</>
            ) : (
              <>
                Separa tu caja del negocio y de tu <Text style={styles.bold}>casa</Text>
              </>
            )}
          </ScoreFactor>
          <ScoreFactor ok={hasGastos} warn={!hasGastos}>
            {hasGastos ? (
              <>
                Anotas tus <Text style={styles.bold}>gastos del negocio</Text>
              </>
            ) : (
              <>
                Te falta anotar más <Text style={styles.bold}>gastos del negocio</Text>
              </>
            )}
          </ScoreFactor>
        </View>

        <View style={styles.boostCard}>
          <Text style={styles.boostEyebrow}>PARA SUBIR TU SCORE</Text>
          <View style={{ gap: 8, marginTop: 10 }}>
            {['Anota todos los días', 'Registra también tus gastos', 'Lleva 30 días seguidos'].map(
              (t, i) => (
                <View key={i} style={styles.boostRow}>
                  <Text style={{ color: 'rgba(255,255,255,0.6)' }}>→</Text>
                  <Text style={styles.boostText}>{t}</Text>
                </View>
              ),
            )}
          </View>
        </View>

        <View style={styles.tip}>
          <Text>💡</Text>
          <Text style={styles.tipText}>
            Con un buen score, las cajas de ahorro pueden ofrecerte créditos directamente.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: FC.bg },
  content: { paddingHorizontal: 18, paddingBottom: 24, gap: 14 },
  scoreCard: {
    backgroundColor: '#fff',
    borderRadius: 22,
    paddingVertical: 20,
    paddingHorizontal: 18,
    borderWidth: 1.5,
    borderColor: FC.border,
    alignItems: 'center',
    gap: 10,
  },
  levelPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: '#FEF9C3',
    borderRadius: 999,
  },
  levelText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#854d0e',
    letterSpacing: -0.1,
  },
  progressTrack: {
    width: '100%',
    height: 8,
    backgroundColor: FC.borderSoft,
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 4,
  },
  progressFill: {
    height: 8,
    borderRadius: 999,
  },
  scale: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 2,
  },
  scaleText: {
    fontSize: 10,
    color: FC.inkMuted,
    fontWeight: '600',
  },
  sectionEyebrow: {
    fontSize: 12,
    fontWeight: '700',
    color: FC.inkSoft,
    letterSpacing: 0.3,
    paddingHorizontal: 4,
    marginTop: 4,
  },
  factor: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: FC.border,
  },
  factorIcon: {
    width: 28,
    height: 28,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  factorText: {
    flex: 1,
    fontSize: 13.5,
    color: FC.ink,
    lineHeight: 19,
    fontWeight: '500',
    paddingTop: 4,
  },
  bold: { fontWeight: '700' },
  boostCard: {
    padding: 18,
    backgroundColor: FC.green,
    borderRadius: 18,
  },
  boostEyebrow: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.85)',
    letterSpacing: 0.4,
  },
  boostRow: { flexDirection: 'row', gap: 10 },
  boostText: { fontSize: 14, color: '#fff', fontWeight: '500' },
  tip: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: FC.yellow,
    borderWidth: 1.5,
    borderColor: '#FDE68A',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  tipText: {
    flex: 1,
    fontSize: 12.5,
    color: '#854d0e',
    fontWeight: '500',
    lineHeight: 18,
  },
});
