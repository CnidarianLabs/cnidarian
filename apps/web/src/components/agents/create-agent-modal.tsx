'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { useCreateAgent } from '@/hooks/useAgents';
import type { CreateAgentRequest } from '@/lib/api';

interface CreateAgentModalProps {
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

export function CreateAgentModal({ open, onClose }: CreateAgentModalProps) {
  const [formData, setFormData] = useState<CreateAgentRequest>({
    name: '',
    persona: '',
    model: 'qwen2.5:72b',
    systemPrompt: '',
    tools: [],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const createAgent = useCreateAgent({
    onSuccess: () => {
      // Reset form and close
      setFormData({
        name: '',
        persona: '',
        model: 'qwen2.5:72b',
        systemPrompt: '',
        tools: [],
      });
      setErrors({});
      onClose();
    },
    onError: (error) => {
      setErrors({ submit: error.message });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validate
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Submit
    createAgent.mutate({
      ...formData,
      persona: formData.persona || undefined,
      systemPrompt: formData.systemPrompt || undefined,
    });
  };

  return (
    <Modal open={open} onClose={onClose} title="Create Agent">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name */}
        <div>
          <label className="block text-sm font-medium mb-1">
            Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) =>
              setFormData({ ...formData, name: e.target.value })
            }
            placeholder="My Agent"
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
          {errors.name && (
            <p className="mt-1 text-sm text-red-500">{errors.name}</p>
          )}
        </div>

        {/* Persona */}
        <div>
          <label className="block text-sm font-medium mb-1">Persona</label>
          <select
            value={formData.persona}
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
            value={formData.systemPrompt}
            onChange={(e) =>
              setFormData({ ...formData, systemPrompt: e.target.value })
            }
            placeholder="Optional custom instructions..."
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
            disabled={createAgent.isPending}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {createAgent.isPending && (
              <Loader2 className="w-4 h-4 animate-spin" />
            )}
            Create Agent
          </button>
        </div>
      </form>
    </Modal>
  );
}
