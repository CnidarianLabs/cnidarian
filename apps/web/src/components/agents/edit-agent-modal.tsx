'use client';

import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { useUpdateAgent } from '@/hooks/useAgents';
import type { Agent, UpdateAgentRequest } from '@/lib/api';

interface EditAgentModalProps {
  agent: Agent | null;
  open: boolean;
  onClose: () => void;
}

const PERSONAS = [
  { value: '', label: 'No persona' },
  { value: 'ORDEN', label: 'ORDEN - Task Manager' },
  { value: 'HERALD', label: 'HERALD - Communications' },
  { value: 'ECHO', label: 'ECHO - Memory Keeper' },
  { value: 'NEXUS', label: 'NEXUS - Integration Hub' },
  { value: 'FORGE', label: 'FORGE - Code Smith' },
  { value: 'ORACLE', label: 'ORACLE - Research Analyst' },
  { value: 'SENTINEL', label: 'SENTINEL - Security Guard' },
  { value: 'AEGIS', label: 'AEGIS - Risk Manager' },
  { value: 'AXIOM', label: 'AXIOM - Logic Engine' },
  { value: 'MUSE', label: 'MUSE - Creative Director' },
  { value: 'VECTOR', label: 'VECTOR - Data Scientist' },
  { value: 'ARCHITECT', label: 'ARCHITECT - System Designer' },
];

const MODELS = [
  { value: 'qwen2.5:72b', label: 'Qwen 2.5 72B (Local)' },
  { value: 'llama3.1:70b', label: 'Llama 3.1 70B (Local)' },
  { value: 'gpt-4-turbo', label: 'GPT-4 Turbo (OpenAI)' },
  { value: 'claude-3-opus', label: 'Claude 3 Opus (Anthropic)' },
  { value: 'claude-3-sonnet', label: 'Claude 3 Sonnet (Anthropic)' },
];

const STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'idle', label: 'Idle' },
  { value: 'disabled', label: 'Disabled' },
];

export function EditAgentModal({ agent, open, onClose }: EditAgentModalProps) {
  const [formData, setFormData] = useState<UpdateAgentRequest>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when agent changes
  useEffect(() => {
    if (agent) {
      setFormData({
        name: agent.name,
        persona: agent.persona || '',
        model: agent.model,
        systemPrompt: agent.systemPrompt || '',
        status: agent.status,
      });
    }
  }, [agent]);

  const updateAgent = useUpdateAgent({
    onSuccess: () => {
      setErrors({});
      onClose();
    },
    onError: (error) => {
      setErrors({ submit: error.message });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!agent) return;

    // Validate
    const newErrors: Record<string, string> = {};
    if (formData.name !== undefined && !formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Submit only changed fields
    const changes: UpdateAgentRequest = {};
    if (formData.name !== agent.name) changes.name = formData.name;
    if (formData.persona !== (agent.persona || '')) changes.persona = formData.persona || undefined;
    if (formData.model !== agent.model) changes.model = formData.model;
    if (formData.systemPrompt !== (agent.systemPrompt || '')) changes.systemPrompt = formData.systemPrompt || undefined;
    if (formData.status !== agent.status) changes.status = formData.status;

    updateAgent.mutate({
      id: agent.id,
      data: changes,
    });
  };

  if (!agent) return null;

  return (
    <Modal open={open} onClose={onClose} title="Edit Agent">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name */}
        <div>
          <label className="block text-sm font-medium mb-1">
            Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={formData.name || ''}
            onChange={(e) =>
              setFormData({ ...formData, name: e.target.value })
            }
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
          {errors.name && (
            <p className="mt-1 text-sm text-red-500">{errors.name}</p>
          )}
        </div>

        {/* Status */}
        <div>
          <label className="block text-sm font-medium mb-1">Status</label>
          <select
            value={formData.status}
            onChange={(e) =>
              setFormData({
                ...formData,
                status: e.target.value as 'active' | 'idle' | 'disabled',
              })
            }
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {/* Persona */}
        <div>
          <label className="block text-sm font-medium mb-1">Persona</label>
          <select
            value={formData.persona || ''}
            onChange={(e) =>
              setFormData({ ...formData, persona: e.target.value })
            }
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {PERSONAS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        {/* Model */}
        <div>
          <label className="block text-sm font-medium mb-1">Model</label>
          <select
            value={formData.model}
            onChange={(e) =>
              setFormData({ ...formData, model: e.target.value })
            }
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {MODELS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        {/* System Prompt */}
        <div>
          <label className="block text-sm font-medium mb-1">
            System Prompt
          </label>
          <textarea
            value={formData.systemPrompt || ''}
            onChange={(e) =>
              setFormData({ ...formData, systemPrompt: e.target.value })
            }
            rows={3}
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary resize-none"
          />
        </div>

        {/* Error Message */}
        {errors.submit && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-500 text-sm">
            {errors.submit}
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={updateAgent.isPending}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {updateAgent.isPending && (
              <Loader2 className="w-4 h-4 animate-spin" />
            )}
            Save Changes
          </button>
        </div>
      </form>
    </Modal>
  );
}
