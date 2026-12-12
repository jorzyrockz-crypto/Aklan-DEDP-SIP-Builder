# OOXML template patcher — implementation status

The first cell-level patcher is now implemented in `src/modules/documents/ooxmlTemplatePatcher.ts`.

- Resolves worksheet names through workbook relationships rather than assuming sheet-number mappings.
- Changes only existing cells explicitly supplied by the caller.
- Preserves cell style attributes and all untouched ZIP package entries.
- Writes strings as inline strings, avoiding shared-string table mutation.
- Rejects formula overwrites, absent cells, invalid addresses, non-finite numbers, and a master workbook that fails the 13-sheet / 13-drawing structural contract.
- Does not invent a coordinate map. A separately verified cell map is required for each field.

This patcher is not yet connected to the Document Studio export button. The production cell map must be extracted and reviewed against the actual master workbook, and the real workbook must be added as a binary fixture for integration tests. Do not advertise the exporter as complete until that validation passes.
