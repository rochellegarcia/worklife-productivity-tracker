import { LoginForm } from "./login-form";

// Login page (spec F1). The form is a client component; the page itself is
// a server component, so it can be rendered with the same rules as /planner.
// Blocking route: no caching of the login page.
export const instant = false;

export default function LoginPage() {
  return <LoginForm />;
}
