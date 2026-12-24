# White Flat Melissia

Στατικό site για το διαμέρισμα White Flat στα Μελίσσια (ελληνικά / English).

## Πώς αλλάζω τα στοιχεία

Τα βασικά (σύνδεσμος Airbnb, τηλέφωνο, email, WhatsApp, ΑΜΑ, βαθμολογία, φωτογραφίες) είναι στο `js/config.js`. Ό,τι μείνει κενό (`""`) κρύβεται.

Τα κείμενα είναι στο `index.html`: το ελληνικό μέσα στο στοιχείο, το αγγλικό δίπλα του στο `data-en`.

Οι φωτογραφίες είναι στον φάκελο `images/` και οι μικρές εκδοχές τους, με το ίδιο όνομα, στο `images/thumbs/`. Για νέα φωτογραφία χρειάζονται και τα δύο αρχεία και μία γραμμή στη λίστα `photos` στο `js/config.js`.

## Δημοσίευση (GitHub Pages)

Settings → Pages → Source: Deploy from a branch → `main` και `/ (root)`.

## Ημερολόγιο διαθεσιμότητας (Airbnb)

Το `.github/workflows/airbnb-calendar.yml` διαβάζει κάθε 3 ώρες το ημερολόγιο του Airbnb και γράφει το `data/availability.json` (μόνο ημερομηνίες). Ο σύνδεσμος iCal μπαίνει ως secret: Settings → Secrets and variables → Actions → `AIRBNB_ICAL_URL`. Χειροκίνητα: Actions → Calendar sync (Airbnb) → Run workflow.
