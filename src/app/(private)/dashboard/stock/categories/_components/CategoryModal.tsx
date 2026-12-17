"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Category } from "@/app/contexts/category-context";
import { toast } from "sonner";
import { FarmerAccess, FarmerAccessSection, farmerAccessApi } from "./FarmerAccessSection";

interface CategoryFormData {
  name: string;
  description?: string;
  isActive: boolean;
  showToGuests: boolean;
  /** Farmers can see and sell it (exceptions are saved separately, once it exists) */
  showToFarmers: boolean;
}

interface CategoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category?: Category | null;
  onSubmit: (data: CategoryFormData) => Promise<void>;
}

export function CategoryModal({
  open,
  onOpenChange,
  category,
  onSubmit,
}: CategoryModalProps) {
  const [formData, setFormData] = useState<CategoryFormData>({
    name: "",
    description: "",
    isActive: true,
    showToGuests: true,
    showToFarmers: true,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [access, setAccess] = useState<FarmerAccess>({ showToFarmers: true, exceptions: [] });

  // Editing: load who among farmers can see it
  useEffect(() => {
    setAccess({ showToFarmers: category?.showToFarmers ?? true, exceptions: [] });
    if (!open || !category) return;
    farmerAccessApi
      .get(category.id)
      .then(setAccess)
      .catch(() => toast.error("Couldn't load the farmers' access for this category"));
  }, [category, open]);

  useEffect(() => {
    if (category) {
      setFormData({
        name: category.name,
        description: category.description || "",
        isActive: category.isActive ?? true,
        showToGuests: category.showToGuests ?? true,
        showToFarmers: category.showToFarmers ?? true,
      });
    } else {
      setFormData({
        name: "",
        description: "",
        isActive: true,
        showToGuests: true,
        showToFarmers: true,
      });
    }
  }, [category, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    try {
      setIsSubmitting(true);
      await onSubmit({ ...formData, showToFarmers: access.showToFarmers });
      if (category) {
        try {
          await farmerAccessApi.save(category.id, access);
        } catch {
          toast.error("The category was saved, but not the farmers' access. Try again.");
          return;
        }
      }
      onOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {category ? "Edit Category" : "Create New Category"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="Enter category name"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              placeholder="Enter category description"
              rows={3}
              required
            />
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="isActive"
              checked={formData.isActive}
              onCheckedChange={(checked) =>
                setFormData((prev) => ({ ...prev, isActive: checked }))
              }
            />
            <Label htmlFor="isActive">Active</Label>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-gray-200 p-3">
            <Switch
              id="showToGuests"
              checked={formData.showToGuests}
              onCheckedChange={(checked) =>
                setFormData((prev) => ({ ...prev, showToGuests: checked }))
              }
              className="mt-0.5"
            />
            <div className="space-y-0.5">
              <Label htmlFor="showToGuests">Show to visitors (not logged in)</Label>
              <p className="text-xs text-gray-500">
                Turn off for categories only some customers may buy, like BRALIRWA.
                Logged-in customers always see the categories set on their customer type.
              </p>
            </div>
          </div>

          <FarmerAccessSection value={access} onChange={setAccess} canPickFarmers={!!category} />

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : category ? "Update" : "Create"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}