# OCTOPUS Arm Contract

An arm is an independently operated application or service.

Registration payload:
```json
{"id":"chatmalik","name":"ChatMALIK","baseUrl":"https://example.invalid","capabilities":["chat","multilingual"]}
```

Rules:
- Use HTTPS endpoints in production.
- Keep arm credentials in server-side secret storage, never in this repository or browser code.
- Declare only capabilities the arm actually supports.
- New registrations start as `pending`; activation requires an explicit administrative process.
- Define authentication, request signing, timeouts, retries, rate limits, and data scopes before enabling live routing.
