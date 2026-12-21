# BRB Nutrition Kiosk

An offline-first touch kiosk app that teaches children aged 3 to 6 to make healthier food choices.
It's built for the BRB Urban Program Centre, Delhi, by IIT Mandi iHub and HCi Foundation.

The stack is Electron, React, Tailwind CSS and SQLite (via `sql.js`, so there's no native build step).
The target is Ubuntu 24.04 in a restricted kiosk session.

## Run it

You need **Node.js 22.12 or newer**. Ubuntu 24.04's apt package is too old, and so is conda's Node.

### First-time setup on Ubuntu 24.04

```bash
sudo snap install node --classic --channel=24
export PATH=/snap/bin:$PATH   # add to ~/.bashrc if an older node comes first
npm install
npx install-electron          # fetches the Electron binary if npm install didn't
sudo chown root:root node_modules/electron/dist/chrome-sandbox
sudo chmod 4755 node_modules/electron/dist/chrome-sandbox
```

A `MESA-LOADER ... dri_gbm.so` warning at startup is harmless. If the window stays blank, run
`npx electron-vite dev -- --disable-gpu`.

### Commands

```bash
npm install
npm run dev        # development window with hot reload
npm run kiosk      # production build, full-screen kiosk mode (Alt+F4 to quit)
npm run dist:linux # AppImage + .deb in dist/
```

The packaged app always starts in full-screen kiosk mode.

## What's in this version (plan step 1: skeleton)

- **The seven-step session flow from the proposal, with no login.** The steps are Welcome, Choose
  language, Choose and play, Let's find out, Feedback, Real-world challenge, and Conclude.
- **Hindi and English.** The language screen shows both, because many children can't read yet.
  Every screen speaks its main line aloud, and a 🔊 button repeats it.
- **Gentle feedback.** A less healthy pick gets a hint and another try, never a "wrong" message.
- **Four modules,** each with one sample mission: Build My Thali, Know Your Food, Smart Snacking,
  and Quiz & Badges.
- **Idle reset.** After 45 s without a touch, the app shows "Still playing?". At 60 s it ends the
  session and returns to Welcome for the next child.
- **Anonymous local logging.** Each session gets a random id, a language and timestamps, plus
  events such as module start, answer, retry, completion and reward. The data lives in
  `brb-kiosk.sqlite` in the app's user-data folder (`~/.config/BRB Nutrition Kiosk/`).
  The app writes the file atomically, and on startup it closes any session that a power cut
  left open.
- **Kiosk hardening.** The app runs single-instance. It blocks navigation, new windows, zoom and
  all permission prompts, and it reloads itself if the page crashes or stops responding.

## Build My Thali (plan step 2)

This is the first full game (`screens/ThaliGame.jsx`, content in `content/thali.js`).
The thali has five bowls, one for each food group: grain, dal, vegetable, fruit and milk food.
The child taps a food, or drags it to the plate, and it lands in its group's bowl.

- **Sometimes foods** (chips, sweets, cold drink, biscuits) wiggle back to the tray. A gentle
  hint plays, and the bowls still to fill and their foods glow, to suggest a healthier swap.
- **A second food from a filled group** is sent back with the line "you already have a grain,
  try a different food".
- **Tapping a filled bowl** takes the food off, so the child can change their mind.
- **"My thali is ready"** appears once three bowls are filled. Filling all five gives a bigger
  celebration.
- **Logging:** each placement is stored as an `answer` event (food, group, accepted or why
  not). `module_complete` stores the plate's diversity (groups filled, foods, treats tried,
  same-group tries and removals). That's the "food-group diversity" indicator in the proposal.

## Know Your Food, Smart Snacking, Quiz & Badges (plan step 3)

These three modules share one game, `screens/RoundsGame.jsx`. Their content is in
`content/modules.js`.

- **Know Your Food:** where food comes from (milk, mango, carrot), then sugar and salt
  awareness. After the right pick, a "reveal" shows spoons of sugar or salt for each option.
- **Smart Snacking:** thirst (water), tiffin, a market pick, and an after-school snack.
- **Quiz & Badges:** 5 questions drawn at random each time from all modules, plus quiz-only
  ones (colourful plate, washing hands, playing outside).
- **Every round ends on the right answer.** A mistaken pick fades out with a gentle hint and
  the child tries again. Solved rounds drop an item into a 🧺 collection tray.
- **Badges:** each module awards one (Thali Star, Food Explorer, Smart Snacker, Quiz Champ).
  The end screen shows all four, and the ones earned light up. Stars count first-try answers.
- **Logging:** every tap is an `answer` event (round, option, correct, attempt number), which
  gives "decision accuracy" and "repeated attempts". `module_complete` stores first-try
  correct out of total.

## Content is a placeholder

All text, missions and emoji art in `src/renderer/src/content/` are placeholders. They're there
until BRB's nutrition experts validate the content and illustrations and audio are produced.
To change or add content, edit:

- `content/strings.js` for UI text per language
- `content/modules.js` for modules and missions

Any line can later carry an `audio` file for human voice recordings. Until then the app uses the
system text-to-speech voice, if the machine has one installed.

## Project layout

```
src/main/        Electron main process: window, kiosk lock-down, IPC, SQLite store (db.js)
src/preload/     The small, safe bridge the UI uses (window.kiosk)
src/renderer/    React UI: App.jsx (flow), screens/, components/, content/, lib/
```

## Next steps

2. ~~Build My Thali end to end~~ (done; recorded voice prompts still to come).
3. ~~Know Your Food, Smart Snacking, Quiz/Badges~~ (done). Next: the central server + web dashboard (analytics, content editor, kiosk sync), hosted with a cloud provider in India.
4. Kiosk packaging: auto-start in a locked Ubuntu session, power-loss recovery, and an optional sync API.
