# API versioning and OpenAPI

Source: Spring Framework 7 MVC reference — API Versioning
(docs.spring.io/spring-framework/reference/web/webmvc-versioning.html); springdoc-openapi
(springdoc.org).

## Use the built-in strategy, not forked controllers

Spring Framework 7 added first-class API versioning to Spring MVC. Configure one resolution strategy,
then declare a `version` on the mappings that need it. Do not copy a controller to `/v2/` by hand.

```java
@Configuration
class WebConfig implements WebMvcConfigurer {

    @Override
    public void configureApiVersioning(ApiVersionConfigurer configurer) {
        configurer.useRequestHeader("X-API-Version")   // or usePathSegment(int) /
                  .addSupportedVersions("1.0", "1.1")   // useQueryParam(String) /
                  .setVersionRequired(false)            // useMediaTypeParameter(...)
                  .setDefaultVersion("1.0");
    }
}
```

Resolution strategies (pick one): `useRequestHeader`, `usePathSegment`, `useQueryParam`,
`useMediaTypeParameter`. A header or media-type version keeps URLs stable; a path segment is the most
visible. Header is the common default.

Declare the version on the mapping with the `version` attribute:

```java
@GetMapping(path = "/users", version = "1.0")
List<UserV1> usersV1() { ... }

@GetMapping(path = "/users", version = "1.1")
List<UserV1_1> usersV1_1() { ... }
```

- An unsupported version → `InvalidApiVersionException` (400). A required-but-absent version →
  `MissingApiVersionException` (400). Handle both in the advice as `ProblemDetail` if you want a
  consistent body.
- Deprecate a version with `StandardApiVersionDeprecationHandler`: it emits `Deprecation`, `Sunset`
  (RFC 8594), and `Link` (RFC 9745) headers rather than breaking the client.

## Design notes

- Version the API, not every endpoint. Most mappings stay unversioned; add a `version` only where the
  contract actually changed.
- A version is a promise you must keep until sunset. Prefer additive, backward-compatible changes
  (new optional field) over a new version whenever you can.

## OpenAPI

Spring Boot does not generate OpenAPI itself. Add **springdoc-openapi** (use the release that matches
your Boot 4.x line) for the `/v3/api-docs` document and Swagger UI:

```xml
<dependency>
  <groupId>org.springdoc</groupId>
  <artifactId>springdoc-openapi-starter-webmvc-ui</artifactId>
  <version><!-- the springdoc release compatible with your Spring Boot 4.x --></version>
</dependency>
```

- The document is generated from your controllers, DTO records, and Bean Validation annotations —
  `@NotBlank`, `@Size`, `@Positive` all surface as schema constraints. Accurate DTOs mean an accurate
  spec for free.
- Refine with `@Operation`, `@Schema`, and `@Parameter` only where the generated text is unclear.
- Treat the generated spec as an artifact: diff it in review so a breaking change to the contract is
  visible before release.
