# Changelog

## 0.1.4

- Fix: long device detail rows (e.g. the children count) wrap instead of getting clipped in the narrow floating drawer.
- Neighbors in the device detail pane can now be dragged straight onto the floorplan.

## 0.1.3

- Room tool now shows each wall's length while drawing, not just the final area.

## 0.1.2

- Fix: the device detail pane no longer scrolls horizontally and clips long rows (coordinator children count, IEEE address, …).

## 0.1.1

- Fix: the device detail pane no longer closes itself a few seconds after opening it for a device that hasn't been placed on the floorplan yet.

## 0.1.0

First public release.

- Floor plan editor: grid with snapping, walls, rooms, measuring, undo/redo, autosave, import and export.
- Several floors per building and several buildings per site, with a whole-site view where buildings can be shown, hidden and positioned.
- Background images with a calibrated scale.
- Wall and slab materials with editable attenuation.
- Zigbee2MQTT integration: devices, availability, link quality, battery and on-demand network map scans.
- Mesh view with inferred routes to the coordinator, hop counts, parents and children, and flags for devices missing from the last scan.
- Coverage estimate with a multi-wall model, calibration from real link quality, weak device and link lists, and router suggestions.
- Sidebar panel and Lovelace card with a visual editor. Light and dark themes, English and Spanish.
