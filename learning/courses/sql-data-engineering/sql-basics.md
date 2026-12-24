---
title: "SQL basics: SELECT, WHERE, GROUP BY"
summary: SQL lets you ask a database questions in near-plain English. Pick columns with SELECT, filter rows with WHERE, summarise with GROUP BY, and sort with ORDER BY. The database works out the fastest way to answer.
---

## The table we will use

A food delivery app's `orders` table:

| order_id | city | restaurant | amount | placed_at |
|---|---|---|---|---|
| 1 | Hyderabad | Paradise | 450 | 2026-12-20 13:05 |
| 2 | Bengaluru | Meghana | 380 | 2026-12-20 13:20 |
| 3 | Hyderabad | Shah Ghouse | 520 | 2026-12-20 20:10 |
| 4 | Hyderabad | Paradise | 300 | 2026-12-21 12:45 |
| 5 | Chennai | Saravana | 210 | 2026-12-21 19:30 |
| 6 | Bengaluru | Meghana | 640 | 2026-12-21 21:00 |

(Example data, made up for this lesson.)

---

## SELECT and WHERE

```sql
-- every Hyderabad order over 400, newest first
SELECT order_id, restaurant, amount
FROM orders
WHERE city = 'Hyderabad' AND amount > 400
ORDER BY placed_at DESC;
```

| order_id | restaurant | amount |
|---|---|---|
| 3 | Shah Ghouse | 520 |
| 1 | Paradise | 450 |

You say **what** you want, not **how** to find it. The database's query planner decides whether to scan the table or use an index.

---

## GROUP BY: one row per group

```flow
{"title":"How GROUP BY works","w":720,"h":230,"nodes":[
 {"id":"rows","label":"6 order rows","x":90,"y":115,"w":130},
 {"id":"hyd","label":"Hyderabad: 450, 520, 300","x":340,"y":40,"w":200},
 {"id":"blr","label":"Bengaluru: 380, 640","x":340,"y":115,"w":200},
 {"id":"che","label":"Chennai: 210","x":340,"y":190,"w":200},
 {"id":"out","label":"One row per city: count and total","x":600,"y":115,"w":180,"h":64}],
 "edges":[["rows","hyd"],["rows","blr"],["rows","che"],["hyd","out"],["blr","out"],["che","out"]],
 "steps":[
 {"text":"Start with all the rows that pass WHERE.","on":["rows"]},
 {"text":"GROUP BY city puts rows with the same city in the same bucket.","on":["hyd","blr","che"],"edges":["rows-hyd","rows-blr","rows-che"]},
 {"text":"Aggregate functions like COUNT and SUM squash each bucket into one row.","on":["out"],"edges":["hyd-out","blr-out","che-out"]}]}
```

```sql
SELECT city, COUNT(*) AS orders, SUM(amount) AS revenue
FROM orders
GROUP BY city
HAVING COUNT(*) >= 2          -- filter groups (WHERE filters rows)
ORDER BY revenue DESC;
```

| city | orders | revenue |
|---|---|---|
| Hyderabad | 3 | 1270 |
| Bengaluru | 2 | 1020 |

---

## The order SQL really runs in

You write `SELECT ... FROM ... WHERE ... GROUP BY ... HAVING ... ORDER BY ... LIMIT`, but the database thinks in this order:

1. **FROM:** which table(s)
2. **WHERE:** keep matching rows
3. **GROUP BY:** make buckets
4. **HAVING:** keep matching buckets
5. **SELECT:** compute the output columns
6. **ORDER BY:** sort
7. **LIMIT:** keep the first few

That is why you cannot use a SELECT alias inside WHERE in most databases: WHERE runs first.

---

## In the real world

:::real Facebook: SQL over petabytes
Facebook built Hive so analysts could write SQL over data stored on huge Hadoop clusters, and later Presto (now Trino and PrestoDB) for fast interactive SQL over the same data. Both started there because thousands of employees already knew SQL. (From Facebook's published papers and engineering posts.)
:::

:::real Google: BigQuery
Google's internal Dremel system, described in a 2010 paper, answered SQL-like queries over trillions of rows in seconds. It became the engine behind Google BigQuery, where a GROUP BY like the one above can run over billions of rows. (From Google's public Dremel paper.)
:::

---

## Practice problem

Using the `orders` table, write a query for the restaurants with total sales above 600, showing the restaurant, number of orders and average order value, highest total first. What does it return?

:::answer Show the worked answer
```sql
SELECT restaurant,
       COUNT(*)            AS orders,
       AVG(amount)         AS avg_order,
       SUM(amount)         AS total
FROM orders
GROUP BY restaurant
HAVING SUM(amount) > 600
ORDER BY total DESC;
```

Totals: Meghana 380 + 640 = 1020, Paradise 450 + 300 = 750, Shah Ghouse 520, Saravana 210.

| restaurant | orders | avg_order | total |
|---|---|---|---|
| Meghana | 2 | 510 | 1020 |
| Paradise | 2 | 375 | 750 |

The filter on total sales uses **HAVING**, because it applies to groups after summing, not to single rows.
:::

---

## Sources

- [PostgreSQL tutorial: queries, aggregates and GROUP BY (PostgreSQL docs)](https://www.postgresql.org/docs/current/tutorial-agg.html)
- [Dremel: Interactive Analysis of Web-Scale Datasets (Google Research, 2010)](https://research.google/pubs/dremel-interactive-analysis-of-web-scale-datasets/)
- [Hive: A Warehousing Solution Over a Map-Reduce Framework (VLDB 2009, PDF)](https://www.vldb.org/pvldb/vol2/vldb09-938.pdf)
- [Presto: SQL on Everything (ICDE 2019, Facebook)](https://trino.io/paper.html)
