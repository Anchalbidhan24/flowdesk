"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import { useStudio } from "@/components/providers/studio-provider";
import type { ApprovalStatus, Post } from "@/types/socialpilot";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function ApprovalDialog({
  post,
  open,
  onOpenChange,
}: {
  post: Post | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { clients, recordApprovalDecision, submitPostForApproval } =
    useStudio();

  const client = post ? clients.find((c) => c.id === post.clientId) : undefined;
  const [reviewerName, setReviewerName] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    if (!post) return;
    setReviewerName(post.approval.reviewerName || client?.contactName || "");
    setFeedback(post.approval.feedback || "");
  }, [post, client?.contactName]);

  if (!post) return null;

  const handleDecision = (
    decision: Exclude<ApprovalStatus, "Not Submitted" | "Pending Review">
  ) => {
    recordApprovalDecision(post.id, decision, reviewerName, feedback);
    toast.success(`Recorded "${decision}" for "${post.title}".`);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-lg border border-[#E8E5DE] bg-white p-5 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-[#272727]">
            Client approval — {post.title}
          </DialogTitle>
          <DialogDescription className="text-xs text-[#686761]">
            {client ? `${client.brandName} · ` : ""}
            Current status: <strong>{post.approval.status}</strong>. Submitting
            for review does not auto-approve content.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2 text-xs">
          <div className="max-h-36 overflow-y-auto whitespace-pre-wrap rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3 text-[#272727]">
            {post.caption}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="app-reviewer" className="text-xs font-medium text-[#272727]">
              Reviewer name
            </Label>
            <Input
              id="app-reviewer"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              placeholder="Client stakeholder name"
              className="h-9 rounded-md border-[#E8E5DE]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="app-feedback" className="text-xs font-medium text-[#272727]">
              Feedback / requested changes
            </Label>
            <Textarea
              id="app-feedback"
              rows={3}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Record client approval notes or requested edits..."
              className="rounded-md border-[#E8E5DE]"
            />
          </div>

          <div className="flex items-start gap-2 rounded-md border border-[#E8E5DE] bg-[#F8F7F4] p-3 text-[11px] text-[#686761]">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#53664D]" />
            <span>
              Internal agency notes stay excluded from client-facing approval
              payloads.
            </span>
          </div>
        </div>

        <DialogFooter className="flex-wrap gap-2 rounded-b-lg border-t border-[#E8E5DE] bg-[#F8F7F4]">
          {post.approval.status !== "Pending Review" && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                submitPostForApproval(post.id, reviewerName);
                toast.success(`Submitted "${post.title}" for review.`);
                onOpenChange(false);
              }}
              className="mr-auto rounded-md border-[#E8E5DE] bg-white text-xs text-[#272727] hover:bg-[#EFEEE9]"
            >
              Submit for review
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={() => handleDecision("Rejected")}
            className="rounded-md border-[#E8CDD3] bg-[#F4E2E6]/60 text-xs text-[#A65F75] hover:bg-[#F4E2E6]"
          >
            Reject
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleDecision("Changes Requested")}
            className="rounded-md border-[#E6DAC5] bg-[#F1E8D9]/70 text-xs text-[#806746] hover:bg-[#F1E8D9]"
          >
            Request changes
          </Button>
          <Button
            type="button"
            onClick={() => handleDecision("Approved")}
            className="rounded-md border border-[#D3DEC8] bg-[#E4EBDD] text-xs font-medium text-[#53664D] hover:bg-[#D5E1CA]"
          >
            Approve content
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
