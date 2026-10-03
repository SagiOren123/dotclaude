# Mockito (BDD) and AssertJ idioms

Source: Mockito & AssertJ docs. Adapted from the Apache-2.0 `spring-ai-community/spring-testing-skills`
(see package `NOTICE`).

## Static imports

```java
import static org.assertj.core.api.Assertions.*;
import static org.mockito.BDDMockito.*;     // given/willReturn — preferred over when/thenReturn
import static org.hamcrest.Matchers.*;      // only for MockMvc jsonPath, not AssertJ
```

## Stubbing with BDDMockito

```java
given(userRepository.findById(1L)).willReturn(Optional.of(user));
given(userRepository.findById(99L)).willThrow(new UserNotFoundException(99L));
given(idGenerator.next()).willAnswer(inv -> UUID.randomUUID().toString());

willDoNothing().given(emailService).sendWelcome(any(User.class));       // void method
willThrow(new MailException("down")).given(emailService).sendWelcome(any(User.class));
```

`given/willReturn` reads as arrange→act→assert. Classic `when/thenReturn` works too; be consistent.

## `@MockitoBean` / `@MockitoSpyBean` vs plain mocks

- Testing a **service in isolation** (no Spring context): plain Mockito — `@Mock` + `@InjectMocks` with
  `@ExtendWith(MockitoExtension.class)`, or just `new Service(mock(Repo.class))`.
- Replacing a bean **inside a Spring slice/context**: `@MockitoBean` (a mock) or `@MockitoSpyBean` (wraps
  the real bean). These are the Boot-4 replacements for `@MockBean`/`@SpyBean`.

## Argument matchers — all or nothing

```java
given(repo.save(any(User.class))).willReturn(saved);

// WRONG — one matcher, one literal → InvalidUseOfMatchersException
given(repo.findByEmailAndActive(eq("a@x.com"), true)).willReturn(Optional.of(user));
// RIGHT — wrap the literal too
given(repo.findByEmailAndActive(eq("a@x.com"), eq(true))).willReturn(Optional.of(user));
```

If any argument uses a matcher, all arguments must. This throws at runtime, not compile time.

## Verification with `then(...)`

```java
then(emailService).should().sendWelcome(any(User.class));   // exactly once
then(retry).should(times(3)).attempt(any());
then(emailService).should(never()).sendAlert(any());
```

Verify a call only when the call **is** the behavior under test (an email was sent). Verifying every
interaction couples the test to the implementation and breaks on harmless refactors.

## ArgumentCaptor — assert on what was passed

```java
@Captor ArgumentCaptor<EmailNotification> captor;

userService.register(new RegisterRequest("a@x.com", "Alice"));

then(emailService).should().send(captor.capture());
assertThat(captor.getValue().to()).isEqualTo("a@x.com");
```

## AssertJ

```java
assertThat(user.email()).isEqualTo("a@x.com");
assertThat(optional).isPresent().hasValue(expected);
assertThat(list).containsExactly("a", "b");                    // order matters
assertThat(list).containsExactlyInAnyOrder("b", "a");          // order does not
assertThat(users).extracting(User::email).contains("a@x.com");

// BigDecimal — ALWAYS isEqualByComparingTo (scale-aware); isEqualTo fails 9.99 vs 9.990
assertThat(price).isEqualByComparingTo("9.99");

// exceptions
assertThatThrownBy(() -> service.findById(99L))
    .isInstanceOf(UserNotFoundException.class)
    .hasMessageContaining("99");
```

`isEqualByComparingTo` for `BigDecimal` is the one everyone gets wrong: `new BigDecimal("9.99")` and
`new BigDecimal("9.990")` are `equals`-unequal but compare equal. Money assertions must compare.

## Strict stubbing

Mockito 5 defaults to strict stubbing: a stub that is never called fails the test with
`UnnecessaryStubbingException`. That is a feature — delete the dead stub, or if a stub is shared and
legitimately unused in one test, use `lenient().when(...)` for that stub only.
