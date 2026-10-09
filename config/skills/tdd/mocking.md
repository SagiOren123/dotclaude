# When to Mock

Mock at **system boundaries** only:

- External APIs (payment, email, etc.)
- Databases (sometimes - prefer test DB)
- Time/randomness
- File system (sometimes)

Don't mock:

- Your own classes/modules
- Internal collaborators
- Anything you control

At a boundary you don't own, mock your own adapter's role, not the vendor's type, and test the adapter against the real API in a few focused integration tests.

## Doubles smells

| Smell | Look for | Fix |
|---|---|---|
| Mocked value | A mock of a value object or non-interface type; a mock returning a mock | Create the real value |
| Clever stub | Conditional logic in a stub, mirroring the business rule | A dumb stub per case |
| Unverified fake | A hand-written fake of a real system | Run the same contract tests against the fake and the real system |
| Overspecified interactions | Business rules hidden in mock verification, call counts, call order | Verify one interaction per mock; order only when order matters. Stubs answer queries; expectations are for commands with side effects |

## Designing for Mockability

At system boundaries, design interfaces that are easy to mock:

**1. Use dependency injection**

Pass external dependencies in rather than creating them internally:

```typescript
// Easy to mock
function processPayment(order, paymentClient) {
  return paymentClient.charge(order.total);
}

// Hard to mock
function processPayment(order) {
  const client = new StripeClient(process.env.STRIPE_KEY);
  return client.charge(order.total);
}
```

**2. Prefer SDK-style interfaces over generic fetchers**

Create specific functions for each external operation instead of one generic function with conditional logic:

```typescript
// GOOD: Each function is independently mockable
const api = {
  getUser: (id) => fetch(`/users/${id}`),
  getOrders: (userId) => fetch(`/users/${userId}/orders`),
  createOrder: (data) => fetch('/orders', { method: 'POST', body: data }),
};

// BAD: Mocking requires conditional logic inside the mock
const api = {
  fetch: (endpoint, options) => fetch(endpoint, options),
};
```

The SDK approach means:
- Each mock returns one specific shape
- No conditional logic in test setup
- Easier to see which endpoints a test exercises
- Type safety per endpoint
