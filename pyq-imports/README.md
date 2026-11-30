# Official CUET UG English PYQ Import Folder

Place authentic NTA CUET (UG) English (Subject Code 101) files here or upload them directly through the **Admin -> Bulk PYQ Importer** page in the web app.

## Supported Import Formats

1. **Official NTA Question Paper / Candidate Response PDF + Optional NTA Final Answer Key PDF**
   - Downloaded from `nta.ac.in` -> Downloads / Archive or your candidate response sheet during NTA's answer-key window.
   - The backend extracts Question IDs, Question Text, Options, RC Passages, and matches Official Answer Keys by NTA Question ID.
2. **Structured JSON Array** (see `templates/pyq-import-template.json`)
3. **Structured CSV Sheet** (see `templates/pyq-import-template.csv`)

## Strict Authenticity Rule

- Every imported record MUST be `OFFICIAL_PYQ` or `VERIFIED_RECONSTRUCTED` with a valid `examYear` and `sourceReference`.
- Never import AI-generated, predicted, or unverified third-party questions into the Official PYQ bank.
