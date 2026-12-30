# Redesign notes

This branch redesigns the site. The four pages, their addresses, the texts and all
download links are the same as before. There is still no build step and no library:
plain HTML, CSS and JavaScript.

## The idea

The look comes from Vietnamese lacquer: a deep brown-red ground with duck eggshell and a
little gold set into it. The pieces of eggshell are data. Each one on the home page is one
order line of the Superstore project.

- Colours do one job in every chart: ink = actual, gold = budget or benchmark, vermilion = loss.
- Headings are set in Vollkorn (made in Germany), text in Be Vietnam Pro (made in Vietnam).
  Both are free fonts and are stored in `fonts/`, so no visitor data goes to Google.
- Movement always explains something: orders sort themselves, cash flows, a tangled line
  finds its way. It is switched off for visitors who ask their device for less movement.

## Where things are

| To change | Edit |
| --- | --- |
| Colours, fonts, spacing | `css/tokens.css` |
| Shared layout, Home, About, Research | `css/site.css`, `js/site.js` |
| Case studies | `css/case.css`, `js/case.js`, texts in `projects.html` |
| The order-line picture | `js/field.js` |
| Chart data | `js/data/`, written by `tools/build_data.py` from the workbooks in `files/` |

After changing a css or js file, raise the number after `?v=` on every page.

## Where the numbers come from

Superstore, all from `files/superstore-fpa-model.xlsm`:

| On the page | Source |
| --- | --- |
| Months, budget, sales and margin effects | Financial_Performance, section 4 |
| Discount levels, order-line picture | Raw_Data, orders from 1 January to 30 September 2017 |
| Same product, two discounts | Business_Analysis, section C2 |
| Options, November and December | Presentation, page 8 |
| Outlook and stress test | Forecast, section 1; Scenarios_Sensitivity, sections 1 and 2 |
| Export rules | macro `ExportDashboardPDF` |

Inditex, all from `files/inditex-tables-and-charts.xlsx`: Table 1, Table 3, Table A1 and Figure 4.

## New cuts that are not in the reports

These use the same data but were calculated for this site. Check them before publishing.

1. **Exact discount levels.** At 20%, 765 order lines earned $19.7k. At 30%, 39 of 40 lost money.
2. **States.** 34 of 47 states never sold above 20% discount and earned $70.0k. The other 13
   lost $4.0k together, and all eight loss-making states are among them.
3. **Discounts follow a fixed pattern.** Within a state, every product group always has the same
   discount. This holds for all 533 state and product-group pairs with more than one order line,
   2014 to 2017. It suggests a price list, not single negotiations.
4. **Inditex, the €1.9bn swing.** Free cash flow after dividends went from +€1,318m to −€549m.
   €1,491m of the change is the larger dividend, €376m is weaker free cash flow.
5. **Inditex, 20 years.** Net cash of €10,958m divided by the FY2025 gap of €549m.
6. **Operating profit growth of the peers, FY2023 to FY2025.** Fast Retailing 48%, H&M 27%, Inditex 17%.
