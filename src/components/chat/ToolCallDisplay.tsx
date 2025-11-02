"use client";

import { FileCode, Edit3, Trash2, FolderInput, Eye, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ToolCallDisplayProps {
  toolName: string;
  args: any;
  state: string;
  result?: any;
}

interface OperationInfo {
  message: string;
  icon: React.ReactNode;
  colorClass: string;
}

function getOperationInfo(toolName: string, args: any): OperationInfo {
  // Extract file name from path for display
  const getFileName = (path: string) => {
    if (!path) return "file";
    // Remove trailing slashes
    const cleanPath = path.replace(/\/+$/, "");
    const parts = cleanPath.split("/");
    return parts[parts.length - 1] || cleanPath || path;
  };

  // str_replace_editor tool
  if (toolName === "str_replace_editor") {
    const command = args?.command;
    const path = args?.path;
    const fileName = getFileName(path);

    switch (command) {
      case "create":
        return {
          message: `Creating ${fileName}`,
          icon: <FileCode className="h-3.5 w-3.5" />,
          colorClass: "text-blue-600 bg-blue-50 border-blue-200",
        };
      case "str_replace":
        return {
          message: `Editing ${fileName}`,
          icon: <Edit3 className="h-3.5 w-3.5" />,
          colorClass: "text-amber-600 bg-amber-50 border-amber-200",
        };
      case "insert":
        return {
          message: `Updating ${fileName}`,
          icon: <Edit3 className="h-3.5 w-3.5" />,
          colorClass: "text-amber-600 bg-amber-50 border-amber-200",
        };
      case "view":
        return {
          message: `Viewing ${fileName}`,
          icon: <Eye className="h-3.5 w-3.5" />,
          colorClass: "text-neutral-600 bg-neutral-50 border-neutral-200",
        };
      default:
        return {
          message: `Working on ${fileName}`,
          icon: <FileCode className="h-3.5 w-3.5" />,
          colorClass: "text-neutral-600 bg-neutral-50 border-neutral-200",
        };
    }
  }

  // file_manager tool
  if (toolName === "file_manager") {
    const command = args?.command;
    const path = args?.path;
    const newPath = args?.new_path;
    const fileName = getFileName(path);
    const newFileName = getFileName(newPath);

    switch (command) {
      case "rename":
        return {
          message: newPath
            ? `Moving ${fileName} to ${newFileName}`
            : `Renaming ${fileName}`,
          icon: <FolderInput className="h-3.5 w-3.5" />,
          colorClass: "text-purple-600 bg-purple-50 border-purple-200",
        };
      case "delete":
        return {
          message: `Deleting ${fileName}`,
          icon: <Trash2 className="h-3.5 w-3.5" />,
          colorClass: "text-red-600 bg-red-50 border-red-200",
        };
      default:
        return {
          message: `Managing ${fileName}`,
          icon: <FolderInput className="h-3.5 w-3.5" />,
          colorClass: "text-neutral-600 bg-neutral-50 border-neutral-200",
        };
    }
  }

  // Fallback for unknown tools
  return {
    message: "Processing...",
    icon: <FileCode className="h-3.5 w-3.5" />,
    colorClass: "text-neutral-600 bg-neutral-50 border-neutral-200",
  };
}

export function ToolCallDisplay({
  toolName,
  args,
  state,
  result,
}: ToolCallDisplayProps) {
  const operationInfo = getOperationInfo(toolName, args);
  const isComplete = state === "result" && result;

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 mt-2 px-3 py-1.5 rounded-lg text-xs border transition-colors",
        operationInfo.colorClass
      )}
      role="status"
      aria-label={
        isComplete
          ? `Completed: ${operationInfo.message}`
          : `In progress: ${operationInfo.message}`
      }
    >
      {isComplete ? (
        <>
          <div
            className="flex-shrink-0"
            aria-hidden="true"
          >
            {operationInfo.icon}
          </div>
          <span className="font-medium">{operationInfo.message}</span>
        </>
      ) : (
        <>
          <Loader2
            className="h-3.5 w-3.5 animate-spin flex-shrink-0"
            aria-hidden="true"
          />
          <span className="font-medium">{operationInfo.message}</span>
        </>
      )}
    </div>
  );
}
