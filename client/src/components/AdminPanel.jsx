import React, { useEffect, useState } from "react";

export default function AdminPanel({ getToken }) {
  const [users, setUsers] = useState([]);
  const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:4000";

  const fetchUsers = async () => {
    try {
      const token = await getToken({ template: "standard" });
      const res = await fetch(`${apiUrl}/admin/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setUsers(data || []);
    } catch (err) {
      console.error("fetch admin users error:", err);
    }
  };

  const promote = async (clerkId, role = "admin") => {
    try {
      const token = await getToken({ template: "standard" });
      const res = await fetch(`${apiUrl}/admin/promote`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ clerkId, role }),
      });
      if (res.ok) fetchUsers();
      else console.warn("promote failed", await res.text());
    } catch (err) {
      console.error("promote error:", err);
    }
  };

  useEffect(() => { fetchUsers(); }, []); // load once

  return (
    <div className="mt-6 bg-white p-4 rounded shadow">
      <h2 className="text-lg font-semibold mb-2">Admin — Users</h2>
      <button onClick={fetchUsers} className="px-3 py-1 bg-indigo-600 text-white rounded mb-3">Refresh</button>
      <ul>
        {users.map(u => (
          <li key={u._id} className="mb-2 flex items-center justify-between">
            <div>
              <div className="font-medium">{u.name || u.email || u.clerkId}</div>
              <div className="text-sm text-gray-500">{u.email} • role: {u.role || "user"}</div>
            </div>
            <div className="flex gap-2">
              {u.role !== "admin" && (
                <button onClick={() => promote(u.clerkId, "admin")} className="px-3 py-1 bg-yellow-500 text-white rounded">Promote</button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}