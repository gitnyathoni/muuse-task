## Task 1
Products considered “lost” defined as products whose last event is borrow and whose last activity occurred more than three months ago.

### Query:
```bash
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
```

### Result
![result of task 1](img/task1.png)


## Task 2
Borrowed products that have not yet been returned and whose users have an expired or soon-to-expire (within 30 days) payment method.

### Query
```bash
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
```

### Result
![result of task 2](img/task2.png)