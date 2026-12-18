# ALICE prototype · package notes

## Before running

    sh fetch-models.sh     # pulls the two CC0 VRM characters (about 30 MB)

## Run

    node server.mjs                        # local mode, no key
    ALICE_MODEL_KEY=... node server.mjs    # live mode
    ALICE_PASSCODE=... node server.mjs     # unlocks teacher, parent, admin

## Pages

    /                 child surface (open)
    /teacher.html     teacher (passcode)
    /parent.html      parent (passcode)
    /admin.html       admin (passcode)

## Access

- `/` child surface, open.
- `/teacher.html`, `/parent.html`, `/admin.html` sit behind one shared passcode.
- Set `ALICE_PASSCODE` to turn the gate on. With no `ALICE_PASSCODE` those three
  pages render a locked notice instead of the page: they fail closed.
- The passcode is exchanged at `POST /api/login` and kept in an HttpOnly cookie.

## Data

- `data/profile.json` the child's learner profile, `data/safety.jsonl` safety events.
- State is held in the process and mirrored to disk with an atomic rename, so a
  host that wipes the disk mid-session does not break the demo: the next request
  rewrites the files from memory. On boot the process rehydrates from disk.

## Notes

- No build step. server.mjs is plain Node, no dependencies.
- The characters are CC0 VRM samples (Sendagaya Shino, Sakurada Fumiriya).
- Data lives in ./data: profile.json and safety.jsonl.
