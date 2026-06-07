import { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Animated,
  Easing,
  Modal,
} from 'react-native';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import * as ImagePicker from 'expo-image-picker';
import TextRecognition from '@react-native-ml-kit/text-recognition';
import { FC } from '@shared/config';
import { MicIcon, Close } from '@shared/ui';
import { transcribeAudio } from '@shared/api';
import { ENTRY_TYPES, type EntryType } from '@entities/transaction';
import { useFiadoStore, isFiadoText, extractFiadoParts } from '@entities/fiado';
import { parseSpanishAmount, normalizePhonetics } from '@features/voice-wakeword';
import { parseVoiceText } from '../model/parseVoiceText';
import { parseReceiptAmount } from '../model/parseReceiptAmount';
import { VoiceWaveform } from './VoiceWaveform';

export type ParsedVoiceData = {
  type: EntryType;
  amount: string;
  note?: string;
};

type Props = {
  visible: boolean;
  defaultTab?: 'voz' | 'foto';
  onClose: () => void;
  onManual: () => void;
  onSave: (data: ParsedVoiceData) => void;
};

const VOICE_EXAMPLES = [
  { emoji: '💵', text: '"Vendí 3 blusas por 25 soles"' },
  { emoji: '🛒', text: '"Gasté 15 soles en bolsas"' },
  { emoji: '📦', text: '"Compré mercadería por 80"' },
  { emoji: '🏡', text: '"Gasté 30 de la casa en comida"' },
  { emoji: '📒', text: '"Fié 10 de azúcar a doña Rosario"' },
];

// A scanned receipt is recorded as a merchandise purchase. Resolve it by id so
// it stays correct even if the order of ENTRY_TYPES changes.
const MERCADERIA = ENTRY_TYPES.find((t) => t.id === 'mercaderia')!;

type Phase = 'ready' | 'listening' | 'processing' | 'parsed' | 'fiado';
type PhotoState = 'idle' | 'processing' | 'done';

// A fiado pulled from speech, shown as an EDITABLE draft: recognition often gets
// the name wrong (or drops it), so the user reviews/fixes before it's saved.
type FiadoDraft = { person: string; amount: string; product: string };

