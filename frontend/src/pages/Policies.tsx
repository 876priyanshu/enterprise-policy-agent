// import React, { useEffect, useState } from 'react';
// import {
//   type Policy,
//   fetchPolicies,
//   updatePolicy,
//   deletePolicy,
// } from '../api/policyApi';

// export const Policies: React.FC = () => {
//   const [policies, setPolicies] = useState<Policy[]>([]);
//   const [loading, setLoading] = useState<boolean>(true);
//   const [error, setError] = useState<string | null>(null);

//   const [editingId, setEditingId] = useState<number | string | null>(null);
//   const [draftTitle, setDraftTitle] = useState<string>('');
//   const [draftDepartment, setDraftDepartment] = useState<string>('');
//   const [draftContent, setDraftContent] = useState<string>('');
//   const [saving, setSaving] = useState<boolean>(false);

//   const loadPolicies = async () => {
//     setLoading(true);
//     setError(null);
//     try {
//       const data = await fetchPolicies();
//       setPolicies(data);
//     } catch (err: any) {
//       setError(err.response?.data?.detail || err.message || 'Failed to load policies.');
//     } finally {
//       setLoading(false);
//     }
//   };

//   // Mount hydration so policies persist across refreshes
//   useEffect(() => {
//     let active = true;
//     (async () => {
//       try {
//         const data = await fetchPolicies();
//         if (active) setPolicies(data);
//       } catch (err: any) {
//         if (active) {
//           setError(err.response?.data?.detail || err.message || 'Failed to load policies.');
//         }
//       } finally {
//         if (active) setLoading(false);
//       }
//     })();
//     return () => {
//       active = false;
//     };
//   }, []);

//   const startEdit = (policy: Policy) => {
//     setEditingId(policy.id);
//     setDraftTitle(policy.title ?? '');
//     setDraftDepartment(policy.department ?? '');
//     setDraftContent(policy.content ?? '');
//   };

//   const handleSaveEdit = async (policyId: number | string) => {
//     setSaving(true);
//     setError(null);
//     try {
//       const updated = await updatePolicy(policyId, {
//         title: draftTitle,
//         department: draftDepartment,
//         content: draftContent,
//       });
//       setPolicies((prev) =>
//         prev.map((p) => (p.id === policyId ? { ...p, ...updated } : p))
//       );
//       setEditingId(null);
//     } catch (err: any) {
//       setError(err.response?.data?.detail || err.message || 'Failed to update policy.');
//     } finally {
//       setSaving(false);
//     }
//   };

//   const handleDelete = async (policyId: number | string) => {
//     setError(null);
//     try {
//       await deletePolicy(policyId);
//       setPolicies((prev) => prev.filter((p) => p.id !== policyId));
//       if (editingId === policyId) setEditingId(null);
//     } catch (err: any) {
//       setError(err.response?.data?.detail || err.message || 'Failed to delete policy.');
//     }
//   };

//   if (loading) return <div>Loading policies...</div>;

//   return (
//     <div>
//       <div>
//         <h2>Policies</h2>
//         <button type="button" onClick={loadPolicies}>
//           Refresh
//         </button>
//       </div>

//       {error && <div role="alert">{error}</div>}

//       {policies.length === 0 ? (
//         <p>No policies found.</p>
//       ) : (
//         <ul>
//           {policies.map((policy) => (
//             <li key={policy.id}>
//               {editingId === policy.id ? (
//                 <div>
//                   <input
//                     value={draftTitle}
//                     onChange={(e) => setDraftTitle(e.target.value)}
//                     placeholder="Title"
//                   />
//                   <input
//                     value={draftDepartment}
//                     onChange={(e) => setDraftDepartment(e.target.value)}
//                     placeholder="Department"
//                   />
//                   <textarea
//                     value={draftContent}
//                     onChange={(e) => setDraftContent(e.target.value)}
//                     rows={5}
//                   />
//                   <button
//                     type="button"
//                     disabled={saving}
//                     onClick={() => handleSaveEdit(policy.id)}
//                   >
//                     {saving ? 'Saving...' : 'Save'}
//                   </button>
//                   <button type="button" onClick={() => setEditingId(null)}>
//                     Cancel
//                   </button>
//                 </div>
//               ) : (
//                 <div>
//                   <strong>{policy.title || `Policy #${policy.id}`}</strong>
//                   {policy.department && <span> ({policy.department})</span>}
//                   {policy.content && <p>{policy.content}</p>}
//                   <button type="button" onClick={() => startEdit(policy)}>
//                     Edit
//                   </button>
//                   <button type="button" onClick={() => handleDelete(policy.id)}>
//                     Delete
//                   </button>
//                 </div>
//               )}
//             </li>
//           ))}
//         </ul>
//       )}
//     </div>
//   );
// };

