import { useBalanceStore } from '@entities/balance';
import { useHistoryStore, detectCategory } from '@entities/transaction';
import { useRegisterStore } from '../model/store';
import { RegisterStep1 } from './RegisterStep1';
import { RegisterStep2 } from './RegisterStep2';
import { RegisterConfirm } from './RegisterConfirm';
import { VoiceModal, type ParsedVoiceData } from './VoiceModal';

export function RegisterFlow() {
  const {
    step,
    voiceDefaultTab,
    entryType,
    amount,
    note,
    category,
    method,
    setStep,
    setEntryType,
    setAmount,
    setNote,
    setCategory,
    setMethod,
    close,
  } = useRegisterStore();

  const balances = useBalanceStore((s) => s.balances);
  const applyEntry = useBalanceStore((s) => s.applyEntry);
  const addTransaction = useHistoryStore((s) => s.addTransaction);

  function handleVoiceSave(data: ParsedVoiceData) {
    const n = parseFloat(data.amount) || 0;
    // Voice/photo entries are filed automatically from what was said/scanned.
    const cat = detectCategory(data.type.id, data.note) ?? undefined;
    setEntryType(data.type);
    setAmount(data.amount);
    setNote(data.note || '');
    applyEntry(data.type.id, n);
    addTransaction({ type: data.type.id, amount: n, note: data.note, category: cat });
    setStep('confirm');
  }

  function handleManualSave() {
    if (!amount || !entryType) return;
    const n = parseFloat(amount) || 0;
    applyEntry(entryType.id, n);
    addTransaction({
      type: entryType.id,
      amount: n,
      note: note || undefined,
      category: category ?? undefined,
    });
    setStep('confirm');
  }

  return (
    <>
      <VoiceModal
        visible={step === 'voice'}
        defaultTab={voiceDefaultTab}
        onClose={close}
        onManual={() => setStep(1)}
        onSave={handleVoiceSave}
      />
      <RegisterStep1
        visible={step === 1}
        onClose={close}
        onPick={(t) => {
          setEntryType(t);
          setStep(2);
        }}
      />
      {entryType && (
        <RegisterStep2
          visible={step === 2}
          entryType={entryType}
          amount={amount}
          setAmount={setAmount}
          note={note}
          setNote={setNote}
          category={category}
          setCategory={setCategory}
          method={method}
          setMethod={setMethod}
          onSave={handleManualSave}
          onBack={() => setStep(1)}
          onClose={close}
        />
      )}
      {entryType && (
        <RegisterConfirm
          visible={step === 'confirm'}
          entryType={entryType}
          amount={amount}
          newBalance={entryType.target === 'household' ? balances.household : balances.business}
          balanceLabel={
            entryType.target === 'household' ? 'PARA MI CASA AHORA' : 'CAJA DEL NEGOCIO AHORA'
          }
          onAnother={() => useRegisterStore.getState().open('voice')}
          onDone={close}
        />
      )}
    </>
  );
}
