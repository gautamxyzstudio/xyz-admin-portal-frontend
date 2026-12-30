import { useEffect, useRef, useState, useCallback } from "react";
import { toast } from "react-toastify";
import { MenuItem, TextField } from "@mui/material";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import { Editor } from "@tinymce/tinymce-react";
import { useMutation } from "../../../../api/customApi";
import { endpoints } from "../../../../api/endpoints";
import CustomBox from "../../../../components/CustomBox/CustomBox";
import CustomButton from "../../../../components/CustomButton/CustomButton";
import { ArrowBack } from "@mui/icons-material";
import LinearGradient from "../../../../components/LinearGradient/LinearGradient";
import { useLoadingWrapper } from "../../../../wrappers/loadingWrapper/LoadingWrapper.context";
import {
  BLOG_REGIONS,
  resolveBlogRegion,
  setStoredBlogRegion,
} from "../../blogRegion";
import { confirmPublish } from "../../../../utils/confirmPublish";

function slugify(input) {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

/**
 * Uploads an image added inside the blog text and returns its address.
 * The editor's own uploader doesn't work with Strapi: it sends the picture as
 * "file" (Strapi needs "files") and expects a different answer back.
 */
async function uploadEditorImage(blobInfo) {
  const formData = new FormData();
  formData.append("files", blobInfo.blob(), blobInfo.filename());
  try {
    const res = await axios.post(endpoints.uploadImg, formData);
    const url = res.data?.[0]?.url;
    if (!url) throw new Error("No image address returned");
    return url.startsWith("http")
      ? url
      : `${import.meta.env.VITE_API_BASE_URL}${url}`;
  } catch (err) {
    const reason = err?.response?.data?.error?.message || err?.message;
    throw {
      message: `Image upload failed${reason ? `: ${reason}` : "."}`,
      remove: true,
    };
  }
}

/**
 * BlogEditor component for creating and editing blog posts.
 */
const BlogEditor = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  // Website this blog belongs to: "india" or "canada" (passed via router state, not URL)
  const [region, setRegion] = useState(() => resolveBlogRegion(location.state));

  // State
  const editorRef = useRef(null);
  const [imagePath, setImagePath] = useState("");
  const [uploadedImage, setUploadedImage] = useState(null);
  const [existingImageId, setExistingImageId] = useState("");
  const { setIsLoading } = useLoadingWrapper();
  const [isSlugSynced, setIsSlugSynced] = useState(true);
  const [inputValue, setInputValue] = useState({
    metaTitle: "",
    metaDescr: "",
    title: "",
    description: "",
    blogDate: "",
    blogData: "",
    blogSlug: "",
  });

  const { makeRequest } = useMutation();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch blog post if editing
  useEffect(() => {
    if (id) {
      fetchBlogPost(Number(id));
    }
    // eslint-disable-next-line
  }, [id]);

  useEffect(() => {
    if (isSlugSynced && inputValue.title) {
      setInputValue((prev) => ({
        ...prev,
        blogSlug: slugify(inputValue.title),
      }));
      if (inputValue.blogSlug !== slugify(inputValue.title)) {
        setIsSlugSynced(false);
      }
    }
  }, [inputValue.title, isSlugSynced]);

  // Fetch blog post details
  const fetchBlogPost = useCallback(
    async (blogId) => {
      try {
        setIsLoading(true);
        const response = await makeRequest({
          type: "get",
          url: endpoints.editBlogs(blogId, region),
        });
        if (response) {
          const attrs = response.data.attributes;
          setInputValue({
            metaTitle: attrs.metaTitle || "",
            metaDescr: attrs.metaDescr || "",
            title: attrs.title || "",
            description: attrs.shortDesc || "",
            blogDate: attrs.BlogDate || "",
            blogData: attrs.blogData || "",
            blogSlug: attrs.blogSlug,
          });
          if (attrs.blogSlug) {
            setIsSlugSynced(false);
          }
          const bannerData = attrs.banner?.data;
          setExistingImageId(bannerData?.id || "");
          if (bannerData?.attributes?.url) {
            setImagePath(
              bannerData.attributes.url.startsWith("https")
                ? bannerData.attributes.url
                : `${import.meta.env.VITE_API_BASE_URL}${
                    bannerData.attributes.url
                  }`,
            );
          } else {
            setImagePath("");
          }
        }
      } catch (error) {
        toast.error("Failed to fetch blog post.");
      } finally {
        setIsLoading(false);
      }
    },
    [makeRequest, region],
  );

  // Handle post submission
  const handleSavePost = useCallback(async () => {
    const editorContent = editorRef.current?.getContent?.() ?? "";
    if (!editorContent) {
      toast.error("Blog content is required");
      return;
    }

    // Confirm which website to publish on (locked to current region when editing)
    const targetRegion = await confirmPublish({
      region,
      lockRegion: Boolean(id),
      isUpdate: Boolean(id),
    });
    if (!targetRegion) return;
    setRegion(targetRegion);

    setIsSubmitting(true);
    try {
      const bannerId = await handleUploadBanner();
      if (!bannerId) {
        // upload failure already shows its own toast
        if (!uploadedImage) toast.error("Please upload a blog banner image.");
        return;
      }
      await saveBlogPost(bannerId, editorContent, targetRegion);
    } catch (err) {
      toast.error("Failed to save content.");
    } finally {
      setIsSubmitting(false);
    }
    // eslint-disable-next-line
  }, [uploadedImage, existingImageId, inputValue, id, region]);

  // Uploads the banner image if a new one is selected.
  const handleUploadBanner = useCallback(async () => {
    if (uploadedImage) {
      const formData = new FormData();
      formData.append("files", uploadedImage);
      try {
        const res = await axios.post(endpoints.uploadImg, formData);
        return res.data[0]?.id || null;
      } catch {
        toast.error("Image upload failed.");
        return null;
      }
    }
    return existingImageId;
  }, [uploadedImage, existingImageId]);

  // Save or update the blog post
  const saveBlogPost = useCallback(
    async (bannerId, editorContent, targetRegion) => {
      try {
        const body = {
          data: {
            metaTitle: inputValue.metaTitle,
            metaDescr: inputValue.metaDescr,
            BlogDate: inputValue.blogDate,
            title: inputValue.title,
            shortDesc: inputValue.description,
            banner: [bannerId],
            blogData: editorContent,
            blogSlug: inputValue.blogSlug,
          },
        };
        const response = id
          ? await axios.put(endpoints.editBlogs(Number(id), targetRegion), body)
          : await axios.post(endpoints.postBlogs(targetRegion), body);
        if (response) {
          toast.success(
            `Blog ${id ? "updated" : "published"} on ${BLOG_REGIONS[targetRegion].label} website!`,
          );
          setStoredBlogRegion(targetRegion);
          navigate("/blog", {
            state: { refreshed: true, region: targetRegion },
          });
        }
      } catch (err) {
        console.error("Blog save failed:", err?.response || err);
        const status = err?.response?.status;
        const serverMsg = err?.response?.data?.error?.message;
        toast.error(
          status === 403
            ? `No permission to publish on the ${BLOG_REGIONS[targetRegion].label} website (403).`
            : `Failed to save content${status ? ` (${status})` : ""}${serverMsg ? `: ${serverMsg}` : "."}`,
        );
      }
    },
    [id, inputValue, navigate],
  );

  // Handle selecting and previewing an image
  const handleImageChange = useCallback((e) => {
    const file = e.target.files[0];
    if (file) {
      setImagePath(URL.createObjectURL(file));
      setUploadedImage(file);
    }
  }, []);

  // Handles changes to fields
  const handleInputChange = (field) => (e) => {
    setInputValue((prev) => ({
      ...prev,
      [field]: e.target.value,
    }));
  };

  // Handles blogging date
  const handleDateChange = (date) => {
    setInputValue((prev) => ({
      ...prev,
      blogDate: date ? date.format("YYYY-MM-DD") : "",
    }));
  };

  return (
    <CustomBox customClasses="p-6 w-full h-full flex flex-col gap-y-5 overflow-clip">
      <div className="w-full h-fit flex flex-col gap-y-3">
        <button
          type="button"
          onClick={() => navigate("/blog", { state: { region } })}
          className="flex items-center gap-x-1 text-base font-bold text-primary cursor-pointer"
        >
          <ArrowBack className="font-bold" fontSize="medium" />
          Back
        </button>
        <h3 className="w-full text-center font-bold text-3xl">Blog Editor</h3>
      </div>
      <LinearGradient customClasses="py-0.25" />

      <div className="w-full flex flex-col h-full gap-y-8 overflow-y-scroll scrollbar-hide">
        {/* Website (region) */}
        <div className="w-full flex flex-row gap-x-4 items-center mt-6">
          <span className="text-lg font-semibold">Website:</span>
          <TextField
            select
            size="small"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            disabled={Boolean(id)}
            helperText={id ? "Region can't be changed for an existing blog" : ""}
            sx={{ minWidth: 260 }}
          >
            {Object.keys(BLOG_REGIONS).map((key) => (
              <MenuItem key={key} value={key}>
                {BLOG_REGIONS[key].label}
              </MenuItem>
            ))}
          </TextField>
        </div>
        {/* Meta tags */}
        <div className="w-full flex flex-row gap-x-10 items-start justify-between">
          <TextField
            label="Meta Title"
            value={inputValue.metaTitle}
            onChange={handleInputChange("metaTitle")}
            fullWidth
            variant="outlined"
            size="small"
          />
          <TextField
            label="Meta Description"
            value={inputValue.metaDescr}
            onChange={handleInputChange("metaDescr")}
            multiline
            fullWidth
            variant="outlined"
            size="small"
          />
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <DatePicker
              label="Publish Date"
              format="DD-MM-YYYY"
              slotProps={{
                textField: {
                  fullWidth: true,
                  size: "small",
                  variant: "outlined",
                },
              }}
              value={inputValue.blogDate ? dayjs(inputValue.blogDate) : null}
              onChange={handleDateChange}
            />
          </LocalizationProvider>
        </div>
        {/* Main blog fields */}
        <div className="w-full flex flex-row gap-x-10 items-start justify-between">
          <TextField
            label="Blog Title"
            value={inputValue.title}
            onChange={(e) =>
              setInputValue((prev) => ({
                ...prev,
                title: e.target.value,
                blogSlug: isSlugSynced
                  ? slugify(e.target.value)
                  : inputValue.blogSlug,
              }))
            }
            multiline
            fullWidth
            variant="outlined"
            size="small"
          />
          <TextField
            label="Blog Slug"
            value={inputValue.blogSlug}
            onChange={(e) => {
              setIsSlugSynced(false);
              setInputValue((prev) => ({
                ...prev,
                blogSlug: e.target.value,
              }));
            }}
            multiline
            fullWidth
            variant="outlined"
            size="small"
          />
          <TextField
            label="Short Description:"
            value={inputValue.description}
            onChange={handleInputChange("description")}
            multiline
            fullWidth
            variant="outlined"
            size="small"
          />
        </div>
        {/* Banner Upload */}
        <div className="w-full flex flex-col gap-y-4">
          <div className="w-full flex flex-row gap-x-2 items-center-safe">
            <span className="text-lg font-semibold">Upload Blog Banner:</span>
            <input
              type="file"
              accept="image/*"
              className="file-input bg-primary-20"
              onChange={handleImageChange}
            />
          </div>
          {imagePath && (
            <div className="w-full h-100 rounded-2xl overflow-clip flex justify-center items-center">
              <img
                src={imagePath}
                alt="image preview"
                className="max-h-full max-w-full rounded-lg shadow"
              />
            </div>
          )}
          <LinearGradient customClasses="py-0.25" />
        </div>
        {/* Blog Content Editor */}
        <div className="w-full h-full flex flex-col gap-y-4">
          <span className="text-lg font-semibold">Text Editor:</span>
          <Editor
            apiKey="hu5s7mnpfr8f0jgu9z04b77lk7qum6i84m2v8pmww6znrvlx"
            onInit={(_evt, editor) => {
              editorRef.current = editor;
            }}
            initialValue={inputValue.blogData || ""}
            init={{
              placeholder: "Write here...",
              height: 350,
              menubar: false,
              plugins: [
                "autolink",
                "lists",
                "link",
                "image",
                "charmap",
                "preview",
                "anchor",
                "fullscreen",
                "wordcount",
                "insertdatetime",
                "media",
                "table",
                "code",
              ],
              toolbar:
                "blocks | bold italic forecolor | alignleft aligncenter alignright alignjustify | " +
                "bullist numlist outdent indent | link | image | code | removeformat | help",
              content_style:
                "body { font-family:Helvetica,Arial,sans-serif; font-size:14px }",
              quickbars_selection_toolbar:
                "bold italic underline | blocks | bullist numlist | blockquote quicklink",
              automatic_uploads: true,
              file_picker_types: "image",
              images_reuse_filename: true,
              images_upload_handler: uploadEditorImage,
            }}
          />

          <CustomButton
            onClick={handleSavePost}
            buttonStyle={isSubmitting ? "disabled" : "primary"}
            type="submit"
            disabled={isSubmitting}
            label={id ? "Update Post" : "Publish Post"}
            customStyles="w-fit"
          />
        </div>
      </div>
    </CustomBox>
  );
};

export default BlogEditor;
