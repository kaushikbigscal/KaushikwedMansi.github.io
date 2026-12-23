BACKGROUND MUSIC
================

Put your audio file here with this exact name:

    assets/music.mp3

Recommendations
---------------
- Format : MP3 (best mobile support), 96-128 kbps
- Length : 1-3 minutes (the page loops it automatically)
- Size   : keep under ~2 MB so it loads fast on mobile data
- Suits the theme: a soft shehnai / sitar / Ram bhajan instrumental.
- Make sure you have the right to use the track (royalty-free or licensed).

The music starts only after the visitor taps the temple doors on the opening
screen, and it fades in over about two seconds. Mobile browsers block
autoplay, so that first tap is required.

The round button at the bottom-right mutes / unmutes at any time.

If assets/music.mp3 is missing the page still works normally - the music
button simply stays in its muted state.

Current file: 32.8 s, 256 kbps, 1.0 MB. It loops seamlessly enough, but you
can halve the download with no audible loss for a background loop:

    ffmpeg -i assets/music.mp3 -b:a 128k -ac 2 assets/music-128.mp3


ARTWORK
=======

assets/img/*.webp  - Ramayan artwork extracted from the printed invitation
                     PDF (JASOLIYA PARIVAR (SARVO).pdf) and resized for the
                     web. Regenerate any time with:

                         python3 tools/build_assets.py "/path/to/card.pdf"

assets/img/*.svg   - hand-built decorations: carved door lattice (jali),
                     marigold toran, brass diya, kalash, lotus, mandala
                     watermark and the ornate gold corners.


ICONS
=====

favicon.ico                     16/32/48/64 px bundle - gold OM on a maroon
                                medallion (the artwork is unreadable that small)
assets/img/icon-16/32/48.png    same OM medallion for modern browsers
assets/img/icon-192.png         KM monogram in a gold-ringed maroon medallion
assets/img/icon-512.png         same, for Android home-screen install
assets/img/icon-maskable-512.png  same with 20% safe padding (Android masking)
assets/img/apple-touch-icon.png   180 px, iOS "Add to Home Screen"
assets/img/share.jpg            1200x630 WhatsApp / Facebook link preview
manifest.webmanifest            app name, colours and the icon list

Regenerate the icons and re-sharpen the monogram with:

    python3 tools/build_icons.py "/path/to/JASOLIYA PARIVAR (SARVO).pdf"
