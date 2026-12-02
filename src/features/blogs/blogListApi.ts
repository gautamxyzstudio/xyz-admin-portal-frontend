/* eslint-disable @typescript-eslint/no-explicit-any */
import { endpoints } from "../../api/endpoints";
import { baseApi } from "../../state/baseApi";
import { ApiMethodType } from "../../state/types";
import type { BlogRegion } from "./blogRegion";

export const enhancedBlogsListApi = baseApi.enhanceEndpoints({
  addTagTypes: ["Blogs"],
});

export const blogsListApi = enhancedBlogsListApi.injectEndpoints({
  endpoints: (builder) => ({
    getBlogList: builder.query<any, { page: number; region: BlogRegion }>({
      query: ({ page, region }) => ({
        url: endpoints.getBlogsList(page, region),
        method: ApiMethodType.get,
      }),
      providesTags: ["Blogs"],
    }),
    deleteBlog: builder.mutation<any, { id: number; region: BlogRegion }>({
      query: ({ id, region }) => ({
        url: endpoints.deleteBlogs(id, region),
        method: ApiMethodType.delete,
      }),
      invalidatesTags: ["Blogs"],
    }),
  }),
});
export const {
  useGetBlogListQuery,
  useDeleteBlogMutation,
  useLazyGetBlogListQuery,
} = blogsListApi;
