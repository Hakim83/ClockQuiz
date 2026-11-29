# Clock Quiz · كم الساعة؟

A small SolidJS app that helps children practise reading the time, in English and Arabic.

- A random 12-hour time is shown on an analog clock (default) or a digital clock.
- The child types the time and presses **Check**: green border and ✓ if right, red border and ✗ if wrong.
- After a right answer, the app waits 3 seconds and shows a new time.
- The round button in the top-left corner switches English / Arabic (the page switches to right-to-left).

## Accepted answers (examples for 10:45)

| English | Arabic |
| --- | --- |
| quarter to 11, a quarter to eleven, fifteen to eleven | الحادية عشرة إلا الربع، حداشر إلا ربع |
| ten forty five, ten forty-five | عشرة وخمسة وأربعين، 10 و خمسة واربعين |
| 10:45, 10.45, 10 45, 22:45 | ١٠:٤٥، ١٠ و ٤٥ |

Also understood: o'clock, half past, half ten, "ten oh five", past/after/to/till/before;
Standard and Egyptian Arabic: الحادية عشرة والنصف، والثلث، ونص، وربع، وتلت، إلا تلت، ونص إلا خمسة، ونص وخمسة،
diacritics, أ/إ/ا and ة/ه spelling variants, and Arabic-Indic digits.

All the answer logic is in `src/timeParser.js` (`isCorrect(text, h, m)`); tests are in `tests/`.

## Settings

In `src/App.jsx`:
- `NEXT_DELAY_MS` – wait after a correct answer (3000 ms).
- `MINUTE_STEP` – minutes are multiples of 5; set it to 1 for harder questions.

## Run locally

```bash
npm install
npm run dev     # open the printed URL; add --host to try it on your phone
npm test        # answer-checker tests
npm run build   # production build in dist/
```

## Publish on GitHub Pages

1. Create a GitHub repository and push this folder to its `main` branch.
2. In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Each push to `main` runs `.github/workflows/deploy.yml` (tests, build, deploy).
   The site appears at `https://<your-user>.github.io/<repo-name>/`.

## Voice answers

Tap 🎤 in the text box and say the time. It uses the browser's built-in speech recognition
(`en-US` or `ar-EG`, following the language button), checks all of the recogniser's guesses,
and shows what it heard in the text box. It works in Chrome, Edge, Android and Safari on iOS
(Firefox has no speech recognition, so the button is hidden there). It needs HTTPS, which
GitHub Pages provides, or `localhost`. Chrome sends the audio to Google's speech service.
Code: `src/speech.js`.
