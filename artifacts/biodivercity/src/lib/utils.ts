import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString?: string | null) {
  if (!dateString) return "—";
  try {
    return format(parseISO(dateString), "dd MMM yyyy", { locale: fr });
  } catch (e) {
    return dateString;
  }
}

export function formatStatus(status: string) {
  const map: Record<string, string> = {
    draft: "Brouillon",
    submitted: "Soumis",
    evaluating: "En évaluation",
    correction: "En correction",
    verification: "Vérification",
    audited: "Audité",
    certified: "Certifié",
    refused: "Refusé",
    expired: "Expiré",
  };
  return map[status] || status;
}

export function getStatusColor(status: string) {
  const map: Record<string, string> = {
    draft: "bg-gray-100 text-gray-700 border-gray-200",
    submitted: "bg-blue-50 text-blue-700 border-blue-200",
    evaluating: "bg-yellow-50 text-yellow-700 border-yellow-200",
    correction: "bg-orange-50 text-orange-700 border-orange-200",
    verification: "bg-purple-50 text-purple-700 border-purple-200",
    audited: "bg-indigo-50 text-indigo-700 border-indigo-200",
    certified: "bg-emerald-50 text-emerald-700 border-emerald-200",
    refused: "bg-red-50 text-red-700 border-red-200",
    expired: "bg-gray-800 text-gray-100 border-gray-900",
  };
  return map[status] || "bg-gray-100 text-gray-700 border-gray-200";
}

export function formatLabelType(type: string) {
  const map: Record<string, string> = {
    construction: "Construction",
    life: "Life",
    ready: "Ready",
  };
  return map[type] || type;
}

export function formatGradeColor(grade: string) {
  const map: Record<string, string> = {
    "A": "bg-grade-a text-white border-grade-a",
    "B": "bg-grade-b text-white border-grade-b",
    "C": "bg-grade-c text-white border-grade-c",
    "D": "bg-grade-d text-white border-grade-d",
    "E": "bg-grade-e text-white border-grade-e",
    "-": "bg-muted text-muted-foreground border-border",
  };
  return map[grade] || map["-"];
}
