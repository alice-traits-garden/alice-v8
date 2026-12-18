# ALICE · prototype

Four surfaces on one origin, one character, one learner profile.

- `index.html` child (intake, session, safety gate)
- `teacher.html` teacher roster and child card
- `parent.html` parent summary
- `admin.html` deployment view
- `server.mjs` static files + API on one port

## Run

    node server.mjs              # local mode, no key, everything still works
    ALICE_MODEL_KEY=... node server.mjs   # live mode

Environment: `ALICE_MODEL_KEY` or `GEMINI_API_KEY` (model key), `ALICE_PASSCODE` (gate for teacher,
parent and admin; absent means those pages stay locked), `PORT` (default 8100),
`ALICE_DATA` (default ./data), `ALICE_ROOT` (default cwd).

Data on disk: `data/profile.json` (the child's learner profile), `data/safety.jsonl`
(safety events, append only).

## What is real

- The character: three.js + VRM, girl and boy models, CC0.
- The intake: a question tree built from five published methods, each cited in the app.
- The profile: built from the child's answers, saved on the server, merged not replaced.
- The safety gate: runs before anything else reads the child's words, locks the screen,
  records an event, and the teacher unlocks it.
- The mode label: read from the server, so the app says whether a model is connected.

## What is not real yet

- Live research per child: the endpoint exists, the key branch is untested.
- Audio: no speech engine.
- One child per deployment: the profile file holds one child, not a class.
