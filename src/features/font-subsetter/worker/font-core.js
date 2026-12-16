// HarfBuzz subsetting through its C API, apart from the worker so it can be tested in Node.
(function (scope) {
    const MEMORY_MODE_WRITABLE = 2;
    const SETS = { unicode: 1, nameId: 4, nameLanguage: 5 };
    /** Also keep name records of the old Macintosh platform. */
    const FLAG_NAME_LEGACY = 0x8;

    /** `hb` is the exports of harfbuzz-subset.wasm; returns a font holding only `codepoints`. */
    function subsetFont(hb, font, codepoints) {
        const pointer = hb.malloc(font.length);
        if (!pointer) throw new Error('This font is too large for the memory of this tab.');
        new Uint8Array(hb.memory.buffer).set(font, pointer);
        const blob = hb.hb_blob_create(pointer, font.length, MEMORY_MODE_WRITABLE, 0, 0);
        const face = hb.hb_face_create(blob, 0);
        hb.hb_blob_destroy(blob);
        const input = hb.hb_subset_input_create_or_fail();
        let subset = 0;
        let result = 0;
        try {
            const unicode = hb.hb_subset_input_unicode_set(input);
            for (const codepoint of codepoints) hb.hb_set_add(unicode, codepoint);
            // Every name record stays: HarfBuzz would otherwise drop copyright holders' licence text
            for (const which of [SETS.nameId, SETS.nameLanguage]) {
                const set = hb.hb_subset_input_set(input, which);
                hb.hb_set_clear(set);
                hb.hb_set_invert(set);
            }
            hb.hb_subset_input_set_flags(input, hb.hb_subset_input_get_flags(input) | FLAG_NAME_LEGACY);
            subset = hb.hb_subset_or_fail(face, input);
            if (!subset) throw new Error('This font could not be subset. It may be damaged.');
            result = hb.hb_face_reference_blob(subset);
            const data = hb.hb_blob_get_data(result, 0);
            const length = hb.hb_blob_get_length(result);
            return new Uint8Array(hb.memory.buffer).slice(data, data + length);
        } finally {
            if (result) hb.hb_blob_destroy(result);
            if (subset) hb.hb_face_destroy(subset);
            hb.hb_subset_input_destroy(input);
            hb.hb_face_destroy(face);
            hb.free(pointer);
        }
    }

    scope.subsetFont = subsetFont;
})(globalThis);
