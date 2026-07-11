# Method security

Source: Spring Security reference — Method Security
(docs.spring.io/spring-security/reference/servlet/authorization/method-security.html).

## Enable the modern annotation

```java
@Configuration
@EnableMethodSecurity            // replaces @EnableGlobalMethodSecurity; @PreAuthorize is on by default
class MethodSecurityConfig { }
```

`@EnableGlobalMethodSecurity` and its `prePostEnabled = true` flag are deprecated/removed. `@EnableMethodSecurity`
enables `@PreAuthorize`/`@PostAuthorize` out of the box.

## `@PreAuthorize` for what URL rules cannot express

URL matchers authorize by path. Method security authorizes by the arguments and the domain — an owner
check, a tenant check, a role that depends on a parameter.

```java
@Service
class DocumentService {

    @PreAuthorize("hasRole('ADMIN')")
    public void purgeAll() { ... }

    // authorize on a method argument
    @PreAuthorize("#ownerId == authentication.name or hasRole('ADMIN')")
    public List<DocumentDto> listFor(String ownerId) { ... }

    // authorize on the returned object
    @PostAuthorize("returnObject.ownerId == authentication.name")
    public DocumentDto get(long id) { ... }
}
```

- `@PreAuthorize` runs **before** the method — use it whenever possible; it avoids doing work the caller
  is not allowed to trigger.
- `@PostAuthorize` runs **after**, with the result bound to `returnObject` — only when the decision
  needs the return value. It still executed the method, so never use it to gate a side effect.

## SpEL you will actually use

| Expression | Passes when |
|---|---|
| `hasRole('ADMIN')` | the principal has authority `ROLE_ADMIN` |
| `hasAuthority('SCOPE_read')` | the principal has authority `SCOPE_read` (e.g. a JWT scope) |
| `hasAnyRole('ADMIN','OPS')` | any of the listed roles |
| `#arg == authentication.name` | a method argument matches the authenticated username |
| `@beanName.check(#arg)` | a custom bean method returns true — for logic too complex for SpEL |

Put non-trivial rules in a bean (`@myAuthz.canEdit(#id)`) rather than growing a SpEL string no one can
read or test.

## Reading the principal

```java
@GetMapping("/me")
UserDto me(@AuthenticationPrincipal Jwt jwt) {          // resource server: the validated JWT
    return userService.byUsername(jwt.getSubject());
}
```

Inject `@AuthenticationPrincipal` rather than calling
`SecurityContextHolder.getContext().getAuthentication()` in business code — it is testable (see
`spring-testing`'s security helpers) and keeps the static context out of the service.

## Method security is defense in depth, not the only line

It complements URL rules; it does not replace them. A public controller method with no `@PreAuthorize`
and no URL rule is open. Deny by default at the chain (`filter-chain.md`) *and* annotate sensitive
service methods.
