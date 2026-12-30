# Andresen Records

A vintage jazz record shop, built with Jekyll and hosted on GitHub Pages.

## Updating the shop
- **Records:** edit `_data/records.yml`. Every entry becomes a sleeve in the grid and gets its own detail view at `/#<title>-<catalog>`.
- **Photos:** put each record's photos in a folder named after its Discogs release ID, e.g. `assets/img/16974390/` for `https://www.discogs.com/release/16974390` (a second copy of the same release gets `16974390_2`). Number the files `1.jpg`, `2.jpg`, … and set `front_image` to the cover. The gallery automatically shows every photo in that folder in numeric order, so `other_images` is ignored and records can have any number of photos.
- **Shop name and contact info:** edit `_config.yml`.
- **Look:** `assets/css/style.css`. The colours and fonts are set at the top, in `:root`.

## Artists and timelines

`artists.html` is the `/artists/` page, with one banner per musician, made from the pages in `artists/`. It can be searched and sorted (`assets/js/artists.js`). Each timeline is made of:

- `artists/eric-dolphy.html`: the page itself (title, description, which files to use)
- `_data/timelines/eric-dolphy.yml`: all dates and texts. `shop:` links an item to a record in the shop.
- `_includes/dolphy-portrait.svg` and `_includes/dolphy-covers.svg`: the drawings
- `_includes/dolphy-more.svg`: the posters for the Live row and the covers for the With others row. An entry picks its drawing with `art:`
- `_includes/shared-covers/`: drawings used on more than one timeline, one file each, listed under `shared:` on every page that uses them
- `discogs:` on an album is the end of its Discogs address, e.g. `master/155855`

To add a musician, copy these four files, and change the names in the page file. `last_name`, `years` and `instrument` there are what the Artists page shows and sorts by. `palette:` in the page file picks a set of colours from "timeline palette" in `assets/css/style.css`.

## Preview locally

    jekyll serve      # then open http://localhost:4000
