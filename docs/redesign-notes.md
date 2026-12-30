# Redesign notes

This branch redesigns the site. The four pages, their addresses and all download links
are the same as before. There is still no build step and no library: plain HTML, CSS
and JavaScript.

## The idea

- **Home is about Giao, not about one project.** A tangled gold line straightens as you
  scroll through her own words. About, Financial projects and Research have the same weight.
- **Colours:** light grey and white pages with a deep lacquer red and a little gold. In every
  chart, ink = actual, gold = budget or dividend, vermilion = loss or gap.
- **Projects stay simple.** Every chart and every statement is also in the reports, and each
  part names the page it comes from. Do not add new findings here.
- Movement is switched off for visitors who ask their device for less of it.

## Where things are

| To change | Edit |
| --- | --- |
| Colours, fonts, spacing | `css/tokens.css` (the main colour is one block at the top) |
| Shared layout, Home, About, Research | `css/site.css`, `js/site.js` |
| Projects | texts in `projects.html`, look in `css/case.css`, charts in `js/case.js` |
| Chart data | `js/data/`, written by `tools/build_data.py` from the workbooks in `files/` |

After changing a css or js file, raise the number after `?v=` on every page.

**To add a project:** in `projects.html`, copy one button in the "Choose a project" row and one
`<div class="project">` block. A project works with text and files only; charts are optional.

## Where the charts come from

| Superstore | Source |
| --- | --- |
| Is the year on track? | Presentation, pages 3 and 5 |
| Why did profit move? | Presentation, pages 6 and 9 |
| Where is profit lost? | Presentation, page 7 |
| Where will the year end? | Presentation, pages 9 and 13 |
| What did I propose? | Presentation, page 8 |

| Inditex | Source |
| --- | --- |
| Does more profit mean more cash? | Report, Figure 2 and page 4 |
| Does the cash cover the dividend? | Report, Figure 8 and page 5 |
| Where does each €100 of sales go? | Report, Figure 4 |
| Is Inditex better than its peers? | Report, Table 3 and conclusion |
