# TODAY IS YOUR SPECIAL DAY ✨

An interactive, cinematic, mobile-first 8-scene birthday surprise web experience dedicated to **Smruti**, created by **Tanuss** (**TanussXCoder**).

## Project Structure

```text
SMRUTI-BIRTHDAY/
├── index.html
├── css/
│   ├── style.css
│   ├── animations.css
│   └── responsive.css
├── js/
│   ├── vendor/
│   │   ├── three.min.js
│   │   └── gsap.min.js
│   ├── audio.js
│   ├── animations.js
│   ├── gallery.js
│   ├── scenes.js
│   └── main.js
├── assets/
│   ├── photos/
│   └── music/
└── README.md
```

## Adding the Complete Birthday Song

Place your complete MP3 file at:

`assets/music/birthday_song.mp3`

> Note: The originally uploaded file (`Gehra_Hua_[_Slowed_&_Reverb_]_-_Lyrical_Video_Dhurandhar_Arijit_Singh_Lyricssayss.mp3.crdownload`) was an incomplete browser partial download (`147,456` bytes, truncated at `9.12` seconds), so please export/save the finished MP3 to `assets/music/birthday_song.mp3`.

## Local Preview

Run any static HTTP server from this folder:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080`.

## Free Hosting on GitHub Pages

1. Create a new public repository on GitHub (for example, `today-is-your-special-day`).
2. Upload the entire contents of the `SMRUTI-BIRTHDAY` folder (`index.html`, `css/`, `js/`, `assets/`, `README.md`) to the root of the `main` branch.
3. Ensure `assets/music/birthday_song.mp3` is included inside `assets/music/`.
4. Open **Settings → Pages** in your GitHub repository.
5. Under **Build and deployment → Source**, choose **Deploy from a branch**, select **Branch: `main`** and folder **`/ (root)`**, then click **Save**.
6. Wait 1–2 minutes and copy the public `https://<username>.github.io/<repo-name>/` URL to share on WhatsApp.
