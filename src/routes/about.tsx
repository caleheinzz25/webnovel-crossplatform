import { createFileRoute } from "@tanstack/solid-router";

export const Route = createFileRoute("/about")({
  component: AboutComponent,
});

function AboutComponent() {
  return (
    <div style={{ "max-width": "600px", margin: "2rem auto", "text-align": "left" }}>
      <h2>About This Project</h2>
      <p>
        Webnovel Crossplatform is built with Tauri v2, SolidJS, TanStack Router, and TanStack Query.
      </p>
      <ul>
        <li>
          <strong>@tanstack/solid-router:</strong> Fully type-safe client-side routing.
        </li>
        <li>
          <strong>@tanstack/solid-query:</strong> Async state management & caching.
        </li>
      </ul>
    </div>
  );
}
