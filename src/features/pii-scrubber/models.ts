/** Name recognition models. Both were trained on English news (CoNLL-2003). */
export const NAME_MODELS = [
    {
        id: 'small',
        downloadId: 'pii-names-small',
        label: 'Small name model (DistilBERT)',
        repo: 'onnx-community/distilbert-NER-ONNX',
        revision: '3a19fe9404a4469d91aa3d551558a97f68872f67',
    },
    {
        id: 'large',
        downloadId: 'pii-names-large',
        label: 'Larger name model (BERT)',
        repo: 'Xenova/bert-base-NER',
        revision: '8e892123e8b7c2c0c2bd1dcb598b7d244c4e53aa',
    },
] as const;

export type NameModel = (typeof NAME_MODELS)[number];
