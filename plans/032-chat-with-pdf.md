# 032: Chat with a PDF (#443)

## Plan

1. Read the text of each page with pdf.js and cut it into passages of 90 words that never cross a page.
2. Embed passages and question with all-MiniLM-L6-v2 (English, 24 MB) or paraphrase-multilingual-MiniLM-L12-v2
   (Indonesian and others, 135 MB), both Apache-2.0.
3. Under a similarity of 0.3, answer "Not found in this PDF" and run no model.
4. Otherwise give the best three passages to Qwen3 (0.6B or 4B) or Chrome's built-in AI. The quotes and page
   numbers shown come from the search, so a model cannot invent them. Gemma is left out.
5. A file with next to no text is sent to Searchable PDF.

## Measured

2026-12-17, Chrome on an Apple Silicon Mac. A generated 20-page handbook, in English and in Indonesian, with
five questions whose page is known and three it does not answer. "Cited" means the right page is among the
quotes; "first" that it is the first one.

Search alone: the best score of an unanswerable question was 0.21 and the lowest right one 0.47.

| Set and model          | Right answers | Cited | First | Refused |
| ---------------------- | ------------- | ----- | ----- | ------- |
| English, Qwen3 0.6B    | 5/5           | 5/5   | 5/5   | 3/3     |
| Indonesian, Qwen3 0.6B | 4/5           | 5/5   | 3/5   | 3/3     |
| English, Qwen3 4B      | 5/5           | 5/5   | 5/5   | 3/3     |
| Indonesian, Qwen3 4B   | 5/5           | 5/5   | 3/5   | 3/3     |

The wrong answer gave the number of days that may be carried over instead of the days of leave. An earlier
prompt let the model reply "NOT FOUND"; Qwen3 0.6B did so for 8 of 10 answerable questions, so only the
search decides that now. Chrome's built-in AI was not available in the test browser and was not tried. Each
page of the test file is one short topic, which is easier than a real document. No competitor was compared.
