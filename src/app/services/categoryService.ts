/* eslint-disable @typescript-eslint/no-explicit-any */
import createAxiosClient from "../hooks/axiosClient";

export interface CreateCategoryData {
  name: string;
  description?: string;
  isActive?: boolean;
  /** Shown in the public shop to visitors who are not logged in */
  showToGuests?: boolean;
  /** Farmers can see and sell it */
  showToFarmers?: boolean;
}

export interface UpdateCategoryData {
  name?: string;
  description?: string;
  isActive?: boolean;
  /** Shown in the public shop to visitors who are not logged in */
  showToGuests?: boolean;
  /** Farmers can see and sell it */
  showToFarmers?: boolean;
}

export const categoryService = {
  createCategory: async (categoryData: CreateCategoryData) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post("/category", categoryData);
    return response.data;
  },

  getAllCategories: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    isActive?: boolean;
  }) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/category", { params });
    return response.data;
  },

  getActiveCategories: async () => {
    const axiosClient = createAxiosClient();
      const response = await axiosClient.get("/category/active");
      return response.data;
  },

  getCategoryById: async (categoryId: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(`/category/${categoryId}`);
    return response.data;
  },

  updateCategory: async (
    categoryId: string,
    categoryData: UpdateCategoryData
  ) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.patch(
      `/category/${categoryId}`,
      categoryData
    );
    return response.data;
  },

  // ✅ Delete a category (Admin only)
  deleteCategory: async (categoryId: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.delete(`/category/${categoryId}`);
    return response.data;
  },

  // ✅ Bulk update category status (Admin only)
  updateCategoryStatus: async (data: { ids: string[]; isActive: boolean }) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.patch("/category/bulk-status", data);
    return response.data;
  },
};
