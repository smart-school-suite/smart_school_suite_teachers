# Notifications in SSS Teachers

**Status.** Everything in the app is written and tested without a phone
(section 13). Real delivery through FCM and APNs has **not** been tested yet:
that needs a native build on physical devices and the steps in section 14.

## 1. Architecture

| Part | Job |
|---|---|
| Laravel API | Creates, saves and targets every notification, then broadcasts and pushes it. The only source of truth. |
| Ably | Live delivery while the app is open, on the teacher's private channel. |
| Firebase Cloud Messaging (FCM) | Delivery to the phone when the app is in the background or closed. On iOS through APNs. |
| The app | Registers the phone, shows each notification once, updates its screens, opens the right one on a tap. |

```
Laravel ── saved row (id) ──► GET teacher/notifications
   ├── Ably  (payload.id) ─────────────┐
   └── FCM   (data.notification_id) ───┤ same id: shown once
                                       ▼
        services/push ──► PushNotificationsBridge ──► React Query, Redux, router
```

| File | What it does |
|---|---|
| `index.js` | Entry: sets the FCM background handler, then starts Expo Router |
| `services/push/pushService.js` | Permission, token, retries, duplicates, taps, sign-out |
| `services/push/tokenSync.js` | The token in the secure store, and sending it to the API |
| `services/push/deviceApi.js` | The API's device endpoints |
| `services/push/realtime.js` | The Ably connection |
| `services/push/payload.js` | One shape for FCM and Ably; which screen a tap opens |
| `services/push/dedupe.js` | Remembers what was already shown |
| `services/push/background.js` | FCM messages while the app is in the background |
| `services/push/firebase*.js`, `localNotifications*.js` | The native modules; the files without `.native` are empty versions for web |
| `components/PushNotificationsBridge.jsx` | Connects all this to the session, the data and navigation |
| `features/slices/notificationSlice.js` | Redux: this phone's push state, and a tapped notification's screen until it can open |
| `utils/notificationCache.js` | The list and unread count, updated at once and then refetched |
| `app/setting/account/Notifications.jsx` | Settings: whether this phone gets alerts, which topics, and a test notification |

The notifications themselves are in React Query, like all other data in this
app. Redux holds only what the API does not know; a second copy of the list
there would have to be kept in step.

## 2. Dependencies

| Package | Why |
|---|---|
| `expo-notifications` | Permission, Android channel, notifications the app shows itself, taps |
| `@react-native-firebase/app`, `/messaging` | The FCM token on **iOS** (expo-notifications gives an APNs token there, which the API does not accept), and FCM messages on both |
| `@ably/pubsub-device` | The live connection |
| `expo-device` | The phone's model, for the device list |
| `expo-build-properties` | `useFrameworks`, which Firebase needs on iOS |
| `expo-dev-client` | Development builds: Expo Go has no Firebase |

## 3. Firebase configuration

Both files are in the project root, were checked, and are used unchanged.

| | Android `google-services.json` | iOS `GoogleService-Info.plist` |
|---|---|---|
| Project | `smartschoolsuite-60e0b` | `smartschoolsuite-60e0b` |
| App | `com.schoolsmartsuite.teacher` | `com.schoolsmartsuite.teacher` |

The Android file also lists the students app; the build picks the entry by
package name. These are client files, not secrets. The Firebase **service
account** JSON is a secret and belongs only on the API server.

`firebase.json` sets the default Android channel (`sss-general`, the one the
API sends to) and stops Firebase from showing its own banner in the foreground.

## 4. Expo configuration

`app.json`: `googleServicesFile` for each platform and the plugins
`@react-native-firebase/app`, `@react-native-firebase/messaging`,
`expo-notifications` (icon, colour `#0EA7E9`, background mode) and
`expo-build-properties`. `app.config.js` only lets a build override the values
in section 12. `eas.json` has the profiles `development`, `preview` and
`production`. `android/` and `ios/` are generated and not committed.

## 5. Android

- Android 13+ asks for permission (`POST_NOTIFICATIONS`); older versions don't.
- Channel `sss-general`, high importance, created at start-up. After it exists
  on a phone only the user can change its sound and importance.
- Status bar icon: `assets/images/notification-icon.png` (white on transparent).
- The phone needs Google Play services.
- "Force stop" in the phone's settings blocks all push until the app is opened.

## 6. iOS

- `aps-environment` is `development` for local builds. `eas.json` sets it to
  `production` for `preview` and `production`.
- Background mode `remote-notification` is on, but iOS decides if and when it
  wakes an app. Nothing the teacher must see depends on it: the system shows
  the notification.
- Test on a real iPhone.

## 7. Registering a phone

1. The teacher signs in, or a saved session is restored.
2. The app reads the permission (it does not ask), gets the FCM token and sends
   it to `POST teacher/devices`.
3. While the phone still lets the app ask, its own prompt appears shortly
   after sign-in and at each start (iOS allows it once, Android twice). Android
   12 and older have no prompt: notifications are allowed at install. Later it
   is under Settings, Notifications, which also leads to the phone's settings.

It is sent again when the token, teacher or app version changes and at least
once a day. A failure is retried after 15 s, 1 min and 5 min, then when the app
is opened again. A token the API refuses is not retried. The token is kept in
the Keychain/Keystore.

**Signing out:** `POST teacher/devices/unregister` while the session still
works, then the logout, then the FCM token is deleted. If the phone is offline
the deletion is finished later, and the app itself shows nothing meanwhile.
A notification the *system* shows can still appear until the phone is online
again or the API has dropped the token.

