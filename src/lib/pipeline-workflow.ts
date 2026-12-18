import type {
  ContentFormat,
  Post,
  WorkflowStage,
} from "@/types/socialpilot";

export const PIPELINE_COLUMNS: {
  id: WorkflowStage;
  label: string;
  bg: string;
  text: string;
  border: string;
  dot: string;
}[] = [
  {
    id: "Ideas",
    label: "Ideas",
    bg: "#F8F7F4",
    text: "#686761",
    border: "#E8E5DE",
    dot: "#806746",
  },
  {
    id: "Brief Ready",
    label: "Brief Ready",
    bg: "#F8F7F4",
    text: "#686761",
    border: "#E8E5DE",
    dot: "#806746",
  },
  {
    id: "Writing",
    label: "Writing",
    bg: "#FFFFFF",
    text: "#272727",
    border: "#E8E5DE",
    dot: "#686761",
  },
  {
    id: "Designing",
    label: "Designing",
    bg: "#FFFFFF",
    text: "#272727",
    border: "#E8E5DE",
    dot: "#686761",
  },
  {
    id: "Internal Review",
    label: "Internal Review",
    bg: "#FFFFFF",
    text: "#272727",
    border: "#E8E5DE",
    dot: "#786494",
  },
  {
    id: "Client Approval",
    label: "Client Approval",
    bg: "#EAE5F4",
    text: "#786494",
    border: "#DCD3EC",
    dot: "#786494",
  },
  {
    id: "Approved",
    label: "Approved",
    bg: "#E4EBDD",
    text: "#53664D",
    border: "#D3DEC8",
    dot: "#53664D",
  },
  {
    id: "Scheduled",
    label: "Scheduled",
    bg: "#F1E8D9",
    text: "#806746",
    border: "#E6DAC5",
    dot: "#806746",
  },
  {
    id: "Published",
    label: "Published",
    bg: "#E4EBDD",
    text: "#53664D",
    border: "#D3DEC8",
    dot: "#53664D",
  },
];

export const REVISION_STAGES: {
  id: WorkflowStage;
  label: string;
  bg: string;
  text: string;
  border: string;
  dot: string;
}[] = [
  {
    id: "Changes Requested",
    label: "Changes Requested",
    bg: "#F4E2E6",
    text: "#A65F75",
    border: "#E8CDD3",
    dot: "#A65F75",
  },
  {
    id: "Rejected",
    label: "Rejected",
    bg: "#F4E2E6",
    text: "#A65F75",
    border: "#E8CDD3",
    dot: "#A65F75",
  },
  {
    id: "Failed",
    label: "Failed",
    bg: "#F4E2E6",
    text: "#A65F75",
    border: "#E8CDD3",
    dot: "#A65F75",
  },
];

export const ALL_WORKFLOW_STAGES: WorkflowStage[] = [
  ...PIPELINE_COLUMNS.map((c) => c.id),
  ...REVISION_STAGES.map((c) => c.id),
];

export const CONTENT_FORMATS: ContentFormat[] = [
  "Reel",
  "Carousel",
  "Image",
  "Video",
  "Story",
  "Text",
];

export function deriveWorkflowStage(post: Post): WorkflowStage {
  if (post.workflowStage) return post.workflowStage;
  if (post.status === "Published") return "Published";
  if (post.status === "Failed") return "Failed";
  if (post.status === "Scheduled") return "Scheduled";
  if (post.approval?.status === "Changes Requested") return "Changes Requested";
  if (post.approval?.status === "Rejected") return "Rejected";
  if (post.approval?.status === "Pending Review") return "Client Approval";
  if (post.approval?.status === "Approved") return "Approved";
  return post.caption.trim().length > 20 ? "Writing" : "Ideas";
}

export function deriveContentFormat(post: Post): ContentFormat {
  if (post.contentFormat) return post.contentFormat;
  if (post.platforms.includes("tiktok") || post.platforms.includes("youtube")) {
    return "Reel";
  }
  if (post.title.toLowerCase().includes("carousel")) return "Carousel";
  if (post.mediaIds.length > 0) return "Image";
  return "Text";
}

export function getStageStyle(stage: WorkflowStage) {
  return (
    PIPELINE_COLUMNS.find((c) => c.id === stage) ??
    REVISION_STAGES.find((c) => c.id === stage) ??
    PIPELINE_COLUMNS[0]
  );
}

export interface TransitionValidationResult {
  allowed: boolean;
  reason?: string;
  patch: Partial<Post>;
  toastNotice?: string;
}

