const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../public/jmeet-core.js");

const ana = { name: "Ana", picture: "" };

test("sign-in machine allows every listed transition", () => {
    const { authTransition } = core;
    assert.deepEqual(authTransition({ status: "checking" }, { type: "ok", user: ana }), { status: "signedIn", user: ana });
    assert.deepEqual(authTransition({ status: "checking" }, { type: "unauthorized" }), { status: "signedOut" });
    assert.deepEqual(authTransition({ status: "checking" }, { type: "error" }), { status: "failed" });
    const signedIn = { status: "signedIn", user: ana };
    const ben = { name: "Ben", picture: "" };
    assert.deepEqual(authTransition(signedIn, { type: "ok", user: ben }), { status: "signedIn", user: ben });
    assert.deepEqual(authTransition(signedIn, { type: "unauthorized" }), { status: "signedOut" });
    assert.deepEqual(authTransition(signedIn, { type: "logout" }), { status: "signedOut" });
    assert.deepEqual(authTransition({ status: "failed" }, { type: "retry" }), { status: "checking" });
    const expired = { status: "expired", user: ana };
    assert.deepEqual(authTransition(signedIn, { type: "expired" }), expired);
    assert.deepEqual(authTransition(expired, { type: "ok", user: ana }), signedIn);
    assert.deepEqual(authTransition(expired, { type: "unauthorized" }), { status: "signedOut" });
    assert.deepEqual(authTransition(expired, { type: "logout" }), { status: "signedOut" });
});

test("sign-in machine rejects invalid transitions and empty profiles", () => {
    assert.throws(() => core.authTransition({ status: "signedOut" }, { type: "ok", user: ana }));
    assert.throws(() => core.authTransition({ status: "signedOut" }, { type: "logout" }));
    assert.throws(() => core.authTransition({ status: "signedIn", user: ana }, { type: "error" }));
    assert.throws(() => core.authTransition({ status: "checking" }, { type: "retry" }));
    assert.throws(() => core.authTransition({ status: "checking" }, { type: "expired" }));
    assert.throws(() => core.authTransition({ status: "expired", user: ana }, { type: "expired" }));
    assert.throws(() => core.authTransition({ status: "checking" }, { type: "ok", user: { name: "" } }));
});

test("call machine allows every listed transition", () => {
    const { CALL, callTransition } = core;
    assert.equal(callTransition(CALL.IDLE, "join"), CALL.JOINING);
    assert.equal(callTransition(CALL.JOINING, "connected"), CALL.IN_CALL);
    assert.equal(callTransition(CALL.JOINING, "end"), CALL.IDLE);
    assert.equal(callTransition(CALL.IN_CALL, "end"), CALL.IDLE);
    assert.equal(callTransition(CALL.IN_CALL, "lost"), CALL.RECONNECTING);
    assert.equal(callTransition(CALL.RECONNECTING, "connected"), CALL.IN_CALL);
    assert.equal(callTransition(CALL.RECONNECTING, "end"), CALL.IDLE);
});

test("call machine rejects invalid transitions", () => {
    assert.throws(() => core.callTransition(core.CALL.IDLE, "end"));
    assert.throws(() => core.callTransition(core.CALL.IN_CALL, "join"));
    assert.throws(() => core.callTransition(core.CALL.IDLE, "connected"));
    assert.throws(() => core.callTransition(core.CALL.JOINING, "lost"));
    assert.throws(() => core.callTransition(core.CALL.RECONNECTING, "lost"));
});

test("preview machine allows every listed transition", () => {
    const { PREVIEW, previewTransition } = core;
    assert.equal(previewTransition(PREVIEW.OFF, "start"), PREVIEW.STARTING);
    assert.equal(previewTransition(PREVIEW.STARTING, "ready"), PREVIEW.READY);
    assert.equal(previewTransition(PREVIEW.STARTING, "blocked"), PREVIEW.BLOCKED);
    assert.equal(previewTransition(PREVIEW.STARTING, "stop"), PREVIEW.OFF);
    assert.equal(previewTransition(PREVIEW.STARTING, "handOff"), PREVIEW.OFF);
    assert.equal(previewTransition(PREVIEW.READY, "stop"), PREVIEW.OFF);
    assert.equal(previewTransition(PREVIEW.READY, "handOff"), PREVIEW.OFF);
    assert.equal(previewTransition(PREVIEW.BLOCKED, "start"), PREVIEW.STARTING);
    assert.equal(previewTransition(PREVIEW.BLOCKED, "stop"), PREVIEW.OFF);
    assert.equal(previewTransition(PREVIEW.BLOCKED, "handOff"), PREVIEW.OFF);
});

