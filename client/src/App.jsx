import { useState, useEffect } from "react";
import {
  useUser,
  useAuth,
  SignedIn,
  SignedOut,
  SignInButton,
  UserButton,
} from "@clerk/clerk-react";
import AdminPanel from "./components/AdminPanel";
import "./index.css";

function App() {
  const [count, setCount] = useState(0);
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);
  const { isSignedIn, user } = useUser() || {};
  const { getToken } = useAuth();

  useEffect(() => {
    setError(null);
    setProfile(null);
    if (!isSignedIn || !user) return;

    const fetchProfile = async () => {
      try {
        const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:4000";
        let token = null;

        try {
          // Try getting a session token (no template) — this avoids template-specific 404s
          token = await getToken();
          console.log("Clerk token acquired");
        } catch (tErr) {
          console.warn("getToken() failed:", tErr?.message || tErr);
          // optional fallback: try a known template name only if you created it in Clerk
          // try { token = await getToken({ template: "standard" }); } catch(e) { /* ignore */ }
        }

        const headers = { "Content-Type": "application/json" };
        if (token) headers.Authorization = `Bearer ${token}`;

        const res = await fetch(`${apiUrl}/me`, {
          method: "GET",
          headers,
        });

        const text = await res.text();
        console.log("/me response status:", res.status, "body:", text);

        if (!res.ok) {
          // If server returned 401 and we didn't send token, try fallback upsert
          setError(`Failed to fetch profile: ${res.status} ${text}`);
          return;
        }

        const data = JSON.parse(text);
        setProfile(data);
      } catch (err) {
        console.error("fetch /me error:", err);
        setError(err.message || String(err));
      }
    };

    fetchProfile();
  }, [isSignedIn, user, getToken]);

  return (
    <>
      <header className="flex items-center justify-between p-4 max-w-3xl mx-auto">
        <div className="flex items-center gap-4">
          <div className="text-lg font-semibold">HerVoice Hub</div>
        </div>
        <div>
          <SignedIn>
            <UserButton />
          </SignedIn>
          <SignedOut>
            <SignInButton mode="modal">
              <button className="px-4 py-2 bg-indigo-600 text-white rounded">Sign in</button>
            </SignInButton>
          </SignedOut>
        </div>
      </header>

      <main className="max-w-3xl mx-auto p-6">
        <SignedIn>
          <h1 className="text-2xl font-semibold">Welcome {user?.fullName || user?.firstName}</h1>

          {error && <div className="mt-4 text-red-600">Error: {error}</div>}

          {profile ? (
            <div className="mt-4 bg-white p-4 rounded shadow">
              <p><strong>Name:</strong> {profile.name}</p>
              <p><strong>Email:</strong> {profile.email}</p>
              <p><strong>Role:</strong> {profile.role || "user"}</p>
            </div>
          ) : (
            !error && <p className="mt-4 text-sm text-gray-600">Loading profile...</p>
          )}

          {profile && profile.role === "admin" && <AdminPanel getToken={getToken} />}

          <div className="card bg-white shadow-sm rounded-lg p-6 mb-4 mt-6">
            <button className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700" onClick={() => setCount(c => c + 1)}>
              count is {count}
            </button>
          </div>
        </SignedIn>

        <SignedOut>
          <div className="text-center py-12 text-gray-600">Please sign in to access HerVoice Hub features.</div>
        </SignedOut>
      </main>
    </>
  );
}

export default App;
