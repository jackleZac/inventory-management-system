import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useSelector } from "react-redux";
import { selectRole } from "../redux/auth/AuthSlice";
import type { Role } from "../redux/auth/AuthSlice";
import { api } from "../lib/api";

type TeamUser = {
  id: string;
  username: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  isSelf: boolean;
  isInvitePending: boolean;
};

// Ensure only valid role transitions are allowed. Owner can manage Admin and Staff, Admin can only manage Staff, and Staff cannot manage anyone.
function canManage(caller: Role | null, target: Role): boolean {
  if (caller === "Owner") return target !== "Owner";
  if (caller === "Admin") return target === "Staff";
  return false;
}

const emptyForm = { username: "", email: "", role: "Staff" as Role };

function Team() {
  const myRole = useSelector(selectRole);

  const [users, setUsers] = useState<TeamUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [notice, setNotice] = useState("");

  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Owner can create Admin or Staff. Admin can only create Staff.
  const creatableRoles: Role[] = myRole === "Owner" ? ["Staff", "Admin"] : ["Staff"];

  const loadUsers = useCallback(async () => {
    try {
      const data = await api<TeamUser[]>("/api/users", "GET");
      setUsers(data ?? []);
      setLoadError("");
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load team.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setNotice("");
    setFormError("");
    setSaving(true);

    try {
      await api("/api/users", "POST", {
        username: form.username.trim(),
        email: form.email.trim(),
        role: form.role,
      });
      setNotice(`Invitation sent to ${form.email.trim()}.`);
      setForm(emptyForm);
      await loadUsers();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to create user.");
    } finally {
      setSaving(false);
    }
  }

  async function runAction(id: string, action: () => Promise<unknown>) {
    setActionError("");
    setBusyId(id);
    try {
      await action();
      await loadUsers();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusyId(null);
    }
  }

  const toggleActive = (u: TeamUser) =>
    runAction(u.id, () => api(`/api/users/${u.id}/active`, "PUT", { isActive: !u.isActive }));

  const resendInvite = (u: TeamUser) =>
    runAction(u.id, async () => {
      await api(`/api/users/${u.id}/resend-invite`, "POST");
      setNotice(`Invitation re-sent to ${u.email}.`);
  });

  const changeRole = (u: TeamUser, role: Role) =>
    runAction(u.id, () => api(`/api/users/${u.id}/role`, "PUT", { role }));

  if (loading) {
    return (
      <div className="p-6">
        <p className="text-gray-600">Loading team...</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Team</h1>

      {/* Add user */}
      <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Invite Member</h2>

        <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-end">
          <label className="text-sm text-gray-600">
            Username
            <input
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              required
              minLength={3}
              maxLength={50}
              autoComplete="off"
            />
          </label>

          <label className="text-sm text-gray-600">
            Email
            <input
              type="email"
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
              autoComplete="off"
            />
          </label>

          <label className="text-sm text-gray-600">
            Role
            <select
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 bg-white"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
            >
              {creatableRoles.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#A67B5B] text-white px-4 py-2 font-medium disabled:opacity-60"
          >
            {saving ? "Sending..." : "Send invite"}
          </button>
        </form>

        {formError && <p className="text-sm text-red-600 mt-3">{formError}</p>}
        {notice && <p className="text-sm text-green-700 mt-3">{notice}</p>}
      </section>

      {/* Team list */}
      <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Members</h2>

        {loadError && <p className="text-sm text-red-600 mb-3">{loadError}</p>}
        {actionError && <p className="text-sm text-red-600 mb-3">{actionError}</p>}

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-100 text-gray-600">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              {users.map((u) => {
                const manageable = !u.isSelf && canManage(myRole, u.role);
                const canChangeRole = myRole === "Owner" && !u.isSelf && u.role !== "Owner";
                const busy = busyId === u.id;

                return (
                  <tr key={u.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-800">
                        {u.username}
                        {u.isSelf && <span className="ml-2 text-xs text-gray-500">(you)</span>}
                      </p>
                      <p className="text-xs text-gray-500">{u.email}</p>
                    </td>

                    <td className="px-4 py-3">
                      {canChangeRole ? (
                        <select
                          className="rounded-lg border border-gray-300 px-2 py-1 bg-white"
                          value={u.role}
                          disabled={busy}
                          onChange={(e) => changeRole(u, e.target.value as Role)}
                        >
                          <option value="Admin">Admin</option>
                          <option value="Staff">Staff</option>
                        </select>
                      ) : (
                        u.role
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        !u.isActive ? "bg-gray-200 text-gray-700"
                        : u.isInvitePending ? "bg-yellow-100 text-yellow-800"
                        : "bg-green-100 text-green-700"
                      }`}>
                        {!u.isActive ? "Deactivated" : u.isInvitePending ? "Invited" : "Active"}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-right">
                      {manageable && u.isActive && u.isInvitePending && (
                        <button
                          onClick={() => resendInvite(u)}
                          disabled={busy}
                          className="text-sm text-[#A67B5B] hover:underline disabled:opacity-60 mr-4"
                        >
                          Resend invite
                        </button>
                      )}
                      {manageable && (
                        <button
                          onClick={() => toggleActive(u)}
                          disabled={busy}
                          className="text-sm text-[#A67B5B] hover:underline disabled:opacity-60"
                        >
                          {u.isActive ? "Deactivate" : "Reactivate"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}

              {users.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-gray-500">
                    No team members found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default Team;