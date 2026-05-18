# FinCoach — App React Native

App móvil para comerciantes de mercado, construida con **Expo + React Native + TypeScript** siguiendo la arquitectura **Feature-Sliced Design (FSD)**.

Convierte el prototipo HTML/JSX original en `C:\Users\Lenovo\Documents\Fincoach` a una app nativa Android compilable a APK.

---

## Stack

- **Expo SDK 52** (New Architecture activada)
- **TypeScript** con paths `@app/*`, `@pages/*`, `@widgets/*`, `@features/*`, `@entities/*`, `@shared/*`
- **React Navigation 7** (Native Stack + Bottom Tabs)
- **Zustand** para estado global
- **react-native-svg** para gráficos (ScoreRing, íconos, gradientes)
- **react-native-reanimated** + Animated API para animaciones (waveform, mic pulse, spinner)
- **EAS Build** para generar APK

---

## Estructura Feature-Sliced Design

```
src/
├── app/                    # Capa app: providers + navegación
│   ├── App.tsx             # Root del árbol
│   └── navigation/
│       ├── RootNavigator.tsx   # Stack: Splash → Onb1/2/3 → Main
│       └── MainTabs.tsx        # Bottom tabs: Inicio/Historial/Score/Perfil
│
├── pages/                  # Capa pages: composición de widgets+features
│   ├── splash/
│   ├── onboarding/         # Onb1/Onb2/Onb3
│   ├── home/
│   ├── historial/
│   ├── score/
│   └── perfil/
│
├── widgets/                # Bloques UI independientes
│   ├── HomeHeader/
│   ├── BalanceCards/       # BusinessCard, HouseholdCard, ProfitCard, QuickStats, LinearGradient
│   ├── ActionBar/          # Mic + Foto button con pulse animation
│   ├── ScoreRing/          # SVG ring del score
│   ├── ScreenHeader/
│   ├── TabBar/             # (legacy widget, navegación usa React Navigation)
│   └── AlertGastoHormiga/
│
├── features/               # Interacciones del usuario
│   ├── register-transaction/   # Modal flow: voz + foto + manual
│   │   ├── model/store.ts      # Zustand: step, entryType, amount, etc.
│   │   └── ui/
│   │       ├── ModalShell.tsx
│   │       ├── VoiceModal.tsx       # Voz: ready/listening/processing/parsed
│   │       ├── VoiceWaveform.tsx
│   │       ├── RegisterStep1.tsx    # Elegir tipo
│   │       ├── RegisterStep2.tsx    # Monto + método + nota
│   │       ├── RegisterConfirm.tsx
│   │       └── RegisterFlow.tsx     # Orquestador (montado globalmente)
│   ├── filter-history/             # Pills: Todo/Ventas/Gastos/Casa
│   └── onboarding/                 # OnbHeader, CategoryGrid
│
├── entities/               # Modelos de dominio
│   ├── user/               # User + onboarding store
│   ├── balance/            # business/household/profit/salesToday + applyEntry
│   └── transaction/        # EntryType (venta/gasto/casa/mercaderia), HISTORY_DATA
│
└── shared/                 # Reutilizables sin dependencia de dominio
    ├── config/tokens.ts    # Paleta FC y tipografías
    └── ui/                 # Button, TextInput, FinCoachMark, Icons SVG
```

---

## Instalación y desarrollo

```bash
# 1. Instalar dependencias
npm install

# 2. Iniciar Metro (escanea con Expo Go o usa el dev client)
npm start

# 3. Abrir en Android conectado o emulador
npm run android
```

Asegúrate de tener instalado **Node 18+**, **npm**, y opcionalmente **Android Studio** con un emulador para pruebas locales.

---

## Generar APK

### Opción A: EAS Build (recomendado, en la nube — sin Android Studio)

```bash
# 1. Login una sola vez
npx eas login

# 2. Configurar proyecto (genera projectId en app.json)
npx eas init

# 3. Compilar APK de preview
npm run build:apk
# alias de: eas build -p android --profile preview
```

Al finalizar te dará un link de descarga. Instálalo en tu Android con USB activado en modo "fuentes desconocidas".

### Opción B: EAS Build local

Requiere Android SDK instalado.

```bash
npm run build:apk:local
```

### Opción C: Bare Android Studio (build manual)

```bash
npx expo prebuild -p android
cd android && ./gradlew assembleRelease
# APK queda en: android/app/build/outputs/apk/release/
```

---

## Flujo de pantallas

```
Splash → Onb1 (nombre+negocio) → Onb2 (categoría) → Onb3 (capital) → Main
                                                                       ├─ Inicio (Home)
                                                                       ├─ Historial
                                                                       ├─ Mi Score
                                                                       └─ Perfil

Desde Inicio, los botones del ActionBar abren el modal global RegisterFlow:
  • HABLAR → VoiceModal (voz simulada con timeouts 2.4s+0.9s)
  • FOTO   → VoiceModal pestaña foto (OCR simulado)
  • Manual → RegisterStep1 → RegisterStep2 → RegisterConfirm
```

El estado global vive en tres stores Zustand:
- `useUserStore` — datos del comerciante
- `useBalanceStore` — cajas y ganancia (con `applyEntry(typeId, amount)`)
- `useRegisterStore` — máquina de estados del modal de registro

---

## Voz y foto simuladas

Por decisión de MVP, el reconocimiento de voz y OCR de boletas están **simulados** con `setTimeout`:
- Voz: parsea siempre `{ type: 'venta', amount: '25', note: '3 blusas' }`
- Foto: detecta siempre `S/ 45.00 · Proveedor`

Para activar voz real, instala `@react-native-voice/voice` (bare) o `expo-speech-recognition` y reemplaza el `startListening` de `src/features/register-transaction/ui/VoiceModal.tsx`. Para foto real, agrega `expo-camera` + un servicio OCR (Google ML Kit, Tesseract, etc.).

---

## Assets pendientes (opcional)

`app.json` no referencia `icon.png` ni `splash.png`. Si quieres los íconos personalizados:

1. Crea `assets/icon.png` (1024×1024) y `assets/adaptive-icon.png` (foreground).
2. Re-agrega los campos `icon`, `splash` y `android.adaptiveIcon.foregroundImage` a `app.json`.

Mientras tanto Expo usa el ícono por defecto y un splash sólido verde `#1B4332`.

---

## Paleta y diseño

Coincide 1:1 con `tokens.jsx` del prototipo: verde `#1B4332` (caja negocio), naranja `#F97316` (CTA anotar), amarillo `#FEF9C3` (ganancia del día), rojo/amarillo/verde para los niveles de score.
