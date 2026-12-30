# Maya Mahdiya — Beyond the Track

A React + Vite portfolio concept built around an interactive track-and-field visual.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL shown in the terminal.

## Build

```bash
npm run build
npm run preview
```

## Important: add certificate folder links

Open `src/data.js` and replace the empty strings below with the real Google Drive folder URLs:

```js
certificates: {
  tech: 'PASTE_TECH_GOOGLE_DRIVE_FOLDER_URL',
  athlete: 'PASTE_ATHLETE_GOOGLE_DRIVE_FOLDER_URL'
}
```

The links are intentionally blank because the actual folder URLs have not been provided. No individual certificate files need to be uploaded to this website.

## Contact details

Contact links are centralized in `src/data.js`. Update them there if any profile URL changes.