test("preview machine rejects invalid transitions", () => {
    const { PREVIEW, previewTransition } = core;
    assert.throws(() => previewTransition(PREVIEW.OFF, "ready"));
    assert.throws(() => previewTransition(PREVIEW.OFF, "stop"));
    assert.throws(() => previewTransition(PREVIEW.READY, "start"));
    assert.throws(() => previewTransition(PREVIEW.READY, "blocked"));
});

test("reconnectDelay backs off, then gives up", () => {
    assert.deepEqual([0, 1, 2, 3, 4, 5].map(core.reconnectDelay), [1000, 2000, 4000, 8000, 15000, 15000]);
    assert.equal(core.reconnectDelay(6), null);
});

test("makeRoomCode makes abc-defg-hij codes", () => {
    assert.equal(core.makeRoomCode(() => 0), "aaa-aaaa-aaa");
    assert.equal(core.makeRoomCode((n) => n - 1), "zzz-zzzz-zzz");
    assert.ok(core.isRoomCode(core.makeRoomCode((n) => Math.floor(Math.random() * n))));
});

test("isRoomCode rejects other shapes", () => {
    for (const bad of ["", "abc-defg-hi", "ABC-DEFG-HIJ", "abc-defg-hij-", "abc_defg_hij", null, 42]) {
        assert.equal(core.isRoomCode(bad), false, String(bad));
    }
    assert.equal(core.isRoomCode("abc-defg-hij"), true);
});

test("normalizeRoomInput accepts pasted codes, hashes and invite links", () => {
    assert.equal(core.normalizeRoomInput(" ABC-DEFG-HIJ "), "abc-defg-hij");
    assert.equal(core.normalizeRoomInput("#abc-defg-hij"), "abc-defg-hij");
    assert.equal(core.normalizeRoomInput("https://x.trycloudflare.com/#abc-defg-hij"), "abc-defg-hij");
    assert.equal(core.normalizeRoomInput("hello"), "");
    assert.equal(core.normalizeRoomInput(null), "");
});

test("profileToUser reads Google and GitHub profiles", () => {
    assert.deepEqual(core.profileToUser({ name: "Ana Cruz", picture: "https://lh3.googleusercontent.com/a/x" }),
        { name: "Ana Cruz", picture: "https://lh3.googleusercontent.com/a/x" });
    assert.deepEqual(core.profileToUser({ login: "anacruz", name: null, avatar_url: "https://avatars.githubusercontent.com/u/1" }),
        { name: "anacruz", picture: "https://avatars.githubusercontent.com/u/1" });
    assert.deepEqual(core.profileToUser({ email: "a@b.c" }), { name: "a@b.c", picture: "" });
    assert.deepEqual(core.profileToUser(null), { name: "Participant", picture: "" });
});

test("profileToUser drops avatars from other hosts", () => {
    assert.equal(core.profileToUser({ name: "A", picture: "https://evil.example/x.png" }).picture, "");
});

test("isAllowedPicture only accepts Google and GitHub avatars over https", () => {
    assert.ok(core.isAllowedPicture("https://lh3.googleusercontent.com/a/x"));
    assert.ok(core.isAllowedPicture("https://avatars.githubusercontent.com/u/1?v=4"));
    assert.equal(core.isAllowedPicture("https://evil.example/avatars.githubusercontent.com"), false);
    assert.equal(core.isAllowedPicture("http://avatars.githubusercontent.com/u/1"), false);
    assert.equal(core.isAllowedPicture("not a url"), false);
});

