## Short Summary

I analyzed the provided `product_events` and `user_events` datasets and designed SQL queries to solve the requested business cases.

I implemented queries to identify:

1. Products considered “lost” defined as products whose last event is borrow and whose last activity occurred more than three months ago.
2. Borrowed products that have not yet been returned and whose users have an expired or soon-to-expire (within 30 days) payment method.

After validating the results using the sample data, I built a Dockerized Node.js Express API that exposes two endpoints to execute these queries and return the results from PostgreSQL.

## [Queries and Results](results.md)

## What was built
- Two analytical SQL queries using PostgreSQL:
	- Lost products (last event = borrow + inactive for 3 months)
	- Risky borrowings (not returned + payment expired or expiring soon)
- A lightweight Node.js Express REST API with two endpoints:
	- `/reports/lost-products`
	- `/reports/borrowed-products`
- A Dockerized setup for the API, connecting to an existing PostgreSQL container via a shared Docker network.

## How it works
### Data processing approach

- Used window functions (ROW_NUMBER()) to identify:
	- the latest event per product
	- the latest payment method per user
- Parsed the meta.valid_until field (format MM/YY) into a real expiration date and normalized it to the end of the month.
- Defined clear business rules:
	- Not returned: last event = borrow
	- Lost: last event = borrow and last activity >= 3 months
- Risky payment: already expired or expiring within the next 30 days

### API design

- Each endpoint runs a single, isolated SQL query.
- The API uses the official pg driver and connection pooling.
- Configuration is handled via environment variables.
- The service is containerized with Docker and connects to PostgreSQL through a shared Docker network.

## Time Spent
- Requirement analysis & data review: ~20 minutes
- Running the Sample Docker project: ~10 minutes
- SQL design and validation: ~1 hours
- Express API development & Dockerization: ~40 minutes
- Documentation and final packaging: ~20 minutes

Total: 2.5 hours