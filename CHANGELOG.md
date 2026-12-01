# Changelog

## 0.3.0

- Precise snapping: points always land on the grid, a wall snaps where it crosses a grid line, and drawing locks to horizontal/vertical instead of 15° steps. "Grid" and "Objects" snapping toggles, the grid is drawn at the snap step, and an x, y readout shows while drawing. Devices and furniture snap their center to the grid.
- A straight wall's exact length can be typed in the inspector.
- Clean wall joins: corners are mitered and T-junctions are trimmed to the other wall's face instead of overlapping.
- Half walls: walls can have a height. Zigbee signal passes over a half wall when the path runs above its top, and half walls are drawn translucent.
- Doors: choose the hinge side and which side the door opens to; double-click a door to flip it.
- Free text labels with a new Text tool (T), with size and rotation.
- Dragging any part of a multi-selection moves all of it, devices included. One handle rotates any selection, rooms included, plus ±90° buttons in the inspector.
- New Devices and Measurements layers. Measurements show wall lengths, half-wall heights, room areas and the area of regions enclosed by walls; double-click such a region with the Room tool to turn it into a room.
- Notices, messages and the tool hint no longer overlap, and the "no link data" notice can be dismissed.
- Lovelace card: new `devices` and `measurements` layers (set `layers_version: 2` when listing layers).

## 0.2.0

- Room labels can be dragged anywhere inside their room; double-click puts a label back at its automatic spot.
- Background images can be cropped without changing the uploaded file, and the image stays in place so walls stay aligned.
- Ghost floor: show another floor's outline underneath the current one to line floors up.
- Doors are real openings in a wall, with material, width and swing direction. They can be slid along the wall, and Zigbee signal passes through the opening.
- Furniture: chair, table, sofa, bed, firepit and a generic item. Items can be moved, rotated, resized and renamed.
- Curved walls and room edges: drag the ◆ handle in the middle of an edge. Room area and Zigbee coverage follow the curve.
- Sloped roofs per room (flat, single slope or gable) with heights and ridge direction, plus skylights. Roofs are a 2D annotation and don't change Zigbee coverage.
- Dropping a device from the device list onto the plan keeps the list open, so several devices can be placed in a row.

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
