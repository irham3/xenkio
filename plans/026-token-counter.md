# 026: LLM token counter (#445)

## Decision

Six tokenizers that run in a worker: OpenAI o200k_base and cl100k_base through js-tiktoken, and Qwen3,
DeepSeek R1, Phi-4 and Mistral Nemo through the transformers.js already in the repo. The Hugging Face files are
downloaded with a button and pinned to a revision. Llama and Gemma are left out because their tokenizer files
come under their makers' own terms.

## Measured (2026-12-16)

One 203-character sample (English, Indonesian, Greek, Russian, Chinese, Japanese, emoji, code and a
special-token string), counted in Chrome and with the Python `tiktoken` and `tokenizers` libraries on the
same pinned files.

| Tokenizer    | This tool | Reference |
| ------------ | --------- | --------- |
| o200k_base   | 64        | 64        |
| cl100k_base  | 81        | 81        |
| Qwen3        | 70        | 70        |
| DeepSeek R1  | 67        | 67        |
| Phi-4        | 78        | 78        |
| Mistral Nemo | 78        | 78        |

Not compared with a competitor's site; the reference libraries are the stronger check for a counter.
