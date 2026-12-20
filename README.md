# Anand's Engineering Portfolio

Static site: plain HTML, CSS and JavaScript. No build step. GitHub Pages serves the files as they are.

Live address once Pages is on: `https://anandpcaltech-cloud.github.io/Engineering_Portfolio/`

## Pages

| Page | File |
|---|---|
| Home | `index.html` |
| Resume | `resume.html` |
| COSMOS @ UCLA | `projects/cosmos-ucla.html` |
| Foothill Racing & SuperMileage 2025-26 | `projects/supermileage-2025-26.html` |
| Foothill Racing 2024-25 | `projects/supermileage-2024-25.html` |
| High School Projects | `projects/high-school.html` |
| Career and Education Goals | `goals.html` |
| Template for a new project | `projects/_template.html` |

## 1. Change text (iPad or iPhone, on github.com)

1. Open the repository on github.com and tap the page file (for example `projects/cosmos-ucla.html`).
2. Tap the pencil icon (Edit).
3. Find the text. Each block of writing sits between two comments:
   `<!-- EDIT: Chassis text -->` and `<!-- END EDIT -->`. Change words only inside those lines, and keep the `<p>` and `</p>` around each paragraph.
4. Tap **Commit changes**. The site updates after a minute or two.

You can also ask Claude: "In the COSMOS page, change the Launch paragraph to say ...".

## 2. Add an image

Every picture on the site already has a grey placeholder. To fill one:

1. Open the folder in `images/` for that page. Its `README.md` lists the exact filenames.
2. Tap **Add file, Upload files**, and choose your photo.
3. The file name must match exactly, for example `chassis-01.jpg`. Rename it before uploading if needed.
4. Commit. The placeholder is replaced with no other change.

Notes:
- Use `.jpg`. Lower-case names, no spaces.
- A photo around 1600 px wide is plenty. Very large originals slow the page down. `tools/optimize-images.sh` (run on a computer) shrinks them and removes location data; see below.
- Tap any picture on the live site to open the full-screen viewer. Swipe or use the arrow keys to move through that section's pictures.

### Shrinking originals (computer only)

Put full-size photos in `images-original/<folder>/<name>.jpg` (that folder is not uploaded to GitHub), then run:

```bash
tools/optimize-images.sh cosmos
```

It writes `images/cosmos/<name>.jpg` (1600 px wide) and `<name>@800.jpg` (800 px, used on phones), and strips EXIF location data. It needs ImageMagick (`convert` or `magick`); if that is missing it tries `npx sharp-cli`.

## 3. Add a new project

1. Copy `projects/_template.html` to `projects/your-project.html` (on github.com: open the template, tap the three dots, choose a way to copy the text, then **Add file, Create new file**).
2. Replace the title, the description line near the top, the heading and the text in each `EDIT` block. Delete sections you do not need.
3. Create `images/your-project/` by uploading a first image to that path, using the names in the template's `data-slot` attributes.
4. Add a card in `content/site.json` under `"cards"` (copy an existing one), and add the page to the menu list in each page's header if you want it in the menu.

## Contact details

The live Google Sites page lists none, so none are shown. To add them:

1. In `content/site.json`, fill in `contact.email` and `contact.linkedin`.
2. In the footer of each page, find the `TODO (Anand)` comment and add a list item such as
   `<li><a href="mailto:you@example.com">Email</a></li>`.

## What the files do

- `css/base.css`: colours, type, layout. `css/components.css`: header, menu, pills, image slots, viewer, cards.
- `js/render.js`: image placeholders and fade-in, the full-screen viewer, tap-to-play YouTube.
- `js/motion.js`: dark mode toggle, phone menu, section pills, fade-up on scroll, button effects. All of it switches off or shrinks when the device asks for reduced motion.
- `content/site.json`: image list, video IDs, report links, project cards, contact. It never holds body text; the page text lives in the HTML so it works with JavaScript off. If `site.json` cannot be loaded (for example when opening files straight from disk), the pages still work from their own HTML.
- `fonts/`: Montserrat and JetBrains Mono, self-hosted (licences included).
- Look: dark by default; the toggle in the header switches to light and remembers the choice. Colours and sizes are variables at the top of `css/base.css`.
- `404.html`: the page GitHub shows for a wrong address.

## Turn on GitHub Pages

1. On github.com open the repository, then **Settings**, **Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Choose branch `main` and folder `/ (root)`, then **Save**.
4. Wait a minute or two and open the address at the top of this file.

## Trying it on a computer

Open `index.html` directly, or from the repository folder run `python3 -m http.server` and visit `http://localhost:8000/`.

## Known limits

- Until every image file exists, the browser console shows a "404" line for each missing one. These are not script errors, and they stop as photos are added.
