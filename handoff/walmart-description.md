**This is a practice dataset of 2,000 supermarket invoices from January to March 2019, set up for SQL and Excel sales analysis.** "Walmart" is only the name of the practice scenario. The invoices describe three supermarket branches in Myanmar and are not Walmart data.

## Files

| File | What it holds |
|---|---|
| walmart-supermarket-sales-data.csv | 2,000 invoices, 17 columns |
| walmart-sales-sql-practice-questions.md | 31 practice questions on products, sales and customers |
| walmart-sales-sql-solution-queries.sql | SQL Server script that builds the table and answers them. Try the questions first |

## Where the data comes from

- Rows 1 to 1,000 come from the public **Supermarket Sales** sample that has been shared widely on Kaggle ([one public copy](https://www.kaggle.com/datasets/faresashraf1001/supermarket-sales)). In this version the quantities, tax and totals were changed and some payment methods were left blank.
- Rows 1,001 to 2,000 are additional synthetic invoices in the same format.

[Arjun Gupta (Arjun Analyst)](https://arjunguptadataanalyst.github.io/), a data analyst in New Delhi, India, put this version together for his SQL Server case study. Credit for the original sample belongs to its publisher.

## Quick facts

| | |
|---|---|
| Invoices | 2,000 rows, 17 columns, no duplicates |
| Period | 1 January to 30 March 2019 |
| Branches | A (Yangon), B (Mandalay), C (Naypyitaw) |
| Units sold | 201,387 |
| Invoice total | 14,274,826.67 including 5% tax. The file does not state a currency |

## Questions to start with

The questions file has all 31. These four go a step further:

1. Which product line sells the most, and does the answer change between units and sales value?
2. How do you rank product lines inside each branch with `DENSE_RANK`?
3. How do members and normal customers differ in average invoice value?
4. Which hours and weekdays are busiest in each city?

Answer to the first one: sports and travel leads on units (36,099 against 35,998), but food and beverages leads on invoice value (2,653,773.18 against 2,631,389.72).

## Limits to know before you use it

- `cogs` and `gross income` were not recalculated when the quantities changed, so they **do not match** `Quantity` × `Unit price`. Use `Quantity`, `Tax 5%` and `Total`, which agree with each other in every row.
- `Payment` is blank in 701 rows. The other values are Cash and Credit card.
- `gross margin percentage` is the same in every row (4.76%), so it tells you nothing about margins.
- Dates are in DD-MM-YYYY format.

## Common questions

**Is this real Walmart data?** No. It is not affiliated with or endorsed by Walmart.

**Can I use it?** Yes, for learning and portfolio projects. Please credit the public Supermarket Sales sample for the first 1,000 rows, and Arjun Gupta (Arjun Analyst) for this version.

## Read the solution

- SQL case study with queries: https://arjunguptadataanalyst.github.io/walmart-sql.html
- GitHub project: https://github.com/arjunguptadataanalyst/walmart-sales-sql
- All SQL case studies: https://arjunguptadataanalyst.github.io/sql-case-studies.html
- Portfolio: https://arjunguptadataanalyst.github.io/
