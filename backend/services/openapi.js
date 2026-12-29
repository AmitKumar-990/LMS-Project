// Expose a Swagger-compatible contract for the main browser workflows.
export function contract() {
  const paths = {};
  function op(method, path, summary, fields = {}, auth = true) {
    const params = [...path.matchAll(/\{(\w+)\}/g)].map((m) => ({
      name: m[1],
      in: "path",
      required: true,
      schema: { type: "string" },
    }));
    const properties = Object.fromEntries(
      Object.entries(fields).map(([key, type]) => [
        key,
        type === "array" ? { type, items: { type: "string" } } : { type },
      ]),
    );
    paths[path] ??= {};
    paths[path][method] = {
      summary,
      parameters: params,
      security: auth ? [{ bearer: [] }] : [],
      responses: {
        "2XX": { description: "Successful request" },
        default: { description: "Error with message" },
      },
      ...(Object.keys(properties).length
        ? {
            requestBody: {
              content: {
                "application/json": { schema: { type: "object", properties } },
              },
            },
          }
        : {}),
    };
  }
  op(
    "post",
    "/auth/login",
    "Sign in",
    { email: "string", password: "string" },
    false,
  );
  op("get", "/course/all", "Find published courses", {}, false);
  paths["/course/all"].get.parameters = [
    "q",
    "category",
    "sort",
    "difficulty",
    "min",
    "max",
    "page",
  ].map((name) => ({ name, in: "query", schema: { type: "string" } }));
  op("get", "/course/{id}", "Course and permitted lessons", {}, false);
  op("get", "/learning/verify/{code}", "Verify a certificate", {}, false);
  for (const [path, title] of Object.entries({
    "auth/me": "Profile",
    workspace: "Account overview",
    "workspace/admin": "Administration",
    "workspace/course/{id}": "Course community",
    "learning/discover": "Study streak and recommendations",
    "learning/billing": "Membership and payout status",
    "analytics/instructor": "Instructor analytics",
    "payments/status/{id}": "Checkout status",
    "payments/invoice/{id}": "Invoice PDF link",
    "enrollments/my": "Library",
    "enrollments/progress/{id}": "Resume lesson",
    "wishlist/my": "Wishlist",
  }))
    op("get", "/" + path, title);
  op("put", "/enrollments/progress/{id}", "Update progress", {
    chapter: "string",
    position: "number",
    complete: "boolean",
  });
  op("post", "/learning/ask/{id}", "Ask the course tutor", {
    question: "string",
  });
  op(
    "post",
    "/payments/create-checkout-session",
    "Supply courseId with optional coupon, or courseIds for a bundle",
    { courseId: "string", courseIds: "array", coupon: "string" },
  );
  return {
    openapi: "3.0.3",
    info: { title: "Get-Skillz core API", version: "1.0.0" },
    servers: [{ url: "/api" }],
    components: {
      securitySchemes: {
        bearer: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
    },
    paths,
  };
}
