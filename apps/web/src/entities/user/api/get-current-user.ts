import { axiosInstance } from "@/shared/api/axios-instance";

export type CurrentUser = {
  id: string;
  email: string;
};

export async function getCurrentUser(): Promise<CurrentUser> {
  const response = await axiosInstance.get<CurrentUser>("/auth/me");
  return response.data;
}
