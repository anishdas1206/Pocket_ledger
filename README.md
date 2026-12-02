# Pocket Ledger

A personal finance tracker built with HTML, CSS and JavaScript. Log income and expenses, set monthly category budgets, and see where your money goes with charts. It runs entirely in the browser, with no server or sign-up.

**Live demo:** https://anishdas1206.github.io/pocket-ledger/

## Features

- Add and delete income and expense transactions
- Default categories (Food, Rent, Transport, Bills and more), plus custom ones through "Other…"
- Monthly balance summary with income, expenses and net total
- Monthly budget limits per category, with amber and red warnings near or over the limit
- Pie chart of the month's spending by category
- Bar graph of total expenses over the last 6 months
- Recurring monthly transactions (for rent, subscriptions and similar)
- CSV import and export for backup
- Black, green and blue interface that works on phones and desktops

## Technologies

- HTML5, CSS3 and vanilla JavaScript
- [Chart.js](https://www.chartjs.org/) for the charts
- `localStorage` for saving data in the browser

## Project structure

```
pocket-ledger/
├── index.html   # page structure
├── style.css    # theme and layout
├── app.js       # logic, storage and charts
└── README.md
```

## How to run

1. Download or clone this repository.
2. Open `index.html` in a browser, or use the VS Code **Live Server** extension.

An internet connection is needed the first time so the Chart.js library and fonts can load.

## How to use

1. Choose Expense or Income, enter an amount, pick a category and click **Add**.
2. To use a category that isn't listed, choose **Other…** and type its name.
3. Tick **Repeat monthly for 12 months** for regular payments such as rent.
4. Type a limit next to a category to set a monthly budget.
5. Use the month picker to look at other months.
6. Use **Show CSV** to copy a backup, and **Import pasted CSV** to restore it.

### CSV format

```
date,type,category,amount,note
2026-12-01,out,Food,12.50,Lunch
2026-12-01,in,Salary,1000.00,December pay
```

## Design notes

- Money is stored as integer cents to avoid floating-point rounding errors.
- User-entered text is escaped before it is displayed, to prevent HTML injection.
- Data stays in each browser, so entries on one device won't appear on another.

## Future improvements

- Backend and user accounts for syncing across devices
- Savings goals with progress tracking
- Multi-currency support
- Automatic category suggestions from the note text

## License

MIT
