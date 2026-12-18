"use client";

import React from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = true,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="rounded-lg border border-[#E8E5DE] bg-white p-5">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-base font-semibold text-[#272727]">
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-sm text-[#686761]">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-2 rounded-b-lg border-t border-[#E8E5DE] bg-[#F8F7F4]">
          <AlertDialogCancel className="rounded-md border-[#E8E5DE] bg-white text-[#272727] hover:bg-[#EFEEE9]">
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              void onConfirm();
              onOpenChange(false);
            }}
            className={`rounded-md ${
              destructive
                ? "border border-[#E8CDD3] bg-[#F4E2E6] text-[#A65F75] hover:bg-[#EED5DC]"
                : "bg-[#272727] text-white hover:bg-[#3B3B38]"
            }`}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
