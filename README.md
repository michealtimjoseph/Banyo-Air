# Banyo Air

Banyo Air is a functional capstone mobile prototype for monitoring and managing simulated restroom ventilation. It uses Expo SDK 58, React Native, TypeScript, Expo Router and AsyncStorage.

## Run in Expo Go

```bash
npm install
npx expo start
```

Open the QR code in a compatible Expo Go client, or press **w** to open the web version.

## Mock accounts

| Role | Email | Password |
| --- | --- | --- |
| Administrator | admin@banyoair.com | admin123 |
| Maintenance personnel | maintenance@banyoair.com | maint123 |

The login screen also has shortcuts to fill in the original demo credentials.

## Use-case diagram and role permissions

| Function | Administrator | Maintenance personnel |
| --- | --- | --- |
| Sign in, view environmental readings and history, monitor fan/device status, review alerts | Yes | Yes |
| Delete resolved alert history | Yes | Yes |
| Request a temporary manual ventilation boost | | Yes |
| Start or stop a manual ventilation boost directly | Yes | |
| Approve or reject boost requests | Yes | |
| View automatic and manual boost history | Yes | Yes |
| Delete finished boost history entries | Yes | |
| Manage user access and ventilation settings | Yes | |
| Send manual inspection requests and review their status | Yes | |
| Receive and acknowledge inspection requests | | Yes |
| Record maintenance actions, close inspection requests, and manage service records | | Yes |
| Delete maintenance history and inspection requests | Yes | Completed inspections and service records |

Both roles can use the prototype simulation controls. Requests, decisions and inspection history are saved locally. To demonstrate the handoff, sign out of one role and sign into the other on the same app installation.

## Demonstrate the prototype

1. Sign in using a mock account.
2. From Home, open **Simulation controls**.
3. Apply normal conditions, high humidity, elevated gas response, fan malfunction or device offline. Return to normal conditions to reconnect and clear active environmental issues under the default thresholds.
4. Watch the sensor cards refresh every five seconds while connected. When automatic ventilation is enabled, elevated temperature or humidity triggers 1,800 RPM ventilation, and gas/odor response at or above the configured threshold (60% by default) triggers an automatic 2,400 RPM boost. Automatic boost continues while the odor response remains above the threshold and ends when it drops below the threshold. A malfunction reports zero RPM despite an active fan command. Offline mode retains the last recorded sensor values.
5. Open **Ventilation boost** from Home. As maintenance personnel, submit a request with a reason. Sign in as administrator, approve the pending request, and observe the countdown and fan speed. The administrator can also reject requests or start a manual boost directly when no request is pending. The requester or administrator can cancel a pending request. The administrator controls active manual ventilation boosts. A manual boost uses a configured countdown; automatic boosting remains active after the countdown if odor response is still above the threshold. Administrators can delete finished automatic and manual boost records after confirming deletion.
6. Open **Alerts**, expand an alert to review and acknowledge it, and confirm deletion for resolved entries. Browse **History** and select a metric, time window and individual recorded point.
7. As administrator, open **Maintenance** and send a manual inspection request. Alternatively, request an inspection from an active alert. Sign in as maintenance personnel and open the notification badge on the Maintenance tab. Expand the inspection card to view its details, acknowledge the inspection, record and save the maintenance actions, and close the completed request.
8. As maintenance personnel, create, edit or delete standalone maintenance records. Restart the app to verify persistence of the requests, decisions, settings, records, session, recent readings and alerts.

Temperature uses degrees Celsius, humidity uses relative percent, gas is a simulated normalized sensor response from 0 to 100%, and fan speed uses RPM. The default thresholds are illustrative demo settings. History retains up to 24 hours of recorded readings. The prototype collects samples while the app is running.

Simulation rules live in `src/state/simulation.ts`. The role-based request and inspection transitions live in `src/state/operations.ts`. `src/state/store.tsx` manages app state, roles and AsyncStorage persistence. UI components and routes live in `src/features/` and `src/app/`.

## Checks

```bash
npx expo lint
npx tsc --noEmit
```
