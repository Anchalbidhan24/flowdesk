"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { useStudio } from "@/components/providers/studio-provider";
import type { Post } from "@/types/socialpilot";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function DuplicatePostDialog({
  post,
  open,
  onOpenChange,
  onDuplicated,
}: {
  post: Post | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDuplicated?: (created: Post) => void;
}) {
  const { clients, duplicatePost } = useStudio();
  const [targetClientId, setTargetClientId] = useState("");
  const [title, setTitle] = useState("");

  useEffect(() => {
    if (!post) return;
    setTargetClientId(post.clientId);
    setTitle(`${post.title} (Copy)`);
  }, [post]);

  if (!post) return null;

  const activeClients = clients.filter((c) => !c.archived);

  const handleConfirm = () => {
    if (!targetClientId) {
      toast.error("Select the intended client for this duplicated post.");
      return;
    }
    const created = duplicatePost(post.id, targetClientId, {
      title: title.trim() || `${post.title} (Copy)`,
    });
    if (created) {
      const targetName =
        clients.find((c) => c.id === targetClientId)?.brandName ?? "client";
      toast.success(`Duplicated "${created.title}" into ${targetName}.`);
      onOpenChange(false);
      onDuplicated?.(created);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-lg border border-[#E8E5DE] bg-white p-5 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-[#272727]">
            Duplicate post — confirm client
          </DialogTitle>
          <DialogDescription className="text-xs text-[#686761]">
            Confirm the destination client workspace so content stays isolated.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="dup-client" className="text-xs font-medium text-[#272727]">
              Destination client
            </Label>
            <Select
              value={targetClientId}
              onValueChange={(v) => setTargetClientId(v ?? post.clientId)}
            >
              <SelectTrigger
                id="dup-client"
                className="h-9 w-full rounded-md border-[#E8E5DE]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-md border-[#E8E5DE] bg-white">
                {activeClients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.brandName} ({c.industry})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="dup-title" className="text-xs font-medium text-[#272727]">
              New draft title
            </Label>
            <Input
              id="dup-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-9 rounded-md border-[#E8E5DE]"
            />
          </div>
        </div>

        <DialogFooter className="rounded-b-lg border-t border-[#E8E5DE] bg-[#F8F7F4]">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-md border-[#E8E5DE]"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            className="rounded-md bg-[#272727] text-white hover:bg-[#3B3B38]"
          >
            Duplicate as draft
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
