import { useEffect, useState } from "react";
import { getUser, login, logout, oauthLogin, signup } from "@netlify/identity";

export default function Account() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const currentUser = await getUser();
        if (active) setUser(currentUser);
      } catch (error) {
        if (active) {
          setMessage(error.message || "Could not check your sign-in status.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    checkSession();

    return () => {
      active = false;
    };
  }, []);

  function switchMode() {
    setCreating(!creating);
    setPassword("");
    setConfirmPassword("");
    setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    if (creating && password !== confirmPassword) {
      setMessage("Your passwords don’t match. Please try again.");
      return;
    }

    setBusy(true);

    try {
      if (creating) {
        await signup(email.trim(), password);
        const currentUser = await getUser();
        setUser(currentUser);
        setCreating(false);

        if (!currentUser) {
          setMessage("Check your email to confirm your account, then sign in.");
        }
      } else {
        await login(email.trim(), password);
        setUser(await getUser());
      }

      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      setMessage(error.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setBusy(true);
    setMessage("");

    try {
      await oauthLogin("google");
    } catch (error) {
      setMessage(error.message || "Could not start Google sign-in.");
      setBusy(false);
    }
  }

  async function handleSignOut() {
    setBusy(true);
    setMessage("");

    try {
      await logout();
      setUser(null);
      setEmail("");
      setPassword("");
      setConfirmPassword("");
      setCreating(false);
      setMessage("You signed out.");
    } catch (error) {
      setMessage(error.message || "Could not sign out. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p className="app-loading">Checking your account…</p>;
  }

  if (user) {
    return (
      <section className="card">
        <h1>My account</h1>
        <p>Signed in as <strong>{user.email}</strong></p>

        <button
          type="button"
          className="button"
          onClick={handleSignOut}
          disabled={busy}
        >
          Sign out
        </button>

        {message && <p role="status">{message}</p>}
      </section>
    );
  }

  return (
    <section className="card">
      <h1>{creating ? "Create an account" : "Sign in"}</h1>

      <form onSubmit={handleSubmit}>
        <p>
          <label>
            Email<br />
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
        </p>

        <p>
          <label>
            Password<br />
            <input
              type="password"
              autoComplete={creating ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
        </p>

        {creating && (
          <p>
            <label>
              Confirm password<br />
              <input
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
              />
            </label>
          </p>
        )}

        <button
          type="submit"
          className="button button-primary"
          disabled={busy}
        >
          {creating ? "Create account" : "Sign in"}
        </button>
      </form>

      <p>or</p>

      <button
        type="button"
        className="button"
        onClick={handleGoogle}
        disabled={busy}
      >
        Continue with Google
      </button>

      <p>
        {creating ? "Already have an account?" : "New to Course Planner?"}{" "}
        <button
          type="button"
          className="button"
          onClick={switchMode}
          disabled={busy}
        >
          {creating ? "Sign in" : "Create an account"}
        </button>
      </p>

      {message && <p role="status">{message}</p>}
    </section>
  );
}