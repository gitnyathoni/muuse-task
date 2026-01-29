require("dotenv").config();
const express = require("express");
const pool = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;

/*
	Task 1
	All the products that have been lost. Lost means that the last event for the product was with evt_type = borrow and last activity was at least 3 months ago.
*/
app.get("/reports/lost-products", async (req, res) => {
	try {
    const sql = `
      SELECT
        t.product_id,
        t.user_id,
        t.evt_date AS last_activity,
        t.location
      FROM (
        SELECT 
          pe.*,
          ROW_NUMBER() OVER (
            PARTITION BY pe.product_id
            ORDER BY pe.evt_date DESC
          ) rn
        FROM product_events pe
      ) t
      WHERE t.rn = 1
        AND t.evt_type = 'borrow'
        AND t.evt_date <= NOW() - INTERVAL '3 months'
      ORDER BY t.product_id;
    `;

    const { rows } = await pool.query(sql);
    res.json({ count: rows.length, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

/*
	Task 2
 	All the borrow products that are not yet returned but the user payment method will expire in the next 30 days or is already expired.
*/
app.get("/reports/borrowed-products", async (req, res) => {
  try {
    const sql = `
      SELECT
        lpe.product_id,
        lpe.user_id,
        lpe.evt_date AS last_borrow_date,
        pp.expiry_date
      FROM (
        SELECT 
          pe.*,
          ROW_NUMBER() OVER (
            PARTITION BY pe.product_id
            ORDER BY pe.evt_date DESC
          ) rn
        FROM product_events pe
      ) lpe
      JOIN (
        SELECT
          user_id,
          (date_trunc(
            'month',
            to_date((meta::jsonb)->>'valid_until', 'MM/YY')
          ) + INTERVAL '1 month - 1 day')::date AS expiry_date
        FROM (
          SELECT
            ue.*,
            ROW_NUMBER() OVER (
              PARTITION BY ue.user_id
              ORDER BY ue.evt_date DESC
            ) rn
          FROM user_events ue
          WHERE ue.evt_type = 'add-payment-method'
        ) x
        WHERE rn = 1
      ) pp
      ON pp.user_id = lpe.user_id
      WHERE lpe.rn = 1
        AND lpe.evt_type = 'borrow'
        AND pp.expiry_date <= CURRENT_DATE + INTERVAL '30 days'
      ORDER BY lpe.product_id;
    `;

    const { rows } = await pool.query(sql);
    res.json({ count: rows.length, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

app.listen(PORT, () => {
  console.log(`API running on port ${PORT}`);
});