/**
 * Validates and computes consistent Post updates for workflow transitions.
 * - Moving manually to Scheduled never marks Published.
 * - Moving to Client Approval marks Pending Review + submission timestamp.
 * - Moving to Approved records decision timestamp.
 * - Moving to Changes Requested preserves caption, media, notes, and feedback history.
 * - Cannot schedule directly from Rejected without moving back to revision/approval first.
 */
export function buildWorkflowTransition(
  post: Post,
  targetStage: WorkflowStage,
  reviewerDefault?: string
): TransitionValidationResult {
  const currentStage = deriveWorkflowStage(post);
  if (currentStage === targetStage) {
    return { allowed: false, reason: "Item is already in this stage.", patch: {} };
  }

  const now = new Date().toISOString();

  if (
    targetStage === "Scheduled" &&
    (post.approval?.status === "Rejected" ||
      post.approval?.status === "Changes Requested")
  ) {
    return {
      allowed: false,
      reason:
        "Cannot schedule content with Changes Requested or Rejected status. Move it back to Writing or Client Approval first.",
      patch: {},
    };
  }

  if (targetStage === "Scheduled" && !post.caption.trim()) {
    return {
      allowed: false,
      reason: "Add a caption before moving content to Scheduled.",
      patch: {},
    };
  }

  if (
    targetStage === "Published" &&
    (post.approval?.status === "Rejected" ||
      post.approval?.status === "Changes Requested")
  ) {
    return {
      allowed: false,
      reason:
        "Resolve requested changes or rejection before marking as Published (Demo).",
      patch: {},
    };
  }

  switch (targetStage) {
    case "Ideas":
    case "Brief Ready":
    case "Writing":
    case "Designing":
    case "Internal Review": {
      return {
        allowed: true,
        patch: {
          workflowStage: targetStage,
          status: "Draft",
        },
      };
    }

    case "Client Approval": {
      return {
        allowed: true,
        patch: {
          workflowStage: "Client Approval",
          status: "Draft",
          approval: {
            ...post.approval,
            status: "Pending Review",
            submittedAt: now,
            reviewerName: post.approval?.reviewerName ?? reviewerDefault,
          },
        },
        toastNotice: "Moved to Client Approval (Pending Review recorded).",
      };
    }

    case "Approved": {
      return {
        allowed: true,
        patch: {
          workflowStage: "Approved",
          status: post.status === "Scheduled" ? "Scheduled" : "Draft",
          approval: {
            ...post.approval,
            status: "Approved",
            decisionAt: now,
            reviewerName: post.approval?.reviewerName ?? reviewerDefault,
          },
        },
        toastNotice: "Content marked Approved and ready for scheduling.",
      };
    }

    case "Changes Requested": {
      return {
        allowed: true,
        patch: {
          workflowStage: "Changes Requested",
          status: "Draft",
          approval: {
            ...post.approval,
            status: "Changes Requested",
            decisionAt: now,
            reviewerName: post.approval?.reviewerName ?? reviewerDefault,
          },
        },
        toastNotice:
          "Moved to Changes Requested. Existing caption, media, and notes preserved.",
      };
    }

    case "Rejected": {
      return {
        allowed: true,
        patch: {
          workflowStage: "Rejected",
          status: "Draft",
          approval: {
            ...post.approval,
            status: "Rejected",
            decisionAt: now,
            reviewerName: post.approval?.reviewerName ?? reviewerDefault,
          },
        },
      };
    }

    case "Scheduled": {
      return {
        allowed: true,
        patch: {
          workflowStage: "Scheduled",
          status: "Scheduled",
        },
        toastNotice:
          "Moved to Scheduled (local planning queue — not published automatically).",
      };
    }

    case "Published": {
      return {
        allowed: true,
        patch: {
          workflowStage: "Published",
          status: "Published",
          publishOutcomeNote:
            "Recorded as Demo/Manual Published from Content Pipeline (no live social API connected).",
        },
        toastNotice:
          "Recorded as Published (Demo/Manual Mode — no external social API called).",
      };
    }

    case "Failed": {
      return {
        allowed: true,
        patch: {
          workflowStage: "Failed",
          status: "Failed",
        },
      };
    }
  }
}

export function isPostOverdue(post: Post, todayStr: string): boolean {
  const stage = deriveWorkflowStage(post);
  if (stage === "Published" || post.status === "Published") return false;
  const targetDate = post.dueDate || post.scheduledDate;
  if (!targetDate) return false;
  return targetDate < todayStr;
}
