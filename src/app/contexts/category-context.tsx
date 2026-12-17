/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import {
  categoryService,
  type CreateCategoryData,
  type UpdateCategoryData,
} from "@/app/services/categoryService";

export interface Category {
  id: string;
  name: string;
  description?: string;
  isActive?: boolean;
  /** Shown in the public shop to visitors who are not logged in */
  showToGuests?: boolean;
  /** Farmers can see and sell it (per-farmer exceptions apart) */
  showToFarmers?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface CategoryContextType {
  // State
  categories: Category[];
  activeCategories: Category[];
  isLoading: boolean;
  error: string | null;

  // Actions
  refreshCategories: () => Promise<void>;
  refreshActiveCategories: () => Promise<void>;
  createCategory: (categoryData: CreateCategoryData) => Promise<boolean>;
  updateCategory: (
    categoryId: string,
    categoryData: UpdateCategoryData
  ) => Promise<boolean>;
  deleteCategory: (categoryId: string) => Promise<boolean>;
  getCategoryById: (categoryId: string) => Promise<Category | null>;
  updateCategoryStatus: (ids: string[], isActive: boolean) => Promise<boolean>;

  // Utility functions
  getCategoryNameById: (categoryId: string) => string;
}

const CategoryContext = createContext<CategoryContextType | undefined>(
  undefined
);

interface CategoryProviderProps {
  children: React.ReactNode;
}

export function CategoryProvider({ children }: CategoryProviderProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCategories, setActiveCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshCategories = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) {
        setIsLoading(true);
      }
      setError(null);

      const response = await categoryService.getAllCategories();

