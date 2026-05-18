# FinCoach — Guía de Desarrollo y Despliegue

## Stack

- **Framework:** React Native + Expo SDK 54
- **Navegación:** React Navigation v7
- **Estado:** Zustand
- **Voz:** expo-speech-recognition (reconocimiento nativo del dispositivo)
- **Build:** EAS Build (Expo Application Services)
- **Updates:** EAS Update (actualizaciones OTA sin reinstalar)

---

## Cuenta Expo

- **Usuario:** tokito1405
- **Proyecto:** https://expo.dev/accounts/tokito1405/projects/fincoach
- **Project ID:** 503cc302-902c-45af-bb41-413edfd575d6

---

## Comandos del día a día

### Ver la app en desarrollo (solo para pruebas rápidas sin voz)
```bash
npx expo start --clear
```
Escanear el QR con Expo Go. **Limitación:** la voz no funciona en Expo Go.

### Ver la app con voz funcionando (misma red WiFi)
```bash
npx expo start --clear
```
Escanear el QR con la app FinCoach instalada (APK de desarrollo).

### Ver la app con voz funcionando (redes distintas / datos móviles)
```bash
npx expo start --tunnel --clear
```

### Publicar actualización al servidor (sin necesitar la PC encendida)
```bash
eas update --branch development --message "descripción del cambio"
```
La app descarga la actualización automáticamente al abrirse.

---

## Builds

### APK de desarrollo (para probar con módulos nativos como la voz)
```bash
eas build --profile development --platform android
```
- Genera un APK instalable directamente en Android
- Permite conectarse al servidor local o usar EAS Update
- Build más reciente: https://expo.dev/accounts/tokito1405/projects/fincoach/builds/b37b05cd-c3ec-4c69-a233-1a3130a98a27

### APK de preview (para compartir con testers sin dev tools)
```bash
eas build --profile preview --platform android
```

### AAB de producción (para subir a Google Play Store)
```bash
eas build --profile production --platform android
eas submit --platform android
```

---

## Flujo recomendado

```
Editar código
     ↓
eas update --branch development --message "..."
     ↓
Abrir app en celular → se actualiza automáticamente
```

---

## Estructura del proyecto

```
src/
├── app/
│   └── navigation/       # RootNavigator, MainTabs
├── pages/
│   ├── onboarding/       # Onb1Page, Onb2Page, Onb3Page
│   ├── home/
│   ├── historial/
│   ├── score/
│   └── perfil/
├── features/
│   ├── register-transaction/
│   │   ├── model/
│   │   │   ├── store.ts
│   │   │   └── parseVoiceText.ts   # Parser español financiero
│   │   └── ui/
│   │       ├── VoiceModal.tsx      # Modal de voz (real) y foto
│   │       ├── RegisterFlow.tsx
│   │       └── ...
│   └── onboarding/
├── entities/
│   ├── user/             # Store de usuario y onboarding
│   ├── balance/
│   └── transaction/      # Tipos: venta, gasto, casa, mercadería
└── shared/
    ├── config/           # Tokens de diseño (FC.green, FC.red, etc.)
    └── ui/               # Button, TextInput, Icon
```

---

## Reconocimiento de voz

Usa `expo-speech-recognition` que llama al motor nativo del dispositivo:
- **Android:** Google Speech Recognition
- **iOS:** Apple Speech Framework

**No requiere API key.** El parser (`parseVoiceText.ts`) interpreta español peruano:

| Frase | Tipo detectado |
|---|---|
| "Vendí 25 soles" | Venta |
| "Gasté 15 en bolsas" | Gasto negocio |
| "Retiré 50 para la casa" | Retiro hogar |
| "Compré mercadería por 80" | Mercadería |

**Requisito:** Solo funciona en builds nativos (APK de desarrollo o producción), no en Expo Go.

---

## Permisos configurados

### Android (`app.json`)
```json
"permissions": ["android.permission.RECORD_AUDIO"]
```

### iOS (`app.json`)
```json
"NSSpeechRecognitionUsageDescription": "...",
"NSMicrophoneUsageDescription": "..."
```

---

## Notas importantes

- **Expo Go** solo sirve para pruebas visuales rápidas. Para probar la voz siempre usar el APK de desarrollo.
- El APK de desarrollo **no es para usuarios finales** — tiene herramientas de debug. Para testers usar el perfil `preview`.
- Cada vez que se cambie código nativo (plugins, permisos, dependencias nativas) hay que hacer un nuevo `eas build`. Para cambios solo de JavaScript, basta con `eas update`.
