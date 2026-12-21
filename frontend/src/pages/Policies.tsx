import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Sparkles, Trash2, Pencil, RefreshCw } from 'lucide-react';
import { apiClient } from '../api/client';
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

  // Generate Policy form state (POST /api/policy/generate)
  const [genTitle, setGenTitle] = useState('');
  const [genPrompt, setGenPrompt] = useState('');
  const [generating, setGenerating] = useState(false);

  // Inline Edit state (PUT /api/policy/{policy_id})
  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete state (DELETE /api/policy/{policy_id})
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

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!genTitle.trim() || !genPrompt.trim() || generating) return;

    setGenerating(true);
    setError(null);
    try {
      const res = await apiClient.post('/api/policy/generate', {
        title: genTitle.trim(),
        prompt: genPrompt.trim(),
      });
      setPolicies((prev) => [res.data, ...prev]);
      setGenTitle('');
      setGenPrompt('');
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to generate policy.');
    } finally {
      setGenerating(false);
    }
  };

  const startEdit = (policy: Policy) => {
    setEditingId(policy.id);
    setDraftTitle(policy.title ?? '');
    setDraftContent(policy.content ?? '');
  };

  const handleUpdate = async (policyId: number | string) => {
    setSaving(true);
    setError(null);
    try {
      const updated = await updatePolicy(policyId, {
        title: draftTitle,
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

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Dashboard</span>
            </Link>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
              Saved Policies
            </h1>
          </div>

          <button
            type="button"
            onClick={loadPolicies}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm rounded-md border border-zinc-300 bg-white hover:bg-zinc-50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>

        {/* Generate Policy Form */}
        <form
          onSubmit={handleGenerate}
          className="p-5 rounded-lg border border-zinc-200 bg-white space-y-3"
        >
          <div className="flex items-center gap-2 text-sm font-medium text-zinc-900">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span>Generate New Policy (Groq + MySQL)</span>
          </div>
          <input
            value={genTitle}
            onChange={(e) => setGenTitle(e.target.value)}
            placeholder="Policy title (e.g., Remote Work & Security Policy)"
            className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-md focus:outline-none focus:border-zinc-900"
          />
          <textarea
            value={genPrompt}
            onChange={(e) => setGenPrompt(e.target.value)}
            rows={3}
            placeholder="Describe what clauses, approval rules, or compliance requirements to draft..."
            className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-md focus:outline-none focus:border-zinc-900"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={generating || !genTitle.trim() || !genPrompt.trim()}
              className="px-4 py-2 text-sm font-medium rounded-md bg-zinc-900 text-white hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
            >
              {generating ? 'Generating...' : 'Generate Policy'}
            </button>
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="p-3 rounded-md border border-red-200 bg-red-50 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {/* Policies List */}
        {loading ? (
          <div className="p-6 text-sm text-zinc-500">Loading policies...</div>
        ) : policies.length === 0 ? (
          <div className="p-8 text-center rounded-lg border border-zinc-200 bg-white text-sm text-zinc-500">
            No policies found for your account yet. Generate one above to test Edit and Delete.
          </div>
        ) : (
          <div className="space-y-3">
            {policies.map((policy) => (
              <div
                key={policy.id}
                className="p-5 rounded-lg border border-zinc-200 bg-white space-y-3"
              >
                {editingId === policy.id ? (
                  <div className="space-y-3">
                    <input
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      placeholder="Policy title"
                      className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-md focus:outline-none focus:border-zinc-900"
                    />
                    <textarea
                      value={draftContent}
                      onChange={(e) => setDraftContent(e.target.value)}
                      rows={7}
                      className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-md focus:outline-none focus:border-zinc-900"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleUpdate(policy.id)}
                        className="px-3.5 py-1.5 text-sm font-medium rounded-md bg-zinc-900 text-white hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
                      >
                        {saving ? 'Saving...' : 'Save Changes'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3.5 py-1.5 text-sm rounded-md border border-zinc-300 hover:bg-zinc-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-base font-semibold text-zinc-900">
                          {policy.title || `Policy #${policy.id}`}
                        </h2>
                        {policy.created_at && (
                          <span className="text-xs font-mono text-zinc-400">
                            {new Date(policy.created_at).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                      {policy.content && (
                        <p className="text-sm text-zinc-600 whitespace-pre-wrap leading-relaxed">
                          {policy.content}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(policy)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md border border-zinc-300 hover:bg-zinc-50 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === policy.id}
                        onClick={() => handleDelete(policy.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{deletingId === policy.id ? 'Deleting...' : 'Delete'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