import React, { useEffect, useState } from 'react';
import {
  type Policy,
  fetchPolicies,
  updatePolicy,
  deletePolicy,
} from '../api/policyApi';

export const Policies: React.FC = () => {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDepartment, setDraftDepartment] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | string | null>(null);

  const loadPolicies = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPolicies();
      setPolicies(data);
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to load policies.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPolicies();
  }, []);

  const startEdit = (policy: Policy) => {
    setEditingId(policy.id);
    setDraftTitle(policy.title ?? '');
    setDraftDepartment(policy.department ?? '');
    setDraftContent(policy.content ?? '');
  };

  const handleUpdate = async (policyId: number | string) => {
    setSaving(true);
    setError(null);
    try {
      const updated = await updatePolicy(policyId, {
        title: draftTitle,
        department: draftDepartment,
        content: draftContent,
      });
      setPolicies((prev) =>
        prev.map((p) => (p.id === policyId ? { ...p, ...updated } : p))
      );
      setEditingId(null);
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to update policy.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (policyId: number | string) => {
    if (!window.confirm('Delete this policy permanently?')) return;
    setDeletingId(policyId);
    setError(null);
    try {
      await deletePolicy(policyId);
      setPolicies((prev) => prev.filter((p) => p.id !== policyId));
      if (editingId === policyId) setEditingId(null);
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to delete policy.');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return <div className="p-6 text-sm text-zinc-500">Loading policies...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-zinc-900">Saved Policies</h1>
        <button
          type="button"
          onClick={loadPolicies}
          className="px-3 py-1.5 text-sm rounded-md border border-zinc-300 bg-white hover:bg-zinc-50 cursor-pointer"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-md border border-red-200 bg-red-50 text-sm text-red-700">
          {error}
        </div>
      )}

      {policies.length === 0 ? (
        <p className="text-sm text-zinc-500">No policies found.</p>
      ) : (
        <div className="space-y-3">
          {policies.map((policy) => (
            <div
              key={policy.id}
              className="p-4 rounded-lg border border-zinc-200 bg-white space-y-3"
            >
              {editingId === policy.id ? (
                <div className="space-y-2.5">
                  <input
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder="Policy title"
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-md"
                  />
                  <input
                    value={draftDepartment}
                    onChange={(e) => setDraftDepartment(e.target.value)}
                    placeholder="Department"
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-md"
                  />
                  <textarea
                    value={draftContent}
                    onChange={(e) => setDraftContent(e.target.value)}
                    rows={5}
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-md"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleUpdate(policy.id)}
                      className="px-3 py-1.5 text-sm rounded-md bg-zinc-900 text-white hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
                    >
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-3 py-1.5 text-sm rounded-md border border-zinc-300 hover:bg-zinc-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-medium text-zinc-900">
                        {policy.title || `Policy #${policy.id}`}
                      </h2>
                      {policy.department && (
                        <span className="text-xs px-2 py-0.5 rounded bg-zinc-100 text-zinc-600">
                          {policy.department}
                        </span>
                      )}
                    </div>
                    {policy.content && (
                      <p className="text-sm text-zinc-600 whitespace-pre-wrap">
                        {policy.content}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(policy)}
                      className="px-3 py-1.5 text-sm rounded-md border border-zinc-300 hover:bg-zinc-50 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === policy.id}
                      onClick={() => handleDelete(policy.id)}
                      className="px-3 py-1.5 text-sm rounded-md border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                    >
                      {deletingId === policy.id ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};