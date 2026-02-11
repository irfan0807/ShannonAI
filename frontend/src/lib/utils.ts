import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`;
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  return `${hours}h ${mins}m`;
}

export function formatCost(cost: number): string {
  return `$${cost.toFixed(2)}`;
}

export function formatDate(date: string): string {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getStatusColor(status: string): string {
  switch (status) {
    case "running":
    case "in_progress":
      return "badge-running";
    case "completed":
      return "badge-completed";
    case "failed":
      return "badge-failed";
    case "queued":
    case "pending":
      return "badge-queued";
    case "cancelled":
    case "rolled-back":
      return "badge-cancelled";
    default:
      return "badge-queued";
  }
}

export function getPhaseLabel(phase: string | null): string {
  if (!phase) return "Initializing";
  const labels: Record<string, string> = {
    "pre-recon": "Pre-Reconnaissance",
    recon: "Reconnaissance",
    "vulnerability-analysis": "Vulnerability Analysis",
    exploitation: "Exploitation",
    reporting: "Reporting",
  };
  return labels[phase] || phase;
}