## 8. Ably

`GET auth/ably-token` gives a one-hour, subscribe-only token; the app holds no
Ably key. One connection per signed-in teacher, on
`private:App.Models.Teacher.{id}`. It renews its token, reconnects, closes on
sign-out, and refetches the notifications after a gap.

## 9. By app state

| App | Shown by | On a tap |
|---|---|---|
| Open | The app, once, whichever of Ably or FCM is first | Opens the screen |
| In the background | The system | Opens the screen |
| Closed | The system | Starts the app, then opens the screen |
| Signed out | Nothing by the app | The screen is kept and opens after sign-in |

A new notification is added to the list and the bell at once and refetched two
seconds later, because the API saves and sends in separate jobs. Opening one
marks it as read. The kept screen lasts until the app is closed.

## 10. Payload contract

What the API sends today (`PushMessageFactory` in the API repo):

```json
{
  "notification": { "title": "…", "body": "…" },
  "data": { "notification_id": "uuid", "type": "availability_request", "category": "teaching" }
}
```

Ably carries the same notification flat, with the id as `id`. `data.route` is
followed only if it is a screen of this app; otherwise the type decides:

| Type contains | Opens |
|---|---|
| `election`, `candidacy`, `voting` | Notifications (no election screens in this app) |
| `availability`, `semester` | Semester |
| `resit_timetable` + `resit_exam_id` | That resit timetable, else Exams |
| `exam_timetable` + `exam_id` | That exam timetable, else Exams |
| `exam`, `resit`, `result` | Exams |
| `event` + `event_id` | That event, else Notifications |
| `subscription`, `renewal` | Settings |
| `specialty`, `course` | Courses |
| `timetable` | Schedule |
| `announcement`, anything else, nothing | Notifications |

A message without text, or with `data.silent = "true"`, only refreshes data.

## 11. Laravel support

**In place and used** (no backend change was made):

| Endpoint | For |
|---|---|
| `POST teacher/devices` | Register or update this phone's token |
| `POST teacher/devices/unregister` | Remove it |
| `GET teacher/notifications` | The list |
| `GET teacher/notifications/unread-count` | The bell |
| `POST teacher/notifications/mark-read` | Read some (`{ "ids": [] }`) |
| `POST teacher/notification/read` | Read all |
| `GET auth/ably-token` | Ably token |
| `POST teacher/notifications/test` | Send yourself a test |

**What the API sends.** Courses and specialties given or taken away, class,
exam and resit timetables (published or changed), semesters and requests for
preferred times, joining or leaving a school branch, announcements, events,
elections and the subscription. The full table is in the API's
`docs/notifications.md`, "Teacher notifications". Each carries a `route` of
this app (or a type and id the app opens the screen from) and
`school_branch_id`; a teacher in several schools also reads the branch's name
in the text. `php artisan push:diagnose --teacher=<id or e-mail> --send` tests
one teacher's phones from the server.

This needs the API version that added them to be deployed.

Election notifications still carry a students-app `route`, which this app
ignores: they open the notifications list.

## 12. Environment variables

App builds (all optional):

| Variable | Default |
|---|---|
| `EXPO_PUBLIC_API_URL` | The production API |
| `GOOGLE_SERVICES_JSON` | `./google-services.json` |
| `GOOGLE_SERVICE_INFO_PLIST` | `./GoogleService-Info.plist` |
| `APS_ENVIRONMENT` | `development`; set by `eas.json` |

API server: `FCM_ENABLED=true`, `FCM_PROJECT_ID=smartschoolsuite-60e0b`,
`FIREBASE_CREDENTIALS` (secret), `BROADCAST_CONNECTION=ably`, `ABLY_KEY`
(secret), and a queue worker on `push,default`.

## 13. Testing

`npm test` runs the unit tests and the push tests (Firebase, Ably and the phone
are simulated). Generated native projects can be inspected in a **copy** of the
project, since it rewrites `package.json`:

```bash
npx expo prebuild --no-install
```

On a real phone:

```bash
eas build --profile development --platform android
```

```bash
npx expo start --dev-client
```

Check on Android **and** iPhone:

- [ ] Sign in: the phone asks; allow; Settings, Notifications says "Allowed on this phone"
- [ ] Settings, Notifications, "Send a test notification": it arrives, also with the app in the background
- [ ] `POST teacher/notifications/test` with the app open: one banner, bell +1
- [ ] In the background: one notification; a tap opens the app
- [ ] Closed: one notification; a tap starts the app on the right screen
- [ ] Creating a semester: a tap opens Semester
- [ ] Refuse permission: the app works; Settings leads to the phone's settings
- [ ] Airplane mode on and off: the bell catches up
- [ ] Sign out: nothing arrives any more
- [ ] Sign in as another teacher: only their notifications arrive
- [ ] Reinstall and sign in: it works again

In development builds the console prints the FCM token, for the Firebase
console's "Send test message".

## 14. Still to do outside the code

- [ ] **Apple:** turn on Push Notifications for the App ID `com.schoolsmartsuite.teacher`
- [ ] **Firebase:** upload the APNs key (.p8) for the iOS app `com.schoolsmartsuite.teacher` (Project settings, Cloud Messaging). It is set per app, so the students app's does not count.
- [ ] **Firebase:** Cloud Messaging API (V1) enabled
- [ ] **Expo:** run `eas init` once; this app has no EAS project id yet
- [ ] **API server:** confirm section 12's variables and that the worker handles the `push` queue
- [ ] **Devices:** the checklist in section 13
- [ ] **API:** deployed with the teacher notifications of section 11