test("initialOf gives an uppercase letter or ?", () => {
    assert.equal(core.initialOf(" ana"), "A");
    assert.equal(core.initialOf(""), "?");
    assert.equal(core.initialOf(null), "?");
});

test("gridColumns fits up to 8 tiles", () => {
    assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map(core.gridColumns), [1, 2, 2, 2, 3, 3, 3, 3]);
});

test("small signals pass through unsplit", () => {
    const data = { type: "candidate", candidate: { candidate: "x" } };
    assert.deepEqual(core.splitSignal(data, "c1", 3000), [data]);
});

test("big signals split into parts and join back in any order", () => {
    const data = { type: "offer", description: { type: "offer", sdp: "v=0\r\n".repeat(2000) } };
    const parts = core.splitSignal(data, "c1", 3000);
    assert.ok(parts.length > 1);
    assert.ok(parts.every(p => p.type === "chunk" && p.part.length <= 3000));
    const store = new Map();
    const shuffled = [...parts].reverse();
    const results = shuffled.map(p => core.collectChunk(store, 2, p));
    assert.deepEqual(results.slice(0, -1), Array(parts.length - 1).fill(null));
    assert.deepEqual(results.at(-1), data);
    assert.equal(store.size, 0);
});

test("collectChunk keeps senders apart and ignores bad parts", () => {
    const store = new Map();
    const [a0, a1] = core.splitSignal({ s: "x".repeat(50) }, "same", 40);
    assert.equal(core.collectChunk(store, 1, a0), null);
    assert.equal(core.collectChunk(store, 2, a1), null); // other sender, same cid
    assert.equal(core.collectChunk(store, 1, { cid: "z", i: 5, n: 2, part: "" }), null);
    assert.equal(core.collectChunk(store, 1, null), null);
    assert.deepEqual(core.collectChunk(store, 1, a1), { s: "x".repeat(50) });
});

test("parseTheme falls back to system", () => {
    assert.equal(core.parseTheme("light"), "light");
    assert.equal(core.parseTheme("dark"), "dark");
    for (const v of [null, "", "Dark", "system", "blue"]) assert.equal(core.parseTheme(v), "system");
});

test("signalChannel reads camera, screen and screen-reply tags", () => {
    assert.equal(core.signalChannel({ type: "offer" }), core.CHANNEL.CAMERA);
    assert.equal(core.signalChannel({ channel: "screen" }), core.CHANNEL.SCREEN);
    assert.equal(core.signalChannel({ channel: "screen-reply" }), core.CHANNEL.SCREEN_REPLY);
    for (const v of [null, "offer", 5, { channel: "camera" }, { channel: "other" }]) assert.equal(core.signalChannel(v), null);
});

test("withChannel tags screen signals and leaves camera ones untouched", () => {
    const data = { type: "offer" };
    assert.equal(core.withChannel(data, core.CHANNEL.CAMERA), data);
    assert.deepEqual(core.withChannel(data, core.CHANNEL.SCREEN), { type: "offer", channel: "screen" });
    assert.deepEqual(data, { type: "offer" });
    assert.equal(core.signalChannel(core.withChannel(data, core.CHANNEL.SCREEN_REPLY)), core.CHANNEL.SCREEN_REPLY);
});

test("shouldPing skips your own messages and an open, visible chat", () => {
    assert.equal(core.shouldPing({ mine: true, hidden: true, chatOpen: false }), false);
    assert.equal(core.shouldPing({ mine: false, hidden: false, chatOpen: true }), false);
    assert.equal(core.shouldPing({ mine: false, hidden: true, chatOpen: true }), true);
    assert.equal(core.shouldPing({ mine: false, hidden: false, chatOpen: false }), true);
});

test("presentingText names the shared surface or falls back", () => {
    assert.equal(core.presentingText("monitor"), "You're presenting your entire screen to this call");
    assert.equal(core.presentingText("window"), "You're presenting a window to this call");
    assert.equal(core.presentingText("browser"), "You're presenting a tab to this call");
    for (const v of [undefined, null, "", "toString", "application"]) assert.equal(core.presentingText(v), "You're presenting to this call");
});
