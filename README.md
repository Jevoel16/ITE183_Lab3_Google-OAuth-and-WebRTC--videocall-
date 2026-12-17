<a id="top"></a>

<div align="center">

<img src="docs/images/logo.svg" alt="Jmeet logo" width="96" />

# Jmeet

Group video calls with chat in Meet-style rooms (up to 8 people), signed in with Google or GitHub, on a Bonezegei server.

[![CI](https://img.shields.io/github/actions/workflow/status/Jevoel16/ITE183_Lab3_Google-OAuth-and-WebRTC--videocall-/ci.yml?branch=main&label=CI&style=flat)](https://github.com/Jevoel16/ITE183_Lab3_Google-OAuth-and-WebRTC--videocall-/actions/workflows/ci.yml)
![Version](https://img.shields.io/badge/version-1.2.1-blue?style=flat)
![Platform](https://img.shields.io/badge/platform-Windows-0078d4?style=flat)
![Bonezegei](https://img.shields.io/badge/Bonezegei-1.3.4-6f42c1?style=flat)

</div>

<p align="center">
  <a href="#about">About</a> · <a href="#group-members">Group Members</a> · <a href="#setup">Setup</a> · <a href="#ui-redesign">UI Redesign</a> · <a href="#backend-changes">Backend Changes</a> · <a href="#terminal-output">Terminal Output</a> · <a href="#screenshots">Screenshots</a> · <a href="#architecture">Architecture</a>
</p>

---

## About

ITE183 Laboratory 3. Jmeet starts from the class starter repo [msuiit-ph/BSL_OAuth_and_WebRTC](https://github.com/msuiit-ph/BSL_OAuth_and_WebRTC): `app.bzg` signs people in with Google or GitHub (OAuth 2.0 authorization code flow), keeps the session in an `HttpOnly` cookie, serves the page and relays WebRTC signaling and chat over `/signal`. Audio and video go straight between browsers.

By default the app runs behind a Cloudflare quick tunnel: `app.bzg` listens on plain HTTP at `localhost:8002` behind a small proxy on 8001 (`scripts/tunnel-proxy.js`), and Cloudflare gives everyone an HTTPS `trycloudflare.com` address, so teammates can join from anywhere and both Google and GitHub sign-in work. Local HTTPS on port 443 with a self-signed certificate is still there as a fallback (`useTunnel = 0`).

On top of the starter we redesigned the whole client in the Jmeet look (Google Meet's palette, inverted for the Light theme), added an active-speaker ring, muted badges, screen sharing, a chat drawer, Meet-style rooms with invite links, and a heartbeat with automatic reconnect.

## Group Members

| Member | GitHub | Contributions |
|---|---|---|
| Jevoel Orbilla | [@Jevoel16](https://github.com/Jevoel16) | Bonezegei server, Cloudflare tunnel and proxy, Jmeet redesign, home screen and preview, state machines and tests, README and docs, PR reviews |
| Mark Leo Bagood | [@MirkoLouis](https://github.com/MirkoLouis) | Linux launcher (`npm run online:linux`), screen share in its own tile with full screen and reconnect, floating sign-in expired and presenting cards, chat ping |
| Chris Kibra | [@kibrachris](https://github.com/kibrachris) | Joining and reconnecting spinner, "new messages" button in the chat, Ctrl+D / Ctrl+E mic and camera shortcuts |
| Alsodais Manonguiring | [@orcaaa01](https://github.com/orcaaa01) | Tiles slide into place when people join or leave, a steadier speaking ring, theme fade, cleaner screen tiles when someone leaves |

## Setup

You need Windows, Bonezegei Scripting Language **v1.3.4** (Microsoft Store), [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) and a Google and a GitHub OAuth app. OpenSSL (comes with Git for Windows) is only needed for the local HTTPS fallback. Full steps, including the OAuth consoles, are in [docs/setup.md](docs/setup.md).

On Linux, use `npm run online:linux` instead (same tunnel and proxy as `npm run online`); see [Linux](docs/setup.md#linux) for the Bonezegei deb and why `npm run local:linux` can't sign in yet.

```bash
git clone https://github.com/Jevoel16/ITE183_Lab3_Google-OAuth-and-WebRTC--videocall-.git
cd ITE183_Lab3_Google-OAuth-and-WebRTC--videocall-
bzg install

# keys: copy the template, then fill in your own (config.bzg is gitignored)
cp config.example.bzg config.bzg

# online: Cloudflare quick tunnel, prints and copies https://<random>.trycloudflare.com
npm run online

# or local: https://localhost with a self-signed certificate in cert/
npm run local
```

`npm run online` writes the tunnel address into `config.bzg` and prints the two callbacks to add to the Google and GitHub apps. A quick tunnel gets a new address every time it starts, so add them each session. Ctrl+C stops the app and the tunnel together (see [docs/setup.md](docs/setup.md#3-run-behind-a-cloudflare-quick-tunnel)). For local HTTPS without a tunnel, see [Local HTTPS fallback](docs/setup.md#local-https-fallback).

`config.bzg`, `cert/`, `*.pem` and `*.key` are in [.gitignore](.gitignore), which was committed before any key or certificate existed, so none are in the history.

## UI Redesign

Everything is in [public/index.html](public/index.html), [public/style.css](public/style.css) and [public/jmeet-core.js](public/jmeet-core.js). The starter's element ids (`#login`, `#app`, `#videos`, `#local`, `#join`, `#leave`, `#video-toggle`, `#audio-toggle`, `#chat-log`, `#chat-form`, `#chat-input`, `#chat-send`, `#identity`, `#status`, `#logout`, `#session-status`, `#error`) are all kept.

**Login view.** A split layout: the sign-in card on the left, and on the right a still of the call grid built from the same tile styles the call uses. While `/api/me` is pending, `#session-status` shows the logo and "Checking your session...". If the check fails, `#error` turns into a banner with a Try again button.

**Home.** Signing in lands on a home screen, never straight in a call. New meeting makes a fresh room code and joins it; the field next to Join takes a code or a pasted invite link. An invite link (or the code you had before signing in) only fills the field, so joining is always your choice. Leaving a call, or a join that fails, comes back here with the reason. The top bar has your avatar and name, the theme picker and Log out.

On the left, home shows your own tile before you join, with mic and camera toggles, so you can check how you look and join muted or with the camera off. Turning the camera off stops it (the light goes out). When you join, the call takes over that same stream. If the browser blocks the camera and mic, a note under the tile says so and Join still works without them.

**Call view.** The header holds the logo, the room code (`abc-defg-hij`, also the URL hash) with a button that copies the invite link, the call status (`3 in the call`) and the theme picker. The grid sizes itself from the number of tiles:

```js
// 1 tile, 2x2 up to 4, then 3 wide (8 people = 3+3+2)
function gridColumns(n) {
    return n <= 1 ? 1 : n <= 4 ? 2 : 3;
}
```

Each tile has a name badge, a red mic-off badge, and the profile photo or initial when the camera is off. Every tile that is talking gets an accent ring, measured as the RMS level from a Web Audio analyser per stream. The ring turns on at 0.02 and only turns off below 0.012, so it doesn't flicker between words:

```js
const level = Math.sqrt(power / m.data.length);
const threshold = tile.classList.contains("speaking") ? 0.012 : 0.02;
tile.classList.toggle("speaking", !tile.classList.contains("audio-off") && level >= threshold);
```

When someone joins or leaves, the other tiles slide to their new places instead of jumping (skipped with reduced motion). A spinner shows while joining or reconnecting.

**Control bar.** Round mic and camera buttons turn red when off; Ctrl+D and Ctrl+E (⌘ on Mac) toggle them, as in Google Meet. Present adds your screen as its own tile next to your camera; viewers can make it full screen. The red Leave button goes back to home.

**Chat.** A side panel on desktop and a full-screen drawer on phones, in the same colors as the rest of the theme. The call fits the screen, so long chats scroll inside the panel. Your messages are accent bubbles on the right, others are grey bubbles on the left with their avatar. A dot on the chat button, a toast and a short ping show new messages while the panel is closed or the tab is hidden. If you scrolled up to read older messages, new ones don't pull you down: a "2 new messages ↓" button appears instead.

Sign-in and the call each run on one state machine in `jmeet-core.js`, listed in [docs/state-machines.md](docs/state-machines.md).

## Backend Changes

`app.bzg` is the starter's file with five additions:

1. It serves `/style.css`, `/jmeet-core.js`, and `public/404.html` for unknown paths.
2. A `media` message relays mic and camera state to everyone else. BSL's `parseJSON` turns `true` into a number, so the state travels as `1` or `0`:

```js
} else if (kind == "media") {
    var audio = profileField(incoming, "audio");
    var video = profileField(incoming, "video");
    if (audio.type == "number" && video.type == "number" && (audio == 0 || audio == 1) && (video == 0 || video == 1)) {
        var update = stringifyJSON({kind: "media", from: clientId, audio: audio, video: video});
        // sent to every other participant
```

3. Rooms. A socket has to send `{kind: "join", room, key}` first, and every relay loop goes through `sendToRoom()`. BSL's `regex` has no character classes, so the code is checked by hand:

```js
function isRoomCode(room) {
    if (room.type != "string" || room.size != 12) {
        return false;
    }
    for (var i = 0; i < 12; i = i + 1) {
        var ch = substr(room, i, 1);
        if (i == 3 || i == 8) {
            if (ch != "-") {
                return false;
            }
        } else if (!isLetter(ch)) {
            return false;
        }
    }
    return true;
}
```

4. One slot per browser tab. `key` is a random id the tab keeps in `sessionStorage`. Through the tunnel a dropped socket can stay half-open, so without this a user who reconnects shows up twice. The join drops any older slot with the same key:

```js
for (var k = 0; k < maxParticipants; k = k + 1) {
    if (k != clientId && participantKeys[k] == key) {
        removePeer(k);
        server.close(k);
    }
}
```

5. None on the server for big offers: the browser splits any signal over 3000 characters into numbered `chunk` parts and joins them back, because the native `http.dll` has failed on large WebSocket frames before.

## Terminal Output

<!-- Paste your own output here after updating to v1.3.4 -->

```text
> bonezegei --version
Bonezegei Script Interpreter v1.3.4

> bzg install
Reading dependencies from package.json...
 Installed  'http' for arch=x86

> bzg run
Listening on http://localhost:8002 behind tunnel-proxy on 8001
Open https://<random>.trycloudflare.com
```

## Screenshots

| Login | Signed in with Google | Signed in with GitHub |
|---|---|---|
| ![Login screen](docs/images/login.png) | ![Call view after Google sign-in](docs/images/google-signed-in.png) | ![Call view after GitHub sign-in](docs/images/github-signed-in.png) |

| Two accounts in one call (Google and GitHub), with the join notices in the chat |
|---|
| ![Jevoel Orbilla and Sprucetrap tiles side by side, "2 in the call", chat showing both joins](docs/images/group-call.png) |

| Presenting: the screen gets its own tile next to the camera tile |
|---|
| ![Camera tile on the left, "Mark Leo Bagood is presenting" screen tile on the right](docs/images/screen-share.png) |

## Architecture

```mermaid
flowchart LR
  A[Browser A] -->|HTTPS page, /api/me, wss /signal| CF[Cloudflare quick tunnel]
  B[Browser B] -->|HTTPS page, /api/me, wss /signal| CF
  CF -->|cloudflared, plain HTTP| PX[tunnel-proxy :8001]
  PX -->|Sec-WebSocket-Key fixed| APP[app.bzg :8002]
  APP -->|code exchange, profile| G[Google OAuth]
  APP -->|code exchange, profile| GH[GitHub OAuth]
  A <-->|WebRTC audio and video| B
  A -.->|STUN| S[stun.l.google.com]
  B -.-> S
```

Routes, messages and the sign-in flow are in [docs/architecture.md](docs/architecture.md). Tests: [docs/testing.md](docs/testing.md). Problems: [docs/troubleshooting.md](docs/troubleshooting.md).

<p align="right"><a href="#top">Back to top</a></p>
