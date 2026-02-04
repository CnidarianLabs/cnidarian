'use client';

import { Loader2, AlertTriangle } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { useDeleteAgent } from '@/hooks/useAgents';
import type { Agent } from '@/lib/api';

interface DeleteAgentDialogProps {
  agent: Agent | null;
  open: boolean;
  onClose: () => void;
}

export function DeleteAgentDialog({
  agent,
  open,
  onClose,
}: DeleteAgentDialogProps) {
  const deleteAgent = useDeleteAgent({
    onSuccess: () => {
      onClose();
    },
  });

  const handleDelete = () => {
    if (!agent) return;
    deleteAgent.mutate(agent.id);
  };

  if (!agent) return null;

  return (
    <Modal open={open} onClose={onClose} title="Delete Agent">
      <div className="space-y-4">
        <div className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
          <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-red-500">
              Are you sure you want to delete this agent?
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              This action cannot be undone. The agent "{agent.name}" and all
              its configuration will be permanently removed.
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleDelete}
            disabled={deleteAgent.isPending}
            className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {deleteAgent.isPending && (
              <Loader2 className="w-4 h-4 animate-spin" />
            )}
            Delete Agent
          </button>
        </div>
      </div>
    </Modal>
  );
}
