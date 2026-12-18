# Design

The current homepage combines a fluorescent green field, a meadow photograph with an irregular black brush edge, and two black title stickers with white lettering. A translucent central panel contains energy and participant choices and a white Start button. The top-right chosen-card pack has a white background; Reset has a black background with white text and icon.

Artwork is preloaded before Start, while eligible adventures are selected only after Start. Eight fixed SVG sticker designs are assigned to the selected adventures. Initial entries begin one second farther along their path to shorten the empty interval. Subsequent arrivals retain irregular 350–900ms spacing, fixed angles and speeds of 60–92px/s. Browser Web Animations interpolate the downward travel. Objects recycle after clearing the bottom; there are no collisions or bouncing.

The meadow and falling stickers share a brush mask. Card details expand from the selected sticker into a native dialog. Motion pauses for an open dialog, hidden page or visible keyboard focus. Reset restores the setup without changing saved discoveries. Reduced motion shows selectable static artwork.

Opening a card previews its content. Choosing it and beginning exploration adds it to the chosen-card pack. Records, photos, settings, selected cards and drafts are stored locally in IndexedDB.

The previous machine, wheel and three homepage concepts remain as optional archived application views. Their code and assets are retained because they are still reachable through application URLs.

Chinese fonts and SVG artwork are bundled locally. Third-party font licenses are retained under public/fonts/.
