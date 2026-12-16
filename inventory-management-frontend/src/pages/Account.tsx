import { useState } from "react";
import { api } from "../lib/api";
import type { FormEvent } from "react";
import { useSelector } from "react-redux";
import { selectUsername, selectRole } from "../redux/auth/AuthSlice";

function Account() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);

  const username = useSelector(selectUsername);
  const role = useSelector(selectRole);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess(false);

    if (next !== confirm) {
      setError("New passwords don't match.");
      return;
    }

    setBusy(true);
    try {
      await api("/api/auth/change-password", "POST", {
        currentPassword: current,
        newPassword: next,
      });
      setSuccess(true);
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-1">Account</h1>
      <p className="text-gray-500">View your profile and manage your password.</p>

      <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 max-w-md">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Profile</h2>

        <dl className="space-y-4 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-gray-500">Username</dt>
            <dd className="font-medium text-gray-800">{username ?? "-"}</dd>
          </div>

          <div className="flex items-center justify-between">
            <dt className="text-gray-500">Role</dt>
            <dd>
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                {role ?? "-"}
              </span>
            </dd>
          </div>

          <div className="flex items-center justify-between">
            <dt className="text-gray-500">Password</dt>
            <dd className="font-medium text-gray-800 tracking-widest">
              ••••••••
            </dd>
          </div>
        </dl>
      </section>

      <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 max-w-md">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Change password</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm text-gray-600">
            Current password
            <input
              type="password"
              required
              autoComplete="current-password"
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </label>

          <label className="block text-sm text-gray-600">
            New password
            <input
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
              value={next}
              onChange={(e) => setNext(e.target.value)}
            />
          </label>

          <label className="block text-sm text-gray-600">
            Confirm new password
            <input
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </label>

          {error && <p className="text-sm text-red-600">{error}</p>}
          {success && <p className="text-sm text-green-700">Password updated.</p>}

          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-[#A67B5B] text-white px-4 py-2 font-medium disabled:opacity-60"
          >
            {busy ? "Saving..." : "Update password"}
          </button>
        </form>
      </section>
    </div>
  );
}

export default Account;