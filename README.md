# Markdown Table Maker

Make Markdown tables for GitHub READMEs, docs and issues without counting pipes. Edit in a grid, paste from Excel or Google Sheets, convert CSV or HTML tables, and copy clean, aligned Markdown.

**Live demo:** https://itsmefaijas.github.io/markdown-table-maker/

## Features

- Grid editor: add and remove rows and columns, paste a block of cells straight into any cell
- Import Excel/Sheets paste (tabs), CSV (comma or semicolon), HTML `<table>`, or an existing Markdown table
- Column alignment (left, center, right) and numeric-aware sorting
- Transpose rows and columns
- Output: padded Markdown, compact Markdown, HTML or CSV, with a live preview
- Pipes and line breaks escaped correctly; wide characters and emoji padded by display width
- Remembers your last table on this device

## Use it in code

```js
const MDT = require('./mdtable.js');
MDT.toMarkdown({ rows: [['Item', 'Price'], ['Oil', '12.500']], align: ['', 'right'] });
MDT.fromText(excelPaste).table;   // grid from TSV/CSV/Markdown
```

## Run locally

Open `index.html`. Tests: `node --test`.

## License

MIT © Faijas Thacharakkal