      if (response.success && response.data) {
        setCategories(response.data);
      } else if (response.data) {
        setCategories(response.data);
      } else {
        setCategories([]);
        if (response.message) {
          setError(response.message);
        }
      }
    } catch (error) {
      console.error("Error fetching categories:", error);
      setError("Failed to load categories");
      setCategories([]);
    } finally {
      if (showLoading) {
        setIsLoading(false);
      }
    }
  }, []);

  const refreshActiveCategories = useCallback(async () => {
    try {
      setError(null);

      const response = await categoryService.getActiveCategories();

      if (response.success && response.data) {
        setActiveCategories(response.data);
      } else if (response.data) {
        // Handle case where success might not be present but data exists
        setActiveCategories(response.data);
      } else {
        setActiveCategories([]);
        if (response.message) {
          setError(response.message);
        } else {
          setError("No active categories found");
        }
      }
    } catch (error) {
      console.error("Error fetching active categories:", error);
      setError("Failed to load active categories");
      setActiveCategories([]);
    }
  }, []);

  // After any change: every screen using categories (this table, shop, product
  // forms…) gets the new lists, without the person reloading the page
  const refreshAll = useCallback(() => {
    void refreshCategories(false);
    void refreshActiveCategories();
  }, [refreshCategories, refreshActiveCategories]);

  const createCategory = useCallback(
    async (categoryData: CreateCategoryData): Promise<boolean> => {
      try {
        setError(null);
        const response = await categoryService.createCategory(categoryData);

        // A 2xx reply is a success; some category endpoints don't send a success flag
        if (response?.success !== false) {
          if (response?.data) setCategories((prev) => [response.data, ...prev]);
          refreshAll();
          return true;
        } else {
          setError(response.message || "Failed to create category");
          return false;
        }
      } catch (error) {
        console.error("Error creating category:", error);
        setError("Failed to create category");
        return false;
      }
    },
    [refreshAll]
  );

  const updateCategory = useCallback(
    async (
      categoryId: string,
      categoryData: UpdateCategoryData
    ): Promise<boolean> => {
      try {
        setError(null);
        const response = await categoryService.updateCategory(
          categoryId,
          categoryData
        );

        // A 2xx reply is a success; some category endpoints don't send a success flag
        if (response?.success !== false) {
          // Show the change right away, then reload in the background
          if (response?.data) {
            setCategories((prev) => prev.map((c) => (c.id === categoryId ? { ...c, ...response.data } : c)));
          }
          refreshAll();
          return true;
        } else {
          setError(response.message || "Failed to update category");
          return false;
        }
      } catch (error) {
        console.error("Error updating category:", error);
        setError("Failed to update category");
        return false;
      }
    },
    [refreshAll]
  );

  const deleteCategory = useCallback(
    async (categoryId: string): Promise<boolean> => {
      try {
        setError(null);
        const response = await categoryService.deleteCategory(categoryId);

        // A 2xx reply is a success; some category endpoints don't send a success flag
        if (response?.success !== false) {
          setCategories((prev) => prev.filter((c) => c.id !== categoryId));
          refreshAll();
          return true;
        } else {
          setError(response.message || "Failed to delete category");
          return false;
        }
      } catch (error) {
        console.error("Error deleting category:", error);
        setError("Failed to delete category");
        return false;
      }
    },
    [refreshAll]
  );

  const getCategoryById = useCallback(
    async (categoryId: string): Promise<Category | null> => {
      try {
        setError(null);
        const response = await categoryService.getCategoryById(categoryId);

        if (response?.data) {
          return response.data;
        } else {
          setError(response?.message || "Category not found");
          return null;
        }
      } catch (error) {
        console.error("Error fetching category:", error);
        setError("Failed to fetch category");
        return null;
      }
    },
    []
  );

  const updateCategoryStatus = useCallback(
    async (ids: string[], isActive: boolean): Promise<boolean> => {
      try {
        setError(null);
        const response = await categoryService.updateCategoryStatus({
          ids,
          isActive,
        });

        // A 2xx reply is a success; some category endpoints don't send a success flag
        if (response?.success !== false) {
          await refreshCategories(false);
          await refreshActiveCategories();
          return true;
        } else {
          setError(response.message || "Failed to update category status");
          return false;
        }
      } catch (error) {
        console.error("Error updating category status:", error);
        setError("Failed to update category status");
        return false;
      }
    },
    [refreshCategories, refreshActiveCategories]
  );

  const getCategoryNameById = useCallback(
    (categoryId: string): string => {
      const category = [...categories, ...activeCategories].find(
        (cat) => cat.id === categoryId
      );
      return category ? category.name.replace(/_/g, " ") : "Unknown Category";
    },
    [categories, activeCategories]
  );

  useEffect(() => {
    const isAdminPage = typeof window !== 'undefined' && 
      (window.location.pathname.startsWith('/dashboard') || 
       window.location.pathname.startsWith('/admin'));
    
    if (!isAdminPage) {
      setIsLoading(false);
      return;
    }
    
    const initializeCategories = async () => {
      try {
        await refreshActiveCategories();
        await refreshCategories();
      } catch (error) {
        console.error("Error initializing categories:", error);
        setIsLoading(false);
      }
    };

    initializeCategories();
  }, []);

  const value: CategoryContextType = {
    categories,
    activeCategories,
    isLoading,
    error,
    refreshCategories,
    refreshActiveCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    getCategoryById,
    updateCategoryStatus,
    getCategoryNameById,
  };

  return (
    <CategoryContext.Provider value={value}>
      {children}
    </CategoryContext.Provider>
  );
}

export function useCategory() {
  const context = useContext(CategoryContext);
  if (context === undefined) {
    throw new Error("useCategory must be used within a CategoryProvider");
  }
  return context;
}

export function useActiveCategories() {
  const { activeCategories, isLoading, error } = useCategory();
  return { activeCategories, isLoading, error };
}

export function useCategoryById(categoryId: string) {
  const { categories, activeCategories } = useCategory();
  const category = [...categories, ...activeCategories].find(
    (cat) => cat.id === categoryId
  );
  return category || null;
}
