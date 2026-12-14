# Novac payment functions

| Function | What it does |
|---|---|
| `novac-initiate` | Renter taps Pay. Creates a payment record and a Novac checkout link. |
| `novac-verify` | Renter returns. Asks Novac, then marks the booking `held`. |
| `novac-webhook` | Novac calls it (no login). Logs the event, asks Novac, then marks `held`. |

Setup and secrets: `../../SETUP.md`. Not yet tested with a real Novac test payment.