export function VoiceModal({ visible, defaultTab = 'voz', onClose, onManual, onSave }: Props) {
  const [tab, setTab] = useState<'voz' | 'foto'>(defaultTab);
  const [phase, setPhase] = useState<Phase>('ready');
  const [parsedData, setParsedData] = useState<ParsedVoiceData | null>(null);
  // Editable amount for a parsed entry — recognition can mishear the number, so
  // the user can correct it right on the confirmation card before saving.
  const [editAmount, setEditAmount] = useState('');
  const [fiadoDraft, setFiadoDraft] = useState<FiadoDraft | null>(null);
  const [photoState, setPhotoState] = useState<PhotoState>('idle');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoAmount, setPhotoAmount] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [interimText, setInterimText] = useState<string>('');
  // True while we're uploading the recording to Whisper as a fallback, so the
  // "processing" screen can say so instead of looking stuck.
  const [enhancing, setEnhancing] = useState(false);
  const t1 = useRef<ReturnType<typeof setTimeout> | null>(null);
  const t2 = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Whisper-fallback bookkeeping for the current mic session.
  const audioUriRef = useRef<string | null>(null); // persisted recording (set on 'audioend')
  const handledRef = useRef(false); // a draft/parsed result was already produced
  const fallbackStartedRef = useRef(false); // the Whisper fallback already ran once

  // Turns a transcript into an editable draft. Returns true when it produced a
  // result (fiado or parsed transaction); false means "couldn't understand it".
  // Detect intent + amount on the phonetically-corrected text (fixes misheard
  // "fié" and decimals like "10 con 40"); pull the name from the ORIGINAL
  // transcript so its casing/accents survive ("doña Rosario").
  function applyTranscript(transcript: string): boolean {
    const norm = normalizePhonetics(transcript);
    const fiadoAmount = parseSpanishAmount(norm);
    if (isFiadoText(norm) && fiadoAmount != null && fiadoAmount > 0) {
      const { person, product } = extractFiadoParts(transcript);
      setFiadoDraft({ person: person ?? '', amount: String(fiadoAmount), product: product ?? '' });
      setPhase('fiado');
      return true;
    }
    const parsed = parseVoiceText(transcript);
    if (parsed) {
      setParsedData(parsed);
      setEditAmount(parsed.amount);
      setPhase('parsed');
      return true;
    }
    return false;
  }

  function failVoice() {
    setVoiceError('No entendí el monto. Di, por ejemplo, "vendí 20 soles".');
    setPhase('ready');
  }

  // The recording uri arrives on 'audioend', which can land just after the final
  // result; wait briefly for it before deciding the fallback can't run.
  async function waitForAudioUri(maxMs = 2000): Promise<string | null> {
    const start = Date.now();
    while (!audioUriRef.current && Date.now() - start < maxMs) {
      await new Promise((r) => setTimeout(r, 100));
    }
    return audioUriRef.current;
  }

  // On-device recognition couldn't produce a usable command → upload the recorded
  // audio to Whisper (online only) and try once more. Runs at most once per
  // session; if there's no audio/connection it falls back to the normal message.
  async function runWhisperFallback() {
    if (handledRef.current || fallbackStartedRef.current) return;
    fallbackStartedRef.current = true;
    setPhase('processing');
    setEnhancing(true);
    const uri = await waitForAudioUri();
    const better = uri ? await transcribeAudio(uri) : null;
    setEnhancing(false);
    if (better && applyTranscript(better)) {
      handledRef.current = true;
      return;
    }
    failVoice();
  }

  useSpeechRecognitionEvent('result', (event) => {
    const transcript = event.results[0]?.transcript ?? '';
    if (event.isFinal) {
      setInterimText('');
      setPhase('processing');
      // Credit sale ("fié 10 de azúcar a doña Rosario") → show an editable fiado
      // draft (NOT saved yet), so the user can fix the name/amount before saving.
      if (applyTranscript(transcript)) {
        handledRef.current = true;
      } else {
        // On-device didn't understand it → try Whisper on the recording.
        void runWhisperFallback();
      }
    } else {
      setInterimText(transcript);
    }
  });

  // The recording is ready to use only once 'audioend' fires (per the library).
  useSpeechRecognitionEvent('audioend', (event) => {
    audioUriRef.current = event.uri ?? null;
  });

  useSpeechRecognitionEvent('error', () => {
    setInterimText('');
    // Don't give up yet: a recording may still be salvageable via Whisper.
    void runWhisperFallback();
  });

  useSpeechRecognitionEvent('end', () => {
    // When the engine stops on its own, move to "Procesando" so the final result
    // (which can arrive right after) is what decides the outcome. If nothing was
    // recognized at all, this is also the last chance to try the Whisper fallback.
    setPhase((p) => (p === 'listening' ? 'processing' : p));
    if (!handledRef.current) void runWhisperFallback();
  });

  // Pulse animation for ready mic
  const pulse = useRef(new Animated.Value(0)).current;
  // Sheet animation
  const translateY = useRef(new Animated.Value(700)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  // Spinner rotation
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setTab(defaultTab);
      resetToReady();
      setPhotoState('idle');
      setPhotoUri(null);
      setPhotoAmount(null);
      setPhotoError(null);
      Animated.parallel([
        Animated.timing(translateY, { toValue: 0, duration: 280, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]).start();
    } else {
      translateY.setValue(700);
      opacity.setValue(0);
    }
    return () => {
      if (t1.current) clearTimeout(t1.current);
      if (t2.current) clearTimeout(t2.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, defaultTab]);

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    pulseLoop.start();
    const spinLoop = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 1000, easing: Easing.linear, useNativeDriver: true }),
    );
    spinLoop.start();
    return () => {
      pulseLoop.stop();
      spinLoop.stop();
    };
  }, [pulse, spin]);

  function resetToReady() {
    if (t1.current) clearTimeout(t1.current);
    if (t2.current) clearTimeout(t2.current);
    ExpoSpeechRecognitionModule.abort();
    setPhase('ready');
    setParsedData(null);
    setEditAmount('');
    setFiadoDraft(null);
    setVoiceError(null);
    setInterimText('');
    setEnhancing(false);
    audioUriRef.current = null;
    handledRef.current = false;
    fallbackStartedRef.current = false;
  }

  function handleSaveFiado() {
    if (!fiadoDraft) return;
    const n = parseFloat(fiadoDraft.amount) || 0;
    if (n <= 0) {
      setVoiceError('Escribe un monto válido para el fiado.');
      return;
    }
    useFiadoStore.getState().addFiado({
      person: fiadoDraft.person.trim() || 'Sin nombre',
      amount: n,
      product: fiadoDraft.product.trim() || undefined,
    });
    onClose();
  }

  async function startListening() {
    if (phase !== 'ready') return;
    setVoiceError(null);
    setInterimText('');
    // Fresh session: clear any leftover fallback state from a previous attempt.
    audioUriRef.current = null;
    handledRef.current = false;
    fallbackStartedRef.current = false;
    setEnhancing(false);
    try {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        setVoiceError('Necesitamos permiso al micrófono para escucharte.');
        return;
      }
      // persist: keep the audio file so it can be re-sent to Whisper if on-device
      // recognition fails (the file uri arrives on the 'audioend' event).
      ExpoSpeechRecognitionModule.start({
        lang: 'es-PE',
        interimResults: true,
        continuous: false,
        recordingOptions: { persist: true },
      });
      setPhase('listening');
    } catch {
      setVoiceError('No se pudo iniciar el micrófono. Intenta de nuevo.');
    }
  }

  function stopListening() {
    ExpoSpeechRecognitionModule.stop();
    setPhase('processing');
  }

  function handleTabSwitch(id: 'voz' | 'foto') {
    setTab(id);
    if (id === 'voz') resetToReady();
    if (id === 'foto') {
      setPhotoState('idle');
      setPhotoUri(null);
      setPhotoAmount(null);
      setPhotoError(null);
    }
  }

  async function handlePhoto(source: 'camera' | 'library') {
    setPhotoError(null);
    try {
      let result: ImagePicker.ImagePickerResult;
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setPhotoError('Necesitamos permiso para usar la cámara.');
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.7,
        });
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          setPhotoError('Necesitamos permiso para ver tu galería.');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.7,
        });
      }
      // Backing out of the picker just returns to the idle state.
      if (result.canceled) return;
      const uri = result.assets[0]?.uri;
      if (!uri) return;
      setPhotoUri(uri);
      setPhotoAmount(null);
      setPhotoState('processing');
      try {
        const ocr = await TextRecognition.recognize(uri);
        const amount = parseReceiptAmount(ocr.text);
        // Always advance to the editable step: if OCR found nothing the user can
        // type it; if it found 101 for a 100-sol receipt they can fix it.
        setPhotoAmount(amount != null ? amount.toFixed(2) : '');
        if (amount == null) {
          setPhotoError('No pude leer el monto. Escríbelo o corrígelo abajo.');
        }
        setPhotoState('done');
      } catch {
        setPhotoAmount('');
        setPhotoError('No pude leer la boleta. Escribe el monto abajo.');
        setPhotoState('done');
      }
    } catch {
      setPhotoError(
        source === 'camera'
          ? 'No se pudo abrir la cámara. Intenta de nuevo.'
          : 'No se pudo abrir la galería. Intenta de nuevo.',
      );
    }
  }

  const photoValid = !!photoAmount && parseFloat(photoAmount) > 0;

  const ringScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] });
  const ringOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.08] });
  const spinDeg = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[styles.backdrop, { opacity }]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
      </Animated.View>
      <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
        <View style={styles.handleRow}>
          <View style={styles.handle} />
        </View>
        <View style={styles.headerRow}>
          <Text style={styles.title}>¿Qué vas a anotar?</Text>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Close />
          </Pressable>
        </View>

        <View style={styles.tabRow}>
          {(['voz', 'foto'] as const).map((id) => {
            const isActive = tab === id;
            return (
              <Pressable
                key={id}
                onPress={() => handleTabSwitch(id)}
                style={[
                  styles.tabBtn,
                  { backgroundColor: isActive ? FC.green : '#fff', borderColor: isActive ? FC.green : FC.border },
                ]}
              >
                <Text style={[styles.tabLabel, { color: isActive ? '#fff' : FC.ink }]}>
                  {id === 'voz' ? '🎤  Voz' : '📷  Foto boleta'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 28 }}>
          {tab === 'voz' && phase === 'ready' && (
            <View style={{ alignItems: 'center', gap: 18, paddingBottom: 8 }}>
              <View style={{ marginTop: 8, alignItems: 'center', justifyContent: 'center', width: 110, height: 110 }}>
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.ringRdy,
                    { opacity: ringOpacity, transform: [{ scale: ringScale }] },
                  ]}
                />
                <Pressable onPress={startListening} style={styles.micRdy}>
                  <MicIcon size={38} color="#fff" />
                </Pressable>
              </View>

              <View style={{ alignItems: 'center' }}>
                <Text style={styles.bigTitle}>Toca y habla</Text>
                <Text style={styles.bigSub}>Di en voz alta qué pasó hoy</Text>
              </View>

              <View style={styles.examplesCard}>
                <Text style={styles.examplesTitle}>PUEDES DECIR...</Text>
                {VOICE_EXAMPLES.map((ex, i) => (
                  <View
                    key={i}
                    style={[
                      styles.exampleRow,
                      i > 0 && { borderTopWidth: 1, borderTopColor: FC.borderSoft },
                    ]}
                  >
                    <Text style={{ fontSize: 16 }}>{ex.emoji}</Text>
                    <Text style={styles.exampleText}>{ex.text}</Text>
                  </View>
                ))}
              </View>

              {voiceError && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{voiceError}</Text>
                </View>
              )}

              <Pressable onPress={onManual} style={styles.manualLink}>
                <Text style={styles.manualLinkText}>⌨  Prefiero teclear el monto</Text>
              </Pressable>
            </View>
          )}

          {tab === 'voz' && phase === 'listening' && (
            <View style={{ alignItems: 'center', gap: 24, paddingVertical: 16 }}>
              <View style={styles.listenCircle}>
                <VoiceWaveform />
              </View>
              <View style={{ alignItems: 'center' }}>
                <Text style={styles.bigTitle}>Escuchando...</Text>
                {interimText ? (
                  <Text style={styles.interimText}>"{interimText}"</Text>
                ) : (
                  <Text style={styles.bigSub}>Di claro el monto y qué fue</Text>
                )}
              </View>
              <Pressable onPress={stopListening} style={styles.stopBtn}>
                <View style={styles.stopSquare} />
                <Text style={styles.stopText}>Listo</Text>
              </Pressable>
            </View>
          )}

          {tab === 'voz' && phase === 'processing' && (
            <View style={{ alignItems: 'center', gap: 18, paddingVertical: 28 }}>
              <View style={styles.procCircle}>
                <Animated.View style={{ transform: [{ rotate: spinDeg }] }}>
                  <View style={styles.spinner} />
                </Animated.View>
              </View>
              <Text style={styles.procText}>
                {enhancing ? 'Mejorando con internet…' : 'Procesando tu voz...'}
              </Text>
            </View>
          )}

          {tab === 'voz' && phase === 'parsed' && parsedData && (
            <View style={{ gap: 14, paddingBottom: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={styles.checkPill}>
                  <Text style={{ color: FC.green, fontSize: 14, fontWeight: '700' }}>✓</Text>
                </View>
                <View>
                  <Text style={styles.parsedTitle}>Entendí esto:</Text>
                  <Text style={styles.parsedSub}>Confirma o edita antes de guardar</Text>
                </View>
              </View>

              <View style={styles.parsedCard}>
                <View style={styles.parsedHeader}>
                  <View style={styles.parsedEmoji}>
                    <Text style={{ fontSize: 20 }}>{parsedData.type.emoji}</Text>
                  </View>
                  <View>
                    <Text style={styles.parsedLabel}>{parsedData.type.label}</Text>
                    <Text style={styles.parsedSublabel}>{parsedData.type.sublabel}</Text>
                  </View>
                </View>
                <Text style={styles.editHint}>Monto (puedes corregirlo):</Text>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4, marginBottom: 6 }}>
                  <Text style={styles.parsedCurrency}>S/</Text>
                  <TextInput
                    value={editAmount}
                    onChangeText={(v) => setEditAmount(v.replace(/[^0-9.]/g, ''))}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor={FC.inkMuted}
                    style={styles.parsedAmountInput}
                  />
                </View>
                {parsedData.note && <Text style={styles.parsedNote}>{parsedData.note}</Text>}
              </View>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Pressable onPress={resetToReady} style={styles.secondaryBtn}>
                  <Text style={styles.secondaryBtnText}>Hablar de nuevo</Text>
                </Pressable>
                <Pressable
                  disabled={!(parseFloat(editAmount) > 0)}
                  onPress={() => onSave({ ...parsedData, amount: editAmount })}
                  style={[styles.primaryBtn, !(parseFloat(editAmount) > 0) && { opacity: 0.5 }]}
                >
                  <Text style={styles.primaryBtnText}>✓ Guardar</Text>
                </Pressable>
              </View>

              <Pressable onPress={onManual}>
                <Text style={styles.editManual}>Editar manualmente</Text>
              </Pressable>
            </View>
          )}

          {tab === 'voz' && phase === 'fiado' && fiadoDraft && (
            <View style={{ gap: 14, paddingBottom: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={styles.checkPill}>
                  <Text style={{ color: FC.green, fontSize: 16, fontWeight: '700' }}>📒</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.parsedTitle}>Anota el fiado</Text>
                  <Text style={styles.parsedSub}>Revisa el nombre y el monto antes de guardar</Text>
                </View>
              </View>

              <View style={[styles.parsedCard, { gap: 4 }]}>
                <Text style={styles.editHint}>¿Quién te debe?</Text>
                <TextInput
                  value={fiadoDraft.person}
                  onChangeText={(v) => setFiadoDraft({ ...fiadoDraft, person: v })}
                  placeholder="ej: doña Rosario"
                  placeholderTextColor={FC.inkMuted}
                  style={styles.fiadoInput}
                />

                <Text style={[styles.editHint, { marginTop: 10 }]}>¿Cuánto te debe?</Text>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
                  <Text style={styles.parsedCurrency}>S/</Text>
                  <TextInput
                    value={fiadoDraft.amount}
                    onChangeText={(v) =>
                      setFiadoDraft({ ...fiadoDraft, amount: v.replace(/[^0-9.]/g, '') })
                    }
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor={FC.inkMuted}
                    style={styles.parsedAmountInput}
                  />
                </View>

                <Text style={[styles.editHint, { marginTop: 10 }]}>¿Qué le fiaste? (opcional)</Text>
                <TextInput
                  value={fiadoDraft.product}
                  onChangeText={(v) => setFiadoDraft({ ...fiadoDraft, product: v })}
                  placeholder="ej: azúcar"
                  placeholderTextColor={FC.inkMuted}
                  style={styles.fiadoInput}
                />
              </View>

              {voiceError && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{voiceError}</Text>
                </View>
              )}

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Pressable onPress={resetToReady} style={styles.secondaryBtn}>
                  <Text style={styles.secondaryBtnText}>Hablar de nuevo</Text>
                </Pressable>
                <Pressable
                  disabled={!(parseFloat(fiadoDraft.amount) > 0)}
                  onPress={handleSaveFiado}
                  style={[styles.primaryBtn, !(parseFloat(fiadoDraft.amount) > 0) && { opacity: 0.5 }]}
                >
                  <Text style={styles.primaryBtnText}>✓ Guardar fiado</Text>
                </Pressable>
              </View>
            </View>
          )}

          {tab === 'foto' && photoState === 'idle' && (
            <View style={{ alignItems: 'center', gap: 14, paddingBottom: 8 }}>
              <Pressable onPress={() => handlePhoto('camera')} style={styles.photoCard}>
                <View style={styles.photoIcon}>
                  <Text style={{ fontSize: 32 }}>📷</Text>
                </View>
                <View style={{ alignItems: 'center' }}>
                  <Text style={styles.bigTitle}>Toma foto de la boleta</Text>
                  <Text style={styles.bigSub}>Usa la cámara del teléfono</Text>
                </View>
              </Pressable>
              <Pressable onPress={() => handlePhoto('library')} style={styles.galleryBtn}>
                <Text style={styles.galleryBtnText}>🖼️  Subir desde galería</Text>
              </Pressable>
              <Text style={styles.photoCaption}>Leeremos el monto y podrás corregirlo</Text>
              {photoError && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{photoError}</Text>
                </View>
              )}
            </View>
          )}

          {tab === 'foto' && photoState === 'processing' && (
            <View style={{ alignItems: 'center', gap: 16, paddingTop: 16 }}>
              {photoUri ? (
                <Image source={{ uri: photoUri }} style={styles.photoBox} resizeMode="cover" />
              ) : (
                <View style={styles.photoBox}>
                  <Text style={{ fontSize: 44 }}>🧾</Text>
                </View>
              )}
              <Text style={styles.procText}>Leyendo boleta...</Text>
            </View>
          )}

          {tab === 'foto' && photoState === 'done' && (
            <View style={{ gap: 14, width: '100%' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={styles.checkPill}>
                  <Text style={{ color: FC.green, fontSize: 14, fontWeight: '700' }}>✓</Text>
                </View>
                <Text style={styles.parsedTitle}>Revisa el monto</Text>
              </View>
              {photoUri && (
                <Image source={{ uri: photoUri }} style={styles.photoThumb} resizeMode="cover" />
              )}
              <View style={styles.parsedCard}>
                <Text style={styles.parsedSublabel}>Monto de la boleta (puedes corregirlo):</Text>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4, marginBottom: 4 }}>
                  <Text style={styles.parsedCurrency}>S/</Text>
                  <TextInput
                    value={photoAmount ?? ''}
                    onChangeText={(v) => setPhotoAmount(v.replace(/[^0-9.]/g, ''))}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor={FC.inkMuted}
                    style={styles.photoAmountInput}
                  />
                </View>
                <Text style={styles.parsedNote}>Compra de mercadería · revisa antes de guardar</Text>
              </View>
              {photoError && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{photoError}</Text>
                </View>
              )}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Pressable
                  onPress={() => {
                    setPhotoState('idle');
                    setPhotoUri(null);
                    setPhotoAmount(null);
                    setPhotoError(null);
                  }}
                  style={styles.secondaryBtn}
                >
                  <Text style={styles.secondaryBtnText}>Otra foto</Text>
                </Pressable>
                <Pressable
                  disabled={!photoValid}
                  onPress={() =>
                    onSave({
                      type: MERCADERIA,
                      amount: photoAmount ?? '0',
                      note: 'Boleta escaneada',
                    })
                  }
                  style={[styles.primaryBtn, !photoValid && { opacity: 0.5 }]}
                >
                  <Text style={styles.primaryBtnText}>Guardar</Text>
                </Pressable>
              </View>
            </View>
          )}
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,20,25,0.45)',
  },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: '92%',
    backgroundColor: FC.bg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: -8 },
    elevation: 20,
  },
  handleRow: { alignItems: 'center', paddingVertical: 10 },
  handle: { width: 36, height: 4, borderRadius: 999, backgroundColor: FC.border },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: FC.ink,
    letterSpacing: -0.4,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: FC.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  tabLabel: { fontSize: 13, fontWeight: '600' },
  ringRdy: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 2,
    borderColor: FC.orange,
  },
  micRdy: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: FC.orange,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: FC.orange,
    shadowOpacity: 0.6,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  bigTitle: { fontSize: 17, fontWeight: '700', color: FC.ink, letterSpacing: -0.4, marginBottom: 4 },
  bigSub: { fontSize: 13, color: FC.inkSoft, fontWeight: '500' },
  examplesCard: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: FC.border,
  },
  examplesTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: FC.inkMuted,
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  exampleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 7,
  },
  exampleText: {
    fontSize: 13,
    fontStyle: 'italic',
    color: FC.inkSoft,
    fontWeight: '500',
  },
  manualLink: { paddingTop: 4 },
  manualLinkText: { fontSize: 13, color: FC.inkSoft, fontWeight: '600' },
  listenCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: FC.orange,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: FC.orange,
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  stopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    height: 44,
    borderRadius: 999,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: FC.border,
  },
  stopSquare: { width: 11, height: 11, borderRadius: 3, backgroundColor: FC.red },
  stopText: { fontSize: 13, fontWeight: '600', color: FC.ink },
  procCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: FC.greenTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: FC.border,
    borderTopColor: FC.green,
  },
  procText: { fontSize: 16, fontWeight: '600', color: FC.ink, letterSpacing: -0.3 },
  checkPill: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: FC.greenTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  parsedTitle: { fontSize: 14, fontWeight: '700', color: FC.ink },
  parsedSub: { fontSize: 12, color: FC.inkSoft, fontWeight: '500' },
  parsedCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    borderWidth: 2,
    borderColor: FC.green,
  },
  parsedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: FC.borderSoft,
  },
  parsedEmoji: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: FC.greenTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  parsedLabel: { fontSize: 15, fontWeight: '700', color: FC.ink, letterSpacing: -0.2 },
  parsedSublabel: { fontSize: 12, color: FC.inkSoft, fontWeight: '500', marginBottom: 8 },
  parsedCurrency: { fontSize: 18, fontWeight: '600', color: FC.inkSoft },
  parsedAmount: { fontSize: 46, fontWeight: '700', color: FC.green, letterSpacing: -1.6, lineHeight: 48 },
  parsedAmountInput: {
    flex: 1,
    fontSize: 46,
    fontWeight: '700',
    color: FC.green,
    letterSpacing: -1.6,
    padding: 0,
  },
  parsedNote: { fontSize: 13, color: FC.inkSoft, fontWeight: '500' },
  editHint: { fontSize: 12, color: FC.inkSoft, fontWeight: '600' },
  fiadoInput: {
    borderWidth: 1.5,
    borderColor: FC.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    fontWeight: '600',
    color: FC.ink,
    backgroundColor: FC.bg,
  },
  secondaryBtn: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: FC.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { fontSize: 13, fontWeight: '600', color: FC.ink },
  primaryBtn: {
    flex: 2,
    height: 50,
    borderRadius: 14,
    backgroundColor: FC.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  editManual: {
    fontSize: 12,
    color: FC.inkMuted,
    fontWeight: '600',
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
  photoCard: {
    width: '100%',
    borderWidth: 2,
    borderColor: FC.border,
    borderStyle: 'dashed',
    borderRadius: 20,
    paddingVertical: 32,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#fff',
  },
  photoIcon: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: FC.greenTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryBtn: {
    width: '100%',
    height: 48,
    borderRadius: 14,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: FC.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryBtnText: { fontSize: 14, fontWeight: '600', color: FC.ink },
  photoCaption: { fontSize: 12, color: FC.inkMuted, fontWeight: '500' },
  photoThumb: {
    width: '100%',
    height: 150,
    borderRadius: 14,
    backgroundColor: '#E8EDF2',
  },
  photoAmountInput: {
    flex: 1,
    fontSize: 46,
    fontWeight: '700',
    color: FC.green,
    letterSpacing: -1.6,
    padding: 0,
  },
  errorBox: {
    width: '100%',
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorText: { fontSize: 13, color: FC.red, fontWeight: '500', textAlign: 'center' },
  interimText: {
    fontSize: 13,
    color: FC.inkSoft,
    fontStyle: 'italic',
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 16,
  },
  photoBox: {
    width: 190,
    height: 140,
    borderRadius: 16,
    backgroundColor: '#E8EDF2',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
