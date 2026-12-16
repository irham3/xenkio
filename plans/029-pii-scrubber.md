# 029: PII scrubber (#444)

## Plan

1. Find emails, phone numbers, IBANs, cards, NIK and NPWP with the rules Redact PDF already has, including its
   Luhn, IBAN and NIK checks.
2. Find names with an optional BERT model: DistilBERT (66 MB, Apache-2.0) or BERT (109 MB, MIT), both trained on
   English news.
3. Read PDFs with their text layer and scans and pictures with the existing OCR.
4. List every finding with a switch, and show the boxes on the page.
5. Export text with labels, or a new PDF or PNG made of page pictures with black boxes painted in.

## Measured

2026-12-17, Chrome on an Apple Silicon Mac. A synthetic sample of 20 lines in English and Indonesian with 33
personal items and distractors (a number failing Luhn, order and invoice numbers, place names, amounts).

| Run                | Precision | Recall  | Time  |
| ------------------ | --------- | ------- | ----- |
| Text, DistilBERT   | 27 / 30   | 27 / 33 | 1.3 s |
| Text, BERT         | 28 / 29   | 28 / 33 | 1.8 s |
| Text PDF, BERT     | 28 / 29   | 28 / 33 |       |
| PNG with OCR, BERT | 28 / 29   | 28 / 33 |       |

Every email, phone number, card, IBAN, NIK and NPWP was found (19 of 19). All misses were names: with BERT,
five Indonesian names in Indonesian sentences or form fields, so 9 of 14 names. Typing them into the extra
words box hid them.

The exported PDF has one page picture per page, no text and no author or producer; neither export showed a
hidden item to a second pass. Not tried on real documents, photos or rotated pages, and not compared with a
competitor's site.
