export interface MetadataField {
    key: string;
    label: string;
    type: 'text' | 'date';
}

/** Values by field key. Dates are ISO 8601 strings; an empty string means the field is absent. */
export type MetadataValues = Record<string, string>;

export interface DocumentMetadata {
    fields: MetadataField[];
    values: MetadataValues;
    /** Saving any change invalidates a digital signature. */
    signed: boolean;
}
