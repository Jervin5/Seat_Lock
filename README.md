# SeatLock 3D Walkthrough - GitHub Pages

This is a **new static frontend** for SeatLock. It provides a Three.js 3D cinema with opening doors, clickable seats, a seated-eye camera, animated movie texture, and browser-local demo bookings. The original Node.js/SQLite backend remains unchanged.

## Install into existing repository

1. Copy this ZIP's `docs` folder into `D:\CADOpt\Praveen\seatlock\SeatLock\docs`, replacing the previous docs frontend only.
2. Run in Command Prompt from the repository root:

```cmd
git add docs
git commit -m "Add immersive 3D cinema walkthrough"
git pull --rebase origin main
git push origin main
```

3. GitHub Settings > Pages: main branch, /docs folder.
4. Wait for Actions > pages build and deployment, then visit https://jervin5.github.io/Seat_Lock/

## Local test

Run `python -m http.server 8000 --directory docs` from repository root and visit http://localhost:8000/ (requires internet to load the Three.js ES module).

## Important limitations

* The Three.js module is loaded from esm.sh. Internet access is needed.
* Bookings are stored in localStorage only. They are not shared across visitors; do not use this demo for real ticket sales.
* The viewing position is computed from seat coordinates, but the theatre geometry is illustrative, not a calibrated real auditorium.
* This ZIP does not modify server.mjs, package.json, or the SQLite database.
