"use client";

import { useEffect, useState, FormEvent, useRef } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";
import { uploadImage } from "@/lib/storage";

export default function NewRequestPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [preferredTime, setPreferredTime] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const checkAuth = async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        router.push("/auth");
      }
    };
    checkAuth();
  }, [router]);

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    const imageFiles = files.filter(file => file.type.startsWith("image/"));
    
    if (imageFiles.length === 0 && files.length > 0) {
      alert("Please select valid image files");
      return;
    }

    const newImages = [...images, ...imageFiles].slice(0, 5);
    setImages(newImages);

    const oldPreviews = imagePreviews;
    const newPreviews = newImages.map(file => URL.createObjectURL(file));
    oldPreviews.forEach(url => URL.revokeObjectURL(url));
    
    setImagePreviews(newPreviews);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function removeImage(index: number) {
    const newImages = images.filter((_, i) => i !== index);
    const newPreviews = imagePreviews.filter((_, i) => i !== index);
    URL.revokeObjectURL(imagePreviews[index]);
    setImages(newImages);
    setImagePreviews(newPreviews);
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      router.push("/auth");
      return;
    }

    try {
      // Create request first
      const { data: requestData, error: insertError } = await supabase
        .from("requests")
        .insert({
          user_id: user.id,
          title,
          description: description || null,
          preferred_time: preferredTime || null,
          image_urls: [],
          status: "pending",
        })
        .select()
        .single();

      if (insertError) throw insertError;

      // Upload images if any
      const imageUrls: string[] = [];
      if (images.length > 0 && requestData) {
        for (const image of images) {
          try {
            const url = await uploadImage(image, user.id, requestData.id);
            imageUrls.push(url);
          } catch (uploadErr) {
            console.error("Error uploading image:", uploadErr);
          }
        }

        // Update request with image URLs
        if (imageUrls.length > 0) {
          await supabase
            .from("requests")
            .update({ image_urls: imageUrls })
            .eq("id", requestData.id);
        }
      }

      // Clean up previews
      imagePreviews.forEach(url => URL.revokeObjectURL(url));

      router.push("/dashboard");
    } catch (error: any) {
      alert("Error creating request: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-xl mx-auto py-8 px-4">
      <h1 className="text-xl font-semibold mb-4">
        New electrician help request
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Short title (e.g. Outlet not working in living room)"
          value={title}
          onChange={e => setTitle(e.target.value)}
          required
        />

        <textarea
          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Describe your issue so the electrician can understand it"
          rows={4}
          value={description}
          onChange={e => setDescription(e.target.value)}
        />

        <div>
          <label className="block text-xs mb-1 text-gray-600">
            Preferred time for the video call (optional)
          </label>
          <input
            type="datetime-local"
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={preferredTime}
            onChange={e => setPreferredTime(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-xs mb-1 text-gray-600">
            Photos of the problem (up to 5 images)
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleImageSelect}
            disabled={images.length >= 5 || loading}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          />
          {imagePreviews.length > 0 && (
            <div className="mt-3 grid grid-cols-3 gap-2">
              {imagePreviews.map((preview, index) => (
                <div key={index} className="relative group">
                  <img
                    src={preview}
                    alt={`Preview ${index + 1}`}
                    className="w-full h-24 object-cover rounded border border-gray-300"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 text-xs opacity-0 group-hover:opacity-100"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full border border-gray-300 rounded px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Submitting..." : "Submit request"}
        </button>
      </form>
    </main>
  );
}
