# Meeting notes with Chrome's built-in AI

Issue #472.

1. Use the Prompt API, not the Summarizer: the notes need four fixed headings, which the Summarizer cannot be told to write. Offer it only when `LanguageModel.availability()` accepts the meeting language (en, es, ja, de, fr today; not Indonesian).
2. Add it next to the downloaded models and Ollama. When Chrome still has to fetch Gemini Nano, say so and let the user start it.
3. Credit Gemini Nano with Google's Generative AI Prohibited Uses Policy.

Not done: the quality gate comparison of Gemini Nano against the downloaded models on one transcript. It needs a Chrome that has the model.
