# Istrit Payter

Responsive browser fighting game for Android phones/tablets and desktop browsers.

## Run

```bash
npm install
ADMIN_PASSWORD='your-long-random-password' npm start
```

Open `http://localhost:8080/` on desktop or on an Android device connected to the same network using the computer's LAN address. The game is responsive, supports keyboard/gamepad and touch/pointer controls, and includes a landscape PWA manifest for Android installation.

## Admin editor

Open `/adminsecretwow.html`. The password is read only from the server environment variable `ADMIN_PASSWORD` (or `ADMIN_SECRET_PASSWORD`); it is not embedded in the HTML or sent to the game client. The editor can update the JSON configuration in `data/admin-config.json`, including title/theme, touch settings, control scale/opacity, characters, and custom data.

For production, use HTTPS and a long random password. The admin session is kept in browser session storage and expires on the server after eight hours.

## Desktop controls

Player 1 uses W/A/S/D plus T/Y/G/H, P, and O. Player 2 uses the arrow keys plus J/K/N/M, Enter, and Right Shift. USB/Bluetooth gamepads are also supported.